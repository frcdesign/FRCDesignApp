/** Block modules built offline, for their tests to measure in inches. */

import { beforeAll, expect } from "vitest";
import { loadConfig } from "../../src/cli/config.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import type { Vec3 } from "../../src/eval/vectors.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

const INCH = 0.0254;

export interface BlockModule {
    lo: Vec3;
    hi: Vec3;
    volume: number;
    name: unknown;
    vendor: unknown;
    /** Each mate connector's origin and Z direction. */
    mateConnectors: { origin: Vec3; z: Vec3 }[];
}

/** Sets a test file up to build `studio`'s configurations, each checked to be one solid. */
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
    return (choices) => {
        const model = build(evaluator, ref, configuration(ref.studio, choices));
        expect(model.parts()).toHaveLength(1);
        const part = model.parts()[0]!;
        const solid = part.shape!.solid!;
        const [lo, hi] = model.solids.bounds([solid]);
        return {
            lo: inches(lo),
            hi: inches(hi),
            volume: model.solids.volume(solid).volume / INCH ** 3,
            name: part.properties.get("NAME"),
            vendor: part.properties.get("VENDOR"),
            mateConnectors: model.mateConnectors().map(({ coordSystem }) => ({ origin: inches(coordSystem![0]), z: coordSystem![2] }))
        };
    };
}

/** Checks a point to a thousandth of an inch or so, as the reference is measured. */
export function expectPoint(actual: Vec3, expected: Vec3): void {
    actual.forEach((value, i) => expect(value, `${actual.join(", ")} at ${i}`).toBeCloseTo(expected[i]!, 2));
}
