/**
 * Rendering generated parts outside Onshape: the parts cache's keys, and what
 * the browser's renderer and the server send each other. A leaf the frontend
 * imports. See docs/architecture/generated-parts.md.
 */
import type { ConfigurationKey } from "../configurations/contract";

/**
 * `RENDERER_VERSION` in `fs/src/cli/render-part.ts`, which every renderer is
 * built from. Part of each cached file's key, so a new renderer never serves an
 * old one's files (`scripts/featurescripts-bundle.test.ts` checks they match).
 */
export const RENDERER_VERSION = 3;

/** A rendered configuration's files, as `fs render` names them. */
export enum PartFileKind {
    LARGE = "300x300",
    SMALL = "70x40",
    STEP = "step",
    JSON = "json",
    /** `PageMesh` (`fs/src/cli/page-mesh.ts`): what the previews turn. */
    MESH = "mesh"
}

export const PART_FILE_KINDS = [
    PartFileKind.LARGE,
    PartFileKind.SMALL,
    PartFileKind.STEP,
    PartFileKind.JSON,
    PartFileKind.MESH
] as const;

/** The largest file an upload may hold. A STEP file is the largest kind. */
export const MAX_PART_FILE_BYTES = 8 * 1024 * 1024;

/** opencascade.js's version in package.json, whose WebAssembly the deploy uploads to the parts cache. */
export const OPENCASCADE_VERSION = "2.0.0-beta.b5ff984";

/** OpenCascade's WebAssembly in the parts cache: 50 MB, over a static asset's limit. */
export function opencascadeKey(version: string): string {
    return `renderer/opencascade.full.${version}.wasm`;
}

/** A release's render source in the parts cache, copied there by a load. */
export function renderSourceKey(release: string): string {
    return `${release}/source.json`;
}

/** Where a configuration's file of one kind is cached, by the renderer that made it. */
export function partFileCacheKey(
    release: string,
    studio: string,
    key: ConfigurationKey,
    kind: PartFileKind
): string {
    return `${partFileFolder(release, studio)}${encodeURIComponent(key) || "default"}.${kind}`;
}

/** The folder holding every configuration of a studio's cached files. */
export function partFileFolder(release: string, studio: string): string {
    return `${release}/r${RENDERER_VERSION}/${studio}/`;
}

/** POST /api/generated-parts/render-ticket: a configuration whose files are missing. */
export interface RenderTicketIn {
    insertableId: string;
    /** The caller's renderer: only one at the Worker's `RENDERER_VERSION` gets a ticket to upload. */
    rendererVersion: number;
    /** The configuration, as the insert menu holds it; the default when undefined. */
    selection?: Record<string, string>;
}

export interface RenderTicketOut {
    /** Signed by the Worker; names this configuration's key. Spent by its uploads. Only a signed-in caller gets one. */
    ticket?: string;
    /** What to render: the release's studio, with the selection as its choices. */
    release: string;
    studio: string;
    choices: Record<string, string>;
    rendererVersion: number;
    /** The files the cache lacks. */
    missing: PartFileKind[];
    /** Where the configuration's mesh is served once cached. */
    meshUrl: string;
    /** The release's render source, and OpenCascade's WebAssembly. */
    sourceUrl: string;
    wasmUrl: string;
}

/** Where a browser's render of a configuration failed. */
export enum RenderFailureStage {
    /** The renderer refused the configuration, or its FeatureScript failed to build it. */
    UNBUILDABLE = "unbuildable",
    /** The renderer threw anything else, or its worker died. */
    CRASHED = "crashed",
    /** The server refused an upload. */
    UPLOAD = "upload"
}

/** POST /api/generated-parts/render-failure: a render that failed in the browser, for the Worker's logs. */
export interface RenderFailureIn {
    insertableId: string;
    /** As the ticket was asked for. */
    selection?: Record<string, string>;
    stage: RenderFailureStage;
    message: string;
    stack?: string;
    /** A crash is tried once more in a new worker; this is that second try. */
    retried: boolean;
}

/** The renderer Container's `RENDERER_VERSION`, on each render it answers. */
export const RENDERER_VERSION_HEADER = "X-Renderer-Version";

/** PUT /api/generated-parts/files/:kind, with the body's SHA-256 as hex. */
export const RENDER_TICKET_HEADER = "X-Render-Ticket";
export const CONTENT_SHA256_HEADER = "X-Content-SHA256";
