/** What staging's picker sends and takes. A leaf the frontend imports. */
import * as z from "zod";
import type { PreviewName } from "./names";

/** A pull request whose Preview is up. */
export interface LivePreview {
    name: PreviewName;
    number: number;
    title: string;
    branch: string;
    /** The Preview's origin. */
    url: string;
    pullRequestUrl: string;
}

export interface PreviewSettings {
    /** The document Push FeatureScripts writes to. */
    featureScriptDocumentId: string;
    /** It's fs.toml's backend document, chosen by nobody. */
    isBackendDocument: boolean;
}

/** GET /api/environments */
export interface EnvironmentList {
    previews: LivePreview[];
    /** The Preview this browser opens; undefined for staging. */
    chosen?: PreviewName;
    /** The seed's Preview is offered to the owner alone. */
    canOpenSeed: boolean;
    settings: PreviewSettings;
}

export const EnvironmentChoice = z.object({
    /** null for staging itself. */
    preview: z.string().nullable()
});

export const SettingsUpdate = z.object({
    /** A document's url or id; null for the backend document. */
    featureScriptDocument: z.string().max(500).nullable()
});
