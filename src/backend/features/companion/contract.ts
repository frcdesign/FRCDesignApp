/**
 * What the app's panel and FRCDesignApp Companion, the browser extension in the
 * Onshape page around it, post each other. A leaf, so the frontend and the
 * extension can import it.
 */
import { type FlipHandle, type PreviewInstance } from "../previews/contract";

/** The extension's name, wherever the app or the extension shows it. */
export const COMPANION_NAME = "FRCDesignApp Companion";

export const COMPANION_SOURCE = "frcdesign-companion";
export const COMPANION_PROTOCOL_VERSION = 2;

/** Origins the app is served from; the extension ignores a message from anywhere else. */
export const APP_ORIGINS = [
    "https://app.frcdesign.org",
    "https://dev.frcdesign.org",
    "https://staging.frcdesign.org",
    "https://frc-design-app-cert.frcdesign-org.workers.dev"
];

/** What the panel posts to the Onshape page it's in. */
export type CompanionRequest =
    | { source: typeof COMPANION_SOURCE; type: "hello" }
    | {
          source: typeof COMPANION_SOURCE;
          type: "show-preview";
          /** Each mesh the parts name, as the app serves it, by id. */
          meshes: Record<string, ArrayBuffer>;
          parts: PreviewInstance[];
          /** Flip arrows to draw beside the parts. */
          handles: FlipHandle[];
      }
    | { source: typeof COMPANION_SOURCE; type: "clear-preview" };

/** What the extension posts back to the panel. */
export type CompanionMessage =
    | { source: typeof COMPANION_SOURCE; type: "ready"; version: number }
    /** A flip arrow was clicked. */
    | { source: typeof COMPANION_SOURCE; type: "flip"; key: string };

const isTransform = (value: unknown): value is number[] =>
    Array.isArray(value) &&
    value.length === 16 &&
    value.every((entry) => Number.isFinite(entry));

const isVector = (value: unknown): value is [number, number, number] =>
    Array.isArray(value) &&
    value.length === 3 &&
    value.every((entry) => Number.isFinite(entry));

function isInstance(
    value: unknown,
    meshes: Record<string, ArrayBuffer>
): value is PreviewInstance {
    if (typeof value !== "object" || value === null) {
        return false;
    }
    const { mesh, transform } = value as Record<string, unknown>;
    return (
        typeof mesh === "string" &&
        Object.hasOwn(meshes, mesh) &&
        isTransform(transform)
    );
}

function isHandle(value: unknown): value is FlipHandle {
    if (typeof value !== "object" || value === null) {
        return false;
    }
    const { key, origin, axis } = value as Record<string, unknown>;
    return typeof key === "string" && isVector(origin) && isVector(axis);
}

function isMeshes(value: unknown): value is Record<string, ArrayBuffer> {
    return (
        typeof value === "object" &&
        value !== null &&
        Object.values(value).every((mesh) => mesh instanceof ArrayBuffer)
    );
}

function fromCompanion(data: unknown): Record<string, unknown> | undefined {
    if (typeof data !== "object" || data === null) {
        return undefined;
    }
    const message = data as Record<string, unknown>;
    return message.source === COMPANION_SOURCE ? message : undefined;
}

export function parseCompanionRequest(
    data: unknown
): CompanionRequest | undefined {
    const message = fromCompanion(data);
    if (!message) {
        return undefined;
    }
    if (message.type === "hello" || message.type === "clear-preview") {
        return { source: COMPANION_SOURCE, type: message.type };
    }
    const { meshes, parts, handles } = message;
    if (
        message.type === "show-preview" &&
        isMeshes(meshes) &&
        Array.isArray(parts) &&
        parts.every((part) => isInstance(part, meshes)) &&
        Array.isArray(handles) &&
        handles.every(isHandle)
    ) {
        return {
            source: COMPANION_SOURCE,
            type: "show-preview",
            meshes,
            parts,
            handles
        };
    }
    return undefined;
}

export function parseCompanionMessage(
    data: unknown
): CompanionMessage | undefined {
    const message = fromCompanion(data);
    if (message?.type === "ready" && typeof message.version === "number") {
        return {
            source: COMPANION_SOURCE,
            type: "ready",
            version: message.version
        };
    }
    if (message?.type === "flip" && typeof message.key === "string") {
        return { source: COMPANION_SOURCE, type: "flip", key: message.key };
    }
    return undefined;
}
