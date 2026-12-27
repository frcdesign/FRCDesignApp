/** Flex wheels built as `fs render` builds them, one of each construction, against their vendors' models. */

import { beforeAll, expect, it } from "vitest";
import { FLEX } from "../../../featurescripts/wheels/lib/flex.ts";
import { RECORDS } from "../../../featurescripts/wheels/wheelTables.ts";
import { loadConfig, type Config } from "../../src/cli/config.ts";
import { build, configuration, geometryEvaluator, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import type { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

let evaluator: Evaluator;
let wheel: StudioRef;

beforeAll(async () => {
    const config: Config = loadConfig(nodeFiles, process.cwd());
    evaluator = await geometryEvaluator(config);
    wheel = (await partSetStudios(config, "wheels"))[0]!;
}, 60_000);

it.each([
    ["straight spokes and a drafted hub", "wcp/WCP-1281"],
    ["tapered spokes", "wcp/WCP-1358"],
    ["a drafted rim", "am/am-3462"],
    ["pockets in a counterbore, and a nub bore", "am/am-3563"],
    ["swept spokes and fins", "doc/swyft-2.5in"],
    ["curved spokes and a stepped hub", "rev/REV-21-2029"],
    ["curved spokes and a MAXSpline bore", "rev/REV-21-6555"]
])("a wheel with %s is one part, its model's size and volume", (_, model) => {
    const record = RECORDS.wheel!.values().find((found) => found.wheel.model === model)!;
    const size = FLEX.sizes![model]!;
    const built = build(evaluator, wheel, configuration(wheel.studio, record.values));
    const solids = built.parts().map((body) => body.shape!.solid!);
    expect(solids).toHaveLength(1);
    const [lo, hi] = built.solids.bounds(solids);
    expect(Math.abs((hi[2] - lo[2]) * 1000 - size.width)).toBeLessThan(0.05);
    // Fins' round tips touch the diameter between them, so their box is smaller
    const across = Math.max(hi[0] - lo[0], hi[1] - lo[1]) * 1000;
    expect(across).toBeLessThan(size.diameter + 0.05);
    if (!model.includes("swyft")) expect(across).toBeGreaterThan(size.diameter - 0.05);
    expect(Math.abs((built.solids.volume(solids[0]!).volume * 1e9) / size.volume - 1)).toBeLessThan(FLEX.tolerance);
}, 60_000);
