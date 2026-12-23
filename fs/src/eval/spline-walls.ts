/**
 * Spline walls: the freeform faces extruding a sketch's splines straight makes, and their offsets, for `offset-faces.ts`.
 * A wall is measured as its true offset, along its spline's own polynomials where it's longer than the spline, and
 * written as a spline within `FIT` of that. Lengths are in millimeters.
 */

import { add, cross, dot, norm, scale, sub, unit, type Vec3 } from "./vectors.ts";

/** How near a written spline is to the curve it's for, in millimeters */
const FIT = 1e-7;
const STRAIGHT = 1e-7;

export interface NurbsCurve {
    degree: number;
    knots: number[];
    controlPoints: Vec3[];
    weights: number[];
}

export interface NurbsSurface {
    degreeU: number;
    degreeV: number;
    knotsU: number[];
    knotsV: number[];
    controlPoints: Vec3[][];
    weights: number[][];
}

/** `curve`, across `direction`, extruded along it, and moved `offset` along its normals. */
export interface Wall {
    curve: NurbsCurve;
    direction: Vec3;
    offset: number;
    /** Whether the surface's U goes along `direction` */
    alongU: boolean;
}

/** A freeform surface as a wall, or undefined for one that isn't a curve extruded straight across it. */
export function wallOf(surface: NurbsSurface): Wall | undefined {
    const alongU = surface.degreeU === 1 && surface.controlPoints.length === 2;
    if (!alongU && !(surface.degreeV === 1 && surface.controlPoints.every((row) => row.length === 2))) return undefined;
    const sides = (rows: readonly (readonly (Vec3 | number)[])[]) => (alongU ? rows : [rows.map((row) => row[0]!), rows.map((row) => row[1]!)]);
    const [near, far] = sides(surface.controlPoints) as [Vec3[], Vec3[]];
    const [weights, others] = sides(surface.weights) as [number[], number[]];
    const across = sub(far[0]!, near[0]!);
    if (norm(across) < STRAIGHT) return undefined;
    const direction = unit(across);
    const isStraight = near.every(
        (p, i) => norm(sub(sub(far[i]!, p), across)) < STRAIGHT && Math.abs(dot(sub(p, near[0]!), direction)) < STRAIGHT && Math.abs(weights[i]! - others[i]!) < STRAIGHT
    );
    if (!isStraight) return undefined;
    const [degree, knots] = alongU ? [surface.degreeV, surface.knotsV] : [surface.degreeU, surface.knotsU];
    return { curve: { degree, knots, controlPoints: near, weights }, direction, offset: 0, alongU };
}

export function domain({ degree, knots }: NurbsCurve): [number, number] {
    return [knots[degree]!, knots.at(-degree - 1)!];
}

/** A spline's point, and first and second derivatives, by its first or last polynomial past its ends. */
function derivatives(curve: NurbsCurve, t: number): [Vec3, Vec3, Vec3] {
    const { degree } = curve;
    let span = degree;
    while (span < curve.controlPoints.length - 1 && t >= curve.knots[span + 1]!) span++;
    let points = curve.controlPoints.map((p, i): number[] => [...scale(p, curve.weights[i]!), curve.weights[i]!]);
    let knots = curve.knots;
    const values: number[][] = [];
    for (let order = 0; order < 3; order++) {
        const p = degree - order;
        if (p < 0) {
            values.push([0, 0, 0, 0]);
            continue;
        }
        values.push(blossom(points, knots, p, span - order, t));
        points = points.slice(1).map((next, i) => {
            const width = knots[i + p + 1]! - knots[i + 1]!;
            return next.map((c, k) => (width === 0 ? 0 : (p * (c - points[i]![k]!)) / width));
        });
        knots = knots.slice(1, -1);
    }
    const [a, b, c] = values.map((v) => v.slice(0, 3) as Vec3) as [Vec3, Vec3, Vec3];
    const [w, dw, ddw] = values.map((v) => v[3]!) as [number, number, number];
    const point = scale(a, 1 / w);
    const first = scale(sub(b, scale(point, dw)), 1 / w);
    return [point, first, scale(sub(c, add(scale(first, 2 * dw), scale(point, ddw))), 1 / w)];
}

/** De Boor's algorithm, on one span's polynomial wherever `t` is. */
function blossom(points: readonly number[][], knots: readonly number[], degree: number, span: number, t: number): number[] {
    const d = Array.from({ length: degree + 1 }, (_, j) => points[span - degree + j]!);
    for (let r = 1; r <= degree; r++) {
        for (let j = degree; j >= r; j--) {
            const [from, to] = [knots[span - degree + j]!, knots[span + 1 + j - r]!];
            const part = (t - from) / (to - from);
            d[j] = d[j]!.map((c, k) => (1 - part) * d[j - 1]![k]! + part * c);
        }
    }
    return d[degree]!;
}

/** A wall's point at `t`, at its spline's height; how it changes; and its normal. `turns` is negative where it's offset past the spline's center of curvature. */
function pointOn({ curve, direction, offset }: Wall, t: number): { point: Vec3; change: Vec3; normal: Vec3; turns: number } {
    const [p, first, second] = derivatives(curve, t);
    const speed = norm(first);
    const normal = scale(cross(first, direction), 1 / speed);
    const turns = 1 - (offset * dot(second, normal)) / speed ** 2;
    return { point: add(p, scale(normal, offset)), change: scale(first, turns), normal, turns };
}

/** Where on a wall a point is nearest: its parameter, the wall's point beside it, and its distance along the normal. */
export function nearestOn(wall: Wall, p: Vec3): { t: number; point: Vec3; normal: Vec3; tangent: Vec3; distance: number; height: number } {
    const [from, to] = domain(wall.curve);
    const height = dot(sub(p, wall.curve.controlPoints[0]!), wall.direction);
    const flat = sub(p, scale(wall.direction, height));
    const onSpline = { ...wall, offset: 0 };
    const steps = 4 * wall.curve.controlPoints.length;
    let t = from;
    let least = Infinity;
    for (let i = 0; i <= steps; i++) {
        const each = from + ((to - from) * i) / steps;
        const away = norm(sub(pointOn(onSpline, each).point, flat));
        if (away < least) [t, least] = [each, away];
    }
    for (let i = 0; i < 50; i++) {
        const [on, first, second] = derivatives(wall.curve, t);
        const off = sub(on, flat);
        const bend = dot(first, first) + dot(off, second);
        const step = -dot(off, first) / (bend > 0 ? bend : dot(first, first));
        // No further past an end than the spline is long
        t = Math.min(Math.max(t + step, from - (to - from)), to + (to - from));
        if (Math.abs(step) < 1e-14 * (to - from)) break;
    }
    const { point, normal, change } = pointOn(wall, t);
    const distance = dot(sub(flat, point), normal);
    return { t, point: add(point, scale(wall.direction, height)), normal, tangent: unit(change), distance, height };
}

/** The spline a wall is from one parameter to another, at its spline's height, or undefined where its offset folds over itself. */
export function profileOf(wall: Wall, start: number, end: number): NurbsCurve | undefined {
    const [from, to] = domain(wall.curve);
    const same = (a: number, b: number) => Math.abs(a - b) < 1e-9 * (to - from);
    if (wall.offset === 0 && same(start, from) && same(end, to)) return wall.curve;
    const ends = [start, ...new Set(wall.curve.knots.filter((knot) => knot > start && knot < end && !same(knot, start) && !same(knot, end))), end];
    const nodes: number[] = [start];
    const fit = (a: number, b: number, depth: number): boolean => {
        const [p, q] = [pointOn(wall, a), pointOn(wall, b)];
        const isNear = [0.25, 0.5, 0.75].every((s) => {
            const each = pointOn(wall, a + (b - a) * s);
            const [r, width] = [1 - s, b - a];
            const across = add(scale(p.point, r * r * (1 + 2 * s)), scale(q.point, s * s * (3 - 2 * s)));
            const along = add(scale(p.change, r * r * s * width), scale(q.change, -s * s * r * width));
            return norm(sub(add(across, along), each.point)) < FIT;
        });
        if (p.turns <= 0 || q.turns <= 0) return false;
        if (isNear) return nodes.push(b) > 0;
        const middle = (a + b) / 2;
        return depth > 0 && fit(a, middle, depth - 1) && fit(middle, b, depth - 1);
    };
    // A sharp corner in the spline comes apart when it's offset
    const isSharp = (knot: number) => {
        const [before, after] = [-1, 1].map((side) => pointOn({ ...wall, offset: 0 }, knot + side * 1e-9 * (to - from)).normal) as [Vec3, Vec3];
        return norm(sub(before, after)) > 1e-5;
    };
    if (wall.offset !== 0 && ends.slice(1, -1).some(isSharp)) return undefined;
    if (!ends.slice(1).every((b, i) => fit(ends[i]!, b, 12))) return undefined;
    const last = nodes.length - 1;
    const controlPoints = nodes.flatMap((node, i): Vec3[] => {
        const { point, change } = pointOn(wall, node);
        const handle = (other: number) => add(point, scale(change, (nodes[other]! - node) / 3));
        return [...(i === 0 ? [point] : [handle(i - 1)]), ...(i === last ? [point] : [handle(i + 1)])];
    });
    const knots = nodes.flatMap((node, i) => Array<number>(i === 0 || i === last ? 4 : 2).fill(node));
    return { degree: 3, knots, controlPoints, weights: controlPoints.map(() => 1) };
}

/** A profile moved to a height along a direction, the other way along if `backward`. */
export function atHeight(curve: NurbsCurve, direction: Vec3, height: number, backward = false): NurbsCurve {
    const controlPoints = curve.controlPoints.map((p) => add(p, scale(direction, height)));
    if (!backward) return { ...curve, controlPoints };
    const total = curve.knots[0]! + curve.knots.at(-1)!;
    return { ...curve, controlPoints: controlPoints.reverse(), weights: [...curve.weights].reverse(), knots: curve.knots.map((knot) => total - knot).reverse() };
}

/** The surface of a wall between two heights, its profile given, with its U and V the ways they were. */
export function surfaceOf({ direction, alongU }: Wall, profile: NurbsCurve, low: number, high: number): NurbsSurface {
    const rows = [low, high].map((height) => atHeight(profile, direction, height).controlPoints) as [Vec3[], Vec3[]];
    const straight = [low, low, high, high];
    if (alongU) {
        return { degreeU: 1, degreeV: profile.degree, knotsU: straight, knotsV: profile.knots, controlPoints: rows, weights: [profile.weights, profile.weights] };
    }
    const across = <T>([a, b]: [T[], T[]]): T[][] => a.map((each, i) => [each, b[i]!]);
    return {
        degreeU: profile.degree,
        degreeV: 1,
        knotsU: profile.knots,
        knotsV: straight,
        controlPoints: across(rows),
        weights: across([profile.weights, profile.weights])
    };
}
