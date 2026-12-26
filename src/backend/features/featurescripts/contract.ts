/** What the FeatureScripts tab is sent and sends. A leaf, so the frontend can import it. */
import * as z from "zod";
import { INSTANCE_TYPES } from "../../lib/onshape/path";
import type { ThumbnailUrls } from "../thumbnails/contract";

export enum FeatureScriptProblem {
    NO_EXAMPLE = "no-example",
    NO_ICON = "no-icon",
    /** No category in `categories.ts` lists it. */
    NO_CATEGORY = "no-category"
}

/** A section of the list, in `categories.ts`. */
export enum FeatureScriptCategory {
    LIGHTENING = "lightening",
    PARTS = "parts",
    PROFILES = "profiles",
    BELTS = "belts",
    UTILITIES = "utilities"
}

/** A Feature Studio in a version. */
export interface VersionedStudio {
    documentId: string;
    versionId: string;
    elementId: string;
}

export interface FeatureScriptOut {
    id: string;
    /** Its Feature Studio in the frontend document. */
    elementId: string;
    /** What a Part Studio adds and **Get FeatureScript** opens: its release's `source`. */
    addedFrom: VersionedStudio;
    /** Its exported constant, which `categories.ts` and its tips go by. */
    featureType: string;
    name: string;
    description: string;
    /** Whether it declares parts Auto Assembly places. */
    autoAssembly: boolean;
    /** Absent for a feature no category lists. */
    category?: FeatureScriptCategory;
    /** Shown to everyone; the owner sees a hidden one too, marked. */
    isVisible: boolean;
    /** Absent without an icon. */
    iconUrl?: string;
    /** Absent for an example in code, which has no Part Studio to open. */
    exampleElementId?: string;
    /** Absent without an example, or until a record brings its thumbnails. */
    thumbnailUrls?: ThumbnailUrls;
    /** e.g. "1.3.0"; shown to the owner alone. */
    releaseVersion?: string;
    /** The released file on GitHub, at its release's tag. */
    sourceUrl?: string;
    /** Shown to the owner alone. */
    problems: FeatureScriptProblem[];
}

export interface FeatureScriptsOut {
    /** Absent before the first record. */
    documentId?: string;
    /** The frontend workspace **Open example** opens; absent before a record names an example. */
    workspaceId?: string;
    /** In `categories.ts`'s order, the features it doesn't list last. */
    features: FeatureScriptOut[];
}

/** The caller's favorites, oldest first. */
export interface FeatureScriptFavoritesOut {
    featureScriptIds: string[];
}

/** All time, from the rollups; the owner's card reads it. */
export interface FeatureScriptStats {
    adds: number;
    users: number;
    favorites: number;
}

/** By feature id; a feature nobody has added or favorited is absent. */
export type FeatureScriptStatsOut = Record<string, FeatureScriptStats>;

/** Left out of everyone's list but the owner's. */
export function isHidden(feature: FeatureScriptOut): boolean {
    return !feature.isVisible;
}

export const featureScriptVisibilityBody = z.object({
    isVisible: z.boolean()
});

export const addFeatureScriptBody = z.object({
    /** A Part Studio in a workspace. */
    targetPath: z.object({
        documentId: z.string().min(1),
        instanceId: z.string().min(1),
        instanceType: z.enum(INSTANCE_TYPES),
        elementId: z.string().min(1)
    })
});

export type AddFeatureScriptIn = z.infer<typeof addFeatureScriptBody>;

/** The feature to open in the Part Studio. */
export interface AddFeatureScriptOut {
    featureId?: string;
}
