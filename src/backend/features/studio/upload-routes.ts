/**
 * What `parts assembly publish` calls, with a robot's upload key, which names
 * the robot and grants nothing else. The files are never opened here.
 */
import { eq } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import z from "zod";
import { getDb } from "../../db/client";
import { handledError } from "../../lib/api-error";
import { runInBackground } from "../../lib/background";
import { type AppContext, getApp } from "../../lib/context";
import { validate } from "../../lib/validate";
import { trackStudio } from "../analytics/tracking";
import { EventType } from "../analytics/usage";
import { getRequiredParam } from "../teams/guards";
import {
    FILE_HASH,
    MAX_FILE_BYTES,
    MAX_STUDIO_BYTES,
    MAX_STUDIO_DOCUMENTS,
    MAX_STUDIO_PACKS,
    type MissingFilesOut,
    type PublishOut,
    type StudioManifest
} from "./contract";
import {
    deleteStaleFiles,
    filesOf,
    listFiles,
    sizeOf,
    studioFileKey
} from "./files";
import { studios } from "./schema";
import { hashKey, type StudioRow } from "./store";

export const studioUploadRoutes = getApp();

/** Room for a published robot and the one replacing it. */
const MAX_STORED_BYTES = 2 * MAX_STUDIO_BYTES;

const hashType = z.string().regex(FILE_HASH);

/** Two to each document, the packs, and one picture. */
const missingType = z.object({
    files: z
        .array(hashType)
        .max(2 * MAX_STUDIO_DOCUMENTS + MAX_STUDIO_PACKS + 1)
});

studioUploadRoutes.post(
    "/studio-upload/missing",
    validate("json", missingType),
    async (c) => {
        const studio = await requireUploadKey(c);
        const stored = await deleteStaleFiles(
            c.env.BLOB,
            studio.id,
            studio.manifest
        );
        const { files } = c.req.valid("json");
        const missing = files.filter((hash) => !stored.has(hash));
        return c.json({ missing } satisfies MissingFilesOut);
    }
);

studioUploadRoutes.put("/studio-upload/files/:hash", async (c) => {
    const studio = await requireUploadKey(c);
    const hash = getRequiredParam(c, "hash");
    const size = Number(c.req.header("Content-Length"));
    if (!FILE_HASH.test(hash) || !c.req.raw.body || !(size > 0)) {
        throw handledError("That isn't a file.", HttpStatus.BAD_REQUEST);
    }
    const stored = await listFiles(c.env.BLOB, studio.id);
    if (
        size > MAX_FILE_BYTES ||
        sizeOf(stored.values()) + size > MAX_STORED_BYTES
    ) {
        throw tooLarge();
    }
    await c.env.BLOB.put(studioFileKey(studio.id, hash), c.req.raw.body, {
        // R2 refuses bytes that aren't what they're named for
        sha256: hash
    });
    return c.body(null, 204);
});

const manifestType: z.ZodType<StudioManifest> = z.object({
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
        .max(MAX_STUDIO_DOCUMENTS),
    packs: z.array(hashType).max(MAX_STUDIO_PACKS).optional(),
    picture: hashType,
    parts: z.int().nonnegative(),
    massGrams: z.number().nonnegative(),
    isMassPartial: z.boolean(),
    units: z.enum(["in", "mm"])
});

studioUploadRoutes.post(
    "/studio-upload/publish",
    validate("json", manifestType),
    async (c) => {
        const studio = await requireUploadKey(c);
        const manifest = c.req.valid("json");
        const stored = await listFiles(c.env.BLOB, studio.id);
        const files = [...filesOf(manifest)].map((hash) => stored.get(hash));
        if (files.includes(undefined)) {
            throw handledError(
                "Some files weren't uploaded. Publish it again.",
                HttpStatus.CONFLICT
            );
        }
        if (
            sizeOf(files.filter((each) => each !== undefined)) >
            MAX_STUDIO_BYTES
        ) {
            throw tooLarge();
        }
        await getDb(c.env.DB)
            .update(studios)
            .set({ manifest, publishedAt: new Date() })
            .where(eq(studios.id, studio.id));
        await runInBackground(c, "delete a robot's old files", async () => {
            await deleteStaleFiles(c.env.BLOB, studio.id, manifest);
        });
        await trackStudio(
            c,
            EventType.STUDIO_PUBLISH,
            studio.uploadKeyBy,
            studio.teamId
        );
        return c.json({
            url: `${c.env.APP_URL}/studio/${studio.id}`
        } satisfies PublishOut);
    }
);

function tooLarge() {
    return handledError(
        `The robot is too large: its files can be ${MAX_STUDIO_BYTES / 1e6} MB, compressed.`,
        HttpStatus.PAYLOAD_TOO_LARGE
    );
}

async function requireUploadKey(c: AppContext): Promise<StudioRow> {
    const [, key] =
        /^Bearer (\S+)$/.exec(c.req.header("Authorization") ?? "") ?? [];
    const studio =
        key &&
        (await getDb(c.env.DB)
            .select()
            .from(studios)
            .where(eq(studios.uploadKeyHash, await hashKey(key)))
            .get());
    if (!studio) {
        throw handledError(
            "That upload key doesn't work. Its robot's Share menu makes a new one.",
            HttpStatus.UNAUTHORIZED
        );
    }
    return studio;
}
