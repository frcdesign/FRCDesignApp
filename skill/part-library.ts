import { loadConfig } from "../fs/src/cli/config.ts";
import { offlinePartSet } from "../fs/src/cli/parts.ts";
import { nodeFiles } from "../fs/src/util/node-files.ts";
import type { LibraryPart, PartLibrary, PartRecord } from "./src/library.ts";

/** The checkout's part sets (or those named), as `fs release` would release them. Calls no Onshape. */
export async function partLibrary(
    root: string,
    version: string,
    sets?: readonly string[]
): Promise<PartLibrary> {
    const config = loadConfig(nodeFiles, root);
    const parts: Record<string, LibraryPart> = {};
    const files: Record<string, string> = {};
    let folders = { codeDir: "", stdDir: "" };
    for (const partSet of config.parts) {
        if (sets && !sets.includes(partSet.name)) continue;
        const { studios, renderSource } = await offlinePartSet(
            config,
            partSet,
            partSet.name
        );
        const { codeDir, stdDir } = renderSource;
        folders = { codeDir, stdDir };
        Object.assign(files, renderSource.files);
        for (const [key, source] of Object.entries(renderSource.studios)) {
            parts[`${partSet.name}/${key}`] = {
                set: partSet.title,
                program: partSet.name.startsWith("ftc") ? "FTC" : "FRC",
                featureModule: source.featureModule,
                studio: source.studio,
                ...(partSet.name.startsWith("block") && { isBlock: true }),
                records: (studios[key].records ?? []) as PartRecord[]
            };
        }
    }
    return { version, ...folders, files, parts };
}
