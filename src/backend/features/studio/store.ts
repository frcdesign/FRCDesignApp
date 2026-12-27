import {
    and,
    count,
    desc,
    eq,
    inArray,
    isNotNull,
    notInArray,
    sql
} from "drizzle-orm";
import type { Db } from "../../db/client";
import { TeamRole } from "../teams/contract";
import { getMemberships, getRole, getTeamsById } from "../teams/store";
import type {
    StudioManifest,
    StudioOut,
    StudiosOut,
    StudioSummary
} from "./contract";
import { studioCommentMessages, studioComments, studios } from "./schema";
import { findVersion } from "./versions";

export type StudioRow = typeof studios.$inferSelect;

const MAX_LISTED = 100;

export async function getStudio(
    db: Db,
    id: string
): Promise<StudioRow | undefined> {
    return db.select().from(studios).where(eq(studios.id, id)).get();
}

/** What a caller may do with a robot. */
export interface StudioAccess {
    canView: boolean;
    /** On its team, who alone see its comments, versions and own files. */
    isMember: boolean;
    /** Its creator, while on its team, and the team's admins. */
    canManage: boolean;
}

export async function getStudioAccess(
    db: Db,
    studio: StudioRow,
    userId: string,
    linkToken: string | undefined
): Promise<StudioAccess> {
    const role = await getRole(db, studio.teamId, userId);
    const hasLink = studio.linkToken !== null && studio.linkToken === linkToken;
    return {
        canView: role !== undefined || studio.isPublic || hasLink,
        isMember: role !== undefined,
        canManage:
            role === TeamRole.ADMIN ||
            (role !== undefined && studio.createdBy === userId)
    };
}

export async function countTeamStudios(
    db: Db,
    teamId: string
): Promise<number> {
    const row = await db
        .select({ value: count() })
        .from(studios)
        .where(eq(studios.teamId, teamId))
        .get();
    return row?.value ?? 0;
}

export async function listStudios(
    db: Db,
    userId: string
): Promise<Omit<StudiosOut, "examples">> {
    const memberships = await getMemberships(db, userId);
    const teamIds = memberships.map(({ teamId }) => teamId);
    const mine = await db
        .select()
        .from(studios)
        .where(inArray(studios.teamId, teamIds))
        .orderBy(desc(studios.publishedAt), desc(studios.createdAt))
        .limit(MAX_LISTED);
    const shared = await db
        .select()
        .from(studios)
        .where(
            and(
                eq(studios.isPublic, true),
                isNotNull(studios.publishedAt),
                notInArray(studios.teamId, teamIds)
            )
        )
        .orderBy(desc(studios.publishedAt))
        .limit(MAX_LISTED);
    const teams = await getTeamsById(db, [
        ...new Set([...mine, ...shared].map(({ teamId }) => teamId))
    ]);
    const summaries = (rows: StudioRow[]) =>
        rows.flatMap((row) => {
            const team = teams.get(row.teamId);
            return team ? [toSummary(row, team.first)] : [];
        });
    return { mine: summaries(mine), shared: summaries(shared) };
}

/** A robot's open comments, and when the team last wrote one no AI has answered; see `needsReply`. */
interface OpenComments {
    count: number;
    askedAt?: Date;
}

/** Those of each robot that has any. */
export async function getOpenComments(
    db: Db,
    studioIds: string[]
): Promise<Map<string, OpenComments>> {
    const rows = await db
        .select({
            id: studioComments.studioId,
            count: count(),
            askedAt: sql<
                number | null
            >`max(case when ${studioCommentMessages.by} = 'team' then ${studioCommentMessages.at} end)`
        })
        .from(studioComments)
        .innerJoin(
            studioCommentMessages,
            eq(
                studioCommentMessages.id,
                sql`(select max(id) from studio_comment_messages where comment_id = ${studioComments.id})`
            )
        )
        .where(
            and(
                // One parameter, since a statement takes at most 100
                sql`${studioComments.studioId} in (select value from json_each(${JSON.stringify(studioIds)}))`,
                eq(studioComments.status, "open")
            )
        )
        .groupBy(studioComments.studioId);
    return new Map(
        rows.map(({ id, count, askedAt }) => [
            id,
            { count, askedAt: askedAt === null ? undefined : new Date(askedAt) }
        ])
    );
}

export async function toStudioOut(
    db: Db,
    studio: StudioRow,
    { isMember, canManage }: Omit<StudioAccess, "canView">
): Promise<StudioOut> {
    const team = (await getTeamsById(db, [studio.teamId])).get(studio.teamId);
    if (!team) throw new Error(`Studio ${studio.id} has no team`);
    return {
        ...toSummary(studio, team.first),
        documents: studio.manifest?.documents ?? [],
        canComment: isMember,
        version: isMember
            ? (await findVersion(db, studio.id))?.number
            : undefined,
        manage: canManage
            ? { linkToken: studio.linkToken ?? undefined }
            : undefined
    };
}

/** What a list says of a published robot. */
export function publishedOf(
    manifest: StudioManifest
): NonNullable<StudioSummary["published"]> {
    const { picture, parts, massGrams, isMassPartial, units } = manifest;
    return { picture, parts, massGrams, isMassPartial, units };
}

function toSummary(
    studio: StudioRow,
    team: StudioSummary["team"]
): StudioSummary {
    const { id, name, isPublic, manifest, publishedAt } = studio;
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
