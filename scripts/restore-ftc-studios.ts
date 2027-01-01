/**
 * Once, for the releases of FTC bearings and fasteners on 2027-01-01: puts back the code of the Feature Studios they
 * deprecated, which they wrote the new version over. Does nothing where that's done.
 */

import { fileURLToPath } from "node:url";
import {
    type Config,
    type Document,
    loadConfig
} from "../fs/src/cli/config.ts";
import { onshapeRemote } from "../fs/src/cli/main.ts";
import {
    atVersion,
    deprecatedName,
    releaseStudioCode
} from "../fs/src/cli/release.ts";
import type { Remote } from "../fs/src/cli/remote.ts";
import { ElementPath } from "../fs/src/onshape-api/paths.ts";
import { nodeFiles } from "../fs/src/util/node-files.ts";

const DAMAGED = [
    {
        document: "configlib-shafts",
        studio: "bearings.fs",
        before: "FTC Bearings - v1.2.0",
        wrote: "FTC Bearings - v2.0.0"
    },
    {
        document: "configlib-fasteners",
        studio: "fasteners.fs",
        before: "FTC Fasteners - v1.3.2",
        wrote: "FTC Fasteners - v2.0.0"
    }
];

/** Restores what `remoteFor` reaches, and answers the studios written. */
export async function restore(
    config: Config,
    remoteFor: (document: Document) => Remote,
    damaged = DAMAGED
): Promise<string[]> {
    const restored: string[] = [];
    const backend = remoteFor(config.backendDocument);
    const workspace =
        config.backendDocument.instance ??
        (await backend.defaultWorkspace(config.backendDocument.documentId));
    const versions = await backend.versions(workspace);
    for (const { document: name, studio, before, wrote } of damaged) {
        const document = config.documents.find((each) => each.name === name)!;
        const remote = remoteFor(document);
        const frontend =
            document.instance ??
            (await remote.defaultWorkspace(document.documentId));
        // By its code, as Onshape's listing can give either name
        const holding = new Map<string, string>();
        for (const each of await remote.listStudios(frontend)) {
            if (![studio, deprecatedName(studio)].includes(each.name)) continue;
            const [now, code] = [
                await remote.tabName(frontend, each.elementId),
                await remote.pull(frontend, each.elementId)
            ];
            console.log(
                `${each.elementId}: listed as ${each.name}, named ${now}, ` +
                    `${/^ \* (.* - v.*)$/m.exec(code)?.[1]}`
            );
            for (const release of [before, wrote]) {
                if (code.includes(` * ${release}\n`)) {
                    holding.set(release, each.elementId);
                }
            }
        }
        const old = holding.get(wrote) ?? holding.get(before);
        if (!old) throw new Error(`${name} has no ${studio} to restore.`);
        if ((await remote.tabName(frontend, old)) !== deprecatedName(studio)) {
            await remote.rename(frontend, old, deprecatedName(studio));
            console.log(`Renamed it ${deprecatedName(studio)}.`);
        }
        if (!holding.has(wrote)) {
            console.log(`${name} has ${before} already.`);
            continue;
        }
        const version = versions.find((each) => each.name === before);
        if (!version) throw new Error(`The backend has no ${before}.`);
        const instance = atVersion(workspace, version);
        const source = (await backend.listStudios(instance)).find(
            (each) => each.name === studio
        );
        if (!source) throw new Error(`${before} has no ${studio}.`);
        const code = releaseStudioCode(
            before,
            await backend.latestStdVersion(),
            ElementPath.fromInstance(instance, source.elementId),
            source.microversionId,
            config.github
        );
        try {
            await remote.push(frontend, old, code);
        } catch (error) {
            // Onshape can take the code and never answer
            if (
                !(await remote.pull(frontend, old)).includes(` * ${before}\n`)
            ) {
                throw error;
            }
        }
        console.log(`Put ${before} back in ${name}.`);
        restored.push(name);
    }
    return restored;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const config = loadConfig(nodeFiles, process.cwd());
    await restore(config, (document) => onshapeRemote(false, document));
}
