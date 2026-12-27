import {
    and,
    count,
    desc,
    eq,
    inArray,
    isNotNull,
    isNull,
    notInArray
} from "drizzle-orm";
import type { Db } from "../../db/client";
import { TeamRole } from "../teams/contract";
import { getMemberships, getRole, getTeamsById } from "../teams/store";
import type { StudioOut, StudiosOut, StudioSummary } from "./contract";
import { studios } from "./schema";

export type StudioRow = typeof studios.$inferSelect;

const MAX_LISTED = 100;

export async function getStudio(
    db: Db,
    id: string
): Promise<StudioRow | undefined> {
    return db.select().from(studios).where(eq(studios.id, id)).get();
}

export interface StudioCaller {
    userId: string;
    /** Whether they own the app, and so run its examples. */
    isOwner: boolean;
}

/** What a caller may do with a robot. */
export interface StudioAccess {
    canView: boolean;
    /** Its creator, while on its team, and the team's admins; the app's owner for an example. */
    canManage: boolean;
}

export async function getStudioAccess(
    db: Db,
    studio: StudioRow,
    caller: StudioCaller,
    linkToken: string | undefined
): Promise<StudioAccess> {
    const { userId, isOwner } = caller;
    const hasLink = studio.linkToken !== null && studio.linkToken === linkToken;
    if (studio.teamId === null) {
        return {
            canView: isOwner || studio.isPublic || hasLink,
            canManage: isOwner
        };
    }
    const role = await getRole(db, studio.teamId, userId);
    return {
        canView: role !== undefined || studio.isPublic || hasLink,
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
    caller: StudioCaller
): Promise<StudiosOut> {
    const memberships = await getMemberships(db, caller.userId);
    const isListed = and(
        eq(studios.isPublic, true),
        isNotNull(studios.publishedAt)
    );
    const teamIds = memberships.map(({ teamId }) => teamId);
    const mine = await db
        .select()
        .from(studios)
        .where(inArray(studios.teamId, teamIds))
        .orderBy(desc(studios.publishedAt), desc(studios.createdAt))
        .limit(MAX_LISTED);
    const examples = await db
        .select()
        .from(studios)
        .where(
            and(isNull(studios.teamId), caller.isOwner ? undefined : isListed)
        )
        .orderBy(desc(studios.publishedAt), desc(studios.createdAt))
        .limit(MAX_LISTED);
    const shared = await db
        .select()
        .from(studios)
        .where(
            and(
                isListed,
                isNotNull(studios.teamId),
                notInArray(studios.teamId, teamIds)
            )
        )
        .orderBy(desc(studios.publishedAt))
        .limit(MAX_LISTED);
    const teams = await getTeamsById(db, [
        ...new Set([...mine, ...shared].flatMap(({ teamId }) => teamId ?? []))
    ]);
    const summaries = (rows: StudioRow[]) =>
        rows.flatMap((row) => {
            const team = teams.get(row.teamId ?? "");
            return team ? [toSummary(row, team.first)] : [];
        });
    return {
        mine: summaries(mine),
        examples: examples.map((row) => toSummary(row, undefined)),
        shared: summaries(shared)
    };
}

export async function toStudioOut(
    db: Db,
    studio: StudioRow,
    canManage: boolean
): Promise<StudioOut> {
    const { teamId } = studio;
    const team =
        teamId === null
            ? undefined
            : (await getTeamsById(db, [teamId])).get(teamId);
    return {
        ...toSummary(studio, team?.first),
        documents: studio.manifest?.documents ?? [],
        manage: canManage
            ? { linkToken: studio.linkToken ?? undefined }
            : undefined
    };
}

function toSummary(
    studio: StudioRow,
    team: StudioSummary["team"]
): StudioSummary {
    const { id, name, isPublic, manifest, publishedAt } = studio;
    if (!manifest || !publishedAt) return { id, name, team, isPublic };
    const { picture, parts, massGrams, isMassPartial, units } = manifest;
    return {
        id,
        name,
        team,
        isPublic,
        published: {
            at: publishedAt.toISOString(),
            picture,
            parts,
            massGrams,
            isMassPartial,
            units
        }
    };
}

/** 256 random bits, as text that needs no escaping in a url. */
export function randomToken(): string {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    return btoa(String.fromCharCode(...bytes))
        .replaceAll("+", "-")
        .replaceAll("/", "_")
        .replaceAll("=", "");
}

/** The key alone finds its robot, so it is as long as a token and only its hash is kept. */
export async function hashKey(key: string): Promise<string> {
    const digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(key)
    );
    return [...new Uint8Array(digest)]
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
}
