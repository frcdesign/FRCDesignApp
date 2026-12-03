/** What the FeatureScripts tab is sent and sends. A leaf, so the frontend can import it. */
import * as z from "zod";
import { INSTANCE_TYPES } from "../../lib/onshape/path";
import type { ThumbnailUrls } from "../thumbnails/contract";

export enum FeatureScriptProblem {
    NO_EXAMPLE = "no-example",
    NO_ICON = "no-icon",
    LOAD_FAILED = "load-failed"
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
    /** What a Part Studio adds and **Get FeatureScript** opens: its release's `source`, or the frontend's latest version. */
    addedFrom: VersionedStudio;
    name: string;
    description: string;
    /** The frontend document's folder it is in; absent at the top level. */
    category?: string;
    /** Shown to everyone; the owner sees a hidden one too, marked. */
    isVisible: boolean;
    /** Absent without an icon. */
    iconUrl?: string;
    exampleElementId?: string;
    /** Absent without an example. */
    thumbnailUrls?: ThumbnailUrls;
    /** e.g. "1.3.0"; shown to the owner alone. */
    releaseVersion?: string;
    /** The released file on GitHub, at its release's tag. */
    sourceUrl?: string;
    /** Shown to the owner alone. */
    problems: FeatureScriptProblem[];
}

export interface FeatureScriptsOut {
    /** Absent before the first load or record. */
    documentId?: string;
    /** The frontend workspace examples are read from, which **Open example** opens. */
    workspaceId?: string;
    /** In the frontend document's tab order. */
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

export interface FeatureScriptsVersionOut {
    version: number;
}

export enum FeatureScriptsLoadState {
    RUNNING = "running",
    /** Wrote the version's features. */
    LOADED = "loaded",
    /** Nothing changed since the last load, so nothing was written. */
    UP_TO_DATE = "up-to-date",
    FAILED = "failed"
}

/** The last load: what it is doing, or how it ended. Times are epoch milliseconds. */
export interface FeatureScriptsLoadStatus {
    state: FeatureScriptsLoadState;
    startedAt: number;
    finishedAt?: number;
    /** The frontend version's name, once the load has read it. */
    versionName?: string;
    /** The features the load kept, once it finished. */
    featureCount?: number;
    /** Of those, the ones whose example or icon failed to load. */
    failedCount?: number;
    /** Why it failed, as the error said it. */
    error?: string;
}

/** The owner's; no status is a load not run since it expired. */
export interface FeatureScriptsLoadStatusOut {
    status?: FeatureScriptsLoadStatus;
}

/** Left out of everyone's list but the owner's. */
export function isHidden(feature: FeatureScriptOut): boolean {
    return !feature.isVisible;
}

export const featureScriptVisibilityBody = z.object({
    isVisible: z.boolean()
});

export const reloadFeatureScriptsBody = z.object({
    /** Reloads every feature, unchanged or not. */
    force: z.boolean().default(false)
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
