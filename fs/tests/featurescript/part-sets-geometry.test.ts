/**
 * The part sets' parts, built offline as `fs render` builds them (on OpenCascade): bearings and bevel gears measure
 * what vendors' STEP files do, each motor option is one part, as dense as a motor, its holes marked, and a catalog's files
 * are what FRCDesignApp's loads read.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeAll, expect, it } from "vitest";
import { loadConfig, type Config } from "../../src/cli/config.ts";
import { build, configuration, featurePartsPage, PartBuilder, partSetStudios, renderCommand, type StudioRef } from "../../src/cli/render.ts";
import { meshPart, metadata } from "../../src/cli/part-mesh.ts";
import { pageMesh } from "../../src/cli/part-page.ts";
import { render } from "../../src/cli/raster.ts";
import { PART_FILE_KINDS, partFiles, renderPart, sourceEvaluator } from "../../src/cli/render-part.ts";
import { renderSource } from "../../src/cli/render-source.ts";
import { meets, MOTORS, partFor, type MotorShape } from "../../../featurescripts/motorParts/motorPartTables.ts";
import { KINDS } from "../../../featurescripts/wheels/lib/kinds.ts";
import { BEVEL_GEARS } from "../../../featurescripts/bevelGears/bevelGearTables.ts";
import { KINDS as BEVEL_GEAR_KINDS } from "../../../featurescripts/bevelGears/lib/kinds.ts";
import { COLUMNS as WHEEL_COLUMNS, WHEELS } from "../../../featurescripts/wheels/wheelTables.ts";
import { geometryType, occ, shapeBounds, subshapes, toPlain, volumeProperties, type Vec3 } from "../../src/eval/geometry.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import { nodeFiles } from "../../src/util/node-files.ts";
import { join } from "../../src/util/path.ts";

let config: Config;
let evaluator: Evaluator;
let studios: Map<string, StudioRef>;

beforeAll(async () => {
    config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    studios = new Map(
        (await Promise.all(["bearings", "fasteners", "tubePlugs", "gears", "sprockets", "bevelGears", "wheels"].map((set) => partSetStudios(config, set))))
            .flat()
            .map((ref) => [`${ref.partSet.name}/${ref.studio.name}`, ref])
    );
}, 60_000);

/** A STEP file's shape's bounds, read with OpenCascade, in the file's units. */
function stepBounds(bytes: Uint8Array): [Vec3, Vec3] {
    const oc = occ();
    oc.FS.writeFile("/read.step", bytes);
    const reader = new oc.STEPControl_Reader_1();
    reader.ReadFile("/read.step");
    reader.TransferRoots(new oc.Message_ProgressRange_1());
    const bounds = shapeBounds([reader.OneShape()]);
    reader.delete();
    oc.FS.unlink("/read.step");
    return bounds;
}

/** Its diameter (the largest size, twice) and its width, smallest. */
function diameterAndWidth([lo, hi]: [Vec3, Vec3]): [number, number] {
    const sizes = [0, 1, 2].map((i) => hi[i]! - lo[i]!).sort((a, b) => a - b);
    return [sizes[2]!, sizes[0]!];
}

it.each([
    ["bearings/bearing", { vendor: "REV", type: "FLANGED", bore: "ROUNDED_HEX", size: "IN_1_2" }, "REV-21-1916.STEP"],
    ["bearings/bearing", { vendor: "WCP", type: "FLANGED", bore: "ROUND", size: "MM_35" }, "WCP-1471.STEP"],
    ["bearings/specialtyBearing", { type: "FLANGED", size: "MM_30" }, "WCP-0299.STEP"]
])("%s %j measures its vendor's model", (label, choices, step) => {
    const ref = studios.get(label)!;
    const model = build(evaluator, ref, configuration(ref.studio, choices));
    const [lo, hi] = shapeBounds(model.parts().map((body) => body.shape!));
    // Vendors' STEP files here are in millimeters
    const [diameter, width] = diameterAndWidth(stepBounds(fs.readFileSync(join(config.codeDir, "bearings", "vendor", step))));
    expect(Math.abs(hi[0] - lo[0] - diameter / 1000)).toBeLessThan(0.05e-3);
    expect(Math.abs(hi[2] - lo[2] - width / 1000)).toBeLessThan(0.05e-3);
}, 60_000);

it.each([
    // A hub sprocket, and pocketed plate sprockets of each chain
    [{ bore: "HEX_1_2", teeth: "T24_ALUMINUM", chain: "ANSI_25" }, "WCP-0581"],
    [{ bore: "HXL", teeth: "T60_ALUMINUM", chain: "ANSI_25" }, "WCP-1996"],
    [{ bore: "SPLINE_XL", teeth: "T42_ALUMINUM", chain: "ANSI_35" }, "WCP-0984"]
])("sprockets %j measure WCP's model of %s", (choices, sku) => {
    const ref = studios.get("sprockets/sprocket")!;
    const model = build(evaluator, ref, configuration(ref.studio, choices));
    const volume = model.parts().reduce((sum, body) => sum + volumeProperties(body.shape!).volume, 0);
    // What sprocketTables.ts's `measure` read of WCP's STEP file, in cubic inches
    const measurements = JSON.parse(fs.readFileSync(join(config.codeDir, "sprockets", "vendor", "wcp-sprockets.json"), "utf8")) as {
        parts: Record<string, { volume: number }>;
    };
    expect(Math.abs(volume / 0.0254 ** 3 / measurements.parts[sku]!.volume - 1)).toBeLessThan(0.01);
}, 120_000);

it.each([
    // Built from the layers measured from each vendor's STEP file: hubs, doubles, plates and billets
    [{ vendor: "REV", bore: "HEX_1_2", teeth: "T16_STEEL", chain: "ANSI_25" }, "REV-21-2016"],
    [{ vendor: "REV", bore: "MAX_SPLINE", teeth: "T40_ALUMINUM_BILLET", chain: "ANSI_25" }, "REV-21-3370"],
    [{ vendor: "REV", bore: "HEX_1_2", teeth: "T16_STEEL_DOUBLE", chain: "ANSI_25" }, "REV-21-2012"],
    [{ vendor: "AM", bore: "BEARING", teeth: "T32_ALUMINUM", chain: "ANSI_25" }, "am-4781"],
    [{ vendor: "TTB", bore: "BEARING", teeth: "T36_ALUMINUM_BILLET", chain: "ANSI_25" }, "TTB-0248"],
    [{ vendor: "WCP", bore: "FALCON", teeth: "T10_STEEL", chain: "ANSI_25" }, "WCP-0582"]
])("sprockets %j measure the vendor's model of %s", (choices, sku) => {
    const ref = studios.get("sprockets/sprocket")!;
    const model = build(evaluator, ref, configuration(ref.studio, choices));
    expect(model.parts()).toHaveLength(1);
    const volume = model.parts().reduce((sum, body) => sum + volumeProperties(body.shape!).volume, 0);
    // What sprocketTables.ts's `measureLayers` read of the vendor's STEP file, in cubic inches
    const measurements = JSON.parse(fs.readFileSync(join(config.codeDir, "sprockets", "vendor", "measured-sprockets.json"), "utf8")) as {
        parts: Record<string, { volume: number }>;
    };
    // Layers miss a little: hubs' chamfers and fillets, and what's beside a row past its core
    expect(Math.abs(volume / 0.0254 ** 3 / measurements.parts[sku]!.volume - 1)).toBeLessThan(0.05);
}, 120_000);

it("a measured sprocket's countersinks are cones, not steps", () => {
    // am-4773: its bore's countersink at each end
    const ref = studios.get("sprockets/sprocket")!;
    const model = build(evaluator, ref, configuration(ref.studio, { vendor: "AM", bore: "HEX_1_2", teeth: "T14_ALUMINUM" }));
    const oc = occ();
    const faces = model.parts().flatMap((body) => subshapes(body.shape!, "FACE"));
    // Within its countersinks, 0.305 in round: not its teeth's chamfers
    const cones = faces.filter((face) => {
        const [lo, hi] = shapeBounds([face]);
        const reach = Math.max(...[lo[0], lo[1], hi[0], hi[1]].map(Math.abs)) / 0.0254;
        return new oc.BRepAdaptor_Surface_2(oc.TopoDS.Face_1(face), true).GetType() === oc.GeomAbs_SurfaceType.GeomAbs_Cone && reach < 0.31;
    });
    // Each one face or more
    expect(cones.length).toBeGreaterThanOrEqual(2);
}, 120_000);

it.each([
    // Spokes past a solid core with a drafted bore, a solid core alone, and two teeth
    [{ vendor: "WCP", wheelType: "FLEX", bore: "HEX_1_2", size: "D3_W1_SPOKES_6", durometer: "A30" }, "wcp-WCP-1073", 0.03],
    [{ vendor: "AM", wheelType: "FLEX", bore: "HEX_3_8", size: "D3_W1", durometer: "A35" }, "am-am-3946", 0.03],
    [{ vendor: "SWYFT", size: "D3_5_W0_5" }, "doc-swyft-3.5in", 0.005],
    [{ vendor: "WCP", wheelType: "STAR", bore: "HEX_1_2", size: "D5_W0_5_TEETH_2", durometer: "A30" }, "wcp-WCP-1811", 0.03]
])("wheels %j measure their vendor's model, %s", (choices, model, tolerance) => {
    const ref = studios.get("wheels/wheel")!;
    const built = build(evaluator, ref, configuration(ref.studio, choices));
    expect(built.parts()).toHaveLength(1);
    const volume = built.parts().reduce((sum, body) => sum + volumeProperties(body.shape!).volume, 0);
    // What wheelTables.ts's `measure` read of the vendor's STEP file, in cubic millimeters
    const measured = JSON.parse(fs.readFileSync(join(config.codeDir, "wheels", "vendor", "models", `${model}.json`), "utf8")) as { volume: number };
    expect(Math.abs((volume * 1e9) / measured.volume - 1)).toBeLessThan(tolerance);
}, 300_000);

it.each(KINDS.flatMap((kind) => kind.models.map((model) => [kind.id, model, kind.tolerance] as const)))(
    "%s wheel %s is one part, its model's size",
    (_kind, model, tolerance) => {
        const ref = studios.get("wheels/wheel")!;
        const [key] = WHEELS.items().find(([, wheel]) => wheel.model === model)!;
        const built = build(evaluator, ref, configuration(ref.studio, Object.fromEntries(WHEEL_COLUMNS.map((column, i) => [column, key[i]!]))));
        expect(built.parts()).toHaveLength(1);
        const measured = JSON.parse(fs.readFileSync(join(config.codeDir, "wheels", "vendor", "models", `${model.replace("/", "-")}.json`), "utf8")) as {
            diameter: number;
            width: number;
            volume: number;
        };
        const [lo, hi] = shapeBounds(built.parts().map((body) => body.shape!));
        expect(Math.abs((hi[0] - lo[0]) * 1000 - measured.diameter)).toBeLessThan(0.05);
        expect(Math.abs((hi[2] - lo[2]) * 1000 - measured.width)).toBeLessThan(0.05);
        expect(Math.abs((volumeProperties(built.parts()[0]!.shape!).volume * 1e9) / measured.volume - 1)).toBeLessThan(tolerance);
    },
    120_000
);

it.each([
    // Each drawing's outside diameter, and its overall width: its hub's, or its teeth's
    [{ bore: "HEX_1_2", teeth: "T40_ALUMINUM" }, 2.1, 0.498],
    [{ bore: "HEX_1_2", teeth: "T60_STEEL_POCKETED_MOTION_X" }, 3.1, 0.498],
    [{ bore: "HEX_1_2", teeth: "T14_STEEL_CD16_ROUNDED" }, 0.902, 0.498],
    [{ bore: "HEX_3_8", teeth: "T26_STEEL_POCKETED" }, 1.4, 0.498],
    [{ bore: "SPLINE_XS", teeth: "T10_STEEL_CD12" }, 0.687, 0.75],
    [{ bore: "SPLINE_XS", teeth: "T8_STEEL_CD10_WIDE" }, 0.578, 0.498],
    [{ bore: "HXL", teeth: "T60_STEEL" }, 3.1, 0.375]
])("gears/gear %j is its drawing's size", (choices, diameter, width) => {
    const ref = studios.get("gears/gear")!;
    const model = build(evaluator, ref, configuration(ref.studio, choices));
    expect(model.parts()).toHaveLength(1);
    const [lo, hi] = shapeBounds(model.parts().map((body) => body.shape!));
    // Drawings give 3 places, in inches. Its tips are round, but needn't be on an axis: across X or Y, it's short of
    // its diameter by up to how far a tip's corner falls from the circle
    const across = Math.max(hi[0] - lo[0], hi[1] - lo[1]) / 0.0254;
    expect(across).toBeLessThan(diameter + 0.0015);
    expect(across).toBeGreaterThan(diameter * Math.cos(Math.PI / Number(/\d+/.exec(choices.teeth)![0])) - 0.0015);
    expect(Math.abs((hi[2] - lo[2]) / 0.0254 - width)).toBeLessThan(0.0015);
}, 120_000);

it.each([
    // Each vendor's: pocketed, hubbed and notched, keyed, splined, 32 DP, and WCP's engraved SplineXL
    [{ vendor: "AM", pitch: "DP_20", bore: "HEX_1_2", teeth: "T40_STEEL_POCKETED" }, "am-3487"],
    [{ vendor: "AM", pitch: "DP_32", bore: "HEX_1_2", teeth: "T85_STEEL_POCKETED" }, "am-4335"],
    [{ vendor: "AM", pitch: "DP_20", bore: "FALCON", teeth: "T12_STEEL" }, "am-4146"],
    [{ vendor: "REV", pitch: "DP_20", bore: "HEX_1_2", teeth: "T18_STEEL" }, "REV-21-1920"],
    [{ vendor: "REV", pitch: "DP_20", bore: "HEX_1_2", teeth: "T50_STEEL_POCKETED" }, "REV-21-1936"],
    [{ vendor: "REV", pitch: "DP_20", bore: "SPLINE_XS", teeth: "T24_STEEL" }, "REV-21-4005"],
    [{ vendor: "REV", pitch: "DP_20", bore: "KEY_8MM", teeth: "T10_STEEL_CD12" }, "REV-21-1998"],
    [{ vendor: "WCP", pitch: "DP_20", bore: "KEY_8MM", teeth: "T12_STEEL" }, "WCP-0901"],
    [{ vendor: "WCP", pitch: "DP_20", bore: "FALCON", teeth: "T12_STEEL" }, "WCP-0493"],
    [{ vendor: "WCP", pitch: "DP_20", bore: "SPLINE_XL", teeth: "T60_ALUMINUM" }, "WCP-1204"],
    [{ vendor: "WCP", pitch: "DP_20", bore: "SPLINE_XL", teeth: "T40_STEEL" }, "WCP-1085"],
    [{ vendor: "WCP", pitch: "DP_32", bore: "HEX_3_8", teeth: "T100_STEEL" }, "WCP-0749"]
])("gears %j measure its vendor's model, %s", (choices, partNumber) => {
    const ref = studios.get("gears/gear")!;
    const model = build(evaluator, ref, configuration(ref.studio, choices));
    expect(model.parts()).toHaveLength(1);
    const volume = volumeProperties(model.parts()[0]!.shape!).volume / 0.0254 ** 3;
    // What gearTables.ts's `measureSectioned` read of its STEP file, in cubic inches. Within 4%: its teeth's roots are
    // Robot gear's (WCP's 12T pinions are 2.5% over), and a layer is its middle's section (WCP-0749's filleted
    // pocket floors are 3.9% under)
    const sections = JSON.parse(fs.readFileSync(join(config.codeDir, "gears", "vendor", "gear-sections.json"), "utf8")) as Record<string, { volume: number }>;
    expect(Math.abs(volume / sections[partNumber]!.volume - 1)).toBeLessThan(0.04);
}, 120_000);

it.each([
    // A pinion, one on a long hub, a flat gear with holes, a miter gear, and a module gear with a round bore
    [{ vendor: "WCP", bore: "HEX_1_2", teeth: "T15_STEEL_12DP_3_1" }, "WCP-2440"],
    [{ vendor: "WCP", bore: "HEX_3_8", teeth: "T15_STEEL_12DP_1_1" }, "WCP-0751"],
    [{ vendor: "WCP", bore: "HEX_1_2", teeth: "T45_STEEL_12DP_3_1" }, "WCP-2441"],
    [{ vendor: "AM", bore: "HEX_1_2", teeth: "T20_STEEL_M1_25_1_1" }, "am-3772"],
    [{ vendor: "TTB", bore: "ROUND_1", teeth: "T45_STEEL_M1_25_3_1_V1" }, "TTB-S-016"]
])("bevelGears %j measures its vendor's model, %s", (choices, partNumber) => {
    const ref = studios.get("bevelGears/bevelGear")!;
    const model = build(evaluator, ref, configuration(ref.studio, choices));
    expect(model.parts()).toHaveLength(1);
    const [part] = model.parts();
    expect(part!.properties.get("PART_NUMBER")).toBe(partNumber);
    // What bevelGearTables.ts's `measure` read of its STEP file, in inches
    const measured = (
        JSON.parse(fs.readFileSync(join(config.codeDir, "bevelGears", "vendor", "bevel-gears.json"), "utf8")) as Record<
            string,
            { diameter: number; height: number; volume: number }
        >
    )[partNumber]!;
    const [lo, hi] = shapeBounds([part!.shape!]);
    // Its teeth are clocked as its vendor's, so its width across X or Y is theirs
    expect(Math.abs(Math.max(hi[0] - lo[0], hi[1] - lo[1]) / 0.0254 - measured.diameter)).toBeLessThan(0.002);
    expect(Math.abs((hi[2] - lo[2]) / 0.0254 - measured.height)).toBeLessThan(0.002);
    const volume = volumeProperties(part!.shape!).volume / 0.0254 ** 3;
    expect(Math.abs(volume / measured.volume - 1)).toBeLessThan(0.03);
}, 300_000);

it.each(BEVEL_GEAR_KINDS.flatMap((kind) => kind.models.map((model) => [kind.id, model, kind.tolerance] as const)))(
    "%s bevel gear %s is one part, its model's size",
    (_kind, partNumber, tolerance) => {
        const ref = studios.get("bevelGears/bevelGear")!;
        const [key] = BEVEL_GEARS.items().find(([, gear]) => gear.listing.partNumber === partNumber)!;
        const model = build(evaluator, ref, configuration(ref.studio, { vendor: key[0]!, bore: key[1]!, teeth: key[2]! }));
        expect(model.parts()).toHaveLength(1);
        // What bevelGearTables.ts's `measure` read of its STEP file, in inches
        const measured = (
            JSON.parse(fs.readFileSync(join(config.codeDir, "bevelGears", "vendor", "bevel-gears.json"), "utf8")) as Record<
                string,
                { diameter: number; height: number; volume: number }
            >
        )[partNumber]!;
        const [lo, hi] = shapeBounds([model.parts()[0]!.shape!]);
        // Its teeth are clocked as its vendor's, so its width across X or Y is theirs
        expect(Math.abs(Math.max(hi[0] - lo[0], hi[1] - lo[1]) / 0.0254 - measured.diameter)).toBeLessThan(0.002);
        expect(Math.abs((hi[2] - lo[2]) / 0.0254 - measured.height)).toBeLessThan(0.002);
        const volume = volumeProperties(model.parts()[0]!.shape!).volume / 0.0254 ** 3;
        console.log("VOLUME", partNumber, volume / measured.volume - 1);
        expect(Math.abs(volume / measured.volume - 1)).toBeLessThan(tolerance);
    },
    300_000
);

/** A motor's defaults, then each other option of each of its inputs, with what shows that input. */
function motorChoices(motor: MotorShape): Record<string, string>[] {
    const found: Record<string, string>[] = [{}];
    for (const input of motor.inputs ?? []) {
        const options = input.kind === "boolean" ? ["true", "false"] : input.options!.map((option) => option.id);
        const shownWith = Object.fromEntries(Object.entries(input.shownWhen ?? {}).map(([id, values]) => [id, values[0]!]));
        for (const option of options) if (option !== input.default) found.push({ ...shownWith, [input.id]: option });
    }
    return found;
}

/** The holes a motor's cuts mark with these choices, tapped and clearance. */
function expectedHoles(motor: MotorShape, choices: Record<string, string>): { tapped: number; clearance: number } {
    const all = { ...Object.fromEntries((motor.inputs ?? []).map((input) => [input.id, input.default])), ...choices };
    const holes = { tapped: 0, clearance: 0 };
    for (const op of motor.operations) {
        if (op.hole === undefined || !meets(op.when, all)) continue;
        const count = op.op === "revolve" ? 1 : op.shapes.length * (op.pattern?.count ?? 1);
        holes[op.hole.thread === undefined ? "clearance" : "tapped"] += count;
    }
    return holes;
}

// Weighed against its volume, each part's density is a motor's: more than aluminum's, less than copper's
const MOTOR_DENSITY = [2000, 6000];

it("builds each option of each motor as one part, as dense as a motor, its holes marked and tapped", async () => {
    const [ref] = await partSetStudios(config, "motorParts");
    for (const motor of MOTORS) {
        for (const choices of motorChoices(motor)) {
            const label = `${motor.id} ${JSON.stringify(choices)}`;
            const model = build(evaluator, ref!, configuration(ref!.studio, { motor: motor.id, ...choices }));
            const info = metadata(model) as { parts: { name: string; vendor: string; partNumber?: string; density: number }[]; bounds: { min: Vec3; max: Vec3 } };
            const part = partFor(motor, choices);
            expect(info.parts.map(({ name, vendor, partNumber }) => ({ name, vendor, partNumber })), label).toEqual([
                { name: part.name, vendor: part.vendor, partNumber: part.partNumber }
            ]);
            expect(info.parts[0]!.density, label).toBeGreaterThan(MOTOR_DENSITY[0]!);
            expect(info.parts[0]!.density, label).toBeLessThan(MOTOR_DENSITY[1]!);
            // Its mounting face at the origin: the motor behind it, its shaft in front
            expect(info.bounds.min[2], label).toBeLessThan(0);
            expect(info.bounds.max[2], label).toBeGreaterThan(0);

            const faces = new Set(model.parts().flatMap((body) => body.faces));
            const holes = new Map<string, Record<string, unknown>>();
            for (const each of model.attributes) {
                const attribute = toPlain(each.value) as Record<string, unknown>;
                if (each.name !== undefined || !faces.has(each.entity) || typeof attribute?.attributeId !== "string") continue;
                holes.set(attribute.attributeId, attribute);
                if (attribute.isTappedHole) {
                    const thread = model.attributes.find((other) => other.entity === each.entity && other.name === "cosmeticThreadAttribute");
                    expect(thread, `${label} ${attribute.attributeId}`).toBeDefined();
                    expect(attribute.majorDiameter, label).toBeGreaterThan(0);
                }
            }
            const tapped = [...holes.values()].filter((hole) => hole.isTappedHole).length;
            expect({ tapped, clearance: holes.size - tapped }, label).toEqual(expectedHoles(motor, choices));
        }
    }
}, 600_000);

it("taps the Kraken X60's face for #10-32 on its 2 in. bolt circle, 8.06 mm deep", async () => {
    const [ref] = await partSetStudios(config, "motorParts");
    const model = build(evaluator, ref!, configuration(ref!.studio, { motor: "KRAKEN_X60" }));
    const face = new Map<string, Record<string, unknown>>();
    for (const each of model.attributes) {
        const attribute = toPlain(each.value) as Record<string, unknown>;
        if (typeof attribute?.attributeId === "string" && attribute.attributeId.includes("operation16")) face.set(attribute.attributeId, attribute);
    }
    expect(face.size).toBe(11);
    for (const hole of face.values()) {
        expect(hole).toMatchObject({ isTappedHole: true, tapSize: "#10-32", endType: "BLIND" });
        expect(hole.majorDiameter as number).toBeCloseTo(0.19 * 0.0254, 9);
        expect(hole.holeDepth as number).toBeCloseTo(8.06e-3, 9);
    }
}, 60_000);

it("writes a catalog FRCDesignApp loads: each configuration's thumbnails and STEP file, named in index.json", async () => {
    const output = fs.mkdtempSync(path.join(os.tmpdir(), "fs-render-")).replace(/\\/g, "/");
    const code = await renderCommand(config, {
        targets: ["bearings/specialtyBearing"],
        set: ["vendor=WCP", "type=FLANGED", "size=MM_30"],
        all: true,
        checkAll: false,
        step: false,
        view: "iso",
        size: 640,
        limit: 60,
        output
    });
    expect(code).toBe(0);
    const index = JSON.parse(fs.readFileSync(`${output}/index.json`, "utf8")) as {
        configurations: { studio: string; configuration: Record<string, string>; files: Record<string, string> }[];
    };
    expect(index.configurations.length).toBeGreaterThan(0);
    for (const entry of index.configurations) {
        expect(entry.studio).toBe("specialtyBearing");
        expect(entry.configuration).toMatchObject({ vendor: "WCP", type: "FLANGED", size: "MM_30" });
        expect(Object.keys(entry.files).sort()).toEqual(["300x300", "70x40", "json", "step"]);
        for (const [kind, size] of [["300x300", [300, 300]], ["70x40", [70, 40]]] as const) {
            const png = fs.readFileSync(`${output}/${entry.files[kind]}`);
            expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual(size);
        }
        const metadata = JSON.parse(fs.readFileSync(`${output}/${entry.files.json}`, "utf8")) as { bounds: { size: Vec3 } };
        const [diameter, width] = diameterAndWidth(stepBounds(fs.readFileSync(`${output}/${entry.files.step}`)));
        const sizes = [...metadata.bounds.size].sort((a, b) => a - b);
        // Written in millimeters, from a model in meters
        expect(Math.abs(diameter / 1000 - sizes[2]!)).toBeLessThan(1e-6);
        expect(Math.abs(width / 1000 - sizes[0]!)).toBeLessThan(1e-6);
    }
    fs.rmSync(output, { recursive: true, force: true });
}, 120_000);

it("writes a 3D page of the configurations rendered, each option of an --each input among them", async () => {
    const output = fs.mkdtempSync(path.join(os.tmpdir(), "fs-render-")).replace(/\\/g, "/");
    const args = { targets: ["bearings/bearing"], set: ["vendor=GENERIC"], each: ["bore"], all: false, checkAll: false, step: false, view: "iso", size: 64, limit: 60 };
    expect(await renderCommand(config, { ...args, output })).toBe(0);
    const page = fs.readFileSync(`${output}/index.html`, "utf8");
    const data = JSON.parse(/<script type="application\/json" id="parts-data">([\s\S]*?)<\/script>/.exec(page)![1]!) as {
        parts: { target: string; configuration: Record<string, string>; mesh: { primitives: { positions: string }[] } }[];
    };
    expect(new Set(data.parts.map((part) => part.configuration.bore))).toEqual(new Set(["HEX", "ROUNDED_HEX", "ROUND"]));
    for (const part of data.parts) {
        expect(part.target).toBe("bearings/bearing");
        expect(part.configuration.vendor).toBe("GENERIC");
        expect(Buffer.from(part.mesh.primitives[0]!.positions, "base64").length).toBeGreaterThan(0);
    }
    // An Artifact's page fetches its data from parts.json
    expect(await renderCommand(config, { ...args, each: [], artifact: true, output: `${output}/artifact` })).toBe(0);
    expect(fs.readFileSync(`${output}/artifact/index.html`, "utf8")).not.toContain("<!doctype");
    expect(JSON.parse(fs.readFileSync(`${output}/artifact/parts.json`, "utf8")).parts).toHaveLength(1);
    fs.rmSync(output, { recursive: true, force: true });
}, 120_000);

it("builds the part a configuration panel chooses, and an audit's parts", async () => {
    const builder = new PartBuilder(config);
    // A choice the panel shows but the configuration doesn't offer takes what the panel shows
    const part = await builder.build("bearings/bearing", { vendor: "GENERIC", bore: "HEX", seal: "NOT_AN_OPTION" });
    expect(part.configuration).toMatchObject({ vendor: "GENERIC", bore: "HEX" });
    expect(part.configuration.seal).not.toBe("NOT_AN_OPTION");
    expect(part.key).toBe(`bearings/bearing:${part.label}`);
    const page = await featurePartsPage(config, join(config.codeDir, "bearings", "bearings.fs"));
    for (const target of ["bearings/bearing", "bearings/specialtyBearing", "ftcBearings/bearing"]) expect(page).toContain(`"target":"${target}"`);
    expect(await featurePartsPage(config, join(config.codeDir, "uiTestBench", "uiTestBench.local.fs"))).toBeUndefined();
}, 120_000);

it("a release's render source renders alone what the repo renders", async () => {
    const partSet = config.parts.find((each) => each.name === "bearings")!;
    const source = await renderSource(config, partSet, "bearings/v1.0.0");
    const choices = { vendor: "WCP", type: "FLANGED", bore: "ROUND", size: "MM_35" };
    // Only the source's files, as the browser and the renderer Container have
    const alone = renderPart(sourceEvaluator(JSON.parse(JSON.stringify(source))), source, "bearing", choices);
    const ref = studios.get("bearings/bearing")!;
    const direct = partFiles(build(evaluator, ref, configuration(ref.studio, choices)));
    for (const kind of PART_FILE_KINDS) expect(alone.files[kind]).toEqual(direct.files[kind]);
    expect(Object.keys(source.files).some((file) => file.startsWith("fs/std/"))).toBe(true);
    expect(new TextEncoder().encode(JSON.stringify(source)).length).toBeLessThan(8 * 1024 * 1024);
}, 120_000);

it("tube plugs are their section and length, less their holes", async () => {
    const { PLUGS, LENGTH, TABLE } = await import("../../../featurescripts/tubePlugs/tubePlugTables.ts");
    const ref = studios.get("tubePlugs/tubePlug")!;
    for (const [key, plug] of PLUGS.items()) {
        const model = build(evaluator, ref, configuration(ref.studio, TABLE.shown(key)));
        const [lo, hi] = shapeBounds(model.parts().map((body) => body.shape!));
        const inches = [0, 1, 2].map((i) => (hi[i]! - lo[i]!) / 0.0254);
        expect(inches[0]).toBeCloseTo(plug.section[0], 4);
        expect(inches[1]).toBeCloseTo(plug.section[1], 4);
        expect(inches[2]).toBeCloseTo(LENGTH, 4);
        const volume = volumeProperties(model.parts()[0]!.shape!).volume / 0.0254 ** 3;
        // Each hole takes something out of the block
        expect(volume).toBeLessThan(plug.section[0] * plug.section[1] * LENGTH - 0.01 * (plug.endHoles.length + plug.sideHoles.length));
    }
}, 300_000);

it.each([
    // Its center end hole and both side holes cross, and two of its end holes are clearance holes
    [{ vendor: "TTB", dimensions: "TUBE_1X1", wall: "WALL_1_8" }, 5, 2],
    [{ vendor: "TTB", dimensions: "TUBE_2X2", wall: "WALL_1_8" }, 15, 0]
])("tube plug %j marks its holes tapped #10-32 or #10 clearance", (choices, tappedCount, clearanceCount) => {
    const ref = studios.get("tubePlugs/tubePlug")!;
    const model = build(evaluator, ref, configuration(ref.studio, choices));
    const holes = new Map<string, { attribute: Record<string, unknown>; faces: string[] }>();
    for (const each of model.attributes) {
        if (each.name !== undefined) continue;
        const attribute = toPlain(each.value) as Record<string, unknown>;
        const hole = holes.get(attribute.attributeId as string) ?? { attribute, faces: [] };
        hole.faces.push(each.entity);
        holes.set(attribute.attributeId as string, hole);
    }
    const threaded = new Set(model.attributes.filter((each) => each.name === "cosmeticThreadAttribute").map((each) => each.entity));
    const tapped = [...holes.values()].filter((hole) => hole.attribute.isTappedHole === true);
    const clearance = [...holes.values()].filter((hole) => hole.attribute.isTappedHole === false);
    expect([tapped.length, clearance.length]).toEqual([tappedCount, clearanceCount]);
    const faces = [...holes.values()].flatMap((hole) => hole.faces);
    // No face is two holes'
    expect(new Set(faces).size).toBe(faces.length);
    for (const hole of holes.values()) {
        expect(hole.faces.length).toBeGreaterThan(0);
        for (const face of hole.faces) expect(geometryType(model, face)).toBe("CYLINDER");
        expect(hole.attribute.endType).toBe("THROUGH");
        expect(hole.attribute.standardComponentSizeDesignation).toBe("#10");
    }
    for (const hole of tapped) {
        expect(hole.attribute.holeDiameter).toBeCloseTo(0.159 * 0.0254, 9);
        expect(hole.attribute.tapSize).toContain("#10");
        for (const face of hole.faces) expect(threaded.has(face)).toBe(true);
    }
    for (const hole of clearance) {
        expect(hole.attribute.holeDiameter).toBeCloseTo(0.201 * 0.0254, 9);
        for (const face of hole.faces) expect(threaded.has(face)).toBe(false);
    }
}, 120_000);

it("draws a screw's and a nut's cosmetic threads as helices at their pitch, outside the shank and inside the bore", () => {
    const pitch = 0.0254 / 20;
    const major = 0.0254 / 4;
    for (const [label, choices, external] of [
        ["fasteners/screw", { size: "QUARTER_20", head: "SOCKET", length: "IN_1_5" }, true],
        ["fasteners/nut", { size: "QUARTER_20" }, false]
    ] as const) {
        const ref = studios.get(label)!;
        const model = build(evaluator, ref, configuration(ref.studio, choices));
        const mesh = meshPart(model);
        expect(mesh.threads.length).toBeGreaterThan(0);
        const points = mesh.threads.flat();
        // Both fasteners' threads run along Z, about the origin
        const radii = points.map(([x, y]) => Math.hypot(x, y));
        for (const radius of radii) {
            if (external) expect(radius).toBeGreaterThan(major / 2);
            else expect(radius).toBeLessThan(major / 2);
            expect(Math.abs(radius - major / 2)).toBeLessThan(major * 0.15);
        }
        // A turn a pitch: right-handed, so the angle grows with Z
        const line = mesh.threads[0]!;
        const turn = (Math.atan2(line[1]![1], line[1]![0]) - Math.atan2(line[0]![1], line[0]![0]) + 2 * Math.PI) % (2 * Math.PI);
        expect((turn / (2 * Math.PI)) * pitch).toBeCloseTo(line[1]![2] - line[0]![2], 9);
        // As long as the thread its hole attribute says, or the nut is tall
        const zs = points.map((p) => p[2]);
        const span = Math.max(...zs) - Math.min(...zs);
        const [lo, hi] = shapeBounds(model.parts().map((body) => body.shape!));
        const thread = ((metadata(model).parts as { threads: { depth?: number }[] }[])[0]!.threads[0] ?? {}) as { depth?: number };
        if (external) expect(span).toBeCloseTo(thread.depth!, 3);
        else expect(span).toBeGreaterThan((hi[2] - lo[2]) * 0.5);
        // The page carries them as line segments
        expect(Buffer.from(pageMesh(mesh).threads, "base64").length).toBeGreaterThan(0);
        // And the PNG draws them, and mate connectors, only when asked
        const pixels = (options: Parameters<typeof render>[5]) => render(mesh, "iso", 96, 96, 2, options).pixels;
        const plain = pixels({ threads: false });
        expect(pixels({ threads: true })).not.toEqual(plain);
        expect(pixels({ threads: false, mateConnectors: true })).not.toEqual(plain);
    }
}, 120_000);
