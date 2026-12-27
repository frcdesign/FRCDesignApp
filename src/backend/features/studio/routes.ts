/** Robots hosted for teams, at `/studio`; see docs/architecture/studio.md. */
import { eq } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import z from "zod";
import { getDb } from "../../db/client";
import { forbiddenError, handledError } from "../../lib/api-error";
import { runInBackground } from "../../lib/background";
import { getApp } from "../../lib/context";
import { sha256Hex } from "../../lib/sha256";
import { validate } from "../../lib/validate";
import { trackStudio } from "../analytics/tracking";
import { EventType } from "../analytics/usage";
import { getRole } from "../teams/store";
import {
    type CreateStudioIn,
    MAX_STUDIO_NAME_LENGTH,
    MAX_TEAM_STUDIOS,
    type StudioOut,
    type StudioSettingsIn,
    type StudiosOut,
    type UploadKeyOut
} from "./contract";
import { deletePictures } from "./comments";
import {
    getExamples,
    namedExample,
    toExampleOut,
    toExampleSummary
} from "./examples";
import { deleteAllFiles } from "./files";
import {
    requireManagedStudio,
    requireStudio,
    requireViewerMiddleware,
    studioRoute
} from "./guards";
import { studioComments, studios } from "./schema";
import { serveFile, serveJson } from "./serve-file";
import {
    countTeamStudios,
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
            uploadKeyHash: await sha256Hex(uploadKey),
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
        return c.json(await toExampleOut(c, example));
    }
    const { studio, access } = await requireStudio(c);
    if (studio.manifest) {
        await trackStudio(
            c,
            EventType.STUDIO_OPEN,
            await c.var.getUserId(),
            studio.teamId
        );
    }
    return c.json(await toStudioOut(getDb(c.env.DB), studio, access));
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
            (await toStudioOut(db, changed, {
                isMember: true,
                canManage: true
            })) satisfies StudioOut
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
                uploadKeyHash: await sha256Hex(uploadKey),
                uploadKeyBy: await c.var.getUserId()
            })
            .where(eq(studios.id, id));
        return c.json({ id, uploadKey } satisfies UploadKeyOut);
    }
);

studioRoutes.delete(studioRoute(), requireViewerMiddleware, async (c) => {
    const { id } = await requireManagedStudio(c);
    // Its key goes with the row, so nothing is added while its files are deleted.
    const db = getDb(c.env.DB);
    await db.batch([
        db.delete(studioComments).where(eq(studioComments.studioId, id)),
        db.delete(studios).where(eq(studios.id, id))
    ]);
    await runInBackground(c, "delete a robot's files", async () => {
        await deleteAllFiles(c.env.BLOB, id);
        await deletePictures(c.env.BLOB, id);
    });
    return c.body(null, 204);
});

/** GET /api/studios/:studioId/files/:hash — a scene, a report or a file it's designed in, as it was sent. */
studioRoutes.get(
    `${studioRoute()}/files/:hash`,
    requireViewerMiddleware,
    serveJson
);

/** GET /api/studios/:studioId/packs/:hash — some of its meshes, still compressed: what's between may mangle an encoded binary. */
studioRoutes.get(`${studioRoute()}/packs/:hash`, requireViewerMiddleware, (c) =>
    serveFile(c, { "Content-Type": "application/octet-stream" })
);

studioRoutes.get(
    `${studioRoute()}/picture/:hash`,
    requireViewerMiddleware,
    (c) => serveFile(c, { "Content-Type": "image/png" })
);
