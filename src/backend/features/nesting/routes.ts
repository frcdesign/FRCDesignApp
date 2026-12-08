import { HttpStatus } from "http-status-ts";
import { z } from "zod";
import { handledError } from "../../lib/api-error";
import { finishEvenIfDisconnected } from "../../lib/background";
import { cacheMiddleware } from "../../lib/cache";
import { getApp } from "../../lib/context";
import {
    addPartStudioFeature,
    getFeatures
} from "../../lib/onshape/endpoints/part-studios";
import { CustomFeature } from "../../lib/onshape/objects/custom-feature";
import { INSTANCE_TYPES, toElementPath } from "../../lib/onshape/path";
import { retryInsert } from "../../lib/onshape/retry";
import { validate } from "../../lib/validate";
import { requireSignInMiddleware } from "../auth/guards";
import { trackSheetLayoutWrite } from "../analytics/tracking";
import {
    insertSheetLayoutBody,
    type InsertSheetLayoutOut,
    NEST_FEATURE_TYPE,
    type NestingOut,
    SHEET_LAYOUT_FEATURE_TYPE,
    writeLayoutBody,
    type WriteLayoutOut
} from "./contract";
import { readSheetLayoutExports, writeSheetLayout } from "./sheet-layout";
import { SHEET_LAYOUT_SOURCE } from "./sheet-layout-source";

export const nestingRoutes = getApp();

const elementPathSchema = z.object({
    documentId: z.string().min(1),
    instanceType: z.enum(INSTANCE_TYPES),
    instanceId: z.string().min(1),
    elementId: z.string().min(1)
});

/**
 * GET /api/nesting?documentId=&instanceType=&instanceId=&elementId= — the
 * Part Studio's Sheet layouts with their exports, as the caller. The exports
 * cost a FeatureScript call, made only when there is a Sheet layout to read.
 */
nestingRoutes.get(
    "/nesting",
    requireSignInMiddleware,
    cacheMiddleware(),
    validate("query", elementPathSchema),
    async (c) => {
        const partStudio = c.req.valid("query");
        const onshapeApi = await c.var.getOnshapeApi();
        const { features } = await getFeatures(onshapeApi, partStudio);
        const sheetLayouts = features.filter(
            (feature) => feature.featureType === SHEET_LAYOUT_FEATURE_TYPE
        );
        const exports = sheetLayouts.some((feature) => !feature.suppressed)
            ? await readSheetLayoutExports(onshapeApi, partStudio)
            : [];
        const exportOf = new Map(
            exports.map((found) => [found.featureId, found.exportText])
        );
        return c.json({
            sheetLayouts: sheetLayouts.map((feature) => ({
                featureId: feature.featureId,
                name: feature.name,
                suppressed: feature.suppressed,
                exportText: exportOf.get(feature.featureId)
            })),
            hasNest: features.some(
                (feature) => feature.featureType === NEST_FEATURE_TYPE
            ),
            canInsert: SHEET_LAYOUT_SOURCE !== undefined
        } satisfies NestingOut);
    }
);

/** POST /api/nesting/layout — writes a layout into a Sheet layout feature. */
nestingRoutes.post(
    "/nesting/layout",
    requireSignInMiddleware,
    validate("json", writeLayoutBody),
    // Onshape may get the layout even if the panel goes away.
    (c) =>
        finishEvenIfDisconnected(
            c,
            (async () => {
                const { partStudio, featureId, layout } = c.req.valid("json");
                const state = await writeSheetLayout(
                    await c.var.getOnshapeApi(),
                    partStudio,
                    featureId,
                    layout
                );
                const featureStatus = state?.featureStatus ?? "UNKNOWN";
                if (featureStatus !== "ERROR") {
                    await trackSheetLayoutWrite(c, partStudio);
                }
                return c.json({ featureStatus } satisfies WriteLayoutOut);
            })()
        )
);

/** POST /api/nesting/insert — adds a Sheet layout feature at its defaults. */
nestingRoutes.post(
    "/nesting/insert",
    requireSignInMiddleware,
    validate("json", insertSheetLayoutBody),
    (c) =>
        finishEvenIfDisconnected(
            c,
            (async () => {
                if (!SHEET_LAYOUT_SOURCE) {
                    throw handledError(
                        "Sheet layout can't be added yet.",
                        HttpStatus.SERVICE_UNAVAILABLE
                    );
                }
                const { partStudio } = c.req.valid("json");
                const feature = new CustomFeature(
                    SHEET_LAYOUT_FEATURE_TYPE,
                    "Sheet layout",
                    toElementPath(SHEET_LAYOUT_SOURCE),
                    SHEET_LAYOUT_SOURCE.microversionId
                );
                const onshapeApi = await c.var.getOnshapeApi();
                const result = await retryInsert(
                    (timeoutMs) =>
                        addPartStudioFeature(
                            onshapeApi,
                            partStudio,
                            feature.getFeature(),
                            timeoutMs
                        ),
                    "Onshape timed out while adding Sheet layout. If it doesn't appear, file a report."
                );
                return c.json({
                    featureId: result.feature?.featureId
                } satisfies InsertSheetLayoutOut);
            })()
        )
);
