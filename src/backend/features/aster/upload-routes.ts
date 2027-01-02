/**
 * What `parts assembly publish` calls, with a robot's upload key, which names
 * the robot and grants nothing else, or as an agent, naming a robot whoever
 * connected it manages. A tab an agent asked to publish calls it too, as the
 * person signed in there. The files are never opened here.
 */
import { eq } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import z from "zod";
import type { Author } from "../../../../skill/src/assembly/comment.ts";
import { getDb } from "../../db/client";
import { forbiddenError, handledError } from "../../lib/api-error";
import { type AppContext, getApp } from "../../lib/context";
import { sha256Hex } from "../../lib/sha256";
import { validate } from "../../lib/validate";
import { agentSignInError, bearerOf, findAgent } from "../agents/guards";
import { requireIdentified } from "../auth/guards";
import { trackAster } from "../analytics/tracking";
import { EventType } from "../analytics/usage";
import { pushDesignChanged } from "../push/notify";
import { getRequiredParam } from "../teams/guards";
import { renameType } from "./comment-routes";
import { getComment, relinkComments } from "./comments";
import {
    FILE_HASH,
    isSourcePath,
    MAX_FILE_BYTES,
    MAX_SOURCE_FILES,
    MAX_STORED_BYTES,
    MAX_DESIGN_BYTES,
    MAX_DESIGN_DOCUMENTS,
    MAX_DESIGN_PACKS,
    MAX_VERSION_COMMENTS,
    MAX_VERSION_NOTE_LENGTH,
    type MissingFilesIn,
    type MissingFilesOut,
    type PublishIn,
    type PublishOut,
    type DesignSource
} from "./contract";
import {
    deleteStaleFiles,
    filesId,
    filesOf,
    listFiles,
    sizeOf,
    designFileKey
} from "./files";
import { noDesignError, notManagedError } from "./guards";
import { findJob } from "./jobs";
import { JOB_PARAM } from "./jobs-contract";
import {
    requireUndecided,
    requireUnprotected,
    requireUpdatable,
    updateProposal
} from "./proposals";
import { designs } from "./schema";
import { getDesign, getDesignAccess, type DesignRow } from "./store";
import { versionName } from "./version-routes";
import { addVersion, requireNewest } from "./versions";

export const asterUploadRoutes = getApp();

const hashType = z.string().regex(FILE_HASH);

const base = z.int().nonnegative().optional();

/** Two to each document, the packs, the files it's designed in, and one picture. */
const missingType: z.ZodType<MissingFilesIn> = z.object({
    files: z
        .array(hashType)
        .max(
            2 * MAX_DESIGN_DOCUMENTS + MAX_DESIGN_PACKS + MAX_SOURCE_FILES + 1
        ),
    base
});

asterUploadRoutes.post(
    "/aster-upload/missing",
    validate("json", missingType),
    async (c) => {
        const { design } = await requirePublisher(c);
        const { files, base } = c.req.valid("json");
        const db = getDb(c.env.DB);
        await requireUndecided(db, design);
        await requireUnprotected(db, design);
        await requireNewest(db, design.id, base);
        const stored = await deleteStaleFiles(db, c.env.BLOB, filesId(design));
        const missing = files.filter((hash) => !stored.has(hash));
        return c.json({ missing } satisfies MissingFilesOut);
    }
);

asterUploadRoutes.put("/aster-upload/files/:hash", async (c) => {
    const { design } = await requirePublisher(c);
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
    return c.body(null, 204);
});

const sourceType: z.ZodType<DesignSource> = z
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
        .max(MAX_DESIGN_DOCUMENTS),
    packs: z.array(hashType).max(MAX_DESIGN_PACKS).optional(),
    picture: hashType,
    parts: z.int().nonnegative(),
    mockups: z.int().nonnegative().optional(),
    massGrams: z.number().nonnegative(),
    isMassPartial: z.boolean(),
    units: z.enum(["in", "mm"]),
    isImported: z.boolean().optional(),
    source: sourceType,
    name: versionName.optional(),
    note: z.string().trim().min(1).max(MAX_VERSION_NOTE_LENGTH).optional(),
    base,
    onto: z.int().positive().optional(),
    about: z.string().trim().min(1).max(MAX_VERSION_NOTE_LENGTH).optional(),
    comments: z
        .array(z.string().max(100))
        .min(1)
        .max(MAX_VERSION_COMMENTS)
        .optional(),
    renames: z
        .array(renameType.extend({ isSameShape: z.boolean().optional() }))
        .max(MAX_DESIGN_DOCUMENTS)
        .optional()
});

asterUploadRoutes.post(
    "/aster-upload/publish",
    validate("json", publishType),
    async (c) => {
        const { design, userId, by } = await requirePublisher(c);
        const { source, name, note, base, onto, about, ...rest } =
            c.req.valid("json");
        const { comments, renames, ...manifest } = rest;
        const db = getDb(c.env.DB);
        for (const id of comments ?? []) await getComment(db, design, id);
        await requireUndecided(db, design);
        await requireUnprotected(db, design);
        await requireUpdatable(db, design, { onto, about });
        await requireNewest(db, design.id, base);
        const hashes = [
            ...new Set([...filesOf(manifest), ...Object.values(source.files)])
        ];
        const stored = await listFiles(c.env.BLOB, filesId(design));
        const files = hashes.map((hash) => stored.get(hash));
        if (files.includes(undefined)) {
            throw handledError(
                "Some files weren't uploaded. Publish it again.",
                HttpStatus.CONFLICT
            );
        }
        if (
            sizeOf(files.filter((each) => each !== undefined)) >
            MAX_DESIGN_BYTES
        ) {
            throw tooLarge();
        }
        const version = await addVersion(db, design.id, {
            manifest,
            source,
            files: hashes,
            name,
            note,
            userId,
            by,
            comments,
            renames
        });
        await relinkComments(db, design.id, renames ?? []);
        await updateProposal(db, design, { onto, about });
        await pushDesignChanged(c.env, design.id);
        await trackAster(
            c,
            manifest.isImported && version === 1
                ? EventType.ASTER_IMPORT
                : EventType.ASTER_PUBLISH,
            userId,
            design.teamId
        );
        return c.json({
            url: `${c.env.APP_URL}/aster/${design.id}`,
            version
        } satisfies PublishOut);
    }
);

function tooLarge() {
    return handledError(
        `The robot is too large: its files can be ${MAX_DESIGN_BYTES / 1e6} MB, compressed.`,
        HttpStatus.PAYLOAD_TOO_LARGE
    );
}

interface Publisher {
    design: DesignRow;
    /** Whom it's counted for. */
    userId: string;
    /** Absent for an upload key, which anyone's CI can hold. */
    by?: Author;
}

async function requirePublisher(c: AppContext): Promise<Publisher> {
    const job = c.req.query(JOB_PARAM);
    if (job !== undefined) return requireJobPublisher(c, job);
    const key = bearerOf(c);
    const robot = c.req.query("robot");
    if (robot !== undefined) {
        return key
            ? requireAgentPublisher(c, key, robot)
            : requirePersonPublisher(c, robot);
    }
    const design =
        key &&
        (await getDb(c.env.DB)
            .select()
            .from(designs)
            .where(eq(designs.uploadKeyHash, await sha256Hex(key)))
            .get());
    if (!design) {
        throw handledError(
            "That upload key doesn't work. Its robot's Share menu makes a new one.",
            HttpStatus.UNAUTHORIZED
        );
    }
    return { design, userId: design.uploadKeyBy };
}

async function requireAgentPublisher(
    c: AppContext,
    key: string,
    robot: string
): Promise<Publisher> {
    const agent = await findAgent(getDb(c.env.DB), key);
    if (!agent) throw agentSignInError();
    return requireManager(c, agent.userId, robot);
}

/** Someone signed in, who saves a change they made in the viewer. */
async function requirePersonPublisher(
    c: AppContext,
    robot: string
): Promise<Publisher> {
    await requireIdentified(c);
    const publisher = await requireManager(c, await c.var.getUserId(), robot);
    return { ...publisher, by: "team" };
}

/** A tab, signed in as whoever's agent asked for a publish, while it works on that. */
async function requireJobPublisher(
    c: AppContext,
    id: string
): Promise<Publisher> {
    await requireIdentified(c);
    const userId = await c.var.getUserId();
    const publisher = await requireManager(
        c,
        userId,
        c.req.query("robot") ?? ""
    );
    const job = await findJob(getDb(c.env.DB), publisher.design.id, userId, id);
    if (job.request.kind !== "publish" || job.answer !== null) {
        throw forbiddenError("That job doesn't publish anything.");
    }
    return publisher;
}

async function requireManager(
    c: AppContext,
    userId: string,
    robot: string
): Promise<Publisher> {
    const db = getDb(c.env.DB);
    const design = await getDesign(db, robot);
    const access =
        design && (await getDesignAccess(db, design, userId, undefined));
    if (!design || !access?.canView) throw noDesignError();
    if (!access.canManage) throw notManagedError();
    return { design, userId, by: "ai" };
}
