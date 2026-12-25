import { HttpStatus } from "http-status-ts";
import { z } from "zod";
import { getDb } from "../../db/client";
import { finishEvenIfDisconnected } from "../../lib/background";
import { cacheMiddleware } from "../../lib/cache";
import { getApp } from "../../lib/context";
import { describeError } from "../../lib/error-text";
import { createLimiter } from "../../lib/limiter";
import { getAssemblyBom } from "../../lib/onshape/endpoints/assemblies";
import { isRateLimited, onshapeStatus } from "../../lib/onshape/failures";
import { INSTANCE_TYPES } from "../../lib/onshape/path";
import { validate } from "../../lib/validate";
import { trackAssemblyReport } from "../analytics/tracking";
import { EventType } from "../analytics/usage";
import { requireSignInMiddleware } from "../auth/guards";
import { toBomReport } from "./bom";
import {
    type BomCutsOut,
    type BomReportOut,
    MAX_STUDIOS_PER_REQUEST,
    type MeasuredPart
} from "./contract";
import { measureStudio } from "./cut-scan";
import { readLibraryParts } from "./library-parts";

export const bomRoutes = getApp();

const MAX_SCANS_AT_ONCE = 6;

/** Goes into Onshape's url as it is. */
const id = z.string().regex(/^[A-Za-z0-9_-]+$/);

const elementPathSchema = z.object({
    documentId: id,
    instanceType: z.enum(INSTANCE_TYPES),
    instanceId: id,
    elementId: id
});

/**
 * GET /api/bom?documentId=&instanceType=&instanceId=&elementId= — the
 * assembly's items and subassemblies, as its BOM in Onshape lists them, read
 * as the caller.
 */
bomRoutes.get(
    "/bom",
    requireSignInMiddleware,
    cacheMiddleware(),
    validate("query", elementPathSchema),
    async (c) => {
        const assembly = c.req.valid("query");
        const bom = await getAssemblyBom(
            await c.var.getOnshapeApi(),
            assembly,
            { includeHidden: false }
        );
        const report = toBomReport(
            bom,
            await readLibraryParts(getDb(c.env.DB), bom)
        );
        await trackAssemblyReport(c, EventType.BOM_REPORT, assembly);
        return c.json(report satisfies BomReportOut);
    }
);

function isSignedOut(error: unknown): boolean {
    return onshapeStatus(error) === HttpStatus.UNAUTHORIZED;
}

const cutsBody = z.object({
    studios: z
        .record(
            z.string(),
            elementPathSchema.extend({
                elementMicroversionId: id.optional(),
                configuration: z.string().optional()
            })
        )
        .refine(
            (studios) => Object.keys(studios).length <= MAX_STUDIOS_PER_REQUEST,
            { message: "Too many Part Studios" }
        )
});

/** POST /api/bom/cuts — what the parts of each Part Studio are cut from, read as the caller. */
bomRoutes.post(
    "/bom/cuts",
    requireSignInMiddleware,
    validate("json", cutsBody),
    async (c) => {
        const { studios } = c.req.valid("json");
        const client = await c.var.getOnshapeApi();
        const limit = createLimiter(MAX_SCANS_AT_ONCE);
        const parts: Record<string, MeasuredPart[]> = {};
        const results = await finishEvenIfDisconnected(
            c,
            Promise.allSettled(
                Object.entries(studios).map(([key, studio]) =>
                    limit(async () => {
                        parts[key] = await measureStudio(
                            client,
                            c.env.KV,
                            studio
                        );
                    })
                )
            )
        );
        for (const result of results) {
            if (result.status === "fulfilled") continue;
            // Neither is about the one studio. Those measured are cached, so asking again carries on from here
            if (isRateLimited(result.reason) || isSignedOut(result.reason)) {
                throw result.reason;
            }
            console.error(
                `Failed to measure a Part Studio: ${describeError(result.reason)}`
            );
        }
        return c.json({ parts } satisfies BomCutsOut);
    }
);
