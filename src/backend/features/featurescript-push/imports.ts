/**
 * FeatureScript imports in the two spellings the push button meets: by path,
 * as git keeps them, and by element id, as Onshape holds them. The same rules
 * as `fs/src/cli/state.ts`, without Node, so the Worker and the build share
 * them.
 */

// import(path : "<element id>", version : "<id>"), namespaced or not
const ID_IMPORT =
    /(\bimport\s*\(\s*path\s*:\s*")([0-9a-f]{24})("\s*,\s*version\s*:\s*")([0-9a-f]{24})(")/g;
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
 * What a fingerprint is taken of: line endings and import versions don't
 * count, since Onshape manages the versions itself.
 */
export function normalize(code: string): string {
    return code
        .replace(/\r\n?/g, "\n")
        .replace(PATH_IMPORT, "$1$2$3$5")
        .replace(ID_IMPORT, "$1$2$3$5");
}

/** SHA-256 of the normalized code, as hex. */
export async function fingerprint(code: string): Promise<string> {
    const digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(normalize(code))
    );
    return Array.from(new Uint8Array(digest), (byte) =>
        byte.toString(16).padStart(2, "0")
    ).join("");
}

/** The file name a tab is paired with, as `fs` names a studio's file. */
export function fileNameOfTab(tabName: string, isStudio: boolean): string {
    return isStudio && !tabName.endsWith(".fs") ? `${tabName}.fs` : tabName;
}
