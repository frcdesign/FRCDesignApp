/** The gussets part set, each part built offline as `fs render` builds it: one solid, its vendor's volume, its holes marked. */

import { beforeAll, expect, it } from "vitest";
import { type Bracket, type Gusset, type MotorPlate, RECORDS } from "../../../featurescripts/gussets/gussetTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { markedHoles, metadata } from "../../src/cli/part-mesh.ts";
import { build, configuration, partSetStudios, type StudioRef } from "../../src/cli/render.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";

/** Each part's volume in its vendor's STEP file, in cubic inches. */
const VOLUMES: Record<string, number> = {
    ...{ "WCP-1057": 0.5313, "WCP-1058": 0.4631, "WCP-1059": 0.4736, "WCP-1060": 0.4086, "WCP-1061": 0.5579, "WCP-1062": 0.413, "WCP-1063": 0.4134 },
    ...{ "WCP-1064": 0.4131, "WCP-1065": 0.5459, "WCP-1066": 0.4696, "WCP-1067": 0.4133, "WCP-1068": 0.4133, "WCP-1069": 0.4747, "WCP-1070": 0.6872 },
    ...{ "WCP-1071": 0.7297, "WCP-1072": 0.3174, "WCP-1256": 0.7198, "WCP-1409": 0.2543, "WCP-1410": 0.8645, "WCP-1562": 0.8485, "WCP-0697": 0.0634, "WCP-1576": 1.2137, "WCP-0340": 0.0644 },
    ...{ "REV-21-2291": 0.6863, "REV-21-2292": 0.5726, "REV-21-2293": 0.483, "REV-21-2295": 0.3986, "REV-21-2296": 0.4899, "REV-21-2298": 0.524 },
    ...{ "REV-21-2299": 0.5119, "REV-21-2300": 0.4863, "REV-21-2302": 0.3092, "REV-21-2316": 0.5432, "REV-21-2317": 0.4714, "REV-21-2319": 0.5202 },
    ...{ "REV-21-2320": 0.4996, "REV-21-2328": 0.4624, "REV-21-2329": 0.5409, "REV-21-1203": 0.8939 },
    ...{ "TTB-0007": 0.4244, "TTB-0012": 0.5413, "TTB-0041": 0.2633, "TTB-0082": 0.4193, "TTB-0083": 0.5299, "TTB-0084": 0.4691, "TTB-0085": 0.5597 },
    ...{ "TTB-0086": 0.7197, "TTB-0088": 0.535, "TTB-0089": 0.8169, "TTB-0019": 0.0972 }
};
/** Pounds per cubic inch, as robotProperties.fs has them. */
const DENSITY = { ALUMINUM: 0.098, ALUMINUM_5052: 0.097, ALUMINUM_6063: 0.097 };
const PARTS = Object.entries(RECORDS).flatMap(([studio, records]) => records.values().map((record) => [record.part.partNumber, studio, record] as const));

let evaluator: Evaluator;
let studios: Map<string, StudioRef>;

beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    studios = new Map((await partSetStudios(config, "gussets")).map((ref) => [ref.studio.name, ref]));
}, 60_000);

it("has every part measured", () => {
    expect(PARTS.map(([partNumber]) => partNumber).sort()).toEqual(Object.keys(VOLUMES).sort());
});

it.each(PARTS)("%s (%s) is one solid of its vendor's volume, its holes marked", (partNumber, name, record) => {
    const studio = studios.get(name)!;
    const model = build(evaluator, studio, configuration(studio.studio, record.values));
    try {
        const bodies = model.parts();
        expect(bodies).toHaveLength(1);
        const solid = bodies[0]!.shape!.solid!;
        expect(model.solids.pieces(solid)).toHaveLength(1);

        const { parts } = metadata(model) as { parts: Record<string, any>[] };
        const { name: title, vendor, material } = record.manifest();
        expect(parts[0]).toMatchObject({ name: title, vendor, material, partNumber });
        const volume = parts[0]!.mass / 0.45359237 / DENSITY[record.part.material];
        expect(Math.abs(volume / VOLUMES[partNumber]! - 1)).toBeLessThan(name === "bracket" ? 0.01 : 0.002);

        if (name === "motorPlate") {
            const { holes, metricHoles } = record.part as MotorPlate;
            expect(markedHoles(model)).toHaveLength(holes.length + metricHoles.flatMap((each) => each.at).length);
            return;
        }
        const holes = name === "gusset" ? (record.part as Gusset).holes.length : { LIGHT_DUTY: 2, INSIDE_CORNER: 4, CONE_MOUNT: 11 }[(record.part as Bracket).type];
        expect(markedHoles(model)).toHaveLength(holes);
        // The corner hole is on the origin
        if (name === "gusset") expect(model.solids.holds(solid, [0, 0, 0.001], 1e-7)).toBe(false);
    } finally {
        model.solids.dispose();
    }
});
