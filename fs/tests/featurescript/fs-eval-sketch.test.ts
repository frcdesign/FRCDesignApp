// Tests of sketches made by FeatureScript, recorded by the evaluator (see fs/src/eval/sketch.ts): their geometry's
// properties, rather than pictures of them
import { expect, it } from "vitest";
import { toPython } from "../../src/eval/index.ts";
import { dist, recordedSketch, type Curve, type Loop, type Point, type RecordedSketch } from "../../src/eval/sketch.ts";
import { sharedEvaluator } from "../../src/eval/testing.ts";
import type { Context } from "../../src/eval/values.ts";
import { pyMod, pyRound } from "../../src/util/py-number.ts";
import { expectApprox, expectFSError, isApprox } from "../eval-helpers.ts";

// A form or slot, as toPython gives it: numbers, and nested maps of them
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = Record<string, any>;

const radians = (degrees: number): number => (degrees * Math.PI) / 180;
const min = (values: number[]): number => Math.min(...values);
const max = (values: number[]): number => Math.max(...values);

function one<T>(items: T[]): T {
    expect(items.length).toBe(1);
    return items[0]!;
}

function expectTangent(before: Curve, after: Curve, message?: string): void {
    const out = before.tangent(true);
    const into = after.tangent(false);
    expect(Math.abs(out[0] * into[1] - out[1] * into[0]), message ?? `${before.id} and ${after.id} aren't tangent`).toBeLessThan(1e-6);
}

const BELT_TYPES = ["_2_MM_GT2", "_3_MM_GT2", "_3_MM_HTD", "_5_MM_HTD", "RT25"];

function newContext(): Context {
    return sharedEvaluator().eval("newContext()") as Context;
}

const PULLEY = "released/belt/robotPulleyCommon.fs";

function pulleyProfile(beltType: string, teeth: number, offsetMm = 0.0, clearance = "GROOVE_CLEARANCE"): RecordedSketch {
    const evaluator = sharedEvaluator();
    const context = newContext();
    evaluator.eval(
        `sketchPulleyGrooves(context, newId() + "profile", XY_PLANE, BeltType.${beltType}, ${teeth}, ${offsetMm} * millimeter, ${clearance})`,
        "released/belt/robotPulleyCommon.fs",
        { context }
    );
    return recordedSketch(context, "profile");
}

function beltModel(beltType: string): Json {
    const info = sharedEvaluator().eval(`getBeltModelInfo(BeltType.${beltType})`, "released/belt/robotBeltCommon.fs");
    return toPython(info) as Json;
}

function pitchRadius(beltType: string, teeth: number): number {
    return toPython(sharedEvaluator().eval(`getPulleyRadius(getBeltPitch(BeltType.${beltType}), ${teeth})`, PULLEY)) as number;
}

function groove(beltType: string): Json {
    return toPython(sharedEvaluator().eval(`getPulleyGroove(BeltType.${beltType})`, PULLEY)) as Json;
}

/** The lands' radius: where the belt's inside is. */
function landRadius(beltType: string, teeth: number): number {
    return pitchRadius(beltType, teeth) - (beltModel(beltType).insideThickness as number);
}

it.each(BELT_TYPES.map((beltType, i) => [beltType, [16, 24, 60, 18, 36][i]!] as const))(
    "pulley profile is one smooth closed loop (%s, %i teeth)",
    (beltType, teeth) => {
        const sketch = pulleyProfile(beltType, teeth);
        const loop = one(sketch.loops());
        expect(loop.closed).toBe(true);
        // Per tooth: two fillets, the groove's bottom (an arc, or two and a line across), a land, and any flanks or walls
        const shape = groove(beltType);
        const bottom = shape.tipSpread > 0 ? 3 : 1;
        const sides = "flankRadius" in shape || "wallAngle" in shape ? 2 : 0;
        expect(loop.curves.length).toBe((3 + bottom + sides) * teeth);
        for (const [before, after] of loop.joints()) {
            expectTangent(before, after);
            const out = before.tangent(true);
            const into = after.tangent(false);
            expect(out[0] * into[0] + out[1] * into[1]).toBeGreaterThan(0);
        }
    }
);

it.each(BELT_TYPES)("pulley profile stays between groove and land (%s)", (beltType) => {
    const teeth = 24;
    const curves = pulleyProfile(beltType, teeth).loops()[0]!.curves;
    // The grooves are the clearance bigger than vendors', and the lands where the belt's inside is
    const land = landRadius(beltType, teeth);
    const shape = groove(beltType);
    const clearance = toPython(sharedEvaluator().eval("GROOVE_CLEARANCE", PULLEY)) as number;
    const grooveBottom = Math.sqrt((land - shape.tipDepth) ** 2 - shape.tipSpread ** 2) - shape.tipRadius - clearance;
    expectApprox(max(curves.map((curve) => curve.farthest())), land, { abs: 1e-9 });
    expectApprox(min(curves.map((curve) => curve.nearest())), grooveBottom, { abs: 1e-9 });
    // As custom pulleys read them
    const profile = toPython(sharedEvaluator().eval(`getPulleyProfile(BeltType.${beltType}, ${teeth}, 0 * meter)`, PULLEY)) as Json;
    expectApprox(profile.landRadius, land, { abs: 1e-9 });
    expectApprox(profile.bottomRadius, grooveBottom, { abs: 1e-9 });
});

// Vendors' pulleys' grooves, measured from their STEP files (vendor/pulley-grooves.md), in mm: each arc's radius, and
// its center's depth inside the lands' circle and distance across the groove's axis, on the counter clockwise side.
// Fillets are tangent to the lands, so they're as deep as they're big
type GrooveArc = [radius: number, depth: number, across: number];
const VENDOR_GROOVES: Record<string, { teeth: number; tip: GrooveArc; flank?: GrooveArc; wall?: number; fillet: GrooveArc }> = {
    // goBILDA 3421-0014-0060
    _2_MM_GT2: { teeth: 60, tip: [0.63, 0.195, 0], flank: [1.075, -0.0041, -0.4001], fillet: [0.15, 0.15, 0.8134] },
    // goBILDA 3402-0014-0036
    _3_MM_HTD: { teeth: 36, tip: [0.8636, 0.4572, 0.0305], fillet: [0.2694, 0.2694, 1.1533] },
    // goBILDA 3411-0014-0024, whose walls are 0.5158 mm long
    _5_MM_HTD: { teeth: 24, tip: [1.1938, 0.8097, 0.3302], wall: 0.5158, fillet: [0.4699, 0.4699, 2.0574] },
    // REV-21-2206
    RT25: { teeth: 16, tip: [1.8017, 0.6113, 0], flank: [3.2199, -0.0025, -1.3028], fillet: [0.5266, 0.5266, 2.3847] }
};

/** An arc of the first groove (on the x axis): its radius, and its center's depth and distance across, in mm. */
function arcInGroove(curve: Curve, land: number): GrooveArc {
    const [x, y] = curve.center!;
    return [curve.radius! * 1000, (land - Math.hypot(x, y)) * 1000, y * 1000];
}

it.each(Object.entries(VENDOR_GROOVES))("without clearance, a pulley's grooves are its vendors' (%s)", (beltType, vendor) => {
    const land = landRadius(beltType, vendor.teeth);
    const loop = one(pulleyProfile(beltType, vendor.teeth, 0, "0 * meter").loops());
    const curves = new Map(loop.curves.map((curve) => [curve.id, curve]));
    // To a hundredth of a millimeter: our lands are at the belt's standard pitch line, and vendors' a few thousandths
    // off it
    const expectArc = (curve: Curve | undefined, arc: GrooveArc) => {
        arcInGroove(curve!, land).forEach((value, i) => expectApprox(value, arc[i]!, { abs: 0.01 }));
    };
    expectArc(curves.get("groove0") ?? curves.get("groove0_2"), vendor.tip);
    if (vendor.flank) expectArc(curves.get("flank0_2"), vendor.flank);
    if (vendor.wall) {
        const wall = curves.get("wall0_2")!;
        expectApprox(dist(wall.start, wall.end) * 1000, vendor.wall, { abs: 0.01 });
    }
    expectArc(curves.get("fillet0_2"), vendor.fillet);
});

it("3mm GT2 grooves are near WCP's", () => {
    // WCP-0663 (36T): its grooves' bottom is a 0.9703 mm arc 0.1981 mm inside the lands' circle, with straight sides;
    // ours, Gates' tooth 0.075 mm bigger, are within 0.05 mm as deep
    const curves = pulleyProfile("_3_MM_GT2", 36, 0, "0 * meter").loops()[0]!.curves;
    const deepest = landRadius("_3_MM_GT2", 36) - min(curves.map((curve) => curve.nearest()));
    expectApprox(deepest * 1000, 0.9703 + 0.1981, { abs: 0.05 });
});

it("profile offset grows the pulley", () => {
    const plain = pulleyProfile("_5_MM_HTD", 24);
    const offset = pulleyProfile("_5_MM_HTD", 24, 0.1);
    const farthest = max(plain.loops()[0]!.curves.map((curve) => curve.farthest()));
    expectApprox(max(offset.loops()[0]!.curves.map((curve) => curve.farthest())), farthest + 0.0001, { abs: 1e-9 });
});

it("too few teeth", () => {
    expectFSError(() => pulleyProfile("_3_MM_GT2", 5), "needs more teeth");
});

const CHAIN_TYPES = ["ANSI_25", "ANSI_35", "ISO_05B"];

function sprocketProfile(chainType: string, teeth: number): [RecordedSketch, Json] {
    const evaluator = sharedEvaluator();
    const context = newContext();
    evaluator.eval(
        `sketchSprocketProfile(context, newId() + "profile", XY_PLANE, ChainType.${chainType}, ${teeth}, 0 * meter)`,
        "chain/chainCommon.fs",
        { context }
    );
    const form = toPython(evaluator.eval(`getSprocketToothForm(ChainType.${chainType}, ${teeth}, 0 * meter)`, "chain/chainCommon.fs"));
    return [recordedSketch(context, "profile"), form as Json];
}

it.each(CHAIN_TYPES.map((chainType, i) => [chainType, [6, 16, 100][i]!] as const))(
    "sprocket profile (%s, %i teeth)",
    (chainType, teeth) => {
        const [sketch, form] = sprocketProfile(chainType, teeth);
        const loop = one(sketch.loops());
        expect(loop.closed).toBe(true);
        const curves = loop.curves;
        // Per tooth: a seating curve, two flanks, and a tip
        expect(curves.length).toBe(4 * teeth);
        // Seating curves meet their flanks tangent (flanks meet tips at a corner)
        for (const [before, after] of loop.joints()) {
            if (before.id.includes("seating") || after.id.includes("seating")) expectTangent(before, after);
        }
        expectApprox(min(curves.map((curve) => curve.nearest())), form.rootRadius, { abs: 1e-9 });
        expect(max(curves.map((curve) => curve.farthest()))).toBeLessThanOrEqual(form.tipRadius + 1e-9);
        // The rollers sit on the pitch circle, in the seating curves
        for (const curve of curves.filter((each) => each.id.startsWith("seating"))) {
            expectApprox(dist(curve.center!, [0, 0]), form.pitchRadius, { abs: 1e-9 });
        }
    }
);

it("goBILDA sprocket pitch diameter", () => {
    // goBILDA's 14 tooth 8mm sprocket: 35.95 mm pitch diameter
    const [, form] = sprocketProfile("ISO_05B", 14);
    expectApprox(2 * form.pitchRadius * 1000, 35.95, { abs: 0.01 });
});

it("open belt profile is closed and smooth", () => {
    const evaluator = sharedEvaluator();
    const context = newContext();
    // From a start, over a pulley, under an idler, and on to an end: the belt turns both ways
    evaluator.eval(
        `sketchOpenPathProfile(context, newId() + "profile", XY_PLANE,
            openPath(vector(0, 0) * inch, [
                    { "location" : vector(3, 2) * inch, "radius" : 1 * inch, "flipped" : true } as BoundaryCircle,
                    { "location" : vector(7, -1) * inch, "radius" : 0.5 * inch, "flipped" : false } as BoundaryCircle
                ], vector(10, 2) * inch),
            0.03 * inch, 0.05 * inch)`,
        "core/loop.fs",
        { context }
    );
    const loop = one(recordedSketch(context, "profile").loops());
    expect(loop.closed).toBe(true);
    for (const [before, after] of loop.joints()) {
        if (before.id.includes("Cap") || after.id.includes("Cap")) continue;
        expectTangent(before, after);
    }
});

function gearProfile(
    teeth: number,
    { moduleMm = 1.27, pressureDegrees = 20, fillet = "1", sector = "undefined" } = {}
): [RecordedSketch, Json] {
    const evaluator = sharedEvaluator();
    const context = newContext();
    const form = `getGearForm(m, ${teeth}, ${pressureDegrees} * degree, ${fillet}, 0 * meter)`;
    const m = evaluator.eval(`${moduleMm} * millimeter`);
    evaluator.eval(`sketchGearProfile(context, newId() + "profile", XY_PLANE, ${form}, ${sector})`, "released/gear/gearCommon.fs", {
        context,
        m
    });
    return [recordedSketch(context, "profile"), toPython(evaluator.eval(form, "released/gear/gearCommon.fs", { m })) as Json];
}

function involute(angle: number): number {
    return Math.tan(angle) - angle;
}

it.each([
    [8, 14.5],
    [60, 20]
])("gear profile (%i teeth, %s degrees)", (teeth, pressureDegrees) => {
    const [sketch, form] = gearProfile(teeth, { pressureDegrees });
    const loop = one(sketch.loops());
    expect(loop.closed).toBe(true);
    const curves = loop.curves;
    // Arcs and lines meet tangent (splines are checked against the involute below)
    for (const [before, after] of loop.joints()) {
        if (before.kind !== "spline" && after.kind !== "spline") expectTangent(before, after);
    }
    expectApprox(max(curves.map((curve) => curve.farthest())), form.tipRadius, { abs: 1e-9 });
    expectApprox(min(curves.map((curve) => curve.nearest())), form.rootRadius, { abs: 1e-9 });
    // Every flank point is on its tooth's involute: half the tooth's width at the pitch circle (a quarter of the
    // circular pitch), less how far the involute's turned from there
    const alpha = radians(pressureDegrees);
    const toothAngle = (2 * Math.PI) / teeth;
    for (const curve of curves) {
        if (curve.kind !== "spline") continue;
        for (const [x, y] of curve.points!) {
            const radius = Math.hypot(x, y);
            const angle = Math.atan2(y, x);
            // The nearest tooth's center, and how far from it the point is
            const offset = Math.abs(pyMod(angle + toothAngle / 2, toothAngle) - toothAngle / 2);
            const expected = Math.PI / (2 * teeth) + involute(alpha) - involute(Math.acos(Math.min(form.baseRadius / radius, 1)));
            expectApprox(offset, expected, { abs: 1e-9 });
        }
    }
});

it("sector gear closes through its center", () => {
    const [sketch] = gearProfile(40, { sector: "5" });
    const loop = one(sketch.loops());
    expect(loop.closed).toBe(true);
    expectApprox(min(loop.curves.map((curve) => curve.nearest())), 0, { abs: 1e-12 });
});

it("router relief rounds roots", () => {
    // A 1/16 in. bit fits a 20 DP gear's gaps as fillets
    const [sketch] = gearProfile(24, { fillet: "1 / 32 * inch" });
    const loop = one(sketch.loops());
    expect(loop.closed).toBe(true);
    const radii = new Set(
        loop.curves.filter((curve) => curve.kind === "arc" && !curve.id.includes("_4")).map((curve) => pyRound(curve.radius!, 9))
    );
    expect(radii.has(pyRound(0.0254 / 32, 9))).toBe(true);
});

function gearSlot(teeth: number, bitRadius: string): Json {
    const form = `getGearForm(1.27 * millimeter, ${teeth}, 20 * degree, ${bitRadius}, 0 * meter)`;
    return toPython(sharedEvaluator().eval(`gearRoot(${form}).slot`, "released/gear/gearCommon.fs")) as Json;
}

it("router bit too wide for the root cuts a slot", () => {
    // A 5/64 in. bit can't reach a 24T 20 DP gear's root between its flanks: a slot of its width down the gap's middle,
    // square to the pitch circle, to the root circle
    const [sketch, form] = gearProfile(24, { fillet: "5 / 128 * inch" });
    const loop = one(sketch.loops());
    expect(loop.closed).toBe(true);
    const curves = loop.curves;
    expectApprox(min(curves.map((curve) => curve.nearest())), form.rootRadius, { abs: 1e-9 });
    const radius = (0.0254 * 5) / 128;
    const gap = -Math.PI / 24;
    // Its round bottom: the bit's radius, centered on the gap's middle, a radius above the root circle
    const bottom = one(curves.filter((curve) => curve.id === "tooth0_0"));
    expectApprox(bottom.radius, radius, { abs: 1e-12 });
    expectApprox(Math.atan2(bottom.center![1], bottom.center![0]), gap, { abs: 1e-9 });
    expectApprox(Math.hypot(...bottom.center!), form.rootRadius + radius, { abs: 1e-12 });
    // Its side: parallel to the gap's middle, the radius from it
    const side = one(curves.filter((curve) => curve.id === "tooth0_1"));
    const direction = [Math.cos(gap), Math.sin(gap)] as const;
    for (const [x, y] of [side.start, side.end]) {
        expectApprox(Math.abs(x * direction[1] - y * direction[0]), radius, { abs: 1e-9 });
    }
    expect(gearSlot(24, "5 / 128 * inch").tooLarge).toBe(false);
});

it("router bit too wide for the gap at the pitch circle", () => {
    // A 1/8 in. bit's slots cut a 20 DP gear's flanks above its pitch circle (its gaps are about 0.08 in. wide there)
    const slot = gearSlot(24, "1 / 16 * inch");
    expect(slot.tooLarge).toBe(true);
    expect(slot.exitRadius).toBeGreaterThan((24 * 1.27e-3) / 2);
    // Its profile still closes, for showing what the slots cut
    const [sketch] = gearProfile(14, { fillet: "1 / 16 * inch" });
    expect(sketch.loops().length).toBe(1);
    expect(sketch.loops()[0]!.closed).toBe(true);
});

const ROOT_FILLETS = ["1", "2 / 3", "1 / 2", "0"];

it.each([
    [10, 14.5, ROOT_FILLETS[1]!],
    [24, 20, ROOT_FILLETS[2]!],
    [60, 20, ROOT_FILLETS[3]!]
] as const)("root fillets are closed and meet tangent (%i teeth, %s degrees, %s)", (teeth, pressureDegrees, fillet) => {
    // 1/3, 1/4, and None, as Onshape's Spur gear's Root fillet (the gear profile test checks Full): none of them dig
    // below the root
    const [sketch, form] = gearProfile(teeth, { pressureDegrees, fillet });
    const loop = one(sketch.loops());
    expect(loop.closed).toBe(true);
    expectApprox(min(loop.curves.map((curve) => curve.nearest())), form.rootRadius, { abs: 1e-9 });
    if (fillet === "0") return;
    for (const [before, after] of loop.joints()) {
        if (before.kind !== "spline" && after.kind !== "spline") expectTangent(before, after);
    }
});

/** The first tooth's arcs on its clockwise side, below its flank: its root's and fillet's, or its full round. */
function rootArcs(teeth: number, fillet: string): [Curve[], Json] {
    const [sketch, form] = gearProfile(teeth, { fillet });
    const arcs = sketch
        .loops()[0]!
        .curves.filter((curve) => curve.kind === "arc" && (curve.id === "tooth0_0" || curve.id === "tooth0_1"));
    return [arcs, form];
}

it("full round is tangent to the root circle", () => {
    const [arcs, form] = rootArcs(24, "1");
    const roundArc = one(arcs);
    // Centered in the gap, a radius above the root circle
    expectApprox(Math.hypot(...roundArc.center!) - roundArc.radius!, form.rootRadius, { abs: 1e-9 });
    const toothAngle = (2 * Math.PI) / 24;
    expectApprox(Math.atan2(roundArc.center![1], roundArc.center![0]), -toothAngle / 2, { abs: 1e-9 });
});

it.each([
    ["2 / 3", 2 / 3],
    ["1 / 2", 1 / 2]
] as const)("partial root fillets are a fraction of the full round (%s)", (fillet, fraction) => {
    const full = one(rootArcs(24, "1")[0]);
    const arcs = rootArcs(24, fillet)[0];
    expect(arcs.length).toBe(2);
    const roundArc = arcs[1]!;
    expectApprox(roundArc.radius, full.radius! * fraction, { abs: 1e-12 });
});

it("no root fillet leaves a sharp corner", () => {
    const [sketch, form] = gearProfile(24, { fillet: "0" });
    const arcs = sketch.loops()[0]!.curves.filter((curve) => curve.kind === "arc");
    // Only the root's and tips' arcs
    expect(new Set(arcs.map((arc) => pyRound(arc.radius!, 9)))).toEqual(
        new Set([pyRound(form.rootRadius, 9), pyRound(form.tipRadius, 9)])
    );
});

function internalForm(teeth: number, mateTeeth: number, pressureDegrees: number, fillet: string, offsetMm: number): string {
    return `getInternalGearForm(inch / 20, ${teeth}, ${mateTeeth}, ${pressureDegrees} * degree, ${fillet}, ${offsetMm} * millimeter)`;
}

/**
 * A 20 DP internal gear's profile (meshing with a 12T pinion, unless `mateTeeth` says otherwise), its ring's outside a
 * module per tooth out (twice its pitch radius), and form.
 */
function internalGearProfile(
    teeth: number,
    { pressureDegrees = 20, fillet = "1", offsetMm = 0.0, mateTeeth = 12 } = {}
): [RecordedSketch, Json] {
    const evaluator = sharedEvaluator();
    const context = newContext();
    let form = internalForm(teeth, mateTeeth, pressureDegrees, fillet, offsetMm);
    form = `mergeMaps(${form}, { "outsideRadius" : ${teeth} * inch / 20 })`;
    evaluator.eval(`sketchInternalGearProfile(context, newId() + "profile", XY_PLANE, ${form})`, "released/gear/gearCommon.fs", {
        context
    });
    return [recordedSketch(context, "profile"), toPython(evaluator.eval(form, "released/gear/gearCommon.fs")) as Json];
}

function internalRoot(teeth: number, fillet: string, pressureDegrees = 20): Json {
    const form = internalForm(teeth, 12, pressureDegrees, fillet, 0);
    return toPython(sharedEvaluator().eval(`internalRoot(${form})`, "released/gear/gearCommon.fs")) as Json;
}

/** Half an internal gear's gap's width at `radius`, as an angle: an external gear's tooth's, its offset the other way. */
function internalGapHalfAngle(form: Json, radius: number): number {
    const alpha = form.pressureAngle;
    return (
        Math.PI / (2 * form.teeth) +
        involute(alpha) -
        involute(Math.acos(Math.min(form.baseRadius / radius, 1))) -
        form.offset / form.baseRadius
    );
}

/** An internal gear's sketch's loops: its teeth, and its ring's outside. */
function internalLoops(sketch: RecordedSketch): [Loop, Loop] {
    const loops = [...sketch.loops()].sort((a, b) => b.curves.length - a.curves.length);
    expect(loops.length).toBe(2);
    return [loops[0]!, loops[1]!];
}

// Full, 1/3, 1/4, none; router bits which fit as fillets, are a little too wide (their round end meets the flank), and
// need a slot
const INTERNAL_FILLETS: [number, number, string][] = [
    [40, 14.5, "1"],
    [72, 14.5, "2 / 3"],
    [34, 20, "1 / 2"],
    [100, 20, "0"],
    [40, 14.5, "inch / 64"],
    [100, 20, "inch / 40"],
    [72, 14.5, "inch / 32"]
];

it.each(INTERNAL_FILLETS)("internal gear profile (%i teeth, %s degrees, %s)", (teeth, pressureDegrees, fillet) => {
    const [sketch, form] = internalGearProfile(teeth, { pressureDegrees, fillet });
    const [teethLoop, outside] = internalLoops(sketch);
    expect(teethLoop.closed && outside.closed).toBe(true);
    expect(outside.curves.map((curve) => curve.kind)).toEqual(["circle"]);
    expectApprox(outside.curves[0]!.radius, (teeth * 0.0254) / 20, { abs: 1e-12 });
    const curves = teethLoop.curves;
    expectApprox(min(curves.map((curve) => curve.nearest())), form.tipRadius, { abs: 1e-9 });
    expectApprox(max(curves.map((curve) => curve.farthest())), form.rootRadius, { abs: 1e-9 });
    // Its gaps are an external gear's teeth: every flank point is half of one's width from the nearest gap's middle
    const toothAngle = (2 * Math.PI) / teeth;
    for (const curve of curves) {
        if (curve.kind !== "spline") continue;
        for (const [x, y] of curve.points!) {
            const offset = Math.abs(pyMod(Math.atan2(y, x), toothAngle) - toothAngle / 2);
            expectApprox(offset, internalGapHalfAngle(form, Math.hypot(x, y)), { abs: 1e-9 });
        }
    }
    // Arcs and lines meet tangent (a slot's side meets its flank at a corner, as a sharp root's does)
    for (const [before, after] of teethLoop.joints()) {
        if (before.kind !== "spline" && after.kind !== "spline") expectTangent(before, after);
    }
});

it.each([
    [60, 10, 20],
    [40, 12, 14.5],
    [200, 10, 14.5]
])("internal gear tips stop at the pinion's interference point (%i teeth, %i mate, %s degrees)", (teeth, mateTeeth, pressureDegrees) => {
    // A module inside its pitch circle, its tips would hit a small pinion below its base circle: they stop where the
    // line of action touches it, √(r_b² + (a sin α)²) from the gear's center, outside its own base circle
    const [, form] = internalGearProfile(teeth, { pressureDegrees, mateTeeth });
    const module = 0.0254 / 20;
    const alpha = radians(pressureDegrees);
    const between = ((teeth - mateTeeth) * module) / 2;
    expectApprox(form.tipRadius, Math.hypot(form.baseRadius, between * Math.sin(alpha)), { abs: 1e-12 });
    expect(form.tipRadius).toBeGreaterThan(form.pitchRadius - module);
    expect(form.tipRadius).toBeGreaterThan(form.baseRadius);
});

it("internal gear tips are a module in for a large pinion", () => {
    // A 100T 20° gear's, with a 60T pinion, are a module inside its pitch circle
    const [, form] = internalGearProfile(100, { pressureDegrees: 20, mateTeeth: 60 });
    expectApprox(form.tipRadius, form.pitchRadius - 0.0254 / 20, { abs: 1e-12 });
});

it.each([
    [14, 10],
    [12, 12],
    [12, 20]
])("internal gear with too large a pinion (%i teeth, %i mate)", (teeth, mateTeeth) => {
    expectFSError(() => internalGearProfile(teeth, { mateTeeth }), "Mating gear teeth is too large for an internal gear");
});

/** The first tooth's root arcs, on its clockwise side: its root circle's, and its fillet's (or full round's). */
function internalRootArcs(teeth: number, fillet: string): [Curve[], Json] {
    const [sketch, form] = internalGearProfile(teeth, { fillet });
    const [teethLoop] = internalLoops(sketch);
    const arcs = teethLoop.curves.filter((curve) => curve.kind === "arc" && (curve.id === "tooth0_0" || curve.id === "tooth0_1"));
    return [arcs, form];
}

it("internal full round is tangent to the root and flanks", () => {
    const [arcs, form] = internalRootArcs(60, "1");
    const roundArc = one(arcs);
    // Centered on the gap's middle, inside the root circle by its radius
    expectApprox(Math.hypot(...roundArc.center!) + roundArc.radius!, form.rootRadius, { abs: 1e-9 });
    expectApprox(Math.atan2(roundArc.center![1], roundArc.center![0]), -Math.PI / 60, { abs: 1e-9 });
    // Touching the flank's involute (sampled finely) without cutting into it
    const distances: number[] = [];
    for (let i = 0; i < 2001; i++) {
        const radius = form.tipRadius + ((form.rootRadius - form.tipRadius) * i) / 2000;
        const angle = -Math.PI / 60 + internalGapHalfAngle(form, radius);
        distances.push(dist(roundArc.center!, [radius * Math.cos(angle), radius * Math.sin(angle)]));
    }
    expectApprox(min(distances), roundArc.radius, { abs: 1e-7 });
});

it.each([
    ["2 / 3", 2 / 3],
    ["1 / 2", 1 / 2]
] as const)("internal partial root fillets are a fraction of the full round (%s)", (fillet, fraction) => {
    const full = one(internalRootArcs(60, "1")[0]);
    const arcs = internalRootArcs(60, fillet)[0];
    expect(arcs.length).toBe(2);
    const [root, filletArc] = arcs as [Curve, Curve];
    expectApprox(filletArc.radius, full.radius! * fraction, { abs: 1e-12 });
    // Inside the root circle, a radius in, on the root's side of the gap's middle
    expectApprox(root.radius, filletArc.radius! + Math.hypot(...filletArc.center!), { abs: 1e-9 });
});

it("internal router bit fillets are its radius", () => {
    // A 1/32 in. bit fits a 40T 20 DP internal gear's roots as fillets (its full round's about 0.054 in. across)
    const arcs = internalRootArcs(40, "inch / 64")[0];
    expect(arcs.length).toBe(2);
    expectApprox(arcs[1]!.radius, 0.0254 / 64, { abs: 1e-12 });
    expect(internalRoot(40, "inch / 64").slot).toBeUndefined();
});

it("internal router bit too wide for the root cuts a slot", () => {
    // A 1/16 in. bit can't reach a 72T 20 DP internal gear's root between its flanks: a slot of its width out along the
    // gap's middle to the root circle
    const radius = 0.0254 / 32;
    const [arcs, form] = internalRootArcs(72, "inch / 32");
    const end = one(arcs);
    expectApprox(end.radius, radius, { abs: 1e-12 });
    expectApprox(Math.atan2(end.center![1], end.center![0]), -Math.PI / 72, { abs: 1e-9 });
    expectApprox(Math.hypot(...end.center!), form.rootRadius - radius, { abs: 1e-12 });
    const slot = internalRoot(72, "inch / 32").slot as Json;
    expectApprox((slot.exit as number[])[1], radius, { abs: 1e-12 });
    expect(slot.tooLarge).toBe(false);
    expect(slot.exitRadius).toBeGreaterThan(form.pitchRadius);
});

it.each([
    [40, "inch / 16"],
    [72, "inch / 8"],
    [72, "inch / 4"],
    [72, "inch"]
] as const)("internal router bit too wide for the gap at the pitch circle (%i teeth, %s)", (teeth, fillet) => {
    // 1/8 in. bits and wider cut a 20 DP internal gear's flanks inside its pitch circle (its gaps are about 0.08 in.
    // wide there), however much wider: its slots' sides, or its round end, reaching in past the tips
    expect((internalRoot(teeth, fillet).slot as Json).tooLarge).toBe(true);
});

it.each(["inch / 16", "inch / 8", "inch / 4", "inch"])("router bit too wide for the gap at the pitch circle (%s)", (fillet) => {
    // Likewise a 60T 20 DP gear's, whose slots cross each other's from 3/16 in. (0.15 in. between gaps at its root)
    const form = `getGearForm(inch / 20, 60, 14.5 * degree, ${fillet}, 0 * meter)`;
    expect(toPython(sharedEvaluator().eval(`gearRoot(${form}).slot.tooLarge`, "released/gear/gearCommon.fs"))).toBe(true);
});

it("internal gear profile offset grows its teeth", () => {
    const [, form] = internalGearProfile(60);
    const [, grown] = internalGearProfile(60, { offsetMm: 0.05 });
    expectApprox(grown.tipRadius, form.tipRadius - 0.00005, { abs: 1e-12 });
    expectApprox(grown.rootRadius, form.rootRadius - 0.00005, { abs: 1e-12 });
    expect(internalGapHalfAngle(grown, form.pitchRadius)).toBeLessThan(internalGapHalfAngle(form, form.pitchRadius));
});

it("internal gear profile offset too large", () => {
    expectFSError(() => internalGearProfile(60, { offsetMm: 0.8 }), "Profile offset is too large");
});

function rackForm(fillet: string | number, offset: number): string {
    return `getGearForm(1 * millimeter, undefined, 20 * degree, ${fillet}, ${offset} * millimeter)`;
}

function rackCenters(lengthMm: number, gapMm: number, offsetMm = 0.0): number[] {
    const form = rackForm(0, offsetMm);
    return toPython(
        sharedEvaluator().eval(`rackToothCenters(${form}, ${lengthMm} * millimeter, ${gapMm} * millimeter)`, "released/gear/gearCommon.fs")
    ) as number[];
}

function rackCut(faceHeight: string, lengthMm: number, offsetMm = 0.0, fillet = "0"): RecordedSketch {
    const evaluator = sharedEvaluator();
    const context = newContext();
    const form = rackForm(fillet, offsetMm);
    const centers = `rackToothCenters(${form}, ${lengthMm} * millimeter, 0 * meter)`;
    const regions = `rackCutRegions(${form}, ${faceHeight}, ${lengthMm} * millimeter, ${centers}, undefined)`;
    evaluator.eval(`sketchRackCut(context, newId() + "profile", XY_PLANE, ${regions})`, "released/gear/gearCommon.fs", { context });
    return recordedSketch(context, "profile");
}

it("rack teeth fill the face from a gap", () => {
    const pitch = Math.PI * 0.001;
    // Ten pitches long, from a gap at the start: ten whole teeth, half a pitch from it
    const centers = rackCenters(10 * Math.PI, 0);
    expectApprox(
        centers,
        Array.from({ length: 10 }, (_, k) => (k + 0.5) * pitch)
    );
    // From the far end, the same teeth
    expectApprox(rackCenters(10 * Math.PI, 10 * Math.PI), centers);
    // A gap anywhere along it (or past it) lines them up the same way, a pitch apart
    const shifted = rackCenters(10 * Math.PI, 0.3 * Math.PI + 20 * Math.PI);
    for (const c of shifted) expectApprox(pyMod(c, pitch), pyMod(0.8 * pitch, pitch), { abs: 1e-12 });
    // Too short for a whole tooth, root and all
    expect(rackCenters(2, 0)).toEqual([]);
});

/** A rack's cut regions (without root fillets), as lists of (x, y) in mm, and its teeth's centers. */
function rackRegions(
    lengthMm: number,
    gapMm: number,
    faceHeight = "1 * millimeter",
    offsetMm = 0.0,
    stop = "undefined"
): [Point[][], number[]] {
    const form = rackForm(0, offsetMm);
    const centers = rackCenters(lengthMm, gapMm, offsetMm);
    const centersFs = "[" + centers.map((c) => `${c} * meter`).join(", ") + "]";
    const regions = toPython(
        sharedEvaluator().eval(
            `rackCutRegions(${form}, ${faceHeight}, ${lengthMm} * millimeter, ${centersFs}, ${stop})`,
            "released/gear/gearCommon.fs"
        )
    ) as [number, number][][];
    return [regions.map((region) => region.map(([x, y]) => [x * 1000, y * 1000] as Point)), centers.map((c) => c * 1000)];
}

function inside(polygon: Point[], point: Point): boolean {
    const [x, y] = point;
    let result = false;
    for (let i = 0; i < polygon.length; i++) {
        const [x1, y1] = polygon[i]!;
        const [x2, y2] = polygon[(i + 1) % polygon.length]!;
        if (y1 > y !== y2 > y && x < x1 + ((y - y1) * (x2 - x1)) / (y2 - y1)) result = !result;
    }
    return result;
}

it.each([
    [10 * Math.PI, 0, "1 * millimeter", 0],
    [7.3, 1.1, "0 * meter", 0],
    [12.9, 2.9, "1 * millimeter", -0.1],
    [31.4, 0.4, "0 * meter", 0]
] as const)("rack leaves no partial teeth (%s mm, gap %s, %s, offset %s)", (lengthMm, gapMm, faceHeight, offsetMm) => {
    // Whatever its length and wherever it's lined up, the teeth are whole and a pitch apart, and past the first and
    // last, it's cut to the root: just above the root, everything's cut but the teeth's roots
    const [regions, centers] = rackRegions(lengthMm, gapMm, faceHeight, offsetMm);
    const pitch = Math.PI;
    const halfRoot = pitch / 4 + offsetMm / Math.cos(radians(20)) + (1.25 - offsetMm) * Math.tan(radians(20));
    expect(centers.length).toBeGreaterThan(0);
    expect(centers.every((c) => c - halfRoot >= -1e-9 && c + halfRoot <= lengthMm + 1e-9)).toBe(true);
    for (let i = 0; i + 1 < centers.length; i++) expectApprox(centers[i + 1]! - centers[i]!, pitch);
    const face = faceHeight.startsWith("1") ? 1 : 0;
    const y = -1.25 + offsetMm - face + 1e-6;
    for (let i = 1; i < 400; i++) {
        const x = (lengthMm * i) / 400;
        const inTooth = centers.some((c) => Math.abs(x - c) < halfRoot - 1e-6);
        const nearCorner = centers.some((c) => Math.abs(Math.abs(x - c) - halfRoot) < 1e-5);
        if (!nearCorner) expect(regions.some((region) => inside(region, [x, y])), `at ${x} mm`).toBe(!inTooth);
    }
});

it("partial teeth stop at a count or a point", () => {
    const pitch = Math.PI * 0.001;
    const centers = "[" + Array.from({ length: 10 }, (_, k) => `${(k + 0.5) * pitch} * meter`).join(", ") + "]";

    const partial = (count: string, stop: string): Json =>
        toPython(
            sharedEvaluator().eval(`partialTeeth(${centers}, ${pitch} * meter, 1 * millimeter, ${count}, ${stop})`, "released/gear/gearCommon.fs")
        ) as Json;

    // The first 3, and the 4th as the stop
    const three = partial("3", "undefined");
    expectApprox(
        three.centers,
        Array.from({ length: 3 }, (_, k) => (k + 0.5) * pitch)
    );
    expectApprox(three.stopCenter, 3.5 * pitch);
    // As many as fit before the stop: the next tooth's root (1 mm from its center) at it or before it
    const stop = 4.5 * pitch - 0.001;
    expect((partial("undefined", `${stop} * meter`).centers as unknown[]).length).toBe(4);
    expect((partial("undefined", `${stop - 1e-6} * meter`).centers as unknown[]).length).toBe(3);
    // Whichever's fewer; and all of them, with no stop, if neither stops them
    expect((partial("2", `${stop} * meter`).centers as unknown[]).length).toBe(2);
    const everything = partial("20", "undefined");
    expect((everything.centers as unknown[]).length).toBe(10);
    expect("stopCenter" in everything).toBe(false);
});

it.each([
    ["1 * millimeter", 0],
    ["1 * millimeter", -0.1]
] as const)("partial rack leaves the face past its stop (%s, offset %s)", (faceHeight, offsetMm) => {
    // Ten pitches long, stopping after four teeth: the fifth's near flank, and past it, nothing's cut
    const length = 10 * Math.PI;
    const centers = rackCenters(length, 0, offsetMm);
    const stopCenter = centers[4]!;
    let kept = "[" + centers.slice(0, 4).map((c) => `${c} * meter`).join(", ") + "]";
    const form = rackForm(0, offsetMm);
    let regions = toPython(
        sharedEvaluator().eval(
            `rackCutRegions(${form}, ${faceHeight}, ${length} * millimeter, ${kept}, { "center" : ${stopCenter} * meter, "after" : true })`,
            "released/gear/gearCommon.fs"
        )
    ) as [number, number][][];
    let points = regions.flatMap((region) => region.map(([x, y]) => [x * 1000, y * 1000] as Point));
    const alpha = radians(20);
    const tip = 1 + offsetMm;
    const nearTip = stopCenter * 1000 - (Math.PI / 4 + offsetMm / Math.cos(alpha) - tip * Math.tan(alpha));
    expectApprox(max(points.map(([x]) => x)), nearTip, { abs: 1e-9 });
    // A gap before each of the four teeth and after the last; or teeth stopping short of the face, one region
    expect(regions.length).toBe(offsetMm === 0 ? 5 : 1);
    // The other way, from the end: before the stop, nothing's cut
    kept = "[" + centers.slice(6).map((c) => `${c} * meter`).join(", ") + "]";
    regions = toPython(
        sharedEvaluator().eval(
            `rackCutRegions(${form}, ${faceHeight}, ${length} * millimeter, ${kept}, { "center" : ${centers[5]} * meter, "after" : false })`,
            "released/gear/gearCommon.fs"
        )
    ) as [number, number][][];
    points = regions.flatMap((region) => region.map(([x, y]) => [x * 1000, y * 1000] as Point));
    expectApprox(min(points.map(([x]) => x)), centers[5]! * 1000 + (nearTip - centers[4]! * 1000) * -1, { abs: 1e-9 });
});

it.each(["1 * millimeter", "0 * meter"])("rack cut is a region per gap when teeth reach the face (%s)", (faceHeight) => {
    // At the tips (the outside diameter), or at the pitch line (tips cut off at the face)
    const sketch = rackCut(faceHeight, 10 * Math.PI);
    const loops = sketch.loops();
    expect(loops.length).toBe(11);
    expect(loops.every((loop) => loop.closed)).toBe(true);
    const points = loops.flatMap((loop) => loop.curves.flatMap((curve) => [curve.start, curve.end]));
    const height = faceHeight.startsWith("1") ? 0.001 : 0;
    expectApprox(max(points.map(([, y]) => y)), 0, { abs: 1e-12 });
    // The root's 1.25 m below the pitch line
    expectApprox(min(points.map(([, y]) => y)), -0.00125 - height, { abs: 1e-12 });
    expectApprox(min(points.map(([x]) => x)), 0, { abs: 1e-12 });
    expectApprox(max(points.map(([x]) => x)), 10 * Math.PI * 0.001, { abs: 1e-12 });
});

it("rack cut is one region when teeth stop short of the face", () => {
    // With clearance, the tips are below a face at the outside diameter: it's cut over them too
    const sketch = rackCut("1 * millimeter", 10 * Math.PI, -0.1);
    const loop = one(sketch.loops());
    expect(loop.closed).toBe(true);
    // A tooth's flanks cross the pitch line half a circular pitch apart, less the clearance's share (the ends' walls,
    // straight up, aren't flanks)
    const lines = loop.curves.filter((line) => Math.abs(line.end[0] - line.start[0]) > 1e-12);
    const pitchY = -0.001;
    const crossings = lines
        .filter((line) => Math.min(line.start[1], line.end[1]) < pitchY && pitchY < Math.max(line.start[1], line.end[1]))
        .map((line) => line.start[0] + ((line.end[0] - line.start[0]) * (pitchY - line.start[1])) / (line.end[1] - line.start[1]))
        .sort((a, b) => a - b);
    const width = (Math.PI * 0.001) / 2 - (2 * 0.0001) / Math.cos(radians(20));
    expectApprox(crossings[1]! - crossings[0]!, width, { abs: 1e-12 });
});

it("rack roots are rounded for a router bit", () => {
    // 1 mm module: a gap's floor is about 0.66 mm, room for a 0.2 mm radius bit's round at each corner
    const sketch = rackCut("0 * meter", 10 * Math.PI, 0.0, "0.2 * millimeter");
    const loops = sketch.loops();
    expect(loops.length).toBe(11);
    expect(loops.every((loop) => loop.closed)).toBe(true);
    const arcs = loops.flatMap((loop) => loop.curves.filter((curve) => curve.kind === "arc"));
    // Two corners in each gap between teeth, and one at each end's
    expect(arcs.length).toBe(9 * 2 + 2);
    for (const arc of arcs) expectApprox(arc.radius, 0.0002, { abs: 1e-12 });
    // The floor's still at the root
    const points = loops.flatMap((loop) => loop.curves.flatMap((curve) => [curve.start, curve.end]));
    expectApprox(min(points.map(([, y]) => y)), -0.00125, { abs: 1e-12 });
});

function rackBitTooLarge(radiusMm: number): unknown {
    const form = rackForm(`${radiusMm} * millimeter`, 0);
    return toPython(sharedEvaluator().eval(`rackBitTooLarge(${form})`, "released/gear/gearCommon.fs"));
}

it("rack roots are a slot when the floor is too narrow", () => {
    // A 0.5 mm radius bit doesn't fit both corners: a slot of its width down each gap's middle, to the root
    const sketch = rackCut("0 * meter", 10 * Math.PI, 0.0, "0.5 * millimeter");
    const loops = sketch.loops();
    expect(loops.every((loop) => loop.closed)).toBe(true);
    const gap = loops[1]!;
    const arc = one(gap.curves.filter((curve) => curve.kind === "arc"));
    expectApprox(arc.radius, 0.0005, { abs: 1e-12 });
    expectApprox(arc.center![1] - arc.radius!, -0.00125, { abs: 1e-12 });
    // Its sides square to the floor, the radius from its middle
    const sides = gap.curves.filter((curve) => curve.kind === "line" && Math.abs(curve.start[0] - curve.end[0]) < 1e-12);
    expectApprox(
        sides.map((side) => Math.abs(side.start[0] - arc.center![0])).sort((a, b) => a - b),
        [0.0005, 0.0005],
        { abs: 1e-12 }
    );
    expect(rackBitTooLarge(0.5)).toBe(false);
    // Fillets fit, so no slots
    expect(rackBitTooLarge(0.2)).toBe(false);
});

/** A bit's slot in a module 1 rack's gap at x = 2 mm, for showing a bit too large: sketched, and its one loop. */
function rackSlot(radiusMm: number, faceHeight = "1 * millimeter"): Loop {
    const evaluator = sharedEvaluator();
    const context = newContext();
    const form = rackForm(`${radiusMm} * millimeter`, 0);
    const region = `rackSlotRegion(${form}, ${faceHeight}, 2 * millimeter)`;
    evaluator.eval(`sketchRackCut(context, newId() + "profile", XY_PLANE, [${region}])`, "released/gear/gearCommon.fs", { context });
    return one(recordedSketch(context, "profile").loops());
}

it("rack slot runs from the root to the face", () => {
    // A 1.5 mm radius bit (too large): its round end on the root (2.25 mm below a face at the tips), its sides up to it
    expect(rackBitTooLarge(1.5)).toBe(true);
    const loop = rackSlot(1.5);
    expect(loop.closed).toBe(true);
    const end = one(loop.curves.filter((curve) => curve.kind === "arc"));
    expectApprox(end.radius, 0.0015, { abs: 1e-12 });
    expectApprox(end.center, [0.002, -0.00225 + 0.0015], { abs: 1e-12 });
    const points = loop.curves.flatMap((curve) => [curve.start, curve.end]);
    expectApprox(max(points.map(([, y]) => y)), 0, { abs: 1e-12 });
    // Its sides the bit's radius from the gap's middle
    const xs = [...new Set(points.map(([x]) => pyRound(x, 9)))].sort((a, b) => a - b);
    expectApprox(xs, [0.0005, 0.0035], { abs: 1e-9 });
});

it("rack slot wider than the teeth are high is its round end", () => {
    // A 3 mm radius bit's round end reaches past the face: it's shown whole
    const loop = rackSlot(3);
    expect(loop.closed).toBe(true);
    expect(loop.curves.map((curve) => curve.kind)).toEqual(["arc", "arc"]);
    for (const arc of loop.curves) expectApprox(arc.radius, 0.003, { abs: 1e-12 });
});

it("rack full round fillets meet in the floor's middle", () => {
    const sketch = rackCut("0 * meter", 10 * Math.PI, 0.0, "1");
    const loops = sketch.loops();
    expect(loops.every((loop) => loop.closed)).toBe(true);
    const alpha = radians(20);
    const floor = (Math.PI * 0.001) / 2 - 2.5 * 0.001 * Math.tan(alpha);
    const expected = (floor / 2) * Math.tan(Math.PI / 4 + alpha / 2);
    const gap = loops[1]!;
    const arcs = gap.curves.filter((curve) => curve.kind === "arc");
    expect(arcs.length).toBe(2);
    for (const arc of arcs) expectApprox(arc.radius, expected, { abs: 1e-12 });
    // Meeting at the root, tangent to it, with no floor between them
    expect(
        isApprox(arcs[0]!.end, arcs[1]!.start, { abs: 1e-12 }) || isApprox(arcs[1]!.end, arcs[0]!.start, { abs: 1e-12 })
    ).toBe(true);
    const points = gap.curves.flatMap((curve) => [curve.start, curve.end]);
    expectApprox(min(arcs.map((arc) => arc.center![1] - arc.radius!)), -0.00125, { abs: 1e-12 });
    expect(min(points.map(([, y]) => y))).toBeGreaterThanOrEqual(-0.00125 - 1e-12);
});

it.each(["2 / 3", "1 / 2"])("rack partial fillets leave a floor (%s)", (fillet) => {
    const sketch = rackCut("0 * meter", 10 * Math.PI, 0.0, fillet);
    const gap = sketch.loops()[1]!;
    const lines = gap.curves.filter(
        (curve) => curve.kind === "line" && Math.abs(curve.start[1] + 0.00125) < 1e-12 && Math.abs(curve.end[1] + 0.00125) < 1e-12
    );
    expect(lines.length).toBe(1);
});

it("rack slot too big for its gaps", () => {
    // Its slots would cut the flanks above the pitch line, where the gaps are about 0.79 mm across; they're still cut,
    // for showing what they cut
    expect(rackBitTooLarge(0.8)).toBe(true);
    const sketch = rackCut("0 * meter", 10 * Math.PI, 0.0, "0.8 * millimeter");
    expect(sketch.loops().every((loop) => loop.closed)).toBe(true);
});

it("rack teeth too thin", () => {
    expectFSError(() => rackCut("1 * millimeter", 10 * Math.PI, -1), "Profile offset is too small");
});

function gearEval(expression: string): unknown {
    return toPython(sharedEvaluator().eval(expression, "released/gear/robotGear.fs"));
}

it.each([
    ["DP_10", 25.4 / 10, 20],
    ["DP_20", 25.4 / 20, 14.5],
    ["DP_32", 25.4 / 32, 20],
    ["MODULE_0_8", 0.8, 20]
] as const)("standard pitches (%s)", (pitch, moduleMm, pressureDegrees) => {
    const definition = `{ "pitch" : GearPitch.${pitch} }`;
    expectApprox(gearEval(`gearModule(${definition}) / millimeter`), moduleMm);
    expectApprox(gearEval(`pressureAngle(${definition}) / degree`), pressureDegrees);
});

it("custom pitch", () => {
    const diametral =
        '{ "pitch" : GearPitch.CUSTOM, "customPitch" : CustomPitch.DIAMETRAL_PITCH, "diametralPitch" : 24, "pressureAngle" : 25 * degree }';
    const module = '{ "pitch" : GearPitch.CUSTOM, "customPitch" : CustomPitch.MODULE, "module" : 1.5 * millimeter }';
    const circular = '{ "pitch" : GearPitch.CUSTOM, "customPitch" : CustomPitch.CIRCULAR_PITCH, "circularPitch" : PI * 2 * millimeter }';
    expectApprox(gearEval(`gearModule(${diametral}) / inch`), 1 / 24);
    expectApprox(gearEval(`pressureAngle(${diametral}) / degree`), 25);
    expectApprox(gearEval(`gearModule(${module}) / millimeter`), 1.5);
    expectApprox(gearEval(`gearModule(${circular}) / millimeter`), 2);
});

it.each([
    ['{ "pitch" : GearPitch.DP_20 }', "IMPERIAL"],
    ['{ "pitch" : GearPitch.MODULE_0_8 }', "METRIC"],
    ['{ "pitch" : GearPitch.CUSTOM, "customPitch" : CustomPitch.DIAMETRAL_PITCH }', "IMPERIAL"],
    ['{ "pitch" : GearPitch.CUSTOM, "customPitch" : CustomPitch.MODULE }', "METRIC"],
    // A circular pitch typed in inches, or in millimeters
    ['{ "pitch" : GearPitch.CUSTOM, "customPitch" : CustomPitch.CIRCULAR_PITCH, "circularPitch" : 0.25 * inch }', "IMPERIAL"],
    ['{ "pitch" : GearPitch.CUSTOM, "customPitch" : CustomPitch.CIRCULAR_PITCH, "circularPitch" : 5 * millimeter }', "METRIC"]
])("values are shown in the pitch's units (%s)", (definition, units) => {
    expect(gearEval(`pitchUnits(${definition}) == UnitSystem.${units}`)).toBe(true);
});

it("nearest gear teeth", () => {
    // A 3 in. pitch circle is a 60T 20 DP gear; a little bigger rounds to it, and half a tooth more to the next
    expect(gearEval("nearestGearTeeth(1.5 * inch, inch / 20)")).toBe(60);
    expect(gearEval("nearestGearTeeth(1.51 * inch, inch / 20)")).toBe(60);
    expect(gearEval("nearestGearTeeth(1.5 * inch + inch / 40 * 0.6, inch / 20)")).toBe(61);
});

function bevelCones(teeth: number, mateTeeth: number, shaftDegrees = 90, moduleMm = 1): Json {
    return toPython(
        sharedEvaluator().eval(
            `bevelCones(${moduleMm} * millimeter, ${teeth}, ${mateTeeth}, ${shaftDegrees} * degree)`,
            "released/gear/gearCommon.fs"
        )
    ) as Json;
}

it("bevel cones", () => {
    // A miter pair: 45 degree pitch cones, and a cone distance sqrt(2) times the pitch radius
    const cones = bevelCones(20, 20);
    expectApprox(cones.pitchAngle, Math.PI / 4);
    expectApprox(cones.pitchRadius, 0.01);
    expectApprox(cones.coneDistance, 0.01 * Math.sqrt(2));
    // At right angles, the pinion's and gear's pitch angles add up to the shaft angle, and their cone distances match
    let pinion = bevelCones(15, 45);
    let gear = bevelCones(45, 15);
    expectApprox(pinion.pitchAngle + gear.pitchAngle, Math.PI / 2);
    expectApprox(pinion.pitchAngle, Math.atan(15 / 45));
    expectApprox(pinion.coneDistance, gear.coneDistance);
    // And at other shaft angles too
    pinion = bevelCones(18, 30, 60);
    gear = bevelCones(30, 18, 60);
    expectApprox(pinion.pitchAngle + gear.pitchAngle, Math.PI / 3);
    expectApprox(pinion.coneDistance, gear.coneDistance);
});

it.each([12.5, 28.28, 60, 12.5].map((virtualTeeth, i) => [virtualTeeth, ROOT_FILLETS[i]!] as const))(
    "tooth gap is one closed loop (%s virtual teeth, %s)",
    (virtualTeeth, fillet) => {
        const evaluator = sharedEvaluator();
        const context = newContext();
        const form = `getGearForm(1 * millimeter, ${virtualTeeth}, 20 * degree, ${fillet}, 0 * meter)`;
        evaluator.eval(`sketchToothGap(context, newId() + "gap", XY_PLANE, ${form}, 1)`, "released/gear/gearCommon.fs", { context });
        const loop = one(recordedSketch(context, "gap").loops());
        expect(loop.closed).toBe(true);
        const info = toPython(evaluator.eval(form, "released/gear/gearCommon.fs")) as Json;
        const curves = loop.curves;
        // From the root circle to a module past the tip
        expectApprox(min(curves.map((curve) => curve.nearest())), info.rootRadius, { abs: 1e-9 });
        expectApprox(max(curves.map((curve) => curve.farthest())), info.tipRadius + 0.001, { abs: 1e-9 });
    }
);

function splineXsBore(fit: string): RecordedSketch {
    const evaluator = sharedEvaluator();
    const context = newContext();
    const sketch = evaluator.eval('newSketchOnPlane(context, newId() + "bore", { "sketchPlane" : XY_PLANE })', undefined, { context });
    evaluator.eval(`skDataArray(sketch, "spline", { "sketchDataArray" : SPLINE_XS_BORES[Fit.${fit}] })`, "core/boreProfiles.gen.fs", {
        sketch
    });
    evaluator.eval("skSolve(sketch)", undefined, { sketch });
    return recordedSketch(context, "bore");
}

it.each([
    ["NONE", 0],
    ["CLOSE", 0.323 - 5 / 16],
    ["FREE", 0.332 - 5 / 16]
] as const)("SplineXS bores are the shaft offset by their fit (%s)", (fit, clearanceIn) => {
    const loop = one(splineXsBore(fit).loops());
    expect(loop.closed).toBe(true);
    const curves = loop.curves;
    const offset = (clearanceIn * 0.0254) / 2;
    // The shaft's major and minor diameters (7.9 mm and 6.6 mm), each half the clearance bigger all round
    expectApprox(max(curves.map((curve) => curve.farthest())), 0.0079 / 2 + offset, { abs: 1e-9 });
    // A free fit's flanks meet 1 um short of the minor diameter, in place of a land that wide between them
    const hasLands = curves.length === 15 * 4;
    expect(hasLands).toBe(fit !== "FREE");
    expectApprox(min(curves.map((curve) => curve.nearest())), 0.0066 / 2 + offset, { abs: hasLands ? 1e-9 : 2e-6 });
    // Every flank point is half the clearance from the shaft's flank: on the same base circle's involute, turned by
    // that over the base radius
    const base = ((0.0005 * 15) / 2) * Math.cos(radians(30));
    const pitchHalf = Math.PI / 2 / 15;
    for (const curve of curves) {
        if (curve.kind !== "spline") continue;
        for (const [x, y] of curve.points!) {
            const radius = Math.hypot(x, y);
            const angle = Math.abs(pyMod(Math.atan2(y, x) + Math.PI / 15, (2 * Math.PI) / 15) - Math.PI / 15);
            const expected = pitchHalf + involute(radians(30)) - involute(Math.acos(base / radius)) + offset / base;
            expectApprox(angle, expected, { abs: 1e-9 });
        }
    }
});

it.each([
    ["PITCH", 1],
    ["TIP", 0],
    ["ROOT", 2.25]
] as const)("rack face is moved out to the tips (%s)", (faceAt, modules) => {
    // At the base (the root line), the teeth are added on the face: it's moved out their whole depth
    const depth = sharedEvaluator().eval(`rackFaceDepth({ "rackFaceAt" : MeasuredFrom.${faceAt} }, inch / 20)`, "released/gear/robotGear.fs");
    expectApprox(toPython(depth), (modules * 0.0254) / 20, { abs: 1e-12 });
});
