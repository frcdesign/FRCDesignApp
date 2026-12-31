/** The Description of each part set's parts, by building one of every studio's: a file of its own, as that takes minutes. */

import { beforeAll, expect, it } from "vitest";
import { loadConfig } from "../../src/cli/config.ts";
import { build, configuration, partSetStudios } from "../../src/cli/render.ts";
import { toPlain } from "../../src/eval/geometry.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";
import { join } from "../../src/util/path.ts";

const config = loadConfig(nodeFiles, process.cwd());
let evaluator: Evaluator;

beforeAll(async () => {
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
}, 60_000);

it.each(config.parts)("$name: a part's Description is its product page, or else its name", async ({ name, folder }) => {
    const wrong: string[] = [];
    const manifest = JSON.parse(nodeFiles.readText(join(config.codeDir, folder, `${name}.gen.json`)));
    for (const ref of await partSetStudios(config, name)) {
        const records: { url?: string; values: Record<string, string> }[] = manifest.studios[ref.studio.name].records ?? [];
        // A studio without records makes one product, whatever its options
        const samples = records.length ? [records.find(({ url }) => url), records.find(({ url }) => !url)] : [{ values: {} }];
        for (const sample of samples) {
            if (!sample) continue;
            const [part] = build(evaluator, ref, configuration(ref.studio, sample.values)).parts();
            const property = (key: string) => String(toPlain(part!.properties.get(key)!));
            const description = property("DESCRIPTION");
            const right = records.length ? description === (sample.url ?? property("NAME")) : description.startsWith("https://");
            if (!right) wrong.push(`${name}/${ref.studio.name}: ${description}`);
        }
    }
    expect(wrong).toEqual([]);
}, 240_000);
