// Tests of spherical involute bevel gears' teeth (`sphericalBevelForm`, with `bevelDepths`' Gleason proportions): their
// flanks, as the form gives them projected onto its plane, are taken back onto the sphere of the cone distance, and a
// pair is turned through a tooth to check that they mesh: touching on both sides, without overlapping
import { expect, it } from "vitest";
import { toPython } from "../../src/eval/index.ts";
import { recordedSketch } from "../../src/eval/sketch.ts";
import { sharedEvaluator } from "../../src/eval/testing.ts";
import type { Context } from "../../src/eval/values.ts";
import { pyMod } from "../../src/util/py-number.ts";
import { expectApprox } from "../eval-helpers.ts";

const FLANK_SAMPLES = 40;

interface BevelForm {
    cones: { pitchAngle: number; coneDistance: number };
    depths: { addendum: number; dedendum: number; thickness: number };
    teeth: number;
    rootRadius: number;
    flank: [number, number][];
}

const forms = new Map<string, BevelForm>();

/**
 * The gear's cones, depths, and form, and its flank: its tooth's half angle at radii from the top of its root's radial
 * line (`gearRoot`'s `lineTop`, where the involute starts) to its tip.
 */
function bevelForm(teeth: number, mateTeeth: number, shaftDegrees: number, pressureDegrees = 20, offsetMm = 0): BevelForm {
    const key = JSON.stringify([teeth, mateTeeth, shaftDegrees, pressureDegrees, offsetMm]);
    const cached = forms.get(key);
    if (cached !== undefined) return cached;
    const definition =
        '{ "gearType" : GearType.BEVEL, "pitch" : GearPitch.CUSTOM, ' +
        `"pressureAngle" : ${pressureDegrees} * degree, "mateTeeth" : ${mateTeeth}, "shaftAngle" : ${shaftDegrees} * degree, ` +
        `"addProfileOffset" : ${offsetMm ? "true" : "false"}, "profileOffsetDistance" : ${Math.abs(offsetMm)} * millimeter, ` +
        `"profileOffsetOppositeDirection" : ${offsetMm < 0 ? "true" : "false"} }`;
    const expression = `(function() {
        const definition = ${definition};
        const cones = bevelPairCones(millimeter, ${teeth}, ${mateTeeth}, ${shaftDegrees} * degree);
        const depths = bevelDepths(definition, millimeter, ${teeth}, cones);
        const form = sphericalBevelForm(millimeter, ${teeth}, cones.gear, cones.mate.pitchAngle, ${pressureDegrees} * degree, depths.thickness,
            depths.addendum, depths.dedendum, depths.mateAddendum, getProfileOffset(definition));
        const lineTop = gearRoot(form).lineTop;
        var flank = [];
        for (var i = 0; i <= ${FLANK_SAMPLES}; i += 1)
        {
            const radius = lineTop + (form.tipRadius - lineTop) * i / ${FLANK_SAMPLES};
            flank = append(flank, [radius, toothHalfAngle(form, radius)]);
        }
        return { "cones" : cones.gear, "depths" : depths, "teeth" : form.teeth, "rootRadius" : form.rootRadius, "flank" : flank };
    })()`;
    const form = toPython(sharedEvaluator().eval(expression, "released/gear/robotGear.fs")) as BevelForm;
    forms.set(key, form);
    return form;
}

function bisectLeft(values: number[], x: number): number {
    let lo = 0;
    let hi = values.length;
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (values[mid]! < x) lo = mid + 1;
        else hi = mid;
    }
    return lo;
}

/**
 * A bevel gear's teeth on the unit sphere about its apex, from its form: each tooth's half width around its axis
 * (`half`), at an angle from its axis, between its root's and its tip's (at its back).
 */
class Teeth {
    pitchAngle: number;
    angles: number[] = [];
    halves: number[] = [];
    tip: number;
    root: number;

    constructor(
        public teeth: number,
        form: BevelForm
    ) {
        const cones = form.cones;
        const pitch = (this.pitchAngle = cones.pitchAngle);
        const distance = cones.coneDistance;
        const toothLine = Math.PI / form.teeth;
        // The form's plane: square to the pitch cone through a gap's middle, centered where the axis meets it
        const center = [0, 0, distance / Math.cos(pitch)];
        const out = [Math.cos(pitch), 0, -Math.sin(pitch)];
        for (const [radius, half] of form.flank) {
            // The next tooth's flank, around from the gap's middle
            const around = toothLine - half;
            const point = [0, 1, 2].map(
                (k) => center[k]! + radius * (Math.cos(around) * out[k]! + Math.sin(around) * (k === 1 ? 1 : 0))
            );
            const norm = Math.sqrt(point.reduce((sum, c) => sum + c * c, 0));
            this.angles.push(Math.acos(point[2]! / norm));
            this.halves.push(Math.PI / teeth - Math.atan2(point[1]!, point[0]!));
        }
        const depths = form.depths;
        this.tip = pitch + Math.atan(depths.addendum / distance);
        this.root = pitch - Math.atan(depths.dedendum / distance);
    }

    /**
     * Half the tooth's width around the axis at `angle` from it: below its involute, its root's radial line (a plane
     * through the axis), which mustn't reach where its mate's teeth touch it.
     */
    half(angle: number): number {
        if (angle <= this.angles[0]!) return this.halves[0]!;
        // Through the three samples nearest it
        const i = Math.min(Math.max(bisectLeft(this.angles, angle), 1), this.angles.length - 2);
        let result = 0;
        for (const j of [i - 1, i, i + 1]) {
            let weight = 1;
            for (const k of [i - 1, i, i + 1]) {
                if (k !== j) weight *= (angle - this.angles[k]!) / (this.angles[j]! - this.angles[k]!);
            }
            result += weight * this.halves[j]!;
        }
        return result;
    }

    /**
     * A tooth's flank (centered `center` around the axis), on its `side` (1, counterclockwise), from its root to its
     * tip, as (angle from the axis, around it).
     */
    flank(side: number, center: number, count = 400): [number, number][] {
        const points: [number, number][] = [];
        for (let i = 0; i <= count; i++) {
            const angle = this.root + ((this.tip - this.root) * i) / count;
            points.push([angle, center + side * this.half(angle)]);
        }
        return points;
    }

    /** How far a point is outside the teeth (turned `turn` about the axis), along the sphere: negative inside them. */
    margin(angle: number, around: number, turn: number): number {
        if (angle >= this.tip) return Infinity;
        if (angle < this.root) return angle - this.root;
        const pitch = (2 * Math.PI) / this.teeth;
        let offset = pyMod(around - turn, pitch);
        offset = Math.min(offset, pitch - offset);
        return (offset - this.half(angle)) * Math.sin(angle);
    }
}

function direction(angle: number, around: number): [number, number, number] {
    return [Math.sin(angle) * Math.cos(around), Math.sin(angle) * Math.sin(around), Math.cos(angle)];
}

/**
 * With a pair of bevel gears meshing, the gear's first tooth toward its mate turned `turn`: how far its teeth's flanks
 * near the mate are outside the mate's teeth, least on each side.
 */
function meshMargins(teeth: number, mateTeeth: number, shaftDegrees: number, turn: number, offsetMm = 0): Map<number, number> {
    const gear = new Teeth(teeth, bevelForm(teeth, mateTeeth, shaftDegrees, 20, offsetMm));
    const mate = new Teeth(mateTeeth, bevelForm(mateTeeth, teeth, shaftDegrees, 20, offsetMm));
    const shaft = (shaftDegrees * Math.PI) / 180;
    // The mate's axis, the shaft angle from the gear's, and its frame: x along the line their pitch cones touch along
    const axis = [Math.sin(shaft), 0, Math.cos(shaft)] as const;
    const touch = direction(gear.pitchAngle, 0);
    const dot = touch.reduce((sum, t, i) => sum + t * axis[i]!, 0);
    let x = touch.map((t, i) => t - dot * axis[i]!);
    const length = Math.sqrt(x.reduce((sum, c) => sum + c * c, 0));
    x = x.map((c) => c / length);
    const y = [axis[1] * x[2]! - axis[2] * x[1]!, axis[2] * x[0]! - axis[0] * x[2]!, axis[0] * x[1]! - axis[1] * x[0]!];
    // The mate has a gap where the gear has a tooth, and turns the other way, by the ratio
    const mateTurn = Math.PI / mateTeeth - (turn * teeth) / mateTeeth;
    const least = new Map<number, number>();
    for (const side of [1, -1]) {
        const margins: number[] = [];
        for (const k of [-1, 0, 1]) {
            for (const [angle, around] of gear.flank(side, turn + (k * 2 * Math.PI) / teeth)) {
                const u = direction(angle, around);
                const local = [x, y, axis].map((basis) => u[0] * basis[0]! + u[1] * basis[1]! + u[2] * basis[2]!);
                margins.push(
                    mate.margin(Math.acos(Math.max(-1, Math.min(1, local[2]!))), Math.atan2(local[1]!, local[0]!), mateTurn)
                );
            }
        }
        least.set(side, Math.min(...margins));
    }
    return least;
}

it.each([
    [13, 31, 90],
    [20, 20, 90],
    [15, 30, 60],
    [12, 24, 110]
])("spherical bevel pair meshes through a tooth (%i, %i, %i degrees)", (teeth, mateTeeth, shaftDegrees) => {
    // Touching (within the flanks' sampling) on both sides, without overlapping, wherever they're turned to
    const pitch = (2 * Math.PI) / teeth;
    for (let step = 0; step < 10; step++) {
        const least = meshMargins(teeth, mateTeeth, shaftDegrees, pitch * (step / 10 - 0.5));
        for (const [side, margin] of least) {
            const message = `side ${side}, turned ${step}/10 of a tooth: ${margin}`;
            expect(margin, message).toBeGreaterThan(-1e-6);
            expect(margin, message).toBeLessThan(1e-5);
        }
    }
});

it("negative profile offset leaves backlash", () => {
    const least = meshMargins(13, 31, 90, 0.05, -0.05);
    // Each tooth's flanks are moved in 0.05 mm, on a cone distance of about 16.8 mm: twice that between them
    for (const margin of least.values()) expect(margin).toBeGreaterThan(0.05 / 16.8);
});

it.each([
    [13, 31],
    [31, 13],
    [20, 20]
])("spherical bevel tooth thickness at its pitch cone (%i, %i)", (teeth, mateTeeth) => {
    const form = bevelForm(teeth, mateTeeth, 90);
    const gear = new Teeth(teeth, form);
    // Half its circular thickness, around its pitch circle (`m z / 2` across)
    expectApprox(gear.half(gear.pitchAngle), form.depths.thickness / teeth / 0.001, { abs: 1e-6 });
});

const GAP_CASES: [number, number, number][] = [
    [10, 40, 90],
    [13, 31, 90],
    [20, 20, 90],
    [31, 13, 90],
    [15, 30, 60]
];

it.each([1, 0].flatMap((fillet) => GAP_CASES.map(([teeth, mateTeeth, shaft]) => [teeth, mateTeeth, shaft, fillet] as const)))(
    "spherical bevel gap is one closed loop (%i, %i, %i degrees, fillet %i)",
    (teeth, mateTeeth, shaftDegrees, fillet) => {
        // Full rounds (or a fillet, where they don't fit), or sharp roots
        const evaluator = sharedEvaluator();
        const context = evaluator.eval("newContext()") as Context;
        const form = `(function() {
        const definition = { "pitch" : GearPitch.DP_10, "mateTeeth" : ${mateTeeth}, "addProfileOffset" : false };
        const cones = bevelPairCones(inch / 10, ${teeth}, ${mateTeeth}, ${shaftDegrees} * degree);
        const depths = bevelDepths(definition, inch / 10, ${teeth}, cones);
        var form = sphericalBevelForm(inch / 10, ${teeth}, cones.gear, cones.mate.pitchAngle, 20 * degree, depths.thickness, depths.addendum,
            depths.dedendum, depths.mateAddendum, 0 * meter);
        form.filletFraction = ${fillet};
        return form;
    })()`;
        evaluator.eval(`sketchToothGap(context, newId() + "gap", XY_PLANE, ${form}, 0.5)`, "released/gear/robotGear.fs", { context });
        const loops = recordedSketch(context, "gap").loops();
        expect(loops.length).toBe(1);
        expect(loops[0]!.closed).toBe(true);
        const info = toPython(
            evaluator.eval(`(function() { const form = ${form}; return [form.rootRadius, form.tipRadius]; })()`, "released/gear/robotGear.fs")
        ) as number[];
        const curves = loops[0]!.curves;
        // Scaled by half: from the root to a module past the tip
        expectApprox(Math.min(...curves.map((curve) => curve.nearest())), info[0]! / 2, { abs: 1e-9 });
        expectApprox(Math.max(...curves.map((curve) => curve.farthest())), (info[1]! + 0.00254) / 2, { abs: 1e-9 });
    }
);

it.each([
    [0.25, "none"],
    [0.35, "slot"],
    [0.45, "too large"]
])("router bit slots where it can't reach the root (%s mm: %s)", (bitMm, expected) => {
    // A 13T pinion's gap, at 0.6 of its back's size: a small bit reaches its fillets, a bigger one cuts a slot down its
    // middle, and one so big its slot meets the flanks above the pitch cone is too large
    const expression = `(function() {
        const definition = { "pitch" : GearPitch.CUSTOM, "pressureAngle" : 20 * degree,
            "mateTeeth" : 31, "addProfileOffset" : false };
        const cones = bevelPairCones(millimeter, 13, 31, 90 * degree);
        const depths = bevelDepths(definition, millimeter, 13, cones);
        const form = sphericalBevelForm(millimeter, 13, cones.gear, cones.mate.pitchAngle, 20 * degree, depths.thickness, depths.addendum,
            depths.dedendum, depths.mateAddendum, 0 * meter);
        const root = bevelBitRoot(form, ${bitMm} * millimeter, 0.6);
        return root.slot == undefined ? "none" : (root.slot.tooLarge ? "too large" : "slot");
    })()`;
    expect(toPython(sharedEvaluator().eval(expression, "released/gear/robotGear.fs"))).toBe(expected);
});
