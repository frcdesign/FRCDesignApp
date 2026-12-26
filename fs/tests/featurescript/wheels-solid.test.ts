/** The revolved, flywheel, molded, Performance and pneumatic wheels built offline: each model one solid, its vendor's size and volume. */

import { beforeAll, expect, it } from "vitest";
import { REVOLVED } from "../../../featurescripts/wheels/lib/revolved.ts";
import { FLYWHEEL } from "../../../featurescripts/wheels/lib/flywheel.ts";
import { MOLDED } from "../../../featurescripts/wheels/lib/molded.ts";
import { PERFORMANCE } from "../../../featurescripts/wheels/lib/performance.ts";
import { PNEUMATIC } from "../../../featurescripts/wheels/lib/pneumatic.ts";
import { TREADS } from "../../../featurescripts/wheels/lib/treads.ts";
import { CATALOG, RECORDS } from "../../../featurescripts/wheels/wheelTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { metadata } from "../../src/cli/part-mesh.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

let evaluator: Evaluator;
let studio: StudioRef;

beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    studio = (await partSetStudios(config, "wheels"))[0]!;
}, 60_000);

const models = [REVOLVED, FLYWHEEL, MOLDED, PERFORMANCE, PNEUMATIC].flatMap((kind) => kind.models.map((model) => [model, kind] as const));

it.each(models)(
    "%s builds as its vendor's model measures",
    (model, kind) => {
        const wheel = CATALOG.find((each) => each.model === model)!;
        const record = RECORDS.wheel!.values().find((each) => each.wheel === wheel)!;
        const built = build(evaluator, studio, configuration(studio.studio, record.values));
        const solids = built.parts().map((body) => body.shape!.solid!);
        expect(solids).toHaveLength(1);
        const size = kind.sizes![model]!;
        const [lo, hi] = built.solids.bounds(solids);
        // A groove can cross X, so its rim's corners count too
        const corners = solids.flatMap((solid) => built.solids.shapeOf(solid).vertices.map((vertex) => built.solids.vertex(vertex)));
        const across = Math.max(hi[0] - lo[0], ...corners.map(([x, y]) => 2 * Math.hypot(x, y)));
        expect(Math.abs(across * 1000 - size.diameter)).toBeLessThan(0.05);
        expect(Math.abs((hi[2] - lo[2]) * 1000 - size.width)).toBeLessThan(0.05);
        const [part] = metadata(built).parts as { volume: number; name: string }[];
        expect(part!.name).toBe(wheel.name);
        expect(Math.abs((part!.volume * 1e9) / size.volume - 1)).toBeLessThan(kind.tolerance);
        const painted = [...built.faceProperties.keys()].map((tid) => built.entities.get(tid)!.handle);
        // A tread standing proud of its rim: its crown and both its sides
        if (kind === MOLDED && wheel.hubColor) expect(new Set(painted).size).toBe(3);
        const tread = TREADS[model];
        if (!tread) return;
        // Its tread's faces stop where the hub starts
        for (const side of [-1, 1]) {
            const nearest = (radius: number) =>
                Math.min(...painted.map((face) => built.solids.distance("FACE", face, [radius / 1000, 0, (side * size.width) / 2000])));
            expect(nearest(tread.diameter / 2 + 1)).toBeLessThan(1e-6);
            expect(nearest(tread.diameter / 2 - 1)).toBeGreaterThan(0.5e-3);
        }
    },
    120_000
);
