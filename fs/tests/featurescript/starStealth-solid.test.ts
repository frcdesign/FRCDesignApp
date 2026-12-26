/** The star, stealth and Colson wheels built offline: each model one solid, its vendor's size and volume. */

import { beforeAll, expect, it } from "vitest";
import { COLSON } from "../../../featurescripts/wheels/lib/colson.ts";
import { STAR } from "../../../featurescripts/wheels/lib/star.ts";
import { STEALTH } from "../../../featurescripts/wheels/lib/stealth.ts";
import { TREADS } from "../../../featurescripts/wheels/lib/treads.ts";
import { CATALOG, RECORDS } from "../../../featurescripts/wheels/wheelTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { metadata } from "../../src/cli/part-mesh.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";
import { expectHolesMarked } from "./block-modules.ts";

let evaluator: Evaluator;
let studio: StudioRef;

beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    studio = (await partSetStudios(config, "wheels"))[0]!;
}, 60_000);

const models = [STAR, STEALTH, COLSON].flatMap((kind) => kind.models.map((model) => [model, kind] as const));

/** Each model's holes for a team's screws, by thread. */
const SCREWS: Record<string, Record<string, number>> = {
    ...Object.fromEntries(["4716", "4717", "4718", "4719", "2647", "3435", "2648", "3665"].map((id) => [`am/am-${id}`, { "#10-24": 6 }])),
    "ttb/solid-3in": { clearance: 6 },
    "rev/Grip-Wheel-4in-MAXSpline": { clearance: 6 },
    "rev/Grip-Wheel-5in-MAXSpline": { clearance: 12 },
    "rev/Grip-Wheel-6in-MAXSpline": { clearance: 18 }
};

it.each(models)(
    "%s builds as its vendor's model measures",
    (model, kind) => {
        const wheel = CATALOG.find((each) => each.model === model)!;
        const record = RECORDS.wheel!.values().find((each) => each.wheel === wheel)!;
        const built = build(evaluator, studio, configuration(studio.studio, record.values));
        const solids = built.parts().map((body) => body.shape!.solid!);
        expect(solids).toHaveLength(1);
        expect(Object.fromEntries(expectHolesMarked(built))).toEqual(SCREWS[model] ?? {});
        expect(built.solids.pieces(solids[0]!)).toHaveLength(1);
        const size = kind.sizes![model]!;
        const [lo, hi] = built.solids.bounds(solids);
        expect(Math.abs((hi[0] - lo[0]) * 1000 - size.diameter)).toBeLessThan(0.05);
        expect(Math.abs((hi[2] - lo[2]) * 1000 - size.width)).toBeLessThan(0.05);
        const [part] = metadata(built).parts as { volume: number; name: string }[];
        expect(part!.name).toBe(wheel.name);
        expect(Math.abs((part!.volume * 1e9) / size.volume - 1)).toBeLessThan(kind.tolerance);
        const tread = TREADS[model];
        if (!tread) return;
        // Its tread's faces stop where the hub starts
        const painted = [...built.faceProperties.keys()].map((tid) => built.entities.get(tid)!.handle);
        const nearest = (radius: number) => Math.min(...painted.map((face) => built.solids.distance("FACE", face, [radius / 1000, 0, size.width / 2000])));
        expect(nearest(tread.diameter / 2 + 1)).toBeLessThan(1e-6);
        expect(nearest(tread.diameter / 2 - 1)).toBeGreaterThan(0.5e-3);
    },
    120_000
);
