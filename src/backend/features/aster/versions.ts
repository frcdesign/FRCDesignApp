/** A hosted robot's versions. Its row in `designs` always shows the newest. */
import { and, count, desc, eq, type SQL, sql } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import type { Db } from "../../db/client";
import { type ApiError, handledError } from "../../lib/api-error";
import {
    type ComparedVersion,
    MAX_DESIGN_VERSIONS,
    type DesignManifest,
    type DesignSource,
    filesOf,
    filesOfSource,
    type DesignVersion,
    type DesignVersionOut
} from "./contract";
import { designs, designVersions } from "./schema";

/** Null before a robot's first, read as it's written. */
export function newestNumber(designId: string): SQL<number | null> {
    return sql`(select max(${designVersions.number}) from ${designVersions} where ${designVersions.designId} = ${designId})`;
}

export type VersionRow = typeof designVersions.$inferSelect;

/** The newest first. */
export async function listVersions(
    db: Db,
    designId: string
): Promise<DesignVersion[]> {
    const { number, name, note, createdAt } = designVersions;
    const rows = await db
        .select({ number, name, note, createdAt })
        .from(designVersions)
        .where(eq(designVersions.designId, designId))
        .orderBy(desc(number));
    return rows.map(toVersion);
}

function toVersion({
    number,
    name,
    note,
    createdAt
}: Pick<VersionRow, "number" | "name" | "note" | "createdAt">): DesignVersion {
    return {
        number,
        name: name ?? undefined,
        at: createdAt.toISOString(),
        note: note ?? undefined
    };
}

export function toVersionOut(version: VersionRow): DesignVersionOut {
    return {
        ...toVersion(version),
        manifest: version.manifest,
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
    designId: string,
    number?: number
): Promise<VersionRow | undefined> {
    return db
        .select()
        .from(designVersions)
        .where(
            and(
                eq(designVersions.designId, designId),
                number === undefined
                    ? undefined
                    : eq(designVersions.number, number)
            )
        )
        .orderBy(desc(designVersions.number))
        .limit(1)
        .get();
}

export async function getVersion(
    db: Db,
    designId: string,
    number?: number
): Promise<VersionRow> {
    const version = await findVersion(db, designId, number);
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
    designId: string,
    base: number | undefined
): Promise<void> {
    if (base === undefined) return;
    const newer = await newerThan(db, designId, base);
    if (newer !== undefined) throw staleError(newer);
}

/** The newest version's number, if it's made from other files than an earlier one. */
export async function newerThan(
    db: Db,
    designId: string,
    base: number
): Promise<number | undefined> {
    return newerThanBase(db, await findVersion(db, designId), base);
}

async function newerThanBase(
    db: Db,
    newest: VersionRow | undefined,
    base: number
): Promise<number | undefined> {
    // One without its files can't be pulled, so there's nothing in it to lose
    if (!newest?.source || newest.number === base) return undefined;
    const made = await findVersion(db, newest.designId, base);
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

/** Every file a version needs, once each. */
export function versionFiles(
    manifest: DesignManifest,
    source: DesignSource | null
): string[] {
    return [
        ...new Set([
            ...filesOf(manifest),
            ...(source ? filesOfSource(source) : [])
        ])
    ];
}

interface NewVersion {
    manifest: DesignManifest;
    source: DesignSource | null;
    files: string[];
    name: string | undefined;
    note?: string;
    userId: string;
    /** The version it was made from, if that has to be the newest still. */
    base?: number;
}

/** Makes the robot's newest version, and answers its number. */
export async function addVersion(
    db: Db,
    designId: string,
    { manifest, source, files, name, note, userId, base }: NewVersion
): Promise<number> {
    const kept = await db
        .select({ value: count() })
        .from(designVersions)
        .where(eq(designVersions.designId, designId))
        .get();
    if ((kept?.value ?? 0) >= MAX_DESIGN_VERSIONS) {
        throw handledError(
            `A robot can have ${MAX_DESIGN_VERSIONS} versions. Delete some first.`,
            HttpStatus.CONFLICT
        );
    }
    const newest = await findVersion(db, designId);
    // Read with the number it takes, so nothing comes between them
    const newer =
        base === undefined ? undefined : await newerThanBase(db, newest, base);
    if (newer !== undefined) throw staleError(newer);
    const number = (newest?.number ?? 0) + 1;
    const createdAt = new Date();
    const [added] = await db.batch([
        // Nothing when someone else just made that number
        db
            .insert(designVersions)
            .values({
                designId,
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
            .returning({ number: designVersions.number }),
        db
            .update(designs)
            .set({
                manifest: newestManifest(designId),
                publishedAt: createdAt
            })
            .where(eq(designs.id, designId))
    ]);
    if (!added.length) throw staleError(number);
    return number;
}

function newestManifest(designId: string): SQL {
    return sql`(select manifest from design_versions where design_id = ${designId} order by number desc limit 1)`;
}

/** Gives a version the reports it was saved without. */
export async function addReports(
    db: Db,
    { designId, number, manifest, source }: VersionRow,
    reports: Readonly<Record<string, string>>
): Promise<void> {
    const { checking, ...rest } = manifest;
    const left = checking?.files.filter(
        (file) => !Object.hasOwn(reports, file)
    );
    const checked: DesignManifest = {
        ...rest,
        documents: manifest.documents.map((each) => ({
            ...each,
            report: reports[each.file] ?? each.report
        })),
        ...(checking &&
            left?.length && { checking: { ...checking, files: left } })
    };
    await db.batch([
        db
            .update(designVersions)
            .set({ manifest: checked, files: versionFiles(checked, source) })
            .where(
                and(
                    eq(designVersions.designId, designId),
                    eq(designVersions.number, number)
                )
            ),
        db
            .update(designs)
            .set({ manifest: newestManifest(designId) })
            .where(eq(designs.id, designId))
    ]);
}

export async function nameVersion(
    db: Db,
    { designId, number }: VersionRow,
    name: string
): Promise<void> {
    await db
        .update(designVersions)
        .set({ name })
        .where(
            and(
                eq(designVersions.designId, designId),
                eq(designVersions.number, number)
            )
        );
}

export async function deleteVersion(
    db: Db,
    { designId, number }: VersionRow
): Promise<void> {
    const newest = await getVersion(db, designId);
    if (newest.number === number) {
        throw handledError(
            "The newest version can't be deleted.",
            HttpStatus.CONFLICT
        );
    }
    await db
        .delete(designVersions)
        .where(
            and(
                eq(designVersions.designId, designId),
                eq(designVersions.number, number)
            )
        );
}

/** The versions of a robot and of its proposals, which share its files. */
function sharingFiles(designId: string): SQL {
    return sql`(design_id = ${designId} or design_id in (select id from ${designs} where proposal_for = ${designId}))`;
}

/** Every file any version of a robot or its proposals needs, by hash. */
export async function usedFiles(
    db: Db,
    designId: string
): Promise<Set<string>> {
    const rows = await db.all<{ hash: string }>(
        sql`select distinct value as hash from ${designVersions}, json_each(files) where ${sharingFiles(designId)}`
    );
    return new Set(rows.map(({ hash }) => hash));
}

export async function isUsed(
    db: Db,
    designId: string,
    hash: string
): Promise<boolean> {
    const row = await db.get(
        sql`select 1 from ${designVersions}, json_each(files) where ${sharingFiles(designId)} and value = ${hash} limit 1`
    );
    return row !== undefined;
}
