/**
 * Where a bevel gear's teeth end, read off the outline through a tooth's middle that `measureBevelGear` cut from its
 * STEP file: its heel and toe (its back and front cones, square to its pitch cone), the chamfers on its tips' corners,
 * and the heights of its back and top.
 */

type Point = [number, number];

/** A gear's teeth's ends, in inches: what bevelGears.fs's `teethSection` bounds its teeth by. */
export interface TeethEnds {
    // The height its teeth stand on, under its back cone
    back: number;
    top: number;
    // The cone its tips are on: where it meets its axis, and its angle from it (degrees). Its apex and its tips' angle,
    // but for WCP's 12 DP gears, whose tips lean in from them
    tipApex: number;
    tipConeAngle: number;
    // How far its back cone, and its front cone if it has one, are from its apex along its pitch cone
    heel: number;
    toe?: number;
    // The chamfer on its tips' corner at each end: how far it runs from the corner along the cone, and along its tips
    heelChamfer?: Point;
    toeChamfer?: Point;
}

/** What `teethEnds` reads: a gear's apex height, its tips' angle from its axis (degrees) and its outline. */
export interface Outline {
    apex: number;
    tipAngle: number;
    outline: Point[];
}

const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
const dot = (a: Point, b: Point): number => a[0] * b[0] + a[1] * b[1];
const cross = (a: Point, b: Point): number => a[0] * b[1] - a[1] * b[0];
const length = (a: Point): number => Math.hypot(a[0], a[1]);
const round = (value: number): number => Math.round(value * 1e5) / 1e5;

/**
 * Reads a gear's teeth's ends off its outline (`[r, z]` points in inches), its pitch cone `pitchAngle` (radians) from
 * its axis. Its tips are the edge through its apex at its tips' angle. Its back cone is the edge square to its pitch
 * cone before them, past at most a chamfer; its front cone such an edge after them, past a chamfer or its top's flat.
 */
export function teethEnds(gear: Outline, pitchAngle: number): TeethEnds {
    const apex: Point = [0, gear.apex];
    // Along its pitch cone from its apex, and square to it toward its back
    const along: Point = [Math.sin(pitchAngle), -Math.cos(pitchAngle)];
    const square: Point = [Math.cos(pitchAngle), Math.sin(pitchAngle)];
    const reach = (p: Point): number => dot(sub(p, apex), along);
    const fromApex = (p: Point): number => (Math.atan2(p[0], gear.apex - p[1]) * 180) / Math.PI;
    const onTips = (p: Point): boolean => Math.abs(fromApex(p) - gear.tipAngle) < 1;

    // Round from its heel to its toe along its tips: the longest edge whose ends are near its tips' angle
    let points = gear.outline;
    const tipIndex = (): number => {
        const next = (i: number): Point => points[(i + 1) % points.length]!;
        const tipLength = (p: Point, i: number): number => (onTips(p) && onTips(next(i)) ? length(sub(next(i), p)) : 0);
        const lengths = points.map(tipLength);
        const longest = Math.max(...lengths);
        return longest > 0.01 ? lengths.indexOf(longest) : -1;
    };
    if (tipIndex() < 0) throw new Error("Found no tips in its outline");
    if (reach(points[tipIndex()]!) < reach(points[(tipIndex() + 1) % points.length]!)) points = [...points].reverse();
    const n = points.length;
    const tip = tipIndex();
    const at = (i: number): Point => points[(((tip + i) % n) + n) % n]!;
    // The edge from `at(i)` to `at(i + 1)`
    const isCone = (i: number): boolean => {
        const d = sub(at(i + 1), at(i));
        return length(d) > 0.005 && Math.abs(cross(d, square)) / length(d) < 5e-3;
    };
    const isFlat = (i: number): boolean => Math.abs(at(i + 1)[1] - at(i)[1]) < 1e-5;
    // A chamfer from `cone` (on a cone) to `end` (on its tips): its lengths from the corner they'd meet at
    const tips = sub(at(1), at(0));
    const chamfer = (cone: Point, end: Point): Point => {
        const t = cross(sub(at(0), cone), tips) / cross(square, tips);
        const corner: Point = [cone[0] + square[0] * t, cone[1] + square[1] * t];
        return [round(length(sub(corner, cone))), round(length(sub(corner, end)))];
    };

    const heelEdge = [-1, -2].find(isCone);
    if (heelEdge === undefined) throw new Error("Found no back cone beside its tips");
    const ends: TeethEnds = {
        back: isFlat(heelEdge - 1) ? round(at(heelEdge)[1]) : 0,
        top: round(Math.max(...points.map(([, z]) => z))),
        tipApex: round(at(0)[1] - (at(0)[0] * tips[1]) / tips[0]),
        tipConeAngle: round((Math.atan2(-tips[0], tips[1]) * 180) / Math.PI),
        heel: round(reach(at(heelEdge + 1)))
    };
    if (heelEdge === -2) ends.heelChamfer = chamfer(at(-1), at(0));

    const toeEdge = [1, 2].find(isCone);
    if (toeEdge !== undefined) {
        ends.toe = round(reach(at(toeEdge)));
        if (toeEdge === 2 && !isFlat(1)) ends.toeChamfer = chamfer(at(2), at(1));
    }
    return ends;
}
