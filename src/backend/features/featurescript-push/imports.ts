/**
 * FeatureScript imports in the two spellings the push button meets: by path,
 * as git keeps them, and by element id, as Onshape holds them, and the push
 * record `fs` writes. The same rules as `fs/src/cli/state.ts` and
 * `fs/src/cli/push-record.ts`, without Node, so the Worker and the build share
 * them.
 */

// import(path : "<element id>", version : "<id>"), namespaced or not
const ID_IMPORT =
    /(\bimport\s*\(\s*path\s*:\s*")([0-9a-f]{24})("\s*,\s*version\s*:\s*")([0-9a-f]{24})(")/g;
// The same, grouped as `fs/src/cli/state.ts` groups it, for `contentHash`
const SAME_DOCUMENT_IMPORT =
    /(\bimport\s*\(\s*path\s*:\s*"([0-9a-f]{24})"\s*,\s*version\s*:\s*")([0-9a-f]{24})(")/g;
// import(path : "core/utils.fs", version : ""), of a studio or an image in the code folder
const PATH_IMPORT =
    /(\bimport\s*\(\s*path\s*:\s*")((?!onshape\/)[^"]+\.(?:fs|svg|png))("\s*,\s*version\s*:\s*")([^"]*)(")/g;

/** The code folder paths a file imports. */
export function pathImports(code: string): string[] {
    return [...code.matchAll(PATH_IMPORT)].map((match) => match[2]);
}

/** Onshape's spelling as git's: id imports of known tabs become path imports. */
export function idImportsToPaths(
    code: string,
    pathOf: ReadonlyMap<string, string>
): string {
    return code.replace(
        ID_IMPORT,
        (whole, start: string, id: string, middle: string, _v, end: string) => {
            const path = pathOf.get(id);
            return path === undefined ? whole : start + path + middle + end;
        }
    );
}

/** Git's spelling as Onshape's: each path becomes its tab and that tab's version. */
export function pathImportsToIds(
    code: string,
    targets: ReadonlyMap<string, { elementId: string; version: string }>
): string {
    return code.replace(
        PATH_IMPORT,
        (_, start: string, path: string, middle: string, _v, end: string) => {
            const target = targets.get(path);
            if (target === undefined) {
                throw new Error(`Imports ${path}, which has no tab`);
            }
            return start + target.elementId + middle + target.version + end;
        }
    );
}

/**
 * `contentHash` in `fs/src/cli/state.ts`, without Node: SHA-256 hex of the
 * code with known tabs' imports as paths, line endings as LF and import
 * versions dropped. A push record's hash is checked by both, so they must
 * agree (`scripts/featurescripts-bundle.test.ts`).
 */
export async function contentHash(
    code: string,
    pathOf: ReadonlyMap<string, string> = new Map()
): Promise<string> {
    const normalized = code
        .replace(/\r\n?/g, "\n")
        .replace(SAME_DOCUMENT_IMPORT, (whole, _start, id: string) => {
            const path = pathOf.get(id);
            return path === undefined
                ? whole
                : `import(path : "${path}", version : ""`;
        })
        .replace(SAME_DOCUMENT_IMPORT, "$1$4")
        .replace(PATH_IMPORT, "$1$2$3$5");
    const digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(normalized)
    );
    return Array.from(new Uint8Array(digest), (byte) =>
        byte.toString(16).padStart(2, "0")
    ).join("");
}

/** Which branch last pushed a studio, and the content hash of what it pushed. */
export interface PushRecord {
    branch: string;
    hash: string;
}

const RECORD_LINE =
    /\r?\n\/\/ Pushed by fs from (\S+): ([0-9a-f]{64})[ \t\r\n]*$/;

export function withRecord(code: string, record: PushRecord): string {
    return `${code}\n// Pushed by fs from ${record.branch}: ${record.hash}`;
}

/** A studio's contents without its push record, and the record, if any. */
export function splitRecord(code: string): {
    code: string;
    record: PushRecord | undefined;
} {
    const match = RECORD_LINE.exec(code);
    if (match === null) return { code, record: undefined };
    return {
        code: code.slice(0, match.index),
        record: { branch: match[1], hash: match[2] }
    };
}

/** The file name a tab is paired with, as `fs` names a studio's file. */
export function fileNameOfTab(tabName: string, isStudio: boolean): string {
    return isStudio && !tabName.endsWith(".fs") ? `${tabName}.fs` : tabName;
}
