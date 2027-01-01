/** A hosted robot's versions. Its row in `designs` always shows the newest. */
import { and, count, desc, eq, gt, type SQL, sql } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import type { Author } from "../../../../skill/src/assembly/comment.ts";
import type { Rename } from "../../../../skill/src/assembly/relink.ts";
import type { Db } from "../../db/client";
import { type ApiError, handledError } from "../../lib/api-error";
import {
    type ComparedVersion,
    MAX_DESIGN_VERSIONS,
    MAX_VERSION_NOTE_LENGTH,
    type DesignManifest,
    type DesignSource,
    type DesignVersion,
    type DesignVersionOut
} from "./contract";
import { designCommenters, designs, designVersions } from "./schema";

/** Null before a robot's first, read as it's written. */
export function newestNumber(designId: string): SQL<number | null> {
    return sql`(select max(${designVersions.number}) from ${designVersions} where ${designVersions.designId} = ${designId})`;
}

export type VersionRow = typeof designVersions.$inferSelect;

/** The newest first. Whose each is goes only to people, not to their agents. */
export async function listVersions(
    db: Db,
    designId: string,
    reader: Author
): Promise<DesignVersion[]> {
    const { number, name, note, createdAt, by, comments } = designVersions;
    const rows = await db
        .select({
            version: { number, name, note, createdAt, by, comments },
            author: designCommenters.name
        })
        .from(designVersions)
        .leftJoin(
            designCommenters,
            eq(designCommenters.userId, designVersions.createdBy)
        )
        .where(eq(designVersions.designId, designId))
        .orderBy(desc(number));
    return rows.map(({ version, author }) => ({
        ...toVersion(version),
        author: reader === "team" ? (author ?? undefined) : undefined
    }));
}

function toVersion({
    number,
    name,
    note,
    createdAt,
    by,
    comments
}: Pick<
    VersionRow,
    "number" | "name" | "note" | "createdAt" | "by" | "comments"
>): DesignVersion {
    return {
        number,
        name: name ?? undefined,
        at: createdAt.toISOString(),
        note: note ?? undefined,
        by: by ?? undefined,
        comments: comments ?? undefined
    };
}

export function toVersionOut(version: VersionRow): DesignVersionOut {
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
    const newest = await findVersion(db, designId);
    // One without its files can't be pulled, so there's nothing in it to lose
    if (!newest?.source || newest.number === base) return undefined;
    const made = await findVersion(db, designId, base);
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
    manifest: DesignManifest;
    source: DesignSource | null;
    files: string[];
    name: string | undefined;
    note?: string;
    userId: string;
    by?: Author;
    comments?: string[];
    renames?: Rename[];
}

/** What was renamed after a version, in order. */
export async function renamesSince(
    db: Db,
    designId: string,
    number: number
): Promise<Rename[]> {
    const rows = await db
        .select({ renames: designVersions.renames })
        .from(designVersions)
        .where(
            and(
                eq(designVersions.designId, designId),
                gt(designVersions.number, number)
            )
        )
        .orderBy(designVersions.number);
    return rows.flatMap(({ renames }) => renames ?? []);
}

/** What was said of each version after one, in order. */
export async function notesSince(
    db: Db,
    designId: string,
    number: number
): Promise<string | undefined> {
    const rows = await db
        .select({ note: designVersions.note })
        .from(designVersions)
        .where(
            and(
                eq(designVersions.designId, designId),
                gt(designVersions.number, number)
            )
        )
        .orderBy(designVersions.number);
    const notes = rows.flatMap(({ note }) => note ?? []).join("\n");
    return notes.slice(0, MAX_VERSION_NOTE_LENGTH) || undefined;
}

/** Makes the robot's newest version, and answers its number. With `after`, it's refused unless that's the newest. */
export async function addVersion(
    db: Db,
    designId: string,
    { userId, ...version }: NewVersion,
    after?: number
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
    const number = (newest?.number ?? 0) + 1;
    if (after !== undefined && number !== after + 1) {
        throw staleError(number - 1);
    }
    const createdAt = new Date();
    const [added] = await db.batch([
        // Nothing when someone else just made that number
        db
            .insert(designVersions)
            .values({
                designId,
                number,
                createdBy: userId,
                createdAt,
                ...version
            })
            .onConflictDoNothing()
            .returning({ number: designVersions.number }),
        db
            .update(designs)
            .set({
                manifest: sql`(select manifest from design_versions where design_id = ${designId} order by number desc limit 1)`,
                publishedAt: createdAt
            })
            .where(eq(designs.id, designId))
    ]);
    if (!added.length) throw staleError(number);
    return number;
}

/** Keeps what's found to have been renamed with the newest version, so that restoring an earlier one takes it back. */
export async function noteRenames(
    db: Db,
    designId: string,
    renames: Rename[]
): Promise<void> {
    const newest = await findVersion(db, designId);
    if (!newest) return;
    await db
        .update(designVersions)
        .set({ renames: [...(newest.renames ?? []), ...renames] })
        .where(
            and(
                eq(designVersions.designId, designId),
                eq(designVersions.number, newest.number)
            )
        );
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
