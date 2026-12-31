import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { loadConfig } from "../fs/src/cli/config.ts";
import { offlinePartSet } from "../fs/src/cli/parts.ts";
import { sourcesOf } from "../fs/src/cli/render-source.ts";
import { nodeFiles } from "../fs/src/util/node-files.ts";
import { OPERATIONS } from "./src/assembly/operations.ts";
import type {
    CheckScripts,
    Electrical,
    LibraryPart,
    PartLibrary,
    PartRecord
} from "./src/library.ts";

/** The checkout's part sets (or those named), as `fs release` would release them. Calls no Onshape. */
export async function partLibrary(
    root: string,
    version: string,
    sets?: readonly string[]
): Promise<PartLibrary> {
    const config = loadConfig(nodeFiles, root);
    const parts: Record<string, LibraryPart> = {};
    const { files, ...folders } = await sourcesOf(config, OPERATIONS);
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
    return {
        version,
        ...folders,
        files,
        parts,
        checks: checkScripts(join(root, "skill/checks")),
        models: models(join(root, "skill/models"))
    };
}

function models(folder: string): Record<string, string> {
    return Object.fromEntries(
        readdirSync(folder).map((file) => [
            basename(file, ".step"),
            readFileSync(join(folder, file), "utf-8")
        ])
    );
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
    const electrical = { role, terminals, wireRoom, beam };
    // The catalog's floats aren't plain numbers, and a kept model needs them to be
    return { electrical: JSON.parse(JSON.stringify(electrical)) as Electrical };
}
