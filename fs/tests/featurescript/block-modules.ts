/** Block modules built offline, for their tests to measure in inches. */

import { beforeAll, expect } from "vitest";
import { loadConfig } from "../../src/cli/config.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { type GeometryModel, toPlain } from "../../src/eval/geometry.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import type { Vec3 } from "../../src/eval/vectors.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

const INCH = 0.0254;

/** Checks that a built part's holes are each marked where there is one: a group's holes each say how many it has. */
export function expectHolesMarked(model: GeometryModel): Map<string, number> {
    const groups = new Map<string, { size: number; found: Set<number> }>();
    const threads = new Map<string, number>();
    for (const { value } of model.attributes) {
        const attribute = toPlain(value) as Record<string, unknown> | undefined;
        if (typeof attribute !== "object" || attribute?.holeFeatureCount === undefined) continue;
        const key = String(attribute.attributeId).replace(/hole-\d+$/, "");
        const group = groups.get(key) ?? { size: Number(attribute.holeFeatureCount), found: new Set() };
        groups.set(key, group);
        if (group.found.has(Number(attribute.holeNumber))) continue;
        group.found.add(Number(attribute.holeNumber));
        const thread = attribute.isTappedHole ? String(attribute.tapSize) : "clearance";
        threads.set(thread, (threads.get(thread) ?? 0) + 1);
    }
    for (const [key, { size, found }] of groups) expect(found.size, key).toBe(size);
    return threads;
}

export interface BlockModule {
    lo: Vec3;
    hi: Vec3;
    volume: number;
    name: unknown;
    vendor: unknown;
    /** How many holes are marked, by thread, or `clearance`. */
    holes: Map<string, number>;
    /** Each mate connector's origin and Z direction. */
    mateConnectors: { origin: Vec3; z: Vec3 }[];
}

/** Sets a test file up to build `studio`'s configurations, each once, checked to be one solid. */
export function blockModuleBuilder(partSet: string, studio: string): (choices: Record<string, string>) => BlockModule {
    let evaluator: Evaluator;
    let ref: StudioRef;
    beforeAll(async () => {
        const config = loadConfig(nodeFiles, process.cwd());
        await loadGeometryKernel();
        evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
        ref = (await partSetStudios(config, partSet)).find((each) => each.studio.name === studio)!;
    }, 60_000);

    const inches = (point: Vec3): Vec3 => point.map((value) => value / INCH) as Vec3;
    const measured = new Map<string, BlockModule>();
    return (choices) => {
        const combination = configuration(ref.studio, choices);
        const key = JSON.stringify(combination);
        const known = measured.get(key);
        if (known) return known;
        const model = build(evaluator, ref, combination);
        expect(model.parts()).toHaveLength(1);
        const part = model.parts()[0]!;
        const solid = part.shape!.solid!;
        const [lo, hi] = model.solids.bounds([solid]);
        const module: BlockModule = {
            lo: inches(lo),
            hi: inches(hi),
            volume: model.solids.volume(solid).volume / INCH ** 3,
            name: part.properties.get("NAME"),
            vendor: part.properties.get("VENDOR"),
            holes: expectHolesMarked(model),
            mateConnectors: model.mateConnectors().map(({ coordSystem }) => ({ origin: inches(coordSystem![0]), z: coordSystem![2] }))
        };
        model.solids.dispose();
        measured.set(key, module);
        return module;
    };
}

/** Checks a point to a thousandth of an inch or so, as the reference is measured. */
export function expectPoint(actual: Vec3, expected: Vec3): void {
    actual.forEach((value, i) => expect(value, `${actual.join(", ")} at ${i}`).toBeCloseTo(expected[i]!, 2));
}
