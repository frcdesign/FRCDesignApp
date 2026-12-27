/** Robots hosted for teams, at `/studio`; see docs/architecture/studio.md. */
import { eq, sql } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import z from "zod";
import { getDb } from "../../db/client";
import { forbiddenError, handledError } from "../../lib/api-error";
import { runInBackground } from "../../lib/background";
import { getApp } from "../../lib/context";
import { sha256Hex } from "../../lib/sha256";
import { validate } from "../../lib/validate";
import { SIGNED_OUT_USER_ID } from "../analytics/logged-event";
import { trackStudio } from "../analytics/tracking";
import { EventType } from "../analytics/usage";
import { isSignedIn } from "../auth/request-auth";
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
import { deleteAllFiles, deleteStaleFiles, filesId } from "./files";
import {
    requireManagedStudio,
    requireStudio,
    requireViewerMiddleware,
    requireViewerOrExampleMiddleware,
    studioRoute
} from "./guards";
import { requireRobotManager } from "./proposals";
import { studioComments, studios } from "./schema";
import { serveFile, serveJson } from "./serve-file";
import {
    countTeamStudios,
    listStudios,
    randomToken,
    type StudioRow
} from "./store";
import { toStudioOut } from "./studio-out";

export const studioRoutes = getApp();

const nameType = z.string().trim().min(1).max(MAX_STUDIO_NAME_LENGTH);

/** GET /api/studios — only the examples for somebody signed out. */
studioRoutes.get("/studios", async (c) => {
    const examples = (await getExamples(c)).map(toExampleSummary);
    const robots = (await isSignedIn(c))
        ? await listStudios(getDb(c.env.DB), await c.var.getUserId())
        : { mine: [], shared: [] };
    return c.json({ ...robots, examples } satisfies StudiosOut);
});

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

studioRoutes.get(studioRoute(), requireViewerOrExampleMiddleware, async (c) => {
    const example = await namedExample(c);
    if (example) {
        await trackStudio(
            c,
            EventType.STUDIO_OPEN,
            (await isSignedIn(c))
                ? await c.var.getUserId()
                : SIGNED_OUT_USER_ID,
            undefined
        );
        return c.json(await toExampleOut(c, example));
    }
    const { studio, access } = await requireStudio(c);
    const userId = await c.var.getUserId();
    if (studio.manifest) {
        await trackStudio(c, EventType.STUDIO_OPEN, userId, studio.teamId);
    }
    return c.json(await toStudioOut(getDb(c.env.DB), studio, userId, access));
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
        if (isPublic !== undefined || link !== undefined) requireRobot(studio);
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
            (await toStudioOut(db, changed, await c.var.getUserId(), {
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

/** A proposal is its team's alone, and only agents publish to it. */
function requireRobot({ proposalFor }: StudioRow): void {
    if (proposalFor === null) return;
    throw handledError(
        "A proposal can't be shared outside your team.",
        HttpStatus.BAD_REQUEST
    );
}

/** Replaces the key the command publishes with. */
studioRoutes.post(
    `${studioRoute()}/upload-key`,
    requireViewerMiddleware,
    async (c) => {
        const studio = await requireManagedStudio(c);
        requireRobot(studio);
        const { id } = studio;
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
    const studio = await requireManagedStudio(c);
    const { id } = studio;
    const db = getDb(c.env.DB);
    const isProposal = studio.proposalFor !== null;
    if (isProposal) {
        await requireRobotManager(db, studio, await c.var.getUserId());
    }
    const proposals = await db
        .select({ id: studios.id })
        .from(studios)
        .where(eq(studios.proposalFor, id));
    // Its key goes with the row, so nothing is added while its files are deleted.
    await db.batch([
        db
            .delete(studioComments)
            .where(
                sql`${studioComments.studioId} in (select id from ${studios} where id = ${id} or proposal_for = ${id})`
            ),
        db.delete(studios).where(eq(studios.proposalFor, id)),
        db.delete(studios).where(eq(studios.id, id))
    ]);
    await runInBackground(c, "delete a robot's files", async () => {
        // A proposal's are among its robot's, which keeps those it needs
        if (isProposal) {
            await deleteStaleFiles(db, c.env.BLOB, filesId(studio));
        } else {
            await deleteAllFiles(c.env.BLOB, id);
        }
        for (const each of [{ id }, ...proposals]) {
            await deletePictures(c.env.BLOB, each.id);
        }
    });
    return c.body(null, 204);
});

/** GET /api/studios/:studioId/files/:hash — a scene, a report or a file it's designed in, as it was sent. */
studioRoutes.get(
    `${studioRoute()}/files/:hash`,
    requireViewerOrExampleMiddleware,
    serveJson
);

/** GET /api/studios/:studioId/packs/:hash — some of its meshes, still compressed: what's between may mangle an encoded binary. */
studioRoutes.get(
    `${studioRoute()}/packs/:hash`,
    requireViewerOrExampleMiddleware,
    (c) => serveFile(c, { "Content-Type": "application/octet-stream" })
);

studioRoutes.get(
    `${studioRoute()}/picture/:hash`,
    requireViewerOrExampleMiddleware,
    (c) => serveFile(c, { "Content-Type": "image/png" })
);
