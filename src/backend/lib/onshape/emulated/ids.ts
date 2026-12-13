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

/** A document the emulated one takes parts from, linked as its parent by Testing's **Add links**. */
export const EMULATED_PARENT = {
    documentId: emulatedId("d02"),
    workspaceId: emulatedId("a02"),
    partStudioId: emulatedId("e03")
} as const;

/** A document that takes from the emulated one, linked as its child by **Add links**. */
export const EMULATED_CHILD = {
    documentId: emulatedId("d03"),
    workspaceId: emulatedId("a03"),
    assemblyId: emulatedId("e04")
} as const;

/** The document of Testing's **Add group**, a made-up library group whose tabs sit in folders. */
export const EMULATED_FOLDER_GROUP = {
    documentId: emulatedId("d04"),
    versionId: emulatedId("b04")
} as const;

/** Sent on the app's API calls while it emulates a launch, so a caller signed out of Onshape is let in. */
export const EMULATION_HEADER = "X-Emulate-Onshape";

/** Whether a call's path, query or body names anything of the emulated document's. */
export function namesEmulatedDocument(text: string): boolean {
    return text.includes(EMULATED_ID_PREFIX);
}
