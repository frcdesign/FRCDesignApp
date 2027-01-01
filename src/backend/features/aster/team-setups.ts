/** How each team builds, and its reference material: words in D1, and files and long text in R2. Its members' alone. */
import { count, desc, eq, inArray, sql } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import type { Db } from "../../db/client";
import { handledError } from "../../lib/api-error";
import { Vendor } from "../library/vendors";
import { type MyTeam, TeamRole } from "../teams/contract";
import {
    getRobotTeamIds,
    getRole,
    getTeamsById,
    shownTeam,
    toSettings
} from "../teams/store";
import { deleteWithPrefix } from "./files";
import { teamReferences, teamSetups } from "./schema";
import {
    type AgentTeamOut,
    MAX_REFERENCES,
    MAX_REFERENCES_BYTES,
    SetupField,
    type SetupSettings,
    type TeamReference,
    type TeamSetup,
    type TeamSetupIn,
    type TeamSetupOut,
    TeamTool
} from "./team-setup-contract";

export type ReferenceRow = typeof teamReferences.$inferSelect;

/** Every team the caller is on, with their own hidden one once they have it. */
export async function listTeamSetups(
    db: Db,
    userId: string
): Promise<(TeamSetupOut & Pick<MyTeam, "settings">)[]> {
    const teamIds = await getRobotTeamIds(db, userId);
    if (!teamIds.length) return [];
    const [teams, setups, references, roles] = await Promise.all([
        getTeamsById(db, teamIds),
        db.select().from(teamSetups).where(inArray(teamSetups.teamId, teamIds)),
        db
            .select()
            .from(teamReferences)
            .where(inArray(teamReferences.teamId, teamIds))
            .orderBy(desc(teamReferences.createdAt)),
        Promise.all(
            teamIds.map(
                async (id) => [id, await getRole(db, id, userId)] as const
            )
        )
    ]);
    const setupOf = new Map(setups.map(({ teamId, setup }) => [teamId, setup]));
    const roleOf = new Map(roles);
    return teamIds.flatMap((teamId) => {
        const found = teams.get(teamId);
        const role = roleOf.get(teamId);
        if (!found || role === undefined) return [];
        return [
            {
                teamId,
                team: shownTeam(found),
                setup: setupOf.get(teamId) ?? {},
                settings: toSettings(found.team),
                references: references
                    .filter((row) => row.teamId === teamId)
                    .map((row) => toReference(row, role, userId))
            }
        ];
    });
}

function toReference(
    row: ReferenceRow,
    role: TeamRole,
    userId: string
): TeamReference {
    const { id, title, note, url, file, hasText, createdAt } = row;
    return {
        id,
        title,
        note: note ?? undefined,
        url: url ?? undefined,
        file: file ?? undefined,
        hasText,
        addedAt: createdAt.toISOString(),
        canDelete: canDelete(row, role, userId)
    };
}

function canDelete(row: ReferenceRow, role: TeamRole, userId: string) {
    return role === TeamRole.ADMIN || row.createdBy === userId;
}

/** Changes only what's given. */
export async function saveTeamSetup(
    db: Db,
    teamId: string,
    changes: TeamSetupIn["setup"],
    userId: string
): Promise<TeamSetup> {
    const row = await db
        .select({ setup: teamSetups.setup })
        .from(teamSetups)
        .where(eq(teamSetups.teamId, teamId))
        .get();
    const { tools, ...texts } = changes;
    const setup: TeamSetup = { ...row?.setup };
    if (tools === null) delete setup.tools;
    else if (tools) setup.tools = [...new Set(tools)];
    for (const field of Object.values(SetupField)) {
        const text = texts[field]?.trim();
        if (text === "") delete setup[field];
        else if (text) setup[field] = text;
    }
    const saved = { setup, updatedBy: userId, updatedAt: new Date() };
    await db
        .insert(teamSetups)
        .values({ teamId, ...saved })
        .onConflictDoUpdate({ target: teamSetups.teamId, set: saved });
    return setup;
}

/** One of a team the caller is on; undefined for any other, as for one that isn't there. */
export async function findReference(
    db: Db,
    id: string,
    userId: string
): Promise<{ row: ReferenceRow; canDelete: boolean } | undefined> {
    const row = await db
        .select()
        .from(teamReferences)
        .where(eq(teamReferences.id, id))
        .get();
    const role = row && (await getRole(db, row.teamId, userId));
    if (!row || role === undefined) return undefined;
    return { row, canDelete: canDelete(row, role, userId) };
}

/** Refuses a team that has too many, or too much in them with `bytes` more. */
export async function requireReferenceRoom(
    db: Db,
    teamId: string,
    bytes = 0
): Promise<void> {
    const used = await db
        .select({
            count: count(),
            bytes: sql<
                number | null
            >`sum(json_extract(${teamReferences.file}, '$.bytes'))`
        })
        .from(teamReferences)
        .where(eq(teamReferences.teamId, teamId))
        .get();
    if ((used?.count ?? 0) >= MAX_REFERENCES) {
        throw handledError(
            `A team can have ${MAX_REFERENCES} references. Delete one first.`,
            HttpStatus.CONFLICT
        );
    }
    if ((used?.bytes ?? 0) + bytes > MAX_REFERENCES_BYTES) {
        throw handledError(
            `A team's files can be ${MAX_REFERENCES_BYTES / 1e9} GB. Delete some first.`,
            HttpStatus.PAYLOAD_TOO_LARGE
        );
    }
}

export async function insertReference(
    db: Db,
    row: Omit<typeof teamReferences.$inferInsert, "createdAt">
): Promise<void> {
    await db.insert(teamReferences).values({ ...row, createdAt: new Date() });
}

/** The words of a file, which whoever added it read out of it. */
export async function putReferenceText(
    db: Db,
    bucket: R2Bucket,
    id: string,
    text: string
): Promise<void> {
    await bucket.put(referenceTextKey(id), text);
    await db
        .update(teamReferences)
        .set({ hasText: true })
        .where(eq(teamReferences.id, id));
}

export async function deleteReference(
    db: Db,
    bucket: R2Bucket,
    id: string
): Promise<void> {
    await db.delete(teamReferences).where(eq(teamReferences.id, id));
    await deleteWithPrefix(bucket, referencePrefix(id));
}

export async function hasReferences(db: Db, teamId: string): Promise<boolean> {
    const row = await db
        .select({ id: teamReferences.id })
        .from(teamReferences)
        .where(eq(teamReferences.teamId, teamId))
        .limit(1)
        .get();
    return row !== undefined;
}

const referencePrefix = (id: string) => `team-references/${id}/`;
export const referenceFileKey = (id: string) => `${referencePrefix(id)}file`;
export const referenceTextKey = (id: string) => `${referencePrefix(id)}text`;

/** What an agent is told of a team, with what its checks need worked out from its tools and vendors. */
export function toAgentTeam({
    settings: { vendorRanking, colors },
    references,
    ...rest
}: TeamSetupOut & Pick<MyTeam, "settings">): AgentTeamOut {
    const { setup } = rest;
    return {
        ...rest,
        references: references.map(({ canDelete: _, ...each }) => each),
        notSaid: ["tools" as const, ...Object.values(SetupField)].filter(
            (each) => setup[each] === undefined
        ),
        settings: toSetupSettings(setup.tools ?? [], vendorRanking),
        vendors: vendorRanking,
        colors
    };
}

export function toSetupSettings(
    tools: readonly TeamTool[],
    ranking: readonly Vendor[]
): SetupSettings {
    const hasOne = (...some: TeamTool[]) =>
        some.some((tool) => tools.includes(tool));
    const allow: SetupSettings["allow"] = [];
    if (hasOne(TeamTool.ROUTER, TeamTool.CNC_MILL)) allow.push("pocketed");
    if (hasOne(TeamTool.MILL, TeamTool.CNC_MILL)) allow.push("billet");
    if (hasOne(TeamTool.LATHE)) allow.push("lathe");
    const prefer = ranking.find(
        (vendor) => vendor === Vendor.WCP || vendor === Vendor.REV
    );
    switch (prefer) {
        case Vendor.WCP:
            return { format: 1, allow, prefer: "WCP" };
        case Vendor.REV:
            return { format: 1, allow, prefer: "REV" };
        default:
            return { format: 1, allow };
    }
}
