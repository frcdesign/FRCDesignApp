/** Storing what a robot's next version is made of, for the command and for the robot's own page. The files are never opened here. */
import { HttpStatus } from "http-status-ts";
import z from "zod";
import { getDb } from "../../db/client";
import { handledError } from "../../lib/api-error";
import type { AppContext } from "../../lib/context";
import { pushDesignChanged } from "../push/notify";
import { getRequiredParam } from "../teams/guards";
import {
    FILE_HASH,
    isSourcePath,
    MAX_FILE_BYTES,
    MAX_SOURCE_FILES,
    MAX_STORED_BYTES,
    MAX_DESIGN_BYTES,
    MAX_DESIGN_DOCUMENTS,
    MAX_DESIGN_PACKS,
    MAX_VERSION_NOTE_LENGTH,
    type MissingFilesIn,
    type MissingFilesOut,
    type PublishIn,
    type DesignSource
} from "./contract";
import {
    deleteStaleFiles,
    filesId,
    listFiles,
    sizeOf,
    designFileKey
} from "./files";
import {
    requireUndecided,
    requireUpdatable,
    updateProposal
} from "./proposals";
import type { DesignRow } from "./store";
import { versionName } from "./version-routes";
import { addVersion, requireNewest, versionFiles } from "./versions";

export const hashType = z.string().regex(FILE_HASH);

const base = z.int().nonnegative().optional();

/** Two to each document, the packs of meshes and of built parts, the files it's designed in, and one picture. */
export const missingType: z.ZodType<MissingFilesIn> = z.object({
    files: z
        .array(hashType)
        .max(
            2 * MAX_DESIGN_DOCUMENTS +
                2 * MAX_DESIGN_PACKS +
                MAX_SOURCE_FILES +
                1
        ),
    base
});

export const sourceType: z.ZodType<DesignSource> = z
    .object({
        top: z.string(),
        files: z.record(z.string().refine(isSourcePath), hashType),
        built: z.array(hashType).max(MAX_DESIGN_PACKS).optional()
    })
    .refine(
        ({ top, files }) =>
            Object.hasOwn(files, top) &&
            Object.keys(files).length <= MAX_SOURCE_FILES
    );

export const manifestType = z.object({
    documents: z
        .array(
            z.object({
                file: z.string().min(1).max(300),
                name: z.string().min(1).max(200),
                scene: hashType,
                report: hashType
            })
        )
        .min(1)
        .max(MAX_DESIGN_DOCUMENTS),
    packs: z.array(hashType).max(MAX_DESIGN_PACKS).optional(),
    picture: hashType,
    parts: z.int().nonnegative(),
    mockups: z.int().nonnegative().optional(),
    massGrams: z.number().nonnegative(),
    isMassPartial: z.boolean(),
    units: z.enum(["in", "mm"]),
    checking: z
        .object({
            since: z.iso.datetime(),
            files: z.array(z.string()).max(MAX_DESIGN_DOCUMENTS)
        })
        .optional()
});

export const publishType: z.ZodType<PublishIn> = manifestType.extend({
    source: sourceType,
    name: versionName.optional(),
    note: z.string().trim().min(1).max(MAX_VERSION_NOTE_LENGTH).optional(),
    base,
    onto: z.int().positive().optional(),
    about: z.string().trim().min(1).max(MAX_VERSION_NOTE_LENGTH).optional()
});

/** Which files a robot doesn't have yet. Its stale ones are deleted first. */
export async function missingFiles(
    c: AppContext,
    design: DesignRow,
    { files, base }: MissingFilesIn
): Promise<MissingFilesOut> {
    const db = getDb(c.env.DB);
    await requireUndecided(db, design);
    await requireNewest(db, design.id, base);
    const stored = await deleteStaleFiles(db, c.env.BLOB, filesId(design));
    return { missing: files.filter((hash) => !stored.has(hash)) };
}

/** Stores the request's body under the hash its route names. */
export async function storeFile(
    c: AppContext,
    design: DesignRow
): Promise<void> {
    const hash = getRequiredParam(c, "hash");
    const size = Number(c.req.header("Content-Length"));
    if (!FILE_HASH.test(hash) || !c.req.raw.body || !(size > 0)) {
        throw handledError("That isn't a file.", HttpStatus.BAD_REQUEST);
    }
    const stored = await listFiles(c.env.BLOB, filesId(design));
    if (size > MAX_FILE_BYTES) throw tooLarge();
    if (sizeOf(stored.values()) + size > MAX_STORED_BYTES) {
        throw handledError(
            `The robot's versions can be ${MAX_STORED_BYTES / 1e9} GB. Delete some first.`,
            HttpStatus.PAYLOAD_TOO_LARGE
        );
    }
    const key = designFileKey(filesId(design), hash);
    // R2 refuses bytes that aren't what they're named for
    await c.env.BLOB.put(key, c.req.raw.body, { sha256: hash });
}

export interface Publisher {
    design: DesignRow;
    /** Whom it's counted for. */
    userId: string;
}

/** Makes a robot's next version, shows it to whoever has the robot open, and answers its number. */
export async function publishVersion(
    c: AppContext,
    { design, userId }: Publisher,
    published: PublishIn
): Promise<number> {
    const { source, name, note, base, onto, about, ...manifest } = published;
    const db = getDb(c.env.DB);
    await requireUndecided(db, design);
    await requireUpdatable(db, design, { onto, about });
    await requireNewest(db, design.id, base);
    const files = versionFiles(manifest, source);
    const found = await requireStored(c, design, files);
    if (sizeOf(found) > MAX_DESIGN_BYTES) throw tooLarge();
    const version = await addVersion(db, design.id, {
        manifest,
        source,
        files,
        name,
        note,
        userId,
        base
    });
    await updateProposal(db, design, { onto, about });
    await pushDesignChanged(c.env, design.id);
    return version;
}

/** Answers the files, once they've all been sent. */
export async function requireStored(
    c: AppContext,
    design: DesignRow,
    hashes: readonly string[]
): Promise<R2Object[]> {
    const stored = await listFiles(c.env.BLOB, filesId(design));
    return hashes.map((hash) => {
        const file = stored.get(hash);
        if (file) return file;
        throw handledError(
            "Some files weren't uploaded. Publish it again.",
            HttpStatus.CONFLICT
        );
    });
}

function tooLarge() {
    return handledError(
        `The robot is too large: its files can be ${MAX_DESIGN_BYTES / 1e6} MB, compressed.`,
        HttpStatus.PAYLOAD_TOO_LARGE
    );
}
