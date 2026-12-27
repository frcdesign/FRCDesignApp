/** Robots hosted for teams, at `/studio`; see docs/architecture/studio.md. */
import { eq } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import z from "zod";
import { type Db, getDb } from "../../db/client";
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
import { isOwner, requireOwner } from "../auth/guards";
import { getRequiredParam } from "../teams/guards";
import { getRole } from "../teams/store";
import {
    type CreateStudioIn,
    MAX_STUDIO_NAME_LENGTH,
    MAX_TEAM_STUDIOS,
    type StudioOut,
    type StudioSettingsIn,
    type UploadKeyOut
} from "./contract";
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
    c.json(
        await listStudios(getDb(c.env.DB), {
            userId: await c.var.getUserId(),
            isOwner: await isOwner(c)
        })
    )
);

const createType: z.ZodType<CreateStudioIn> = z.object({
    teamId: z.string().optional(),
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
        if (teamId === undefined) await requireOwner(c);
        else await requireRoomOnTeam(db, teamId, userId);
        const id = crypto.randomUUID();
        const uploadKey = randomToken();
        await db.insert(studios).values({
            id,
            teamId,
            name,
            createdBy: userId,
            createdAt: new Date(),
            isPublic: teamId === undefined,
            uploadKeyHash: await hashKey(uploadKey),
            uploadKeyBy: userId
        });
        return c.json({ id, uploadKey } satisfies UploadKeyOut);
    }
);

async function requireRoomOnTeam(
    db: Db,
    teamId: string,
    userId: string
): Promise<void> {
    if ((await getRole(db, teamId, userId)) === undefined) {
        throw forbiddenError("You must be on the team to add its robot.");
    }
    if ((await countTeamStudios(db, teamId)) >= MAX_TEAM_STUDIOS) {
        throw handledError(
            `A team can have ${MAX_TEAM_STUDIOS} robots. Delete one first.`,
            HttpStatus.CONFLICT
        );
    }
}

studioRoutes.get(studioRoute(), requireViewerMiddleware, async (c) => {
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
        const { studio } = await requireStudio(c);
        return serveFile(c, studio, getRequiredParam(c, "hash"), {
            "Content-Type": "application/json",
            "Content-Encoding": "gzip"
        });
    }
);

studioRoutes.get(
    `${studioRoute()}/picture/:hash`,
    requireViewerMiddleware,
    async (c) => {
        const { studio } = await requireStudio(c);
        return serveFile(c, studio, getRequiredParam(c, "hash"), {
            "Content-Type": "image/png"
        });
    }
);

/** Only what's published now, and never read here: the bytes are whoever published it's. */
async function serveFile(
    c: AppContext,
    studio: StudioRow,
    hash: string,
    headers: Record<string, string>
): Promise<Response> {
    const object = filesOf(studio.manifest).has(hash)
        ? await c.env.BLOB.get(studioFileKey(studio.id, hash))
        : null;
    if (!object) {
        throw internalError("No such file", HttpStatus.NOT_FOUND);
    }
    return new Response(object.body, {
        // The bytes are already compressed
        encodeBody: "manual",
        headers: {
            ...headers,
            "Cache-Control": immutableCacheControl(CachePolicy.PRIVATE_CACHE),
            "X-Content-Type-Options": "nosniff"
        }
    });
}
