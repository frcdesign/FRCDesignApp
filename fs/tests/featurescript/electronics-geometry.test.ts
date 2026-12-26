/**
 * The electronics, built offline as `fs render` builds them (on brepkit): each device is one solid, the size of its
 * vendor's STEP file or drawing, with its mounting holes where they are, and its vendor's part number and weight.
 */

import { beforeAll, expect, it } from "vitest";
import { DEVICES, STUDIOS } from "../../../featurescripts/electronics/electronicTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { build, configuration, partSetStudios } from "../../src/cli/render.ts";
import { toPlain, type GeometryModel } from "../../src/eval/geometry.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

const BUILT = new Map<string, GeometryModel>();

beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    const evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    for (const ref of await partSetStudios(config, "electronics")) {
        BUILT.set(ref.studio.name, build(evaluator, ref, configuration(ref.studio, {})));
    }
}, 180_000);

const corners = (x: number, y: number): [number, number][] => [
    [-x, -y],
    [x, -y],
    [-x, y],
    [x, y]
];

/** In mm: each device's lowest and highest corners, and its mounting holes' diameter and centers. */
const MEASURED: Record<string, { low: number[]; high: number[]; diameter?: number; holes?: [number, number][] }> = {
    // SYSTEMCORE_SIMPLIFIED_STEP.step
    systemCore: { low: [-67.75, -35.75, 0], high: [67.75, 35.75, 28.62], diameter: 4.5, holes: corners(64, 32) },
    // REV-11-1850.STEP. Its levers' edges are drawn straight, so they stop 0.4 mm short of its bowed ones.
    powerDistributionHub: { low: [-55.96, -114.41, 0], high: [55.96, 112.71, 39.72], diameter: 5, holes: corners(50.8, 107.95) },
    // REV-11-1956.STEP, its levers likewise
    miniPowerModule: { low: [-23.81, -43.26, 0], high: [23.81, 42.86, 29.5], diameter: 5, holes: corners(19.05, 38.1) },
    // REV-11-2158.STEP, without its data port's plug
    sparkMax: { low: [-40.62, -17.25, 0], high: [40.62, 17.25, 25] },
    // ES17-12.pdf
    battery: { low: [-90.5, -38, 0], high: [90.5, 38, 167] },
    // bussmann-series-180.pdf, its trip button above the 1.44 in it gives for its cover
    mainBreaker: { low: [-24.13, -36.71, 0], high: [24.13, 36.71, 41.5], diameter: 6.6, holes: [[-13.34, 28.32], [15.4, -28.32]] },
    // VH-109-DR.pdf, with its power connector
    radio: { low: [-57.47, -27, 0], high: [59.67, 27, 30.05] },
    // werma-206-x00-00.pdf
    signalLight: { low: [-28.5, -28.5, -34], high: [28.5, 28.5, 53] }
};

it("measures every device", () => {
    expect([...BUILT.keys()].sort()).toEqual(Object.keys(MEASURED).sort());
    expect(Object.keys(STUDIOS).sort()).toEqual(Object.keys(MEASURED).sort());
});

it.each(DEVICES.map((device) => [device.name, device] as const))("%s is one solid with its size, holes and properties", (_, device) => {
    const model = BUILT.get(device.studio)!;
    const parts = model.parts();
    expect(parts).toHaveLength(1);
    const solid = parts[0]!.shape!.solid!;
    expect(model.solids.pieces(solid)).toHaveLength(1);

    const { low, high, diameter, holes = [] } = MEASURED[device.studio]!;
    const [lo, hi] = model.solids.bounds([solid]);
    [0, 1, 2].forEach((axis) => {
        expect(lo[axis]! * 1000).toBeCloseTo(low[axis]!, 1);
        expect(hi[axis]! * 1000).toBeCloseTo(high[axis]!, 1);
    });
    for (const [x, y] of holes) {
        // Open at its middle, and solid just past its edge
        const at = (offset: number): [number, number, number] => [(x + offset) / 1000, y / 1000, 0.002];
        expect(model.solids.holds(solid, at(diameter! / 2 - 0.05), 1e-7), `${x}, ${y}`).toBe(false);
        expect(model.solids.holds(solid, at(0), 1e-7), `${x}, ${y}`).toBe(false);
        expect(model.solids.holds(solid, at(-diameter! / 2 + 0.05), 1e-7), `${x}, ${y}`).toBe(false);
        expect(model.solids.holds(solid, at(diameter! / 2 + 0.05), 1e-7), `${x}, ${y}`).toBe(true);
        expect(model.solids.holds(solid, at(-diameter! / 2 - 0.05), 1e-7), `${x}, ${y}`).toBe(true);
    }

    const property = (key: string) => toPlain(parts[0]!.properties.get(key)!);
    expect(property("NAME")).toBe(device.name);
    expect(property("DESCRIPTION")).toBe(device.name);
    expect(property("PART_NUMBER")).toBe(device.partNumber);
    expect(property("MASS_OVERRIDE")).toBeCloseTo(device.mass, 6);
});
