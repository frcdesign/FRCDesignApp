/** Past robots' proven methods, which their teams write, the main library's admins let every team see, and agents look up. */
import { bodyLimit } from "hono/body-limit";
import type { MiddlewareHandler } from "hono";
import { HttpStatus } from "http-status-ts";
import z from "zod";
import { TOPIC_IDS } from "../../../../skill/src/assembly/topics.ts";
import { getDb } from "../../db/client";
import {
    forbiddenError,
    handledError,
    internalError
} from "../../lib/api-error";
import { CachePolicy, immutableCacheControl } from "../../lib/cache";
import { type AppContext, type AppContextEnv, getApp } from "../../lib/context";
import { validate } from "../../lib/validate";
import { requireAgentMiddleware } from "../agents/guards";
import { trackAster } from "../analytics/tracking";
import { EventType } from "../analytics/usage";
import { getRequiredParam } from "../teams/guards";
import { toDesignOut } from "./design-out";
import { canCommentOnExamples } from "./examples";
import {
    designRoute,
    requireDesign,
    requireManagedDesign,
    requireRobot,
    requireViewerMiddleware
} from "./guards";
import {
    decideMethod,
    deleteMethod,
    deleteRecord,
    getMethod,
    listMethods,
    listRobotMethods,
    type MethodReader,
    openMethodPicture,
    saveMethod,
    saveRecord
} from "./methods";
import {
    FIRST_SEASON,
    MAX_METHOD_BYTES,
    MAX_METHOD_TEXT_LENGTH,
    MAX_METHOD_TITLE_LENGTH,
    MAX_RESULTS_LENGTH,
    MAX_TEAM_NUMBER,
    MAX_URL_LENGTH,
    type DesignRecord,
    type MethodApprovalIn,
    type MethodIn,
    type MethodsOut
} from "./methods-contract";
import type { DesignRow } from "./store";

export const asterMethodRoutes = getApp();

const webUrl = z.url({ protocol: /^https$/ }).max(MAX_URL_LENGTH);

export const designRecord: z.ZodType<DesignRecord> = z.object({
    season: z
        .int()
        .min(FIRST_SEASON)
        .refine(
            (season) => season <= new Date().getFullYear() + 1,
            "That season hasn't been"
        ),
    builtBy: z.int().min(1).max(MAX_TEAM_NUMBER).optional(),
    results: z.string().trim().min(1).max(MAX_RESULTS_LENGTH).optional(),
    cadUrl: webUrl.optional()
});

const words = z.string().trim().min(1).max(MAX_METHOD_TEXT_LENGTH);

const methodIn: z.ZodType<MethodIn> = z.object({
    topic: z.enum(TOPIC_IDS),
    title: z.string().trim().min(1).max(MAX_METHOD_TITLE_LENGTH),
    works: words,
    change: words,
    url: webUrl.optional(),
    file: z.string().optional(),
    picture: z.string().optional()
});

const approvalIn: z.ZodType<MethodApprovalIn> = z.object({
    isApproved: z.boolean(),
    at: z.iso.datetime()
});

const topicQuery = z.object({ topic: z.enum(TOPIC_IDS).optional() });

const pictureLimit = bodyLimit({
    maxSize: MAX_METHOD_BYTES,
    onError: () => {
        throw handledError(
            "The picture is too large.",
            HttpStatus.PAYLOAD_TOO_LARGE
        );
    }
});

async function readerOf(c: AppContext): Promise<MethodReader> {
    return {
        userId: await c.var.getUserId(),
        canApprove: await canCommentOnExamples(c)
    };
}

async function requireManagedRobot(c: AppContext): Promise<DesignRow> {
    const design = await requireManagedDesign(c);
    requireRobot(design, "Only a robot has proven methods, not a proposal.");
    return design;
}

async function listOf(c: AppContext, design: DesignRow): Promise<Response> {
    const reader = await readerOf(c);
    return c.json({
        methods: await listRobotMethods(getDb(c.env.DB), reader, design.id),
        canApprove: reader.canApprove
    } satisfies MethodsOut);
}

const trackMethod = async (c: AppContext, { teamId }: DesignRow) =>
    trackAster(c, EventType.ASTER_METHOD, await c.var.getUserId(), teamId);

/** The same for people and their agents, who are only given what's been approved or is their team's. */
function lookUp(
    path: string,
    guard: MiddlewareHandler<AppContextEnv>,
    toReader: (c: AppContext) => Promise<MethodReader>
): void {
    asterMethodRoutes.get(
        path,
        guard,
        validate("query", topicQuery),
        async (c) => {
            const { topic } = c.req.valid("query");
            const reader = await toReader(c);
            const methods = await listMethods(getDb(c.env.DB), reader, topic);
            await trackAster(
                c,
                EventType.ASTER_LOOKUP,
                reader.userId,
                undefined
            );
            return c.json({
                methods,
                canApprove: reader.canApprove
            } satisfies MethodsOut);
        }
    );
}

lookUp("/methods", requireViewerMiddleware, readerOf);
lookUp("/agent/methods", requireAgentMiddleware, async (c) => ({
    userId: await c.var.getUserId(),
    canApprove: false
}));

asterMethodRoutes.post(
    "/methods/:methodId/approval",
    requireViewerMiddleware,
    validate("json", approvalIn),
    async (c) => {
        const { userId, canApprove } = await readerOf(c);
        if (!canApprove) {
            throw forbiddenError("Only admins can approve a method.");
        }
        await decideMethod(
            getDb(c.env.DB),
            getRequiredParam(c, "methodId"),
            c.req.valid("json"),
            userId
        );
        return c.body(null, 204);
    }
);

asterMethodRoutes.put(
    `${designRoute()}/record`,
    requireViewerMiddleware,
    validate("json", designRecord),
    async (c) => {
        const design = await requireManagedRobot(c);
        const db = getDb(c.env.DB);
        await saveRecord(db, design.id, c.req.valid("json"));
        await trackMethod(c, design);
        return c.json(await ownDesignOut(c, design));
    }
);

asterMethodRoutes.delete(
    `${designRoute()}/record`,
    requireViewerMiddleware,
    async (c) => {
        const design = await requireManagedRobot(c);
        await deleteRecord(getDb(c.env.DB), design.id);
        return c.json(await ownDesignOut(c, design));
    }
);

const ownDesignOut = async (c: AppContext, design: DesignRow) =>
    toDesignOut(getDb(c.env.DB), design, await c.var.getUserId(), {
        isMember: true,
        canManage: true
    });

asterMethodRoutes.get(
    `${designRoute()}/methods`,
    requireViewerMiddleware,
    async (c) => listOf(c, (await requireDesign(c)).design)
);

asterMethodRoutes.post(
    `${designRoute()}/methods`,
    requireViewerMiddleware,
    pictureLimit,
    validate("json", methodIn),
    async (c) => {
        const design = await requireManagedRobot(c);
        await saveMethod(
            getDb(c.env.DB),
            c.env.BLOB,
            design,
            c.req.valid("json"),
            await c.var.getUserId()
        );
        await trackMethod(c, design);
        return listOf(c, design);
    }
);

asterMethodRoutes.put(
    `${designRoute()}/methods/:methodId`,
    requireViewerMiddleware,
    pictureLimit,
    validate("json", methodIn),
    async (c) => {
        const design = await requireManagedRobot(c);
        const db = getDb(c.env.DB);
        await saveMethod(
            db,
            c.env.BLOB,
            design,
            c.req.valid("json"),
            await c.var.getUserId(),
            await getMethod(db, design, getRequiredParam(c, "methodId"))
        );
        await trackMethod(c, design);
        return listOf(c, design);
    }
);

asterMethodRoutes.delete(
    `${designRoute()}/methods/:methodId`,
    requireViewerMiddleware,
    async (c) => {
        const design = await requireManagedRobot(c);
        const db = getDb(c.env.DB);
        await deleteMethod(
            db,
            c.env.BLOB,
            await getMethod(db, design, getRequiredParam(c, "methodId"))
        );
        return listOf(c, design);
    }
);

asterMethodRoutes.get(
    `${designRoute()}/method-pictures/:hash`,
    requireViewerMiddleware,
    async (c) => {
        const { design } = await requireDesign(c);
        const picture = await openMethodPicture(
            getDb(c.env.DB),
            c.env.BLOB,
            await readerOf(c),
            design,
            getRequiredParam(c, "hash")
        );
        if (!picture) throw internalError("No picture", HttpStatus.NOT_FOUND);
        return new Response(picture, {
            headers: {
                "Content-Type": "image/jpeg",
                "Cache-Control": immutableCacheControl(
                    CachePolicy.PRIVATE_CACHE
                ),
                "X-Content-Type-Options": "nosniff"
            }
        });
    }
);
