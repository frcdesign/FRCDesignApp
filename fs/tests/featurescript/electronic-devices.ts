/** What the electronics' and the sensors' tests share: each device built offline as `fs render` builds it, and measured. */

import { beforeAll, expect, it } from "vitest";
import type { Device } from "../../../featurescripts/electronics/electronicTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { build, configuration, partSetStudios } from "../../src/cli/render.ts";
import { toPlain, type GeometryModel } from "../../src/eval/geometry.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

export const corners = (x: number, y: number): [number, number][] => [
    [-x, -y],
    [x, -y],
    [-x, y],
    [x, y]
];

export interface Measured {
    low: number[];
    high: number[];
    diameter?: number;
    holes?: [number, number][];
    /** Where along its holes to look, 2 mm up unless they're counterbored there. */
    height?: number;
    /** Whether its holes are slots, which open toward its middle. */
    isSlotted?: boolean;
    /** Where a sensor looks from, and which way. */
    beam?: { from: number[]; along: number[] };
}

// The Power Distribution Panel 2.0 alone takes 35 seconds, and over twice that on a slow machine
const BUILD_LIMIT = { timeout: 180_000 };

/**
 * Tests that each of a part set's devices is one solid with its measured size, holes and properties. Returns what builds a
 * studio, once, in the test that first asks for it.
 */
export function testDevices(set: string, devices: Device[], measured: Record<string, Measured>): (studio: string) => GeometryModel {
    let refs: Awaited<ReturnType<typeof partSetStudios>>;
    let evaluator: Evaluator;
    beforeAll(async () => {
        const config = loadConfig(nodeFiles, process.cwd());
        await loadGeometryKernel();
        evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
        refs = await partSetStudios(config, set);
    }, 60_000);

    const models = new Map<string, GeometryModel>();
    const built = (studio: string): GeometryModel => {
        const ref = refs.find((each) => each.studio.name === studio)!;
        const model = models.get(studio) ?? build(evaluator, ref, configuration(ref.studio, {}));
        models.set(studio, model);
        return model;
    };

    it("measures every device", () => {
        expect(refs.map(({ studio }) => studio.name).sort()).toEqual(Object.keys(measured).sort());
        expect(devices.map(({ studio }) => studio).sort()).toEqual(Object.keys(measured).sort());
    });

    it.each(devices.map((device) => [device.name, device] as const))("%s is one solid with its size, holes and properties", BUILD_LIMIT, (_, device) => {
        const model = built(device.studio);
        const parts = model.parts();
        expect(parts).toHaveLength(1);
        const solid = parts[0]!.shape!.solid!;
        expect(model.solids.pieces(solid)).toHaveLength(1);

        const { low, high, diameter, holes = [], height = 2, isSlotted } = measured[device.studio]!;
        const [lo, hi] = model.solids.bounds([solid]);
        [0, 1, 2].forEach((axis) => {
            expect(lo[axis]! * 1000).toBeCloseTo(low[axis]!, 1);
            expect(hi[axis]! * 1000).toBeCloseTo(high[axis]!, 1);
        });
        for (const [x, y] of holes) {
            // Open at its middle, and solid just past its edge
            const at = (offset: number): [number, number, number] => [(x + offset) / 1000, y / 1000, height / 1000];
            expect(model.solids.holds(solid, at(diameter! / 2 - 0.05), 1e-7), `${x}, ${y}`).toBe(false);
            expect(model.solids.holds(solid, at(0), 1e-7), `${x}, ${y}`).toBe(false);
            expect(model.solids.holds(solid, at(-diameter! / 2 + 0.05), 1e-7), `${x}, ${y}`).toBe(false);
            const past = diameter! / 2 + 0.05;
            for (const offset of isSlotted ? [Math.sign(x) * past] : [past, -past]) {
                expect(model.solids.holds(solid, at(offset), 1e-7), `${x}, ${y}`).toBe(true);
            }
        }

        const property = (key: string) => {
            const value = parts[0]!.properties.get(key);
            return value === undefined ? undefined : toPlain(value);
        };
        expect(property("NAME")).toBe(device.name);
        expect(property("PART_NUMBER")).toBe(device.partNumber);
        expect(property("MASS_OVERRIDE")).toBeCloseTo(device.mass, 6);
    });

    it.each(devices.filter(({ holes }) => holes).map((device) => [device.name, device] as const))("%s has its mounting holes marked", BUILD_LIMIT, (_, device) => {
        const { diameter, holes } = measured[device.studio]!;
        const marked = built(device.studio)
            .attributes.map(({ value }) => toPlain(value) as Record<string, unknown> | undefined)
            .filter((attribute) => typeof attribute === "object" && "holeDiameter" in attribute);
        expect(marked).toHaveLength(holes!.length);
        for (const hole of marked) expect((hole!.holeDiameter as number) * 1000).toBeCloseTo(diameter!, 2);
    });

    return built;
}
