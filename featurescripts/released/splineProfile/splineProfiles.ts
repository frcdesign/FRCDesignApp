/**
 * The SplineXL (WCP), MAXSpline (REV), and SplineXS shaft profiles. Run `npm run fs -- gen` after editing.
 *
 * SplineXL and MAXSpline have six teeth, and their shafts are tubes: the inside profile is the bore, the outside
 * profile offset inward by the tube's wall. Offsetting keeps every arc's center, shrinking convex arcs and growing
 * concave fillets. SplineXS is a solid 15 tooth involute spline.
 */

import { Import } from "../../../fs/src/cli/gen.ts";
import {
    Arc,
    type Entity,
    FitSpline,
    Line,
    MM,
    ORIGIN,
    Point,
    Profile,
    Sketch,
    SketchMap,
    degrees,
    polar,
    radians
} from "../../../fs/src/cli/sketches.ts";

export const TEETH = 6;
export const PITCH = 360 / TEETH;
export const TUBE_WALL = 1 / 16;

/** The angle (in degrees) opposite side c of a triangle with sides a, b, and c. */
export function lawOfCosines(a: number, b: number, c: number): number {
    return degrees(Math.acos((a * a + b * b - c * c) / (2 * a * b)));
}

/** Where a circle about centerA touches a circle about centerB it's tangent to. */
export function tangentPoint(centerA: Point, radiusA: number, centerB: Point): Point {
    const direction = centerB.sub(centerA);
    return centerA.add(direction.mul(radiusA / direction.length));
}

/** Rounded teeth: each is an arc, joined to the root circle by a fillet on each side. */
export function splineXl(offset: number): Entity[] {
    const [root, toothRadius, toothCenter, fillet] = [0.562, 0.171375, 0.515625, 0.08];
    const filletCenter = root + fillet;
    // The fillets are tangent to the tooth arc
    const filletAngle = lawOfCosines(toothCenter, filletCenter, toothRadius + fillet);
    const teeth: Entity[] = [];
    const roots: Entity[] = [];
    for (let tooth = 0; tooth < TEETH; tooth++) {
        const angle = tooth * PITCH;
        const center = polar(toothCenter, angle);
        const flanks: Point[] = [];
        for (const side of [1, -1]) {
            const filletAt = polar(filletCenter, angle + side * filletAngle);
            const flank = tangentPoint(center, toothRadius - offset, filletAt);
            flanks.push(flank);
            const onRoot = polar(root - offset, angle + side * filletAngle);
            teeth.push(Arc.between(filletAt, onRoot, flank));
        }
        const tip = polar(toothCenter + toothRadius - offset, angle);
        teeth.splice(teeth.length - 1, 0, new Arc(flanks[0]!, tip, flanks[1]!));
        roots.push(Arc.around(ORIGIN, root - offset, angle + filletAngle, angle + PITCH - filletAngle));
    }
    return [...teeth, ...roots];
}

/** Flat-topped teeth: a tip arc, then a tip fillet and a root fillet down to the root circle. */
export function maxSpline(offset: number): Entity[] {
    const [root, tip] = [14.275 * MM, 17.45 * MM];
    const [tipFillet, rootFillet] = [2.0375 * MM, 2.0625 * MM];
    // Half the angle the tip arc spans, measured from the original sketch
    const tipAngle = 7.403381433;
    const tipFilletCenter = tip - tipFillet;
    const rootFilletCenter = root + rootFillet;
    // The tip and root fillets are tangent to each other
    const rootAngle = tipAngle + lawOfCosines(tipFilletCenter, rootFilletCenter, tipFillet + rootFillet);
    const entities: Entity[] = [];
    for (let tooth = 0; tooth < TEETH; tooth++) {
        const angle = tooth * PITCH;
        entities.push(Arc.around(ORIGIN, tip - offset, angle - tipAngle, angle + tipAngle));
        for (const side of [1, -1]) {
            const tipCenter = polar(tipFilletCenter, angle + side * tipAngle);
            const rootCenter = polar(rootFilletCenter, angle + side * rootAngle);
            const between = tangentPoint(tipCenter, tipFillet - offset, rootCenter);
            entities.push(Arc.between(tipCenter, polar(tip - offset, angle + side * tipAngle), between));
            entities.push(Arc.between(rootCenter, between, polar(root - offset, angle + side * rootAngle)));
        }
        entities.push(Arc.around(ORIGIN, root - offset, angle + rootAngle, angle + PITCH - rootAngle));
    }
    return entities;
}

export function maxSplineOutside(): Entity[] {
    // A short line from the root circle to one root fillet, captured with the original sketch
    // (probably construction geometry). It splits that fillet, but removing it would renumber
    // every entity after it (see Profile).
    const stub = new Line(polar(14.275 * MM, 75), polar(14.275 * MM + 0.0504313012, 75));
    return [...maxSpline(0), stub];
}

/** The involute function, tan(a) - a, of an angle in radians. */
export function involute(angle: number): number {
    return Math.tan(angle) - angle;
}

/** In millimeters: shorter, and an edge is too small to cut or print. */
const SHORTEST_ARC = 0.01;

/** Where a decreasing function crosses zero, between `low` and `high`. */
function bisect(value: (at: number) => number, low: number, high: number): number {
    for (let step = 0; step < 60; step++) {
        const middle = (low + high) / 2;
        if (value(middle) > 0) low = middle;
        else high = middle;
    }
    return (low + high) / 2;
}

/**
 * The hole an involute spline shaft fits in (an ISO 4156 internal spline, with flat roots and sharp corners).
 *
 * Lengths are in millimeters; the result is in inches. Its spaces are the shape of the shaft's teeth (both are half the
 * circular pitch wide at the pitch circle, and narrow outward along involutes), so with the shaft's diameters, it's the
 * shaft (see `splineXsShaft`).
 *
 * @param pressureAngle In degrees.
 * @param spaceAngle The angle of the center of one of the spaces the shaft's teeth fit in.
 * @param offset How far its sides are moved out (in millimeters), as Move face's Offset moves them: its arcs grow by
 *     it, and its flanks, the involutes of the same base circle, turn by it over the base radius (an involute's normals
 *     are tangent to its base circle), meeting the arcs in sharp corners as before.
 */
export function internalSpline(
    teeth: number,
    module: number,
    pressureAngle: number,
    majorDiameter: number,
    minorDiameter: number,
    spaceAngle = 0,
    offset = 0
): Entity[] {
    const pitchRadius = (module * teeth) / 2;
    const baseRadius = pitchRadius * Math.cos(radians(pressureAngle));
    // The basic space width at the pitch circle is half the circular pitch
    const pitchHalfAngle = (Math.PI * module) / 2 / (2 * pitchRadius);
    const outer = majorDiameter / 2 + offset;

    /** Half the angle a space spans at a radius, in degrees. */
    const halfAngle = (radius: number): number =>
        degrees(
            pitchHalfAngle +
                involute(radians(pressureAngle)) -
                involute(Math.acos(baseRadius / radius)) +
                offset / baseRadius
        );

    // An offset can leave no more than a sliver of the arc between two spaces: their flanks go on in until they meet
    const minorRadius = minorDiameter / 2 + offset;
    const hasLands = radians(360 / teeth - 2 * halfAngle(minorRadius)) * minorRadius > SHORTEST_ARC;
    const inner = hasLands ? minorRadius : bisect((radius) => halfAngle(radius) - 180 / teeth, baseRadius, outer);

    const flank = (center: number, side: number): FitSpline => {
        const radii = Array.from({ length: 9 }, (_, i) => inner + ((outer - inner) * i) / 8);
        return new FitSpline(radii.map((r) => polar(r * MM, center + side * halfAngle(r))));
    };

    const entities: Entity[] = [];
    for (let space = 0; space < teeth; space++) {
        const center = spaceAngle + (space * 360) / teeth;
        const before = flank(center, -1);
        const after = flank(center, 1);
        const nextCenter = center + 360 / teeth;
        entities.push(
            before,
            Arc.around(ORIGIN, outer * MM, center - halfAngle(outer), center + halfAngle(outer)),
            new FitSpline([...after.points].reverse()),
            ...(hasLands ? [Arc.around(ORIGIN, inner * MM, center + halfAngle(inner), nextCenter - halfAngle(inner))] : [])
        );
    }
    // Join the arcs to the flanks exactly, so the profile closes
    for (const [index, arc] of entities.entries()) {
        if (!(arc instanceof Arc)) continue;
        entities[index] = new Arc(
            (entities[index - 1] as FitSpline).end,
            arc.mid,
            (entities[(index + 1) % entities.length] as FitSpline).start
        );
    }
    return entities;
}

/**
 * SplineXS: a 15 tooth, 0.5 module, 30 degree ISO 4156 spline (e.g. the Kraken X60's shaft).
 *
 * ISO 4156 flat root internal spline: major diameter m(z + 1.5), minor diameter m(z - 1). A space is centered on the x
 * axis, matching TTB-0356 (vendor/), where it lines up with one of the print adapter's reliefs. That also makes the
 * profile symmetric about the x axis, so mirroring the sketch (e.g. when a feature is flipped) doesn't change it.
 */
export function splineXsHole(): Entity[] {
    const [teeth, module] = [15, 0.5];
    return internalSpline(teeth, module, 30, module * (teeth + 1.5), module * (teeth - 1));
}

/**
 * A SplineXS shaft: the ISO 4156 external spline `EXT 15z x 0.5m x 30R x 5e`, on REV-41-6457's drawing.
 *
 * Its major diameter is the drawing's 7.9 mm (a little under the basic m(z + 1) = 8 mm), and its minor diameter the
 * fillet root's m(z - 1.8) = 6.6 mm, drawn flat. A tooth is centered on the x axis, so, like the hole, it's symmetric
 * about it. With `offset` (in millimeters), its sides are moved out by it (see `internalSpline`): a bore's fit, for
 * core/boreProfiles.ts.
 */
export function splineXsShaft(offset = 0): Entity[] {
    const [teeth, module] = [15, 0.5];
    return internalSpline(teeth, module, 30, 7.9, module * (teeth - 1.8), 0, offset);
}

// The order the profiles were originally captured in (see Profile)
export const SPLINE_XL_OUTSIDE_ORDER = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 0, 1, 2, 18, 23, 22, 21, 20, 19];
export const SPLINE_XL_INSIDE_ORDER = [7, 8, 19, 3, 4, 5, 18, 0, 1, 2, 23, 15, 16, 17, 22, 12, 13, 14, 21, 9, 10, 11, 20, 6];
export const MAX_SPLINE_OUTSIDE_ORDER = [8, 36, 7, 6, 9, 10, 11, 16, 14, 13, 15, 17, 12, 22, 20, 19, 21, 23, 18, 28, 26, 25,
    27, 29, 24, 34, 32, 31, 33, 35, 30, 4, 2, 1, 3, 5, 0];
export const MAX_SPLINE_INSIDE_ORDER = [29, 26, 25, 24, 27, 28, 23, 20, 19, 18, 21, 22, 17, 14, 13, 12, 15, 16, 11, 8, 7, 6, 9,
    10, 5, 2, 1, 0, 3, 4, 35, 32, 31, 30, 33, 34];

export const CONTENTS = [
    new Import("core/sketchData.fs"),
    new Import("core/profileSide.fs"),
    new SketchMap("SPLINE_XL", [
        ["ProfileSide.OUTSIDE", new Profile(splineXl(0), SPLINE_XL_OUTSIDE_ORDER)],
        ["ProfileSide.INSIDE", new Profile(splineXl(TUBE_WALL), SPLINE_XL_INSIDE_ORDER)]
    ]),
    new SketchMap("MAX_SPLINE", [
        ["ProfileSide.OUTSIDE", new Profile(maxSplineOutside(), MAX_SPLINE_OUTSIDE_ORDER)],
        ["ProfileSide.INSIDE", new Profile(maxSpline(TUBE_WALL), MAX_SPLINE_INSIDE_ORDER)]
    ]),
    // The outside of a MAXSpline without the stub line, for features with no released versions
    // to keep compatible with (e.g. MAXTube holes)
    new Sketch("MAX_SPLINE_HOLE", new Profile(maxSpline(0))),
    // A SplineXS shaft, which is solid
    new SketchMap("SPLINE_XS", [["ProfileSide.OUTSIDE", new Profile(splineXsShaft())]]),
    // The hole for a SplineXS shaft, e.g. a SplineXS bore through a print
    new Sketch("SPLINE_XS_HOLE", new Profile(splineXsHole()))
];
