/** A hosted robot's versions. Its row in `studios` always shows the newest. */
import { and, count, desc, eq, type SQL, sql } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import type { Db } from "../../db/client";
import { type ApiError, handledError } from "../../lib/api-error";
import {
    type ComparedVersion,
    MAX_STUDIO_VERSIONS,
    type StudioManifest,
    type StudioSource,
    type StudioVersion,
    type StudioVersionOut
} from "./contract";
import { studios, studioVersions } from "./schema";

/** Null before a robot's first, read as it's written. */
export function newestNumber(studioId: string): SQL<number | null> {
    return sql`(select max(${studioVersions.number}) from ${studioVersions} where ${studioVersions.studioId} = ${studioId})`;
}

export type VersionRow = typeof studioVersions.$inferSelect;

/** The newest first. */
export async function listVersions(
    db: Db,
    studioId: string
): Promise<StudioVersion[]> {
    const { number, name, note, createdAt } = studioVersions;
    const rows = await db
        .select({ number, name, note, createdAt })
        .from(studioVersions)
        .where(eq(studioVersions.studioId, studioId))
        .orderBy(desc(number));
    return rows.map(toVersion);
}

function toVersion({
    number,
    name,
    note,
    createdAt
}: Pick<VersionRow, "number" | "name" | "note" | "createdAt">): StudioVersion {
    return {
        number,
        name: name ?? undefined,
        at: createdAt.toISOString(),
        note: note ?? undefined
    };
}

export function toVersionOut(version: VersionRow): StudioVersionOut {
    return {
        ...toVersion(version),
        documents: version.manifest.documents,
        source: version.source ?? undefined
    };
}

export function toComparedVersion(version: VersionRow): ComparedVersion {
    return { ...toVersion(version), document: version.manifest.documents[0] };
}

/** The newest without a number. */
export async function findVersion(
    db: Db,
    studioId: string,
    number?: number
): Promise<VersionRow | undefined> {
    return db
        .select()
        .from(studioVersions)
        .where(
            and(
                eq(studioVersions.studioId, studioId),
                number === undefined
                    ? undefined
                    : eq(studioVersions.number, number)
            )
        )
        .orderBy(desc(studioVersions.number))
        .limit(1)
        .get();
}

export async function getVersion(
    db: Db,
    studioId: string,
    number?: number
): Promise<VersionRow> {
    const version = await findVersion(db, studioId, number);
    if (version) return version;
    throw handledError(
        number === undefined
            ? "The robot isn't published yet."
            : `The robot has no version ${number}.`,
        HttpStatus.NOT_FOUND
    );
}

/** Refuses what was made from files that have since been replaced, so nobody's work is lost. */
export async function requireNewest(
    db: Db,
    studioId: string,
    base: number | undefined
): Promise<void> {
    if (base === undefined) return;
    const newer = await newerThan(db, studioId, base);
    if (newer !== undefined) throw staleError(newer);
}

/** The newest version's number, if it's made from other files than an earlier one. */
export async function newerThan(
    db: Db,
    studioId: string,
    base: number
): Promise<number | undefined> {
    const newest = await findVersion(db, studioId);
    // One without its files can't be pulled, so there's nothing in it to lose
    if (!newest?.source || newest.number === base) return undefined;
    const made = await findVersion(db, studioId, base);
    // A version made from the same files, as naming or restoring one does
    const isSame =
        made !== undefined &&
        JSON.stringify(made.source) === JSON.stringify(newest.source);
    return isSame ? undefined : newest.number;
}

function staleError(number: number): ApiError {
    return handledError(
        `Version ${number} is newer than your files. Pull it, then make your change again.`,
        HttpStatus.CONFLICT
    );
}

interface NewVersion {
    manifest: StudioManifest;
    source: StudioSource | null;
    files: string[];
    name: string | undefined;
    note?: string;
    userId: string;
}

/** Makes the robot's newest version, and answers its number. */
export async function addVersion(
    db: Db,
    studioId: string,
    { manifest, source, files, name, note, userId }: NewVersion
): Promise<number> {
    const kept = await db
        .select({ value: count() })
        .from(studioVersions)
        .where(eq(studioVersions.studioId, studioId))
        .get();
    if ((kept?.value ?? 0) >= MAX_STUDIO_VERSIONS) {
        throw handledError(
            `A robot can have ${MAX_STUDIO_VERSIONS} versions. Delete some first.`,
            HttpStatus.CONFLICT
        );
    }
    const newest = await findVersion(db, studioId);
    const number = (newest?.number ?? 0) + 1;
    const createdAt = new Date();
    const [added] = await db.batch([
        // Nothing when someone else just made that number
        db
            .insert(studioVersions)
            .values({
                studioId,
                number,
                name,
                note,
                createdBy: userId,
                createdAt,
                manifest,
                source,
                files
            })
            .onConflictDoNothing()
            .returning({ number: studioVersions.number }),
        db
            .update(studios)
            .set({
                manifest: sql`(select manifest from studio_versions where studio_id = ${studioId} order by number desc limit 1)`,
                publishedAt: createdAt
            })
            .where(eq(studios.id, studioId))
    ]);
    if (!added.length) throw staleError(number);
    return number;
}

export async function nameVersion(
    db: Db,
    { studioId, number }: VersionRow,
    name: string
): Promise<void> {
    await db
        .update(studioVersions)
        .set({ name })
        .where(
            and(
                eq(studioVersions.studioId, studioId),
                eq(studioVersions.number, number)
            )
        );
}

export async function deleteVersion(
    db: Db,
    { studioId, number }: VersionRow
): Promise<void> {
    const newest = await getVersion(db, studioId);
    if (newest.number === number) {
        throw handledError(
            "The newest version can't be deleted.",
            HttpStatus.CONFLICT
        );
    }
    await db
        .delete(studioVersions)
        .where(
            and(
                eq(studioVersions.studioId, studioId),
                eq(studioVersions.number, number)
            )
        );
}

/** The versions of a robot and of its proposals, which share its files. */
function sharingFiles(studioId: string): SQL {
    return sql`(studio_id = ${studioId} or studio_id in (select id from ${studios} where proposal_for = ${studioId}))`;
}

/** Every file any version of a robot or its proposals needs, by hash. */
export async function usedFiles(
    db: Db,
    studioId: string
): Promise<Set<string>> {
    const rows = await db.all<{ hash: string }>(
        sql`select distinct value as hash from ${studioVersions}, json_each(files) where ${sharingFiles(studioId)}`
    );
    return new Set(rows.map(({ hash }) => hash));
}

export async function isUsed(
    db: Db,
    studioId: string,
    hash: string
): Promise<boolean> {
    const row = await db.get(
        sql`select 1 from ${studioVersions}, json_each(files) where ${sharingFiles(studioId)} and value = ${hash} limit 1`
    );
    return row !== undefined;
}
