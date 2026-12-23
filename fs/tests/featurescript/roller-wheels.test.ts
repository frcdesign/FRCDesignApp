/** The omni and mecanum wheels, built offline: each is one part, its vendor's size, colored, with hands that mirror. */

import { beforeAll, expect, it } from "vitest";
import { kindOf } from "../../../featurescripts/wheels/lib/kinds.ts";
import { RECORDS, type Record as WheelRecord } from "../../../featurescripts/wheels/wheelTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { metadata } from "../../src/cli/part-mesh.ts";
import { buildStudio, configuration } from "../../src/cli/render-part.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

// Durometers differ only in color, so one of each model is built
const WHEELS = new Map<string, WheelRecord>();
for (const record of RECORDS.wheel!.values()) {
    const { model } = record.wheel;
    if (["omni", "mecanum"].includes(kindOf(model)!.id) && !WHEELS.has(model)) WHEELS.set(model, record);
}

let evaluator: Evaluator;
let studio: StudioRef;

beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    studio = (await partSetStudios(config, "wheels"))[0]!;
}, 60_000);

it.each([...WHEELS])("builds %s as one part of its vendor's size", (name, record) => {
    const model = buildStudio(evaluator, "wheels/wheels.fs", studio.studio, configuration(studio.studio, record.values));
    const { parts, bounds } = metadata(model) as { parts: { volume: number; partNumber: string; faceAppearances: string[] }[]; bounds: { size: number[] } };
    const { sizes, tolerance } = kindOf(name)!;
    const { diameter, width, volume } = sizes![name]!;
    expect(parts).toHaveLength(1);
    expect(parts[0]!.partNumber).toBe(record.wheel.partNumber);
    expect(parts[0]!.faceAppearances).toContain(record.wheel.color!.toLowerCase());
    // An odd count of rollers doesn't span the wheel, so only the roller on X shows its radius
    expect(Math.abs(bounds.size[0]! * 1000 - diameter)).toBeLessThan(diameter * 0.05);
    expect(Math.abs(bounds.size[2]! * 1000 - width)).toBeLessThan(0.1);
    expect(Math.abs((parts[0]!.volume * 1e9) / volume - 1)).toBeLessThan(tolerance);
}, 60_000);

it("gives a wheel's two hands rollers leaning opposite ways, and nothing else apart", () => {
    const hands = [...WHEELS.keys()].filter((name) => kindOf(name)!.id === "mecanum");
    expect(hands).toHaveLength(14);
    for (let i = 0; i < hands.length; i += 2) {
        const [left, right] = [hands[i]!, hands[i + 1]!].map((name) => kindOf(name)!.fields(kindOf(name)!.sizes![name] as never, WHEELS.get(name)!.wheel));
        const mirrored = JSON.stringify(left).replace(/(\\"tilt\\" : )(-?)45/g, (_, field: string, minus: string) => `${field}${minus ? "" : "-"}45`);
        expect(mirrored).toBe(JSON.stringify(right));
    }
});
