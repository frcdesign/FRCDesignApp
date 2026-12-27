/** Robots hosted for teams, at `/studio`; see docs/architecture/studio.md. */
import { eq } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import z from "zod";
import { getDb } from "../../db/client";
import {
    forbiddenError,
    handledError,
    internalError
} from "../../lib/api-error";
import { runInBackground } from "../../lib/background";
import { CachePolicy, immutableCacheControl } from "../../lib/cache";
import { type AppContext, getApp } from "../../lib/context";
import { validate } from "../../lib/validate";
import { trackStudio } from "../analytics/tracking";
import { EventType } from "../analytics/usage";
import { getRequiredParam } from "../teams/guards";
import { getRole } from "../teams/store";
import {
    type CreateStudioIn,
    MAX_STUDIO_NAME_LENGTH,
    MAX_TEAM_STUDIOS,
    type StudioExample,
    type StudioOut,
    type StudioSettingsIn,
    type StudiosOut,
    type UploadKeyOut
} from "./contract";
import {
    getExample,
    getExamples,
    openExampleFile,
    toExampleOut,
    toExampleSummary
} from "./examples";
import { deleteAllFiles, filesOf, studioFileKey } from "./files";
import {
    requireManagedStudio,
    requireStudio,
    requireViewerMiddleware,
    studioRoute
} from "./guards";
import { studios } from "./schema";
import {
    countTeamStudios,
    hashKey,
    listStudios,
    randomToken,
    type StudioRow,
    toStudioOut
} from "./store";

export const studioRoutes = getApp();

const nameType = z.string().trim().min(1).max(MAX_STUDIO_NAME_LENGTH);

studioRoutes.get("/studios", requireViewerMiddleware, async (c) =>
    c.json({
        ...(await listStudios(getDb(c.env.DB), await c.var.getUserId())),
        examples: (await getExamples(c)).map(toExampleSummary)
    } satisfies StudiosOut)
);

const createType: z.ZodType<CreateStudioIn> = z.object({
    teamId: z.string(),
    name: nameType
});

studioRoutes.post(
    "/studios",
    requireViewerMiddleware,
    validate("json", createType),
    async (c) => {
        const { teamId, name } = c.req.valid("json");
        const db = getDb(c.env.DB);
        const userId = await c.var.getUserId();
        if ((await getRole(db, teamId, userId)) === undefined) {
            throw forbiddenError("You must be on the team to add its robot.");
        }
        if ((await countTeamStudios(db, teamId)) >= MAX_TEAM_STUDIOS) {
            throw handledError(
                `A team can have ${MAX_TEAM_STUDIOS} robots. Delete one first.`,
                HttpStatus.CONFLICT
            );
        }
        const id = crypto.randomUUID();
        const uploadKey = randomToken();
        await db.insert(studios).values({
            id,
            teamId,
            name,
            createdBy: userId,
            createdAt: new Date(),
            uploadKeyHash: await hashKey(uploadKey),
            uploadKeyBy: userId
        });
        return c.json({ id, uploadKey } satisfies UploadKeyOut);
    }
);

studioRoutes.get(studioRoute(), requireViewerMiddleware, async (c) => {
    const example = await namedExample(c);
    if (example) {
        await trackStudio(
            c,
            EventType.STUDIO_OPEN,
            await c.var.getUserId(),
            undefined
        );
        return c.json(toExampleOut(example));
    }
    const { studio, canManage } = await requireStudio(c);
    if (studio.manifest) {
        await trackStudio(
            c,
            EventType.STUDIO_OPEN,
            await c.var.getUserId(),
            studio.teamId
        );
    }
    return c.json(await toStudioOut(getDb(c.env.DB), studio, canManage));
});

function namedExample(c: AppContext): Promise<StudioExample | undefined> {
    return getExample(c, getRequiredParam(c, "studioId"));
}

const settingsType: z.ZodType<StudioSettingsIn> = z.object({
    name: nameType.optional(),
    isPublic: z.boolean().optional(),
    link: z.enum(["new", "none"]).optional()
});

studioRoutes.post(
    `${studioRoute()}/settings`,
    requireViewerMiddleware,
    validate("json", settingsType),
    async (c) => {
        const studio = await requireManagedStudio(c);
        const { name, isPublic, link } = c.req.valid("json");
        const changed: StudioRow = {
            ...studio,
            name: name ?? studio.name,
            isPublic: isPublic ?? studio.isPublic,
            linkToken: nextToken(studio.linkToken, link)
        };
        const db = getDb(c.env.DB);
        await db
            .update(studios)
            .set({
                name: changed.name,
                isPublic: changed.isPublic,
                linkToken: changed.linkToken
            })
            .where(eq(studios.id, studio.id));
        return c.json(
            (await toStudioOut(db, changed, true)) satisfies StudioOut
        );
    }
);

function nextToken(
    current: string | null,
    link: StudioSettingsIn["link"]
): string | null {
    switch (link) {
        case "new":
            return randomToken();
        case "none":
            return null;
        case undefined:
            return current;
    }
}

/** Replaces the key the command publishes with. */
studioRoutes.post(
    `${studioRoute()}/upload-key`,
    requireViewerMiddleware,
    async (c) => {
        const { id } = await requireManagedStudio(c);
        const uploadKey = randomToken();
        await getDb(c.env.DB)
            .update(studios)
            .set({
                uploadKeyHash: await hashKey(uploadKey),
                uploadKeyBy: await c.var.getUserId()
            })
            .where(eq(studios.id, id));
        return c.json({ id, uploadKey } satisfies UploadKeyOut);
    }
);

studioRoutes.delete(studioRoute(), requireViewerMiddleware, async (c) => {
    const { id } = await requireManagedStudio(c);
    // Its key goes with the row, so nothing is added while its files are deleted.
    await getDb(c.env.DB).delete(studios).where(eq(studios.id, id));
    await runInBackground(c, "delete a robot's files", () =>
        deleteAllFiles(c.env.BLOB, id)
    );
    return c.body(null, 204);
});

/** GET /api/studios/:studioId/files/:hash — a scene or a report, as it was sent. */
studioRoutes.get(
    `${studioRoute()}/files/:hash`,
    requireViewerMiddleware,
    async (c) => {
        return serveFile(c, {
            "Content-Type": "application/json",
            "Content-Encoding": "gzip"
        });
    }
);

/** GET /api/studios/:studioId/packs/:hash — some of its meshes, still compressed: what's between may mangle an encoded binary. */
studioRoutes.get(
    `${studioRoute()}/packs/:hash`,
    requireViewerMiddleware,
    async (c) => {
        return serveFile(c, {
            "Content-Type": "application/octet-stream"
        });
    }
);

studioRoutes.get(
    `${studioRoute()}/picture/:hash`,
    requireViewerMiddleware,
    async (c) => {
        return serveFile(c, {
            "Content-Type": "image/png"
        });
    }
);

/** Only what's published now, and never read here: the bytes are whoever published it's. */
async function serveFile(
    c: AppContext,
    headers: Record<string, string>
): Promise<Response> {
    const body = await openFile(c, getRequiredParam(c, "hash"));
    if (!body) {
        throw internalError("No such file", HttpStatus.NOT_FOUND);
    }
    return new Response(body, {
        // The bytes are already compressed
        encodeBody: "manual",
        headers: {
            ...headers,
            "Cache-Control": immutableCacheControl(CachePolicy.PRIVATE_CACHE),
            "X-Content-Type-Options": "nosniff"
        }
    });
}

async function openFile(
    c: AppContext,
    hash: string
): Promise<ReadableStream | undefined> {
    const example = await namedExample(c);
    if (example) return openExampleFile(c, example, hash);
    const { studio } = await requireStudio(c);
    if (!filesOf(studio.manifest).has(hash)) return undefined;
    return (await c.env.BLOB.get(studioFileKey(studio.id, hash)))?.body;
}
