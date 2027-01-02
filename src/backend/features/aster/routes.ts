/** Robots hosted for teams, at `/aster`; see docs/architecture/aster.md. */
import { eq, sql } from "drizzle-orm";
import { HttpStatus } from "http-status-ts";
import z from "zod";
import { getDb } from "../../db/client";
import { handledError } from "../../lib/api-error";
import { runInBackground } from "../../lib/background";
import { CachePolicy, setCache } from "../../lib/cache";
import { type AppContext, getApp } from "../../lib/context";
import { sha256Hex } from "../../lib/sha256";
import { validate } from "../../lib/validate";
import { trackAster } from "../analytics/tracking";
import { ASTER_TOOLS, EventType } from "../analytics/usage";
import { requireKnownSignIn } from "../auth/guards";
import { pushDesignChanged } from "../push/notify";
import { isIdentified } from "../auth/request-auth";
import {
    type CreateDesignIn,
    MAX_DESIGN_NAME_LENGTH,
    MAX_TEAM_DESIGNS,
    type DesignOut,
    type DesignSettingsIn,
    type DesignsOut,
    type UploadKeyOut,
    type UsedToolIn
} from "./contract";
import { deletePictures } from "./comments";
import { listExamples, namedExample, toExampleOut } from "./examples";
import { deleteAllFiles, deleteStaleFiles, filesId } from "./files";
import {
    getCountedUserId,
    requireManagedDesign,
    requireOwnTeam,
    requireDesign,
    requireRobot,
    requireViewerMiddleware,
    requireViewerOrExampleMiddleware,
    designRoute
} from "./guards";
import { designRecord } from "./record-routes";
import { saveRecord } from "./records";
import { listWorkspaces, requireDeletable } from "./proposals";
import { readerCache, robotsCache } from "./reader-cache";
import { designComments, designs } from "./schema";
import { serveFile, serveJson } from "./serve-file";
import {
    countTeamDesigns,
    listDesigns,
    randomToken,
    type DesignRow
} from "./store";
import { toDesignOut } from "./design-out";

export const asterRoutes = getApp();

const nameType = z.string().trim().min(1).max(MAX_DESIGN_NAME_LENGTH);

/** GET /api/designs — only the examples for somebody signed out. */
asterRoutes.get("/designs", robotsCache, async (c) => {
    const robotsInApp = await listExamples(c);
    const db = getDb(c.env.DB);
    const { mine, shared } = (await isIdentified(c))
        ? await listDesigns(db, await c.var.getUserId())
        : { mine: [], shared: [] };
    const workspaces = await listWorkspaces(db, mine);
    return c.json({
        mine: mine.flatMap((robot) => [
            robot,
            ...(workspaces.get(robot.id) ?? [])
        ]),
        shared,
        examples: robotsInApp.filter(({ record }) => !record),
        library: robotsInApp.filter(({ record }) => record)
    } satisfies DesignsOut);
});

const createType: z.ZodType<CreateDesignIn> = z.object({
    teamId: z.string().optional(),
    name: nameType,
    record: designRecord.optional()
});

asterRoutes.post(
    "/designs",
    requireViewerMiddleware,
    validate("json", createType),
    async (c) => {
        const { teamId: givenTeamId, name, record } = c.req.valid("json");
        const db = getDb(c.env.DB);
        const userId = await c.var.getUserId();
        const teamId = await requireOwnTeam(
            c,
            givenTeamId,
            "You must be on the team to add its robot."
        );
        if ((await countTeamDesigns(db, teamId)) >= MAX_TEAM_DESIGNS) {
            throw handledError(
                givenTeamId
                    ? `A team can have ${MAX_TEAM_DESIGNS} robots. Delete one first.`
                    : `You can have ${MAX_TEAM_DESIGNS} robots. Delete one first.`,
                HttpStatus.CONFLICT
            );
        }
        const id = crypto.randomUUID();
        const uploadKey = randomToken();
        await db.insert(designs).values({
            id,
            teamId,
            name,
            createdBy: userId,
            createdAt: new Date(),
            uploadKeyHash: await sha256Hex(uploadKey),
            uploadKeyBy: userId
        });
        if (record) await saveRecord(db, id, record);
        return c.json({ id, uploadKey } satisfies UploadKeyOut);
    }
);

asterRoutes.get(
    designRoute(),
    readerCache,
    requireViewerOrExampleMiddleware,
    async (c) => {
        const example = await namedExample(c);
        if (example) {
            // Or an admin's comments would be gone until it's read again
            await requireKnownSignIn(c);
            return c.json(await toExampleOut(c, example));
        }
        const { design, access } = await requireDesign(c);
        const out = c.json(
            await toDesignOut(
                getDb(c.env.DB),
                design,
                await c.var.getUserId(),
                access
            )
        );
        // Nothing tells a visitor's browser once it's private
        return access.isMember ? out : setCache(out, CachePolicy.NO_CACHE);
    }
);

/** The robot of a visit that's counted: its team, and whether it came with the app. Undefined with nothing published. */
async function findVisited(
    c: AppContext
): Promise<{ isExample: boolean; teamId?: string } | undefined> {
    if (await namedExample(c)) return { isExample: true };
    const { design } = await requireDesign(c);
    return design.manifest
        ? { isExample: false, teamId: design.teamId }
        : undefined;
}

/** POST /api/designs/:designId/opened — apart from reading it, which a browser that has kept it does without asking. */
asterRoutes.post(
    `${designRoute()}/opened`,
    requireViewerOrExampleMiddleware,
    async (c) => {
        const visited = await findVisited(c);
        if (visited) {
            await trackAster(
                c,
                visited.isExample
                    ? EventType.ASTER_EXAMPLE_OPEN
                    : EventType.ASTER_OPEN,
                await getCountedUserId(c),
                visited.teamId
            );
        }
        return c.body(null, HttpStatus.NO_CONTENT);
    }
);

const usedType: z.ZodType<UsedToolIn> = z.object({ tool: z.enum(ASTER_TOOLS) });

/** POST /api/designs/:designId/used — once for each of the viewer's tools in a visit. */
asterRoutes.post(
    `${designRoute()}/used`,
    requireViewerOrExampleMiddleware,
    validate("json", usedType),
    async (c) => {
        const visited = await findVisited(c);
        if (visited) {
            await trackAster(
                c,
                EventType.ASTER_TOOL,
                await getCountedUserId(c),
                visited.teamId,
                { tool: c.req.valid("json").tool }
            );
        }
        return c.body(null, HttpStatus.NO_CONTENT);
    }
);

/** POST /api/aster/visited — Aster's front page, signed in or not. */
asterRoutes.post("/aster/visited", async (c) => {
    await trackAster(
        c,
        EventType.ASTER_VISIT,
        await getCountedUserId(c),
        undefined
    );
    return c.body(null, HttpStatus.NO_CONTENT);
});

const settingsType: z.ZodType<DesignSettingsIn> = z.object({
    name: nameType.optional(),
    isPublic: z.boolean().optional(),
    link: z.enum(["new", "none"]).optional()
});

asterRoutes.post(
    `${designRoute()}/settings`,
    requireViewerMiddleware,
    validate("json", settingsType),
    async (c) => {
        const design = await requireManagedDesign(c);
        const { name, isPublic, link } = c.req.valid("json");
        if (isPublic !== undefined || link !== undefined)
            requireRobot(design, NOT_SHARED);
        const changed: DesignRow = {
            ...design,
            name: name ?? design.name,
            isPublic: isPublic ?? design.isPublic,
            linkToken: nextToken(design.linkToken, link)
        };
        const db = getDb(c.env.DB);
        await db
            .update(designs)
            .set({
                name: changed.name,
                isPublic: changed.isPublic,
                linkToken: changed.linkToken
            })
            .where(eq(designs.id, design.id));
        // So that it closes for whoever may not see it anymore
        await pushDesignChanged(c.env, design.id);
        return c.json(
            (await toDesignOut(db, changed, await c.var.getUserId(), {
                isMember: true,
                canManage: true
            })) satisfies DesignOut
        );
    }
);

function nextToken(
    current: string | null,
    link: DesignSettingsIn["link"]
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

/** A workspace is its team's alone, and only agents publish to it. */
const NOT_SHARED = "A workspace can't be shared outside your team.";

/** Replaces the key the command publishes with. */
asterRoutes.post(
    `${designRoute()}/upload-key`,
    requireViewerMiddleware,
    async (c) => {
        const design = await requireManagedDesign(c);
        requireRobot(design, NOT_SHARED);
        const { id } = design;
        const uploadKey = randomToken();
        await getDb(c.env.DB)
            .update(designs)
            .set({
                uploadKeyHash: await sha256Hex(uploadKey),
                uploadKeyBy: await c.var.getUserId()
            })
            .where(eq(designs.id, id));
        return c.json({ id, uploadKey } satisfies UploadKeyOut);
    }
);

asterRoutes.delete(designRoute(), requireViewerMiddleware, async (c) => {
    const design = await requireManagedDesign(c);
    const { id } = design;
    const db = getDb(c.env.DB);
    const isProposal = design.proposalFor !== null;
    if (isProposal) {
        await requireDeletable(db, design, await c.var.getUserId());
    }
    const proposals = await db
        .select({ id: designs.id })
        .from(designs)
        .where(eq(designs.proposalFor, id));
    // Its key goes with the row, so nothing is added while its files are deleted.
    await db.batch([
        db
            .delete(designComments)
            .where(
                sql`${designComments.designId} in (select id from ${designs} where id = ${id} or proposal_for = ${id})`
            ),
        db.delete(designs).where(eq(designs.proposalFor, id)),
        db.delete(designs).where(eq(designs.id, id))
    ]);
    await pushDesignChanged(c.env, id);
    await runInBackground(c, "delete a robot's files", async () => {
        // A proposal's are among its robot's, which keeps those it needs
        if (isProposal) {
            await deleteStaleFiles(db, c.env.BLOB, filesId(design));
        } else {
            await deleteAllFiles(c.env.BLOB, id);
        }
        for (const each of [{ id }, ...proposals]) {
            await deletePictures(c.env.BLOB, each.id);
        }
    });
    return c.body(null, 204);
});

/** GET /api/designs/:designId/files/:hash — a scene, a report or a file it's designed in, as it was sent. */
asterRoutes.get(
    `${designRoute()}/files/:hash`,
    requireViewerOrExampleMiddleware,
    serveJson
);

/** GET /api/designs/:designId/packs/:hash — some of its meshes, still compressed: what's between may mangle an encoded binary. */
asterRoutes.get(
    `${designRoute()}/packs/:hash`,
    requireViewerOrExampleMiddleware,
    (c) => serveFile(c, { "Content-Type": "application/octet-stream" })
);

asterRoutes.get(
    `${designRoute()}/picture/:hash`,
    requireViewerOrExampleMiddleware,
    (c) => serveFile(c, { "Content-Type": "image/png" })
);
