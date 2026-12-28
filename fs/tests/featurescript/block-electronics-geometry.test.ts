/**
 * The block electronics, built offline, against each device's full-detail part: the `electronics` or `sensors` set's,
 * built here too, or else FRCDesignLib's, measured in Onshape.
 */

import { beforeAll, describe, expect, it } from "vitest";
import { standardColor } from "../../../featurescripts/color/colorTables.ts";
import { DEVICES, STUDIOS } from "../../../featurescripts/blockElectronics/blockElectronicTables.ts";
import { loadConfig } from "../../src/cli/config.ts";
import { build as buildStudio, configuration, partSetStudios } from "../../src/cli/render.ts";
import { VENDORS } from "../../src/cli/vendors.ts";
import { geometryModel, type GeometryModel, toPlain } from "../../src/eval/geometry.ts";
import { loadGeometryKernel } from "../../src/eval/geometry-node.ts";
import { Evaluator } from "../../src/eval/index.ts";
import type { Vec3 } from "../../src/eval/vectors.ts";
import { nodeFiles } from "../../src/util/node-files.ts";
import { resolve } from "../../src/util/node-io.ts";
import { blockModuleBuilder } from "./block-modules.ts";

const INCH = 0.0254;
/** How far a size can be from the full-detail part's, in inches. */
const NEAR = 0.01;
const IDS = Object.keys(DEVICES);
const build = blockModuleBuilder("blockElectronics", "blockElectronic");

interface Counterpart {
    lo: Vec3;
    hi: Vec3;
    /** Its mounting holes' middles and diameters. */
    holes: [x: number, y: number, diameter: number][];
}

/** The studio of the `electronics` or `sensors` set each device is, and how many quarter turns clockwise its block is from it. */
const ELECTRONICS: Record<string, [studio: string, quarters: number]> = {
    POWER_DISTRIBUTION_HUB: ["powerDistributionHub", 1],
    MINI_POWER_MODULE: ["miniPowerModule", 1],
    SYSTEM_CORE: ["systemCore", 3],
    PIGEON_2_0: ["pigeon", 3],
    SPARK_MAX: ["sparkMax", 0]
};

/** FRCDesignLib's full-detail parts, as blockElectronics.md says they were measured, in their blocks' coordinates. */
const MEASURED: Record<string, Counterpart> = {
    POWER_DISTRIBUTION_PANEL_2_0: {
        lo: [-4.6461, -2.1, -1.44],
        hi: [4.625, 2.1, 0],
        holes: [
            [-4.375, -1.81, 0.196],
            [4.375, -1.81, 0.196],
            [4.375, 1.81, 0.196],
            [-4.375, 1.81, 0.196]
        ]
    },
    ANDYMARK_POWER_DISTRIBUTION: {
        lo: [-4.7903, -2.0105, -1.5711],
        hi: [4.6355, 2.0105, 0],
        holes: [
            [-3.7232, -1.75, 0.201],
            [4.2768, -1.75, 0.201],
            [4.2768, 1.75, 0.201],
            [-3.7232, 1.75, 0.201]
        ]
    },
    MAIN_BREAKER: {
        lo: [-0.95, -1.445, -1.74],
        hi: [0.95, 1.445, 0],
        holes: [
            [-0.525, 1.115, 0.26],
            [0.525, -1.115, 0.26]
        ]
    },
    ROBORIO: {
        lo: [-2.8186, -2.8817, -1.3705],
        hi: [2.8186, 2.8772, 0],
        holes: [
            [-2.5, -2, 0.089],
            [2.5, -2, 0.089],
            [2.5, 2, 0.089],
            [-2.5, 2, 0.089]
        ]
    },
    CANANDGYRO: {
        lo: [-0.7504, -0.7284, -0.7049],
        hi: [0.6969, 0.7284, 0],
        holes: [
            [-0.499, -0.494, 0.1695],
            [0.501, 0.506, 0.1695]
        ]
    },
    CANIVORE: {
        lo: [-1.0851, -0.7751, -0.7602],
        hi: [1.1704, 0.7751, 0],
        holes: [
            [-0.8, 0.45, 0.1285],
            [0.8, -0.45, 0.1285]
        ]
    },
    // Without its top cover, whose screws stand to 1.1641
    TALON_FXS: {
        lo: [-2.25, -0.7162, -1.0736],
        hi: [2.25, 0.7162, 0],
        holes: [
            [-2, 0, 0.21],
            [2, 0, 0.21]
        ]
    },
    // Without its wires
    NOVA: {
        lo: [-1.124, -1.0741, -0.8579],
        hi: [1.057, 1.0731, 0],
        holes: [
            [0, -0.945, 0.1065],
            [0, 0.944, 0.1065]
        ]
    }
};

const VERTICAL_RADIO = ["RADIO_2_0", "RADIO_1_0"];

/** The mounting holes of a device standing on the XY plane: the round holes in its bottom. */
function bottomHoles(model: GeometryModel): [number, number, number][] {
    const found = new Map<string, [number, number, number]>();
    for (const body of model.parts()) {
        for (const face of body.shape!.faces ?? []) {
            const surface = model.solids.surface(face);
            if (surface.type !== "cylinder" || Math.abs(surface.axis[2]) < 0.999) continue;
            // A hole goes all the way round, where a rounded corner doesn't
            const { points } = model.solids.faceTriangles(face);
            const angles = points.map((point) => Math.atan2(point[1] - surface.origin[1], point[0] - surface.origin[0])).toSorted((a, b) => a - b);
            const gaps = angles.map((angle, i) => (angles[i + 1] ?? angles[0]! + 2 * Math.PI) - angle);
            if (Math.max(...gaps) > Math.PI / 2 || Math.min(...points.map((point) => point[2])) > 1e-5) continue;
            const hole = [surface.origin[0], surface.origin[1], surface.radius * 2].map((value) => value / INCH) as [number, number, number];
            found.set(hole.map((value) => value.toFixed(3)).join(), hole);
        }
    }
    return [...found.values()];
}

let evaluator: Evaluator;
let studios: Awaited<ReturnType<typeof partSetStudios>>;
beforeAll(async () => {
    const config = loadConfig(nodeFiles, process.cwd());
    await loadGeometryKernel();
    evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    studios = [...(await partSetStudios(config, "electronics")), ...(await partSetStudios(config, "sensors"))];
}, 60_000);

/** A device's part in the `electronics` or `sensors` set, turned to its block's axes, its top on the XY plane. */
function electronicsPart(studio: string, quarters: number): Counterpart {
    let bounds: [Vec3, Vec3];
    let holes: Counterpart["holes"];
    if (studio === "sparkMax") {
        // Its wires are cut short at any length, so they aren't its size
        const context = evaluator.eval("newContextWithDefaults()");
        evaluator.eval(`buildSparkMax(context, makeId("device"))`, resolve("featurescripts/electronics/revElectronics.fs"), { context });
        const model = geometryModel(context)!;
        const housing = model.parts().filter((body) => !["positive", "negative", "phase"].includes(String(body.createdBy[1])));
        expect(housing.length).toBeLessThan(model.parts().length);
        bounds = model.solids.bounds(housing.map((body) => body.shape!.solid!));
        holes = [];
        model.solids.dispose();
    } else {
        const ref = studios.find((each) => each.studio.name === studio)!;
        const model = buildStudio(evaluator, ref, configuration(ref.studio, {}));
        bounds = model.solids.bounds(model.parts().map((body) => body.shape!.solid!));
        holes = bottomHoles(model);
        model.solids.dispose();
    }
    const turn = ([x, y]: readonly number[]): [number, number] => {
        let at: [number, number] = [x!, y!];
        for (let i = 0; i < quarters; i++) at = [at[1], -at[0]];
        return at;
    };
    const [a, b] = bounds.map((point) => turn(point.map((value) => value / INCH))) as [[number, number], [number, number]];
    return {
        lo: [Math.min(a[0], b[0]), Math.min(a[1], b[1]), -bounds[1][2] / INCH],
        hi: [Math.max(a[0], b[0]), Math.max(a[1], b[1]), 0],
        holes: holes.map((hole) => [...turn(hole), hole[2]])
    };
}

/** The radio, lying in the `electronics` set, stood on end with its power up and its label toward +Y. */
function standingRadio(): Counterpart {
    const { lo, hi } = electronicsPart("radio", 0);
    // Its box is centered but for its lights, 0.05 mm proud
    const thickness = -lo[2];
    return { lo: [lo[1], -thickness / 2, lo[0] - hi[0]], hi: [hi[1], thickness / 2, 0], holes: [] };
}

function counterpart(device: string): Counterpart {
    if (VERTICAL_RADIO.includes(device)) return standingRadio();
    const electronics = ELECTRONICS[device];
    return electronics === undefined ? MEASURED[device]! : electronicsPart(...electronics);
}

const byPlace = (a: readonly number[], b: readonly number[]) => Math.round(a[0]! * 10) - Math.round(b[0]! * 10) || a[1]! - b[1]!;

describe("block electronics", () => {
    it.each(IDS)("%s has its full-detail part's size and mounting holes", (device) => {
        const built = build({ device });
        const real = counterpart(device);
        for (const axis of [0, 1, 2] as const) {
            expect(Math.abs(built.lo[axis] - real.lo[axis]), `low ${axis}: ${built.lo[axis]} and ${real.lo[axis]}`).toBeLessThan(NEAR);
            expect(Math.abs(built.hi[axis] - real.hi[axis]), `high ${axis}: ${built.hi[axis]} and ${real.hi[axis]}`).toBeLessThan(NEAR);
        }
        const { name, vendor, holes } = DEVICES[device]!;
        const at = (holes?.at ?? []).toSorted(byPlace);
        expect(at).toHaveLength(real.holes.length);
        real.holes.toSorted(byPlace).forEach(([x, y, diameter], i) => {
            expect(Math.hypot(at[i]![0] - x, at[i]![1] - y), `${at[i]} and ${x}, ${y}`).toBeLessThan(0.002);
            expect(Math.abs(holes!.diameter - diameter)).toBeLessThan(0.001);
        });
        const marked = holes === undefined ? [] : [[holes.tappedDepth ? "#4-40" : "clearance", holes.at.length] as const];
        expect(built.holes).toEqual(new Map(marked));
        expect(built.name).toBe(`${name} (Block)`);
        expect(built.vendor).toBe(VENDORS[vendor].company);
        expect(built.mateConnectors).toEqual([{ origin: [0, 0, 0], z: [0, 0, 1] }]);
    }, 60_000);

    it("offers every device", () => {
        expect(STUDIOS.blockElectronic.combinations()).toEqual(IDS.map((device) => ({ device })));
        expect(STUDIOS.blockElectronic.defaults()).toEqual({ device: "POWER_DISTRIBUTION_HUB" });
    });
});

describe("buildBlockElectronic", () => {
    it.each(IDS)("puts a %s where it's told, as one solid with its holes open and its colors on it", (device) => {
        const context = evaluator.eval("newContextWithDefaults()");
        const before = geometryModel(context)!.bodies.size;
        const path = resolve("featurescripts/blockElectronics/blockElectronic.fs");
        const run = (expression: string) => evaluator.eval(expression, path, { context });
        run(`buildBlockElectronic(context, makeId("device"), BlockElectronicDevice.${device}, coordSystem(vector(10, 20, 30) * inch, Y_DIRECTION, X_DIRECTION))`);
        run(`colorBlockElectronic(context, makeId("device"), BlockElectronicDevice.${device})`);
        const model = geometryModel(context)!;
        expect(model.bodies.size).toBe(before + 1);
        const part = model.parts()[0]!;
        // Its X is along Y, its Y along Z and its top toward +X
        const [lo, hi] = model.solids.bounds([part.shape!.solid!]).map((point) => point.map((value) => value / INCH));
        const own = build({ device });
        [10 + own.lo[2], 20 + own.lo[0], 30 + own.lo[1]].forEach((value, axis) => expect(lo![axis]).toBeCloseTo(value, 3));
        [10, 20 + own.hi[0], 30 + own.hi[1]].forEach((value, axis) => expect(hi![axis]).toBeCloseTo(value, 2));

        const { holes, steps, color, bottom } = DEVICES[device]!;
        const filled = (up: number, [x, y]: [number, number]) =>
            run(
                `!isQueryEmpty(context, qContainsPoint(qAllModifiableSolidBodies(), vector(${10 + bottom[2] + up}, ${20 + x}, ${30 + y}) * inch))`
            );
        for (const at of holes?.at ?? []) {
            const open = holes!.tappedDepth ?? -bottom[2];
            for (let up = 0.02; up < open; up += 0.04) expect(filled(up, at)).toBe(false);
            const beside = [at[0], at[1] - Math.sign(at[1] || 1) * (holes!.diameter / 2 + 0.01)] as [number, number];
            expect(filled(0.02, beside)).toBe(true);
            if (holes!.tappedDepth) expect(filled(open + 0.02, at)).toBe(true);
        }

        const channels = (hex: string) => [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);
        const matches = (appearance: unknown, hex: string) => {
            const { red, green, blue } = toPlain(appearance as never) as Record<string, number>;
            [red, green, blue].forEach((value, i) => expect(value).toBeCloseTo(channels(hex)[i]!, 3));
        };
        matches(part.properties.get("APPEARANCE"), color.hex);
        steps.forEach((step, i) => {
            const faces = part.faces.filter((face) => model.creator(face)[1] === `step${i}`);
            if (step.color === undefined) return;
            expect(faces.length, `step ${i}, ${step.color.name}`).toBeGreaterThan(0);
            for (const face of faces) matches(model.faceProperties.get(face)!.get("APPEARANCE"), step.color.hex);
        });
        model.solids.dispose();
    }, 60_000);

    it("colors them only with FRCDesignLib's standards", () => {
        for (const { color, steps } of Object.values(DEVICES)) {
            for (const each of [color, ...steps.flatMap((step) => step.color ?? [])]) expect(standardColor(each.value)).toBe(each);
        }
    });
});
