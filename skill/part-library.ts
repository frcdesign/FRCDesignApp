import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { loadConfig } from "../fs/src/cli/config.ts";
import { featureDialog } from "../fs/src/cli/live-dialog.ts";
import { offlinePartSet } from "../fs/src/cli/parts.ts";
import { sourcesOf } from "../fs/src/cli/render-source.ts";
import { nodeFiles } from "../fs/src/util/node-files.ts";
import { OPERATIONS } from "./src/assembly/operations.ts";
import {
    type CheckScripts,
    type Electrical,
    FEATURES,
    type LibraryPart,
    type PartLibrary,
    type PartRecord
} from "./src/library.ts";

/** The checkout's part sets (or those named), as `fs release` would release them. Calls no Onshape. */
export async function partLibrary(
    root: string,
    version: string,
    sets?: readonly string[]
): Promise<PartLibrary> {
    const config = loadConfig(nodeFiles, root);
    const parts: Record<string, LibraryPart> = {};
    const { files, ...folders } = await sourcesOf(config, [
        OPERATIONS,
        ...Object.values(FEATURES).map((path) => `featurescripts/${path}`)
    ]);
    for (const partSet of config.parts) {
        if (sets && !sets.includes(partSet.name)) continue;
        const { studios, catalog, renderSource } = await offlinePartSet(
            config,
            partSet,
            partSet.name
        );
        Object.assign(files, renderSource.files);
        const devices = (catalog.electronics ?? []) as ({
            studio: string;
        } & Electrical)[];
        for (const [key, source] of Object.entries(renderSource.studios)) {
            parts[`${partSet.name}/${key}`] = {
                set: partSet.title,
                program: partSet.name.startsWith("ftc") ? "FTC" : "FRC",
                featureModule: source.featureModule,
                studio: source.studio,
                ...(partSet.name.startsWith("block") && { isBlock: true }),
                ...electricalOf(devices.find(({ studio }) => studio === key)),
                records: (studios[key].records ?? []) as PartRecord[]
            };
        }
    }
    const project = config.project(nodeFiles);
    const dialogs = Object.fromEntries(
        Object.entries(FEATURES).map(([name, path]) => [
            name,
            featureDialog(
                project,
                config.stdDir,
                `${config.codeDir}/${path}`,
                name
            )
        ])
    ) as PartLibrary["dialogs"];
    return {
        version,
        ...folders,
        files,
        parts,
        dialogs,
        checks: checkScripts(join(root, "skill/checks"))
    };
}

function checkScripts(folder: string): CheckScripts {
    const read = (path: string) => readFileSync(join(folder, path), "utf-8");
    return {
        setup: read("setup.js"),
        ours: Object.fromEntries(
            readdirSync(join(folder, "ours")).map((file) => [
                basename(file, ".js"),
                read(`ours/${file}`)
            ])
        ),
        retired: JSON.parse(read("retired.json")) as Record<string, string>
    };
}

function electricalOf(
    device: Electrical | undefined
): Pick<LibraryPart, "electrical"> {
    if (!device) return {};
    const { role, terminals, wireRoom, beam } = device;
    return { electrical: { role, terminals, wireRoom, beam } };
}
