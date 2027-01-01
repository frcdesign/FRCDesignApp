/** Elevator hardware, each part built offline as `fs render` builds it: one solid, its vendor's size, its holes marked. */

import { beforeAll, expect, it } from "vitest";
import { RECORDS as CHAIN } from "../../../featurescripts/elevatorHardware/chainAttachmentTables.ts";
import { RECORDS as HARDWARE } from "../../../featurescripts/elevatorHardware/elevatorHardwareTables.ts";
import { RECORDS as PLATES } from "../../../featurescripts/elevatorHardware/elevatorPlateTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { markedHoles } from "../../src/cli/part-mesh.ts";
import { build, configuration, partSetStudios } from "../../src/cli/render.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

const INCH = 0.0254;

/** Each part's size, in inches, and how many holes it has in each set, from The Thrifty Bot's 2024 elevator CAD, WCP's and FRCDesignLib's of AndyMark's. */
const DRAWN: Record<string, [size: [number, number, number], holes: Record<string, number>]> = {
    TOP_BEARING_PLATE: [[4.5, 1.5, 0.25], { holes: 9, retention: 2 }],
    PLANETARY_PLATE: [[4.5, 2.875, 0.2362], { holes: 15, gearbox: 28 }],
    PLANETARY_SPACER: [[0.315, 0.315, 0.3937], {}],
    CROSSBAR_SPACER: [[0.375, 0.375, 1.375], {}],
    CHAIN_ATTACHMENT: [[1.375, 0.55, 1.2028], { tapped: 3 }],
    GUSSET: [[2.438, 2.438, 0.0984], { holes: 9 }],
    THIN_GUSSET: [[2.438, 2.438, 0.0984], { holes: 9 }],
    PULLEY: [[1.15, 1.15, 0.5643], {}],
    PULLEY_BRACKET: [[1, 2, 1.063], { tapped: 2, axleHoles: 2 }],
    TENSIONING_CAM: [[1.125, 1.125, 1], { tapped: 1 }],
    CLAMP_BASE: [[2, 2, 0.188], { tapped: 4, clamp: 6 }],
    CLAMP_TOP: [[2, 2, 0.125], { holes: 6 }],
    SPRING: [[1.9, 2.7, 1.25], { end: 1 }],
    SPRING_BRACKET: [[1, 1.188, 1.438], { tapped: 2, axleHoles: 1 }],
    SPRING_SPOOL: [[1.395, 1.395, 1.3], {}],
    SPRING_RETAINER: [[1.925, 1.925, 0.15], {}],
    HARDSTOP: [[1.989, 0.928, 0.25], { holes: 5 }],
    SPRING_KIT: [[2.7125, 4.001, 2.0255], { tapped: 4 }],
    CLIMBER_WINCH_KIT_2: [[5.5, 2.69, 3], { holes: 24, gearbox: 2 }],
    CLIMBER_WINCH_KIT_1_5: [[5.5, 2.19, 3], { holes: 16, gearbox: 2 }],
    CLIMBER_BEARING_KIT_2: [[3.241, 2.69, 2.433], {}],
    CLIMBER_BEARING_KIT_1_5: [[2.741, 2.19, 2.433], {}],
    CLIMBER_SLIDER_BLOCK: [[0.55, 1.839, 1.5], {}],
    CLIMBER_HOOK_KIT: [[4.813, 1.69, 4.187], {}]
};

const records = Object.entries({ ...HARDWARE, ...PLATES, ...CHAIN }).flatMap(([name, made]) =>
    made.values().map((record) => ({ name, record }))
);
let evaluator: Evaluator;
let studios: Map<string, Awaited<ReturnType<typeof partSetStudios>>[number]>;

beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    const sets = ["elevatorHardware", "elevatorPlates", "chainAttachments"].map((set) => partSetStudios(config, set));
    studios = new Map((await Promise.all(sets)).flat().map((ref) => [ref.studio.name, ref]));
}, 60_000);

it("has every part sold", () => {
    expect(records.map(({ record }) => record.key[1]).sort()).toEqual(Object.keys(DRAWN).sort());
});

it.each(records.map((each) => [each.record.part.partNumber, each] as const))("%s is its vendor's size, with its holes marked", (_, { name, record }) => {
    const studio = studios.get(name)!;
    const [size, holes] = DRAWN[record.key[1]!]!;
    const model = build(evaluator, studio, configuration(studio.studio, record.values));
    try {
        expect(model.parts()).toHaveLength(1);
        const [min, max] = model.solids.bounds(model.parts().map((body) => body.shape!.solid!));
        expect(max.map((most, i) => (most - min[i]!) / INCH)).toEqual(size.map((each) => expect.closeTo(each, 2)));
        const counts: Record<string, number> = {};
        for (const { set } of markedHoles(model)) counts[set] = (counts[set] ?? 0) + 1;
        expect(counts).toEqual(holes);
    } finally {
        model.solids.dispose();
    }
});
