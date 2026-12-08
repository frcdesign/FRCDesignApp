/** What the Nesting tab is sent and sends. A leaf, so the frontend can import it. */
import * as z from "zod";
import { INSTANCE_TYPES } from "../../lib/onshape/path";

/** Sheet layout's own `featureType`, its function's name. */
export const SHEET_LAYOUT_FEATURE_TYPE = "sheetLayout";
/** Nest's, the feature Sheet layout was split from. */
export const NEST_FEATURE_TYPE = "nest";
/** The "Layout" parameter's `MaxLength` in Sheet layout. */
export const MAX_LAYOUT_LENGTH = 100000;

/** How a feature rebuilt, as Onshape says. */
export type FeatureStatus = "OK" | "INFO" | "WARNING" | "ERROR" | "UNKNOWN";

const partStudioPath = z.object({
    documentId: z.string().min(1),
    instanceId: z.string().min(1),
    instanceType: z.enum(INSTANCE_TYPES),
    elementId: z.string().min(1)
});

/** One Sheet layout feature in the Part Studio. */
export interface SheetLayoutOut {
    featureId: string;
    name: string;
    suppressed: boolean;
    /** Its export, for nest-pack; undefined while it has no parts, or is suppressed. */
    exportText?: string;
}

/** GET /api/nesting: the Part Studio's Sheet layouts, in feature list order. */
export interface NestingOut {
    sheetLayouts: SheetLayoutOut[];
    /** Whether the Part Studio has a Nest feature, which this tab doesn't drive. */
    hasNest: boolean;
    /** Whether the app knows the Sheet layout release to insert. */
    canInsert: boolean;
}

export const writeLayoutBody = z.object({
    /** A Part Studio in a workspace. */
    partStudio: partStudioPath,
    featureId: z.string().min(1),
    layout: z.string().min(1).max(MAX_LAYOUT_LENGTH)
});

export type WriteLayoutIn = z.infer<typeof writeLayoutBody>;

/** POST /api/nesting/layout: how the feature rebuilt with the layout. */
export interface WriteLayoutOut {
    featureStatus: FeatureStatus;
}

export const insertSheetLayoutBody = z.object({
    /** A Part Studio in a workspace. */
    partStudio: partStudioPath
});

export type InsertSheetLayoutIn = z.infer<typeof insertSheetLayoutBody>;

/** POST /api/nesting/insert: the feature to open in the Part Studio. */
export interface InsertSheetLayoutOut {
    featureId?: string;
}
