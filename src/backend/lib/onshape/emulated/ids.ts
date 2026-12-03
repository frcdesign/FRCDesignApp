/**
 * The emulated document's ids, which the panel opens in when emulating Onshape
 * (`src/frontend/lib/onshape-emulation.ts`). A leaf the frontend imports.
 */

/** Every emulated id starts with it, so a call naming one is told apart from a real one. */
export const EMULATED_ID_PREFIX = "e0e0e0e0e0e0e0e0e0e0";

/** Shaped like Onshape's 24-character ids, so validation upstream lets them through. */
export function emulatedId(suffix: string): string {
    return `${EMULATED_ID_PREFIX}${suffix.padStart(4, "0")}`;
}

export const EMULATED_DOCUMENT = {
    documentId: emulatedId("d01"),
    workspaceId: emulatedId("a01"),
    partStudioId: emulatedId("e01"),
    assemblyId: emulatedId("e02")
} as const;

/** Whether a call's path, query or body names anything of the emulated document's. */
export function namesEmulatedDocument(text: string): boolean {
    return text.includes(EMULATED_ID_PREFIX);
}
