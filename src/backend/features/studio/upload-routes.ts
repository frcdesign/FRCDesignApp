/**
 * What `parts assembly publish` calls, with a robot's upload key, which names
 * the robot and grants nothing else, or as an agent, naming a robot whoever
 * connected it manages. The files are never opened here.
 */
import { eq } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import z from "zod";
import { getDb } from "../../db/client";
import { handledError } from "../../lib/api-error";
import { type AppContext, getApp } from "../../lib/context";
import { sha256Hex } from "../../lib/sha256";
import { validate } from "../../lib/validate";
import { agentSignInError, agentUserId, bearerOf } from "../agents/guards";
import { trackStudio } from "../analytics/tracking";
import { EventType } from "../analytics/usage";
import { getRequiredParam } from "../teams/guards";
import {
    FILE_HASH,
    isSourcePath,
    MAX_FILE_BYTES,
    MAX_SOURCE_FILES,
    MAX_STORED_BYTES,
    MAX_STUDIO_BYTES,
    MAX_STUDIO_DOCUMENTS,
    MAX_STUDIO_PACKS,
    MAX_VERSION_NOTE_LENGTH,
    type MissingFilesIn,
    type MissingFilesOut,
    type PublishIn,
    type PublishOut,
    type StudioSource
} from "./contract";
import {
    deleteStaleFiles,
    filesId,
    filesOf,
    listFiles,
    sizeOf,
    studioFileKey
} from "./files";
import { noStudioError, notManagedError } from "./guards";
import {
    requireUndecided,
    requireUpdatable,
    updateProposal
} from "./proposals";
import { studios } from "./schema";
import { getStudio, getStudioAccess, type StudioRow } from "./store";
import { versionName } from "./version-routes";
import { addVersion, requireNewest } from "./versions";

export const studioUploadRoutes = getApp();

const hashType = z.string().regex(FILE_HASH);

const base = z.int().nonnegative().optional();

/** Two to each document, the packs, the files it's designed in, and one picture. */
const missingType: z.ZodType<MissingFilesIn> = z.object({
    files: z
        .array(hashType)
        .max(
            2 * MAX_STUDIO_DOCUMENTS + MAX_STUDIO_PACKS + MAX_SOURCE_FILES + 1
        ),
    base
});

studioUploadRoutes.post(
    "/studio-upload/missing",
    validate("json", missingType),
    async (c) => {
        const { studio } = await requirePublisher(c);
        const { files, base } = c.req.valid("json");
        const db = getDb(c.env.DB);
        await requireUndecided(db, studio);
        await requireNewest(db, studio.id, base);
        const stored = await deleteStaleFiles(db, c.env.BLOB, filesId(studio));
        const missing = files.filter((hash) => !stored.has(hash));
        return c.json({ missing } satisfies MissingFilesOut);
    }
);

studioUploadRoutes.put("/studio-upload/files/:hash", async (c) => {
    const { studio } = await requirePublisher(c);
    const hash = getRequiredParam(c, "hash");
    const size = Number(c.req.header("Content-Length"));
    if (!FILE_HASH.test(hash) || !c.req.raw.body || !(size > 0)) {
        throw handledError("That isn't a file.", HttpStatus.BAD_REQUEST);
    }
    const stored = await listFiles(c.env.BLOB, filesId(studio));
    if (size > MAX_FILE_BYTES) throw tooLarge();
    if (sizeOf(stored.values()) + size > MAX_STORED_BYTES) {
        throw handledError(
            `The robot's versions can be ${MAX_STORED_BYTES / 1e9} GB. Delete some first.`,
            HttpStatus.PAYLOAD_TOO_LARGE
        );
    }
    const key = studioFileKey(filesId(studio), hash);
    // R2 refuses bytes that aren't what they're named for
    await c.env.BLOB.put(key, c.req.raw.body, { sha256: hash });
    return c.body(null, 204);
});

const sourceType: z.ZodType<StudioSource> = z
    .object({
        top: z.string(),
        files: z.record(z.string().refine(isSourcePath), hashType)
    })
    .refine(
        ({ top, files }) =>
            Object.hasOwn(files, top) &&
            Object.keys(files).length <= MAX_SOURCE_FILES
    );

const publishType: z.ZodType<PublishIn> = z.object({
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
    mockups: z.int().nonnegative().optional(),
    massGrams: z.number().nonnegative(),
    isMassPartial: z.boolean(),
    units: z.enum(["in", "mm"]),
    source: sourceType,
    name: versionName.optional(),
    note: z.string().trim().min(1).max(MAX_VERSION_NOTE_LENGTH).optional(),
    base,
    onto: z.int().positive().optional(),
    about: z.string().trim().min(1).max(MAX_VERSION_NOTE_LENGTH).optional()
});

studioUploadRoutes.post(
    "/studio-upload/publish",
    validate("json", publishType),
    async (c) => {
        const { studio, userId } = await requirePublisher(c);
        const { source, name, note, base, onto, about, ...manifest } =
            c.req.valid("json");
        const db = getDb(c.env.DB);
        await requireUndecided(db, studio);
        await requireUpdatable(db, studio, { onto, about });
        await requireNewest(db, studio.id, base);
        const hashes = [
            ...new Set([...filesOf(manifest), ...Object.values(source.files)])
        ];
        const stored = await listFiles(c.env.BLOB, filesId(studio));
        const files = hashes.map((hash) => stored.get(hash));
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
        const version = await addVersion(db, studio.id, {
            manifest,
            source,
            files: hashes,
            name,
            note,
            userId
        });
        await updateProposal(db, studio, { onto, about });
        await trackStudio(c, EventType.STUDIO_PUBLISH, userId, studio.teamId);
        return c.json({
            url: `${c.env.APP_URL}/studio/${studio.id}`,
            version
        } satisfies PublishOut);
    }
);

function tooLarge() {
    return handledError(
        `The robot is too large: its files can be ${MAX_STUDIO_BYTES / 1e6} MB, compressed.`,
        HttpStatus.PAYLOAD_TOO_LARGE
    );
}

interface Publisher {
    studio: StudioRow;
    /** Whom it's counted for. */
    userId: string;
}

async function requirePublisher(c: AppContext): Promise<Publisher> {
    const key = bearerOf(c);
    const robot = c.req.query("robot");
    if (key && robot !== undefined) return requireAgentPublisher(c, key, robot);
    const studio =
        key &&
        (await getDb(c.env.DB)
            .select()
            .from(studios)
            .where(eq(studios.uploadKeyHash, await sha256Hex(key)))
            .get());
    if (!studio) {
        throw handledError(
            "That upload key doesn't work. Its robot's Share menu makes a new one.",
            HttpStatus.UNAUTHORIZED
        );
    }
    return { studio, userId: studio.uploadKeyBy };
}

async function requireAgentPublisher(
    c: AppContext,
    key: string,
    robot: string
): Promise<Publisher> {
    const db = getDb(c.env.DB);
    const userId = await agentUserId(db, key);
    if (!userId) throw agentSignInError();
    const studio = await getStudio(db, robot);
    const access =
        studio && (await getStudioAccess(db, studio, userId, undefined));
    if (!studio || !access?.canView) throw noStudioError();
    if (!access.canManage) throw notManagedError();
    return { studio, userId };
}
