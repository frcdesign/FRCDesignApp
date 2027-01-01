import {
    and,
    count,
    desc,
    eq,
    inArray,
    isNotNull,
    isNull,
    notInArray,
    or,
    sql
} from "drizzle-orm";
import { workingSince } from "../../../../skill/src/assembly/comment.ts";
import type { Db } from "../../db/client";
import { TeamRole } from "../teams/contract";
import {
    getRobotTeamIds,
    getRole,
    getTeamsById,
    shownTeam
} from "../teams/store";
import type { DesignManifest, DesignsOut, DesignSummary } from "./contract";
import { getRecords } from "./records";
import {
    designCommentMessages,
    designComments,
    designRecords,
    designs
} from "./schema";

export type DesignRow = typeof designs.$inferSelect;

const MAX_LISTED = 100;

export async function getDesign(
    db: Db,
    id: string
): Promise<DesignRow | undefined> {
    return db.select().from(designs).where(eq(designs.id, id)).get();
}

/** What a caller may do with a robot. */
export interface DesignAccess {
    canView: boolean;
    /** On its team, who alone see its comments, versions and own files. */
    isMember: boolean;
    /** Its creator, while on its team, and the team's admins. For a workspace, all its team. */
    canManage: boolean;
}

export async function getDesignAccess(
    db: Db,
    design: DesignRow,
    userId: string,
    linkToken: string | undefined
): Promise<DesignAccess> {
    const role = await getRole(db, design.teamId, userId);
    const hasLink = design.linkToken !== null && design.linkToken === linkToken;
    return {
        canView: role !== undefined || design.isPublic || hasLink,
        isMember: role !== undefined,
        canManage:
            role === TeamRole.ADMIN ||
            (role !== undefined &&
                (design.createdBy === userId || design.proposalFor !== null))
    };
}

export async function countTeamDesigns(
    db: Db,
    teamId: string
): Promise<number> {
    const row = await db
        .select({ value: count() })
        .from(designs)
        .where(and(eq(designs.teamId, teamId), isNull(designs.proposalFor)))
        .get();
    return row?.value ?? 0;
}

export async function listDesigns(
    db: Db,
    userId: string
): Promise<Omit<DesignsOut, "examples" | "library">> {
    const teamIds = await getRobotTeamIds(db, userId);
    const mine = await db
        .select()
        .from(designs)
        .where(
            and(inArray(designs.teamId, teamIds), isNull(designs.proposalFor))
        )
        .orderBy(
            // A change to one of its workspaces counts
            sql`(select max(published_at) from designs of_it where of_it.id = ${designs.id} or of_it.proposal_for = ${designs.id}) desc`,
            desc(designs.createdAt)
        )
        .limit(MAX_LISTED);
    const shared = await db
        .select()
        .from(designs)
        .where(
            and(
                eq(designs.isPublic, true),
                or(
                    isNotNull(designs.publishedAt),
                    sql`${designs.id} in (select design_id from ${designRecords})`
                ),
                notInArray(designs.teamId, teamIds)
            )
        )
        .orderBy(desc(designs.publishedAt))
        .limit(MAX_LISTED);
    const teams = await getTeamsById(db, [
        ...new Set([...mine, ...shared].map(({ teamId }) => teamId))
    ]);
    const records = await getRecords(
        db,
        [...mine, ...shared].map(({ id }) => id)
    );
    const summaries = (rows: DesignRow[]) =>
        rows.flatMap((row) => {
            const team = teams.get(row.teamId);
            const record = records.get(row.id);
            return team ? [{ ...toSummary(row, shownTeam(team)), record }] : [];
        });
    return { mine: summaries(mine), shared: summaries(shared) };
}

/** A robot's open comments, and when the team last wrote one no AI has answered or is on; see `needsReply`. */
interface OpenComments {
    count: number;
    askedAt?: Date;
}

/** Those of each robot that has any. */
export async function getOpenComments(
    db: Db,
    designIds: string[]
): Promise<Map<string, OpenComments>> {
    const rows = await db
        .select({
            id: designComments.designId,
            count: count(),
            askedAt: sql<
                number | null
            >`max(case when ${designCommentMessages.by} = 'team' and coalesce(${designComments.workingAt}, 0) <= ${workingSince().getTime()} then ${designCommentMessages.at} end)`
        })
        .from(designComments)
        .innerJoin(
            designCommentMessages,
            eq(
                designCommentMessages.id,
                sql`(select max(id) from design_comment_messages where comment_id = ${designComments.id})`
            )
        )
        .where(
            and(
                // One parameter, since a statement takes at most 100
                sql`${designComments.designId} in (select value from json_each(${JSON.stringify(designIds)}))`,
                eq(designComments.status, "open"),
                // A note the team left itself waits for nobody
                sql`not (${designComments.type} = 'note' and (select by from design_comment_messages where comment_id = ${designComments.id} order by id limit 1) = 'team')`
            )
        )
        .groupBy(designComments.designId);
    return new Map(
        rows.map(({ id, count, askedAt }) => [
            id,
            { count, askedAt: askedAt === null ? undefined : new Date(askedAt) }
        ])
    );
}

/** What a list says of a published robot. */
export function publishedOf(
    manifest: DesignManifest
): NonNullable<DesignSummary["published"]> {
    const { picture, parts, massGrams, isMassPartial, units, isImported } =
        manifest;
    return { picture, parts, massGrams, isMassPartial, units, isImported };
}

export function toSummary(
    design: DesignRow,
    team: DesignSummary["team"]
): DesignSummary {
    const { id, name, isPublic, manifest, publishedAt } = design;
    if (!manifest || !publishedAt) return { id, name, team, isPublic };
    return { id, name, team, isPublic, published: publishedOf(manifest) };
}

/** 256 random bits, as text that needs no escaping in a url. */
export function randomToken(): string {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    return btoa(String.fromCharCode(...bytes))
        .replaceAll("+", "-")
        .replaceAll("/", "_")
        .replaceAll("=", "");
}
