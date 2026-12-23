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
    expect(views.map((view) => view.label)).toEqual(["Bearings: Bearing", "Bearings: Specialty Bearing", "FTC Bearings: Bearing"]);
});
