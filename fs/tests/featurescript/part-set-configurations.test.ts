/**
 * Checks the part sets' configurations read back, as their previews read them (configurations.ts), offer each of
 * their records: every configuration a studio's manifest lists shows its own choices, and nothing else.
 */

import { fileURLToPath } from "node:url";

import { expect, it } from "vitest";

import { loadConfig } from "../../src/cli/config.ts";
import { parseConfiguration } from "../../src/cli/configurations.ts";
import { loadPartSetViews, runDefinition } from "../../src/cli/configurations-node.ts";
import { type ConfiguredStudio, configuredStudios, inputShows } from "../../src/cli/configured-studios.ts";
import { discontinuedParts, STORES } from "../../src/cli/stores.ts";
import { nodeFiles } from "../../src/util/node-files.ts";
import { join } from "../../src/util/path.ts";

const ROOT = nodeFiles.resolve(fileURLToPath(new URL("../../..", import.meta.url)));
const CONFIG = loadConfig(nodeFiles, ROOT);

const studios: [string, ConfiguredStudio][] = [];
for (const partSet of CONFIG.parts) {
    const definition = join(CONFIG.codeDir, partSet.folder, partSet.definition!);
    for (const studio of configuredStudios(await runDefinition(nodeFiles, definition))) {
        studios.push([`${partSet.name}-${studio.name}`, studio]);
    }
}

it.each(studios)("each configuration shows its own choices: %s", (_, studio) => {
    const configuration = parseConfiguration(studio.configurationBody());
    // What's typed in has no options to combine, so shows its default
    const typed = studio.configuredInputs().filter((input) => input.typed);
    for (const combination of studio.combinations()) {
        const state = configuration.state(new Map(Object.entries(combination)));
        const shown = typed.filter((input) => inputShows(input, combination)).map((input) => [input.id, input.defaultOption]);
        const expected = { ...combination, ...Object.fromEntries(shown) };
        expect(Object.fromEntries(state.map((item) => [item.input.id, item.value]))).toEqual(expected);
    }
});

it("a part set's feature studio previews its studios", async () => {
    const views = await loadPartSetViews(CONFIG, nodeFiles, join(CONFIG.codeDir, "bearings", "bearings.fs"));
    expect(views.map((view) => view.label)).toEqual(["Bearings: Bearing", "Bearings: Thrust Bearing", "FTC Bearings: Bearing"]);
});

// REV no longer sells these screws, so their links fall back to a search
const WITHOUT_PAGES = ["REV-29-1221-PK100", "REV-29-1237"];

it("every part a synced store or McMaster-Carr sells links to its page, not a search", () => {
    const searched: string[] = [];
    for (const partSet of CONFIG.parts) {
        const manifest = JSON.parse(nodeFiles.readText(join(CONFIG.codeDir, partSet.folder, `${partSet.name}.gen.json`)));
        for (const studio of Object.values<any>(manifest.studios)) {
            for (const { vendor, partNumber, url } of studio.records ?? []) {
                // SDS's store refuses automated reads
                if (!vendor || !partNumber || vendor === "SDS") continue;
                if (!url || url.includes("search")) searched.push(partNumber);
            }
        }
    }
    expect([...new Set(searched)].sort()).toEqual(WITHOUT_PAGES);
});

it("every part its vendor has discontinued says so in its part number", () => {
    const isDiscontinued = discontinuedParts(nodeFiles, CONFIG.codeDir);
    const unmarked: string[] = [];
    for (const partSet of CONFIG.parts) {
        const manifest = JSON.parse(nodeFiles.readText(join(CONFIG.codeDir, partSet.folder, `${partSet.name}.gen.json`)));
        for (const studio of Object.values<any>(manifest.studios)) {
            for (const { partNumber } of studio.records ?? []) {
                if (partNumber && STORES.some(({ vendor }) => isDiscontinued(vendor, partNumber))) unmarked.push(partNumber);
            }
        }
    }
    expect(unmarked).toEqual([]);
});
