/** The small parts, built offline as `fs render` builds them: each one solid, of its CAD's size and volume, its holes marked. */

import { beforeAll, expect, it } from "vitest";
import { RECORDS as ACTUATORS } from "../../../featurescripts/smallParts/actuatorTables.ts";
import { RECORDS as BELT_TENSIONERS } from "../../../featurescripts/smallParts/beltTensionerTables.ts";
import { RECORDS as BREAKER_SHROUDS } from "../../../featurescripts/smallParts/breakerShroudTables.ts";
import { RECORDS as BUMPER_HARDWARE } from "../../../featurescripts/smallParts/bumperHardwareTables.ts";
import { RECORDS as LATCHES } from "../../../featurescripts/smallParts/latchTables.ts";
import { RECORDS as PNEUMATICS } from "../../../featurescripts/smallParts/pneumaticTables.ts";
import { RECORDS as ROLLER_INSERTS } from "../../../featurescripts/smallParts/rollerInsertTables.ts";
import { RECORDS as SERVOS } from "../../../featurescripts/smallParts/servoTables.ts";
import { RECORDS as CHAIN_BRACKETS } from "../../../featurescripts/smallParts/chainBracketTables.ts";
import { PARTS, RECORDS as SMALL_PARTS, type Type } from "../../../featurescripts/smallParts/smallPartTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { markedHoles, metadata } from "../../src/cli/part-mesh.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

const SETS = ["smallParts", "servos", "chainBrackets", "beltTensioners", "rollerInserts", "bumperHardware", "latches", "breakerShrouds", "actuators", "pneumatics"];

interface Measured {
    /** In inches, from FRCDesignLib's CAD. */
    size: [number, number, number];
    /** In cubic inches, where the CAD is solid. */
    volume?: number;
    holes: Record<string, number>;
}

const PROGRAMMABLE: Measured = { size: [2.5, 1.645, 1.764], holes: { holes: 6, output: 1 } };
const ACTUATOR_HOLES = { base: 1, rod: 1 };
const ACTUATOR_50: Measured = { size: [0.787, 0.713, 4.976], holes: ACTUATOR_HOLES };
const ACTUATOR_100: Measured = { size: [0.787, 0.713, 6.945], holes: ACTUATOR_HOLES };
const ACTUATOR_140: Measured = { size: [0.787, 0.713, 8.52], holes: ACTUATOR_HOLES };
/** Its nut is on its nose, and the CAD's loose rear nut is left out. */
const airCylinder = (stroke: number): Measured => ({ size: [0.94, 1.086, 4.53 + stroke], holes: { base: 1 } });
const CLAMP_HOLES = { tapped: 3, clamp: 4, side: 2 };
const MEASURED: Record<Type, Measured> = {
    HIGH_TORQUE_1_TURN_FEEDBACK: PROGRAMMABLE,
    HIGH_TORQUE_5_TURN_FEEDBACK: PROGRAMMABLE,
    HIGH_TORQUE_5_TURN: PROGRAMMABLE,
    HIGH_SPEED_1_TURN_FEEDBACK: PROGRAMMABLE,
    HIGH_SPEED_5_TURN_FEEDBACK: PROGRAMMABLE,
    HIGH_SPEED_5_TURN: PROGRAMMABLE,
    // Its CAD is wider by a bulge in each side
    NANO: { size: [0.472, 1.26, 1.217], holes: { holes: 4 } },
    SERVO_HORN: { size: [1.575, 1.575, 0.276], volume: 0.2361, holes: { holes: 6, tapped: 18 } },
    DOUBLE_SERVO_ARM: { size: [1.575, 0.512, 0.276], volume: 0.0994, holes: { holes: 2, tapped: 2 } },
    HEX_ADAPTER_ALUMINUM: { size: [0.512, 0.512, 0.754], volume: 0.0663, holes: {} },
    HEX_ADAPTER_ACETAL: { size: [0.512, 0.512, 0.744], volume: 0.0652, holes: {} },
    SERVO_GEAR: { size: [0.498, 0.501, 0.394], volume: 0.0464, holes: {} },
    RATCHET_GEAR: { size: [1, 0.991, 0.354], volume: 0.144, holes: {} },
    PAWL: { size: [0.795, 1.829, 0.354], volume: 0.2432, holes: {} },
    CHAIN_BRACKET_LEFT: { size: [1.75, 2, 1.25], volume: 0.4652, holes: { holes: 3 } },
    CHAIN_BRACKET_RIGHT: { size: [1.75, 2, 1.25], volume: 0.4652, holes: { holes: 3 } },
    BELT_TENSIONER: { size: [2, 1.5, 1], volume: 0.4117, holes: { holes: 1, post: 1 } },
    ROLLER_INSERT: { size: [0.74, 0.74, 2.25], volume: 0.4604, holes: { tapped: 1, shaft: 1 } },
    BUMPER_STUD: { size: [1.417, 1.417, 1.594], volume: 0.1366, holes: {} },
    BUMPER_NUT: { size: [0.68, 0.68, 0.344], volume: 0.0607, holes: {} },
    ZIP_TIE: { size: [0.394, 0.313, 0.138], volume: 0.0043, holes: {} },
    HEX_SHAFT: { size: [0.5, 0.541, 2.625], volume: 0.3686, holes: {} },
    CHAIN_IDLER: { size: [1.057, 1.057, 0.5], volume: 0.1817, holes: {} },
    BELT_IDLER_SMOOTH: { size: [1.181, 1.181, 0.915], volume: 0.5567, holes: {} },
    BELT_IDLER_14T: { size: [1.181, 1.181, 0.915], volume: 0.4372, holes: {} },
    BELT_CLAMP_9: { size: [1.125, 1.5, 0.888], volume: 1.1914, holes: CLAMP_HOLES },
    BELT_CLAMP_18: { size: [1.375, 1.5, 0.888], volume: 1.2938, holes: CLAMP_HOLES },
    OPEN_LOOP_TENSIONER_9: { size: [2.127, 2, 0.562], volume: 1.1532, holes: {} },
    OPEN_LOOP_TENSIONER_18: { size: [2.377, 2, 0.562], volume: 1.3199, holes: {} },
    ROPE_PULLEY_1625: { size: [1.5, 1.5, 0.498], holes: {} },
    ROPE_PULLEY_2: { size: [1.875, 1.875, 0.498], holes: {} },
    SNAP_LATCH: { size: [1, 3.438, 0.584], volume: 0.1853, holes: { holes: 3 } },
    BREAKER_SHROUD: { size: [2.905, 2.12, 1.619], volume: 2.5937, holes: { holes: 2 } },
    BREAKER_SHROUD_INSERTS_10: { size: [2.905, 2.12, 1.619], volume: 2.5856, holes: {} },
    BREAKER_SHROUD_INSERTS_14: { size: [2.905, 2.12, 1.619], volume: 2.5252, holes: {} },
    BREAKER_SHROUD_ZIP_TIE: { size: [2.905, 2.12, 1.619], volume: 2.563, holes: {} },
    ACTUATOR_50_FAST: ACTUATOR_50,
    ACTUATOR_100_FAST: ACTUATOR_100,
    ACTUATOR_140_FAST: ACTUATOR_140,
    ACTUATOR_50_MEDIUM: ACTUATOR_50,
    ACTUATOR_100_MEDIUM: ACTUATOR_100,
    ACTUATOR_140_MEDIUM: ACTUATOR_140,
    ACTUATOR_50_STRONG: ACTUATOR_50,
    ACTUATOR_100_STRONG: ACTUATOR_100,
    ACTUATOR_140_STRONG: ACTUATOR_140,
    AIR_CYLINDER_05: airCylinder(0.5),
    AIR_CYLINDER_2: airCylinder(2),
    AIR_CYLINDER_4: airCylinder(4),
    AIR_CYLINDER_6: airCylinder(6),
    AIR_CYLINDER_7: airCylinder(7),
    AIR_TANK: { size: [2.78, 2.78, 12.214], volume: 16.2567, holes: {} },
    COMPRESSOR: { size: [6, 2.233, 4.875], volume: 22.8957, holes: { holes: 4 } }
};

const records = Object.entries({ ...SMALL_PARTS, ...SERVOS, ...CHAIN_BRACKETS, ...BELT_TENSIONERS, ...ROLLER_INSERTS, ...BUMPER_HARDWARE, ...LATCHES, ...BREAKER_SHROUDS, ...ACTUATORS, ...PNEUMATICS }).flatMap(([name, made]) =>
    made.values().map((record) => ({ name, record }))
);
let evaluator: Evaluator;
const studios = new Map<string, StudioRef>();

beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    for (const ref of (await Promise.all(SETS.map((set) => partSetStudios(config, set)))).flat()) studios.set(ref.studio.name, ref);
}, 60_000);

it("offers every part in one set", () => {
    expect(records.map(({ record }) => record.key[1]).sort()).toEqual(Object.keys(PARTS).sort());
});

it.each(records.map((each) => [each.record.name, each] as const))("%s is its CAD's size, with its holes marked", (name, { name: studio, record }) => {
    const ref = studios.get(studio)!;
    const { size, volume, holes } = MEASURED[record.key[1] as Type];
    const model = build(evaluator, ref, configuration(ref.studio, record.values));
    try {
        const bodies = model.parts();
        expect(bodies).toHaveLength(1);
        const solid = bodies[0]!.shape!.solid!;
        expect(model.solids.pieces(solid)).toHaveLength(1);
        const [min, max] = model.solids.bounds([solid]);
        expect(max.map((most, i) => (most - min[i]!) / 0.0254)).toEqual(size.map((each) => expect.closeTo(each, 2)));
        const [part] = (metadata(model) as { parts: Record<string, any>[] }).parts;
        expect(part).toMatchObject({ name, ...(record.part.partNumber ? { partNumber: record.part.partNumber } : {}) });
        if (volume !== undefined) expect(Math.abs(part!.volume / 0.0254 ** 3 / volume - 1)).toBeLessThan(0.04);
        if (record.part.mass !== undefined) expect(part!.mass * 1000).toBeCloseTo(record.part.mass, 0);
        const counts: Record<string, number> = {};
        for (const { set } of markedHoles(model)) counts[set] = (counts[set] ?? 0) + 1;
        expect(counts).toEqual(holes);
    } finally {
        model.solids.dispose();
    }
});
