/**
 * Turned pulleys, built by `buildTurnedPulley` (turnedPulley.fs) from named dimensions: Robot pulley's teeth, a core,
 * each side's flange, rings, recess and counterbore or countersink, round holes and posts parallel to the axis, pockets
 * as sectors of an annulus, and a bore. WCP's GT2, keyed and Falcon pulleys, with their pressed flanges; REV's, AndyMark's
 * aluminum ones, Last Anvil's and The Thrifty Bot's, machined from one piece; and AndyMark's 14T plastic one. Each is
 * measured from its layers (`measurePulley`), what was read of its vendor's STEP file.
 */

import { mm, number, string } from "../../../fs/src/cli/tables.ts";
import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { pyRound } from "../../../fs/src/util/pyformat.ts";
import { inside, joined, polygon, sectionEntity, simplified, type SectionEntity, type SectionLayer } from "../../core/lib/sections.ts";
import type { PulleyKind, PulleyModel } from "./kind.ts";

type Point = [number, number];
type Interval = [number, number];

/** Measurements are kept to a micron. */
const round = (value: number): number => pyRound(value, 3);

const area = (points: readonly Point[]): number => {
    let twice = 0;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) twice += points[j]![0] * points[i]![1] - points[i]![0] * points[j]![1];
    return twice / 2;
};

function circleThrough([ax, ay]: Point, [bx, by]: Point, [cx, cy]: Point): { center: Point; radius: number } | undefined {
    const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    if (Math.abs(d) < 1e-12) return undefined;
    const [a, b, c] = [ax * ax + ay * ay, bx * bx + by * by, cx * cx + cy * cy];
    const center: Point = [(a * (by - cy) + b * (cy - ay) + c * (ay - by)) / d, (a * (cx - bx) + b * (ax - cx) + c * (bx - ax)) / d];
    return { center, radius: Math.hypot(ax - center[0], ay - center[1]) };
}

/** A loop that's a circle, of arcs or one circle: its center and radius. */
export function circleOf(loop: SectionEntity[]): { center: Point; radius: number } | undefined {
    const circles = loop.map((entity) => {
        if ("circle" in entity) return { center: [entity.circle[0], entity.circle[1]] as Point, radius: entity.circle[2] };
        if ("arc" in entity) return circleThrough([entity.arc[0], entity.arc[1]], [entity.arc[2], entity.arc[3]], [entity.arc[4], entity.arc[5]]);
        return undefined;
    });
    const first = circles[0];
    if (first === undefined || circles.some((c) => c === undefined || Math.hypot(c.center[0] - first.center[0], c.center[1] - first.center[1]) > 0.01 || Math.abs(c.radius - first.radius) > 0.01)) {
        return undefined;
    }
    return first;
}

const enclosesAxis = (loop: SectionEntity[]): boolean => inside([0, 0], polygon(joined(loop)));

/** The union of intervals, those within a micron of each other joined. */
function union(intervals: Interval[]): Interval[] {
    const sorted = intervals.filter(([a, b]) => b - a > 1e-6).sort((a, b) => a[0] - b[0]);
    const found: Interval[] = [];
    for (const [a, b] of sorted) {
        const last = found.at(-1);
        if (last !== undefined && a <= last[1] + 1e-3) last[1] = Math.max(last[1], b);
        else found.push([a, b]);
    }
    return found;
}

/** A round hole off the axis, in a section. */
interface Hole {
    center: Point;
    radius: number;
}

/** A section's pieces: its solid about the axis, its round holes and posts off it, its pockets, and its bores. */
interface Section {
    intervals: Interval[];
    holes: Hole[];
    posts: Hole[];
    pockets: Point[][];
    bores: SectionEntity[][];
}

// Pockets smaller than this, in mm², are lettering, left out
const SMALLEST_POCKET = 1;

/**
 * A section's solid, about the axis: what each face spans out from it, a face round the axis from its hole to its
 * outside. A hole that isn't round (a bore, cut on its own, or a recess with lobes) leaves the circle it holds. A face
 * beside the axis that's round is a post; one spanning most of the annulus it's in is a hub its notch cuts open; others
 * (lettering) are left out.
 */
export function sectionOf(faces: SectionEntity[][][]): Section {
    const section: Section = { intervals: [], holes: [], posts: [], pockets: [], bores: [] };
    for (const face of faces) {
        const [outside, ...inner] = face;
        const points = polygon(joined(outside!));
        const circle = circleOf(outside!);
        if (enclosesAxis(outside!)) {
            const outer = circle && Math.hypot(...circle.center) < 0.01 ? circle.radius : Math.sqrt(Math.abs(area(points)) / Math.PI);
            let from = 0;
            for (const loop of inner) {
                const hole = circleOf(loop);
                if (enclosesAxis(loop)) {
                    if (hole && Math.hypot(...hole.center) < 0.01) from = Math.max(from, hole.radius);
                    else {
                        from = Math.max(from, apothem(loop));
                        section.bores.push(loop);
                    }
                } else if (hole) {
                    section.holes.push(hole);
                } else if (Math.abs(area(polygon(joined(loop)))) >= SMALLEST_POCKET) {
                    section.pockets.push(polygon(joined(loop)));
                }
            }
            section.intervals.push([from, outer]);
        } else if (circle) {
            section.posts.push(circle);
            for (const loop of inner) {
                const hole = circleOf(loop);
                if (hole) section.holes.push(hole);
            }
        } else {
            const radii = points.map(([x, y]) => Math.hypot(x, y));
            const [lo, hi] = [Math.min(...radii), Math.max(...radii)];
            if (Math.abs(area(points)) > 0.5 * Math.PI * (hi * hi - lo * lo)) section.intervals.push([0, hi]);
        }
    }
    section.intervals = union(section.intervals);
    return section;
}

/** A slab of the part between two heights: its intervals at each end, straight between. */
interface Slab {
    bottom: number;
    top: number;
    lo: Interval[];
    hi: Interval[];
}

/** The xor of two unions of intervals: where a slab's end meets nothing, or more than its neighbor. */
function xor(a: Interval[], b: Interval[]): Interval[] {
    const edges = [...new Set([...a, ...b].flat())].sort((x, y) => x - y);
    const covered = (set: Interval[], x: number) => set.some(([lo, hi]) => lo <= x && x <= hi);
    const found: Interval[] = [];
    for (let i = 0; i + 1 < edges.length; i++) {
        const [x, y] = [edges[i]!, edges[i + 1]!];
        if (y - x < 1e-6) continue;
        const middle = (x + y) / 2;
        if (covered(a, middle) !== covered(b, middle)) {
            const last = found.at(-1);
            if (last !== undefined && Math.abs(last[1] - x) < 1e-9) last[1] = y;
            else found.push([x, y]);
        }
    }
    return found;
}

const key = ([x, z]: Point): string => `${x.toFixed(6)},${z.toFixed(6)}`;

/** The outline of slabs stacked up the axis: their loops, as (radius, height). */
function outline(slabs: Slab[]): Point[][] {
    const segments: [Point, Point][] = [];
    for (const slab of slabs) {
        if (slab.lo.length !== slab.hi.length) throw new Error(`A slab from ${slab.bottom} to ${slab.top} changes its intervals`);
        slab.lo.forEach((lo, i) => {
            const hi = slab.hi[i]!;
            segments.push([[lo[0], slab.bottom], [hi[0], slab.top]], [[lo[1], slab.bottom], [hi[1], slab.top]]);
        });
    }
    const heights = [...new Set(slabs.flatMap((slab) => [slab.bottom, slab.top]))];
    for (const z of heights) {
        const below = slabs.find((slab) => slab.top === z)?.hi ?? [];
        const above = slabs.find((slab) => slab.bottom === z)?.lo ?? [];
        for (const [a, b] of xor(below, above)) segments.push([[a, z], [b, z]]);
    }
    const ends = new Map<string, number[]>();
    segments.forEach(([a, b], i) => {
        for (const point of [a, b]) ends.set(key(point), [...(ends.get(key(point)) ?? []), i]);
    });
    const used = new Set<number>();
    const loops: Point[][] = [];
    for (let start = 0; start < segments.length; start++) {
        if (used.has(start) || key(segments[start]![0]) === key(segments[start]![1])) continue;
        const loop: Point[] = [segments[start]![0]];
        let [current, at] = [start, segments[start]![1]];
        used.add(start);
        while (key(at) !== key(loop[0]!)) {
            loop.push(at);
            const next = (ends.get(key(at)) ?? []).find((i) => !used.has(i) && key(segments[i]![0]) !== key(segments[i]![1]));
            if (next === undefined) throw new Error(`The outline is open at ${key(at)}`);
            used.add(next);
            at = key(segments[next]![0]) === key(at) ? segments[next]![1] : segments[next]![0];
            current = next;
        }
        void current;
        loops.push(loop);
    }
    const found = loops.map(tidied).filter((loop) => loop.length >= 3 && Math.abs(area(loop)) > 1e-4);
    // Each loop is revolved on its own, so none may hold another
    if (found.some((loop, i) => found.some((other, j) => i !== j && other.every((point) => inside(point, loop))))) throw new Error("An outline's loop holds another");
    return found;
}

/** A loop's points but those on a straight line between their neighbors. */
function straightened(loop: Point[]): Point[] {
    let points = loop;
    for (let changed = true; changed && points.length > 3; ) {
        changed = false;
        for (let i = 0; i < points.length; i++) {
            const [a, b, c] = [points.at(i - 1)!, points[i]!, points[(i + 1) % points.length]!];
            const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
            const length = Math.hypot(c[0] - a[0], c[1] - a[1]);
            if (length === 0 || Math.abs(cross) / length < 1e-4) {
                points = [...points.slice(0, i), ...points.slice(i + 1)];
                changed = true;
                break;
            }
        }
    }
    return points;
}

// A stair's steps: a slope cut in layers, each step this tall and this wide at most, in mm
const STEP_HEIGHT = 0.3;
const STEP_WIDTH = 1;

/**
 * A loop with its stairs (a cone or fillet the measuring cut in layers) turned back into slopes: each step's riser,
 * between two treads going the same way, becomes its middle.
 */
function tidied(loop: Point[]): Point[] {
    const points = straightened(loop);
    const n = points.length;
    const at = (i: number) => points[((i % n) + n) % n]!;
    const riser = (i: number): boolean => {
        const [a, b] = [at(i), at(i + 1)];
        if (Math.abs(a[0] - b[0]) > 1e-6 || Math.abs(a[1] - b[1]) > STEP_HEIGHT) return false;
        const [before, after] = [[at(i - 1), a], [b, at(i + 2)]] as const;
        const tread = ([p, q]: readonly [Point, Point]) => Math.abs(p[1] - q[1]) < 1e-6 && Math.abs(p[0] - q[0]) <= STEP_WIDTH;
        return tread(before) && tread(after) && Math.sign(a[0] - before[0][0]) === Math.sign(after[1][0] - b[0]);
    };
    const found: Point[] = [];
    for (let i = 0; i < n; i++) {
        if (riser(i)) {
            const [a, b] = [at(i), at(i + 1)];
            found.push([a[0], (a[1] + b[1]) / 2]);
            i++;
            if (i === n) found.shift();
        } else if (riser(i - 1) && i === 0) {
            continue;
        } else {
            found.push(at(i));
        }
    }
    return straightened(found).map(([x, z]) => [round(x), round(z)]);
}

/** Each slab of the part, from its layers' sections. */
function slabsOf(layers: SectionLayer[], pick: (faces: SectionEntity[][][]) => Interval[]): Slab[] {
    const slabs: Slab[] = [];
    for (const layer of layers) {
        const lo = pick(layer.faces);
        const hi = layer.topFaces ? pick(layer.topFaces) : lo;
        if (lo.length === hi.length) {
            slabs.push({ bottom: layer.bottom, top: layer.top, lo, hi });
        } else {
            const middle = (layer.bottom + layer.top) / 2;
            slabs.push({ bottom: layer.bottom, top: middle, lo, hi: lo }, { bottom: middle, top: layer.top, lo: hi, hi });
        }
    }
    return slabs.filter((slab) => slab.lo.length || slab.hi.length);
}

/** Round holes parallel to the axis, alike: how far out, each one's angle, and one's profile. */
export interface HoleRing {
    radius: number;
    angles: number[];
    profile: Point[][];
}

/** The round holes (or posts) through the layers, those alike as far out together. */
export function holeRings(layers: SectionLayer[], pick: "holes" | "posts"): HoleRing[] {
    // Each hole's column: its center, and its radius in each layer it's in
    const columns: { center: Point; radii: Map<SectionLayer, [number, number]> }[] = [];
    for (const layer of layers) {
        const ends = [sectionOf(layer.faces)[pick], layer.topFaces ? sectionOf(layer.topFaces)[pick] : undefined];
        for (const hole of ends[0]!) {
            if (hole.radius < 0.3) continue;
            const top = ends[1]?.find((other) => Math.hypot(other.center[0] - hole.center[0], other.center[1] - hole.center[1]) < 0.05)?.radius ?? hole.radius;
            const column = columns.find((c) => Math.hypot(c.center[0] - hole.center[0], c.center[1] - hole.center[1]) < 0.05);
            if (column) column.radii.set(layer, [hole.radius, top]);
            else columns.push({ center: hole.center, radii: new Map([[layer, [hole.radius, top]]]) });
        }
    }
    const profileOf = (column: (typeof columns)[number]): Point[][] =>
        outline([...column.radii].map(([layer, [bottom, top]]) => ({ bottom: layer.bottom, top: layer.top, lo: [[0, bottom]], hi: [[0, top]] })));
    const rings: HoleRing[] = [];
    const left = [...columns];
    while (left.length) {
        const first = left.shift()!;
        const radius = Math.hypot(...first.center);
        const profile = JSON.stringify(profileOf(first));
        const alike = left.filter((c) => Math.abs(Math.hypot(...c.center) - radius) < 0.05 && JSON.stringify(profileOf(c)) === profile);
        for (const c of alike) left.splice(left.indexOf(c), 1);
        const angles = [first, ...alike].map((c) => round((Math.atan2(c.center[1], c.center[0]) * 180) / Math.PI)).sort((a, b) => a - b);
        rings.push({ radius: round(radius), angles, profile: JSON.parse(profile) });
    }
    return rings;
}

export const list = (values: string[]): string => "[" + values.join(", ") + "]";
export const loopField = (loop: Point[]): string => list(loop.flat().map((value) => number(round(value))));

/** Rings of holes or posts, as `buildTurnedPulley` takes them: each one's segments along its own axis. */
export const ringsField = (rings: HoleRing[]): string =>
    list(
        rings.map((ring) =>
            fsFields({
                radius: mm(ring.radius),
                angles: list(ring.angles.map((angle) => `${number(angle)} * degree`)),
                segments: list(segmentsOf(ring.profile).map(dimensionFields))
            })
        )
    );

/** Pockets alike between the same heights: each a sector of an annulus, as big as what's measured, at each of `angles`. */
interface Pockets {
    inner: number;
    outer: number;
    sweep: number;
    bottom: number;
    top: number;
    angles: number[];
}

/**
 * The pockets through the layers: each a sector between its nearest and farthest points from the axis, its sweep
 * giving its area, centered on its centroid. Those in layers one above another, each near the last, are joined into
 * one of their mean size: a drafted pocket is straight.
 */
export function pocketSets(layers: SectionLayer[]): Pockets[] {
    interface Run {
        last: { inner: number; outer: number; sweep: number; angle: number };
        bottom: number;
        top: number;
        // Each measure times its layer's thickness, summed
        sums: { inner: number; outer: number; sweep: number; angle: number };
    }
    const runs: Run[] = [];
    for (const layer of layers) {
        for (const points of sectionOf(layer.faces).pockets) {
            const twice = 2 * area(points);
            let [cx, cy] = [0, 0];
            for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
                const cross = points[j]![0] * points[i]![1] - points[i]![0] * points[j]![1];
                cx += (points[j]![0] + points[i]![0]) * cross;
                cy += (points[j]![1] + points[i]![1]) * cross;
            }
            const radii = points.map(([x, y]) => Math.hypot(x, y));
            const [inner, outer] = [Math.min(...radii), Math.max(...radii)];
            const sweep = ((Math.abs(twice) / (outer * outer - inner * inner)) * 180) / Math.PI;
            const angle = (Math.atan2(cy / (3 * twice), cx / (3 * twice)) * 180) / Math.PI;
            const thickness = layer.top - layer.bottom;
            const run = runs.find(
                (each) =>
                    Math.abs(each.top - layer.bottom) < 1e-6 &&
                    Math.abs(each.last.inner - inner) < 0.1 &&
                    Math.abs(each.last.outer - outer) < 0.1 &&
                    Math.abs(each.last.sweep - sweep) < 1 &&
                    Math.abs(each.last.angle - angle) < 1
            );
            const measures = { inner, outer, sweep, angle };
            if (run) {
                run.top = layer.top;
                run.last = measures;
                for (const field of ["inner", "outer", "sweep", "angle"] as const) run.sums[field] += measures[field] * thickness;
            } else {
                runs.push({ last: measures, bottom: layer.bottom, top: layer.top, sums: { inner: inner * thickness, outer: outer * thickness, sweep: sweep * thickness, angle: angle * thickness } });
            }
        }
    }
    const sets: Pockets[] = [];
    for (const { bottom, top, sums } of runs) {
        const mean = (field: keyof Run["sums"]) => round(sums[field] / (top - bottom));
        const run = { inner: mean("inner"), outer: mean("outer"), sweep: mean("sweep"), bottom: round(bottom), top: round(top) };
        const set = sets.find((each) => (["inner", "outer", "sweep", "bottom", "top"] as const).every((field) => Math.abs(each[field] - run[field]) < 0.02));
        if (set) set.angles.push(mean("angle"));
        else sets.push({ ...run, angles: [mean("angle")] });
    }
    // Thinner ones are lettering
    return sets.filter((set) => set.top - set.bottom >= 0.1);
}

/** Pockets, as `buildTurnedPulley` takes them. */
export const pocketsField = (sets: Pockets[]): string =>
    list(
        sets.map((set) =>
            fsFields({
                inner: mm(set.inner),
                outer: mm(set.outer),
                sweep: `${number(set.sweep)} * degree`,
                bottom: mm(set.bottom),
                top: mm(set.top),
                angles: list(set.angles.map((angle) => `${number(angle)} * degree`))
            })
        )
    );

/** The distance from the axis to a loop's nearest edge. */
function apothem(loop: SectionEntity[]): number {
    const points = polygon(joined(loop));
    let nearest = Infinity;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [[ax, ay], [bx, by]] = [points[j]!, points[i]!];
        const length = Math.hypot(bx - ax, by - ay);
        const t = length === 0 ? 0 : Math.max(0, Math.min(1, (-ax * (bx - ax) - ay * (by - ay)) / length ** 2));
        nearest = Math.min(nearest, Math.hypot(ax + t * (bx - ax), ay + t * (by - ay)));
    }
    return nearest;
}

/**
 * Its bore, as `turnedBore` takes it: the narrowest hole about the axis that isn't round (a round one is its section's),
 * a hex across its flats, a SplineXS with its teeth's tips cut back, or any other as its outline.
 */
export function boreField(model: PulleyModel): string | undefined {
    const loops = model.layers.flatMap((layer) => [layer.faces, ...(layer.topFaces ? [layer.topFaces] : [])]).flatMap((faces) => sectionOf(faces).bores);
    if (!loops.length) return undefined;
    const bore = loops.reduce((narrowest, loop) => (Math.abs(area(polygon(joined(loop)))) < Math.abs(area(polygon(joined(narrowest))))) ? loop : narrowest);
    if (model.bore === "HEX_1_2" || model.bore === "HEX_3_8") return fsFields({ shape: string("hex"), across: mm(round(2 * apothem(bore))) });
    if (model.bore === "SPLINE_XS") return fsFields({ shape: string("splineXs"), tipDiameter: mm(round(2 * apothem(bore))) });
    if (model.bore === "HXL") {
        // Its corners' fillets: its arcs but the one its loop starts in, split at the seam
        const radii = bore.flatMap((entity) => ("arc" in entity ? [circleOf([entity])!.radius] : [])).sort((a, b) => a - b);
        return fsFields({ shape: string("hex"), across: mm(round(2 * apothem(bore))), cornerRadius: mm(round(radii[Math.floor(radii.length / 2)]!)) });
    }
    return fsFields({ shape: string("outline"), outline: list(simplified(joined(bore)).map(sectionEntity)) });
}

/** A stretch of a hole or post along its own axis, `bottom` to `top`: a cylinder, or a cone where `topDiameter` differs. */
interface Segment {
    diameter: number;
    topDiameter?: number;
    bottom: number;
    top: number;
}

// How far a hole's side may stray from what was measured, in mm: closer steps are the measuring's
const SIDE_TOLERANCE = 0.05;

/** A run of points, those within `tolerance` of the line through their neighbors left out (Douglas-Peucker). */
function simplifiedRun(points: Point[], tolerance: number): Point[] {
    if (points.length < 3) return points;
    const [[ax, ay], [bx, by]] = [points[0]!, points.at(-1)!];
    const length = Math.hypot(bx - ax, by - ay);
    let [far, at] = [0, 0];
    for (let i = 1; i + 1 < points.length; i++) {
        const [x, y] = points[i]!;
        const distance = length === 0 ? Math.hypot(x - ax, y - ay) : Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length;
        if (distance > far) [far, at] = [distance, i];
    }
    if (far <= tolerance) return [points[0]!, points.at(-1)!];
    return [...simplifiedRun(points.slice(0, at + 1), tolerance).slice(0, -1), ...simplifiedRun(points.slice(at), tolerance)];
}

/** A hole's or post's half section, about its own axis, as the segments it runs through, bottom to top. */
function segmentsOf(loops: Point[][]): Segment[] {
    const heights = [...new Set(loops.flat().map(([, z]) => z))].sort((a, b) => a - b);
    const outer = (z: number) => spansAt(loops, z).at(-1)?.[1] ?? 0;
    // Its side, as (height, radius), each run of it unbroken
    const runs: Point[][] = [];
    for (let i = 0; i + 1 < heights.length; i++) {
        const [bottom, top] = [heights[i]!, heights[i + 1]!];
        const [lo, hi] = [outer(bottom + 1e-4), outer(top - 1e-4)];
        if (lo < 0.01 && hi < 0.01) continue;
        const run = runs.at(-1);
        if (run !== undefined && Math.abs(run.at(-1)![0] - bottom) < 1e-6) run.push([bottom, lo], [top, hi]);
        else runs.push([[bottom, lo], [top, hi]]);
    }
    const found: Segment[] = [];
    for (const run of runs) {
        const points = simplifiedRun(run, SIDE_TOLERANCE);
        for (let i = 0; i + 1 < points.length; i++) {
            const [[bottom, lo], [top, hi]] = [points[i]!, points[i + 1]!];
            if (top - bottom < 1e-6) continue;
            const diameter = round(2 * lo);
            const topDiameter = round(2 * hi);
            found.push({ diameter, ...(Math.abs(topDiameter - diameter) >= 0.02 ? { topDiameter } : {}), bottom: round(bottom), top: round(top) });
        }
    }
    return found;
}

/** Where a level line `z` crosses loops of (radius, height): each run of radius solid between, outward. */
function spansAt(loops: Point[][], z: number): Interval[] {
    const crossings: number[] = [];
    for (const loop of loops) {
        for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
            const [[ax, az], [bx, bz]] = [loop[j]!, loop[i]!];
            if (az > z !== bz > z) crossings.push(ax + ((z - az) * (bx - ax)) / (bz - az));
        }
    }
    crossings.sort((a, b) => a - b);
    const spans: Interval[] = [];
    for (let i = 0; i + 1 < crossings.length; i += 2) spans.push([crossings[i]!, crossings[i + 1]!]);
    return spans;
}

/** The lowest height above `from` where an upright line `r` out leaves loops of (radius, height). */
function columnTop(loops: Point[][], r: number, from: number): number {
    let top = Infinity;
    for (const loop of loops) {
        for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
            const [[ax, az], [bx, bz]] = [loop[j]!, loop[i]!];
            if (ax > r !== bx > r) {
                const z = az + ((r - ax) * (bz - az)) / (bx - ax);
                if (z > from + 1e-3) top = Math.min(top, z);
            }
        }
    }
    return top;
}

/**
 * A flange, from the teeth's end out to its face: flat out to `flatDiameter` and `thickness` thick, then flared away
 * from the teeth by `rise` to its rim, `rimThickness` thick there; or a molded one's, flat, its rim chamfered toward
 * the teeth and rounded on its face.
 */
interface Flange {
    diameter: number;
    thickness: number;
    flatDiameter?: number;
    rise?: number;
    rimThickness?: number;
    chamfer?: number;
    round?: number;
}

/** A cylinder about the axis from the teeth's end out to `end`, from the center: a hub, a boss or a shoulder. */
interface Ring {
    diameter: number;
    end: number;
}

/** A groove turned into a side's face, between `inner` and `outer`, down to `floor` from the center, its corners filleted. */
interface Recess {
    inner: number;
    outer: number;
    floor: number;
    fillet: number;
}

/** A recess round the bore, in the end face `end` from the center. */
interface Opening {
    diameter: number;
    depth: number;
    end: number;
}

/** What's beyond one end of the teeth, each height from the center. */
interface Side {
    flange?: Flange;
    rings: Ring[];
    recess?: Recess;
    /** A round recess round the bore, in its end face `end` from the center. */
    counterbore?: Opening;
    /** A 45° countersink round the bore, `diameter` across at its end face, `end` from the center. */
    countersink?: Opening;
}

/** A side's flange, from its half section (heights from the center): its rim's the farthest out beyond the teeth's end `edge`. */
function flangeOf(loops: Point[][], edge: number): Flange {
    const beyond = loops.flat().filter(([, z]) => z >= edge - 1e-6);
    const rim = Math.max(...beyond.map(([r]) => r));
    const atRim = beyond.filter(([r]) => r >= rim - 0.02).map(([, z]) => z);
    const [rimIn, rimOut] = [Math.min(...atRim), Math.max(...atRim)];
    const atEdge = loops.flat().filter(([, z]) => Math.abs(z - edge) < 1e-3).map(([r]) => r);
    const flat = Math.min(rim, Math.max(...atEdge));
    if (rim - flat < 0.01 || rimIn - edge < 0.01) {
        return { diameter: round(2 * rim), thickness: round(columnTop(loops, rim - 0.3, edge) - edge) };
    }
    return {
        diameter: round(2 * rim),
        thickness: round(columnTop(loops, flat - 0.3, edge) - edge),
        flatDiameter: round(2 * flat),
        rise: round(rimIn - edge),
        rimThickness: round(rimOut - rimIn)
    };
}

/** A flat flange, flared where a rim's cone widens from the teeth's end `edge`: the layers it was measured from lose a flare. */
function flaredBy(flange: Flange, cones: [number, number][][], sign: number, edge: number): Flange {
    if (flange.flatDiameter !== undefined) return flange;
    for (const sliver of cones) {
        const outside = Math.max(...sliver.map(([r]) => r));
        const [low, high] = sliver
            .filter(([r]) => r < outside - 1e-6)
            .map(([r, z]): Point => [r, sign * z])
            .sort((a, b) => a[1] - b[1]);
        if (low === undefined || high === undefined || Math.abs(low[1] - edge) > 0.05 || high[0] <= low[0] + 0.1) continue;
        const face = edge + flange.thickness;
        return { ...flange, flatDiameter: round(2 * low[0]), rise: round(high[1] - edge), rimThickness: round(face - high[1]) };
    }
    return flange;
}

/**
 * A side's rings: each upright edge beyond the flange's face with the part inside it, out to its top, and its end face
 * out to its edge; those within 0.2 mm of each other one, and those a wider one hides left out.
 */
function ringsOf(loops: Point[][], face: number, within: number): Ring[] {
    const solid = (point: Point) => loops.some((loop) => inside(point, loop));
    const walls: Ring[] = [];
    for (const loop of loops) {
        for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
            const [[ax, az], [bx, bz]] = [loop[j]!, loop[i]!];
            const top = Math.max(az, bz);
            if (Math.abs(ax - bx) > 1e-6 || Math.abs(az - bz) < 0.04 || ax < 0.01 || ax > within || top < face + 0.01) continue;
            const middle = (Math.max(Math.min(az, bz), face) + top) / 2;
            if (solid([ax - 0.005, middle]) && !solid([ax + 0.005, middle])) walls.push({ diameter: 2 * ax, end: top });
        }
    }
    const end = Math.max(...loops.flat().map(([, z]) => z));
    if (end > face + 0.01) walls.push({ diameter: 2 * Math.max(...loops.flat().filter(([, z]) => Math.abs(z - end) < 1e-3).map(([r]) => r)), end });
    walls.sort((a, b) => b.diameter - a.diameter);
    const rings: Ring[] = [];
    for (const wall of walls) {
        const last = rings.at(-1);
        if (last !== undefined && last.diameter - wall.diameter < 0.2) last.end = Math.max(last.end, wall.end);
        else if (last === undefined || wall.end > last.end) rings.push({ ...wall });
    }
    return rings.map((ring) => ({ diameter: round(ring.diameter), end: round(ring.end) }));
}

/**
 * A groove turned into a side's face: inside its teeth, between its bore `bore` and core `core`, or else into its
 * flange's face, below `face`, inside `within` and at least 1 mm wide.
 */
function recessOf(loops: Point[][], edge: number, bore: number, core: number, face: number, within: number): Recess | undefined {
    const inside = loops.flat().filter(([r, z]) => z > 0 && z < edge - 1e-3 && r > bore + 0.05 && r < core - 0.05);
    const points = inside.length ? inside : loops.flat().filter(([r, z]) => z > edge + 1e-3 && z < face - 1e-3 && r > bore + 0.05 && r < within);
    if (!points.length) return undefined;
    const radii = points.map(([r]) => r);
    const [inner, outer] = [Math.min(...radii), Math.max(...radii)];
    // A flange face's groove, not a fillet where the hub meets it
    if (!inside.length && outer - inner < 1) return undefined;
    const floor = Math.min(...points.map(([, z]) => z));
    const wall = Math.max(...points.filter(([r]) => r < inner + 0.01).map(([, z]) => z));
    return { inner: round(inner), outer: round(outer), floor: round(floor), fillet: round(wall - floor) };
}

/** A side's counterbore or countersink: where what's round its bore opens wider toward its end. */
function boreEndOf(loops: Point[][], end: number, bore: number): Pick<Side, "counterbore" | "countersink"> {
    const innerAt = (z: number) => spansAt(loops, z)[0]?.[0] ?? 0;
    const top = innerAt(end - 0.002);
    if (top < bore + 0.1) return {};
    let z = end - 0.002;
    while (z > 0 && innerAt(z) > bore + 0.02) z -= 0.005;
    const depth = round(end - z);
    const opening = { diameter: round(2 * top), depth, end: round(end) };
    return top - innerAt(end - depth / 2) < 0.25 * (top - bore) ? { counterbore: opening } : { countersink: opening };
}

/** A side's countersink, from the cone measured of it: its sliver's widest radius, and how deep it reaches. */
function countersinkOf(cone: [number, number][], end: number): Opening {
    const rim = cone.filter(([r]) => r > 0);
    const heights = rim.map(([, z]) => z);
    return { diameter: round(2 * Math.max(...rim.map(([r]) => r))), depth: round(Math.max(...heights) - Math.min(...heights)), end: round(end) };
}

/** Field values, in millimeters but counts. */
const dimensionFields = (values: object): string =>
    fsFields(
        Object.fromEntries(
            Object.entries(values)
                .filter(([, value]) => value !== undefined)
                .map(([name, value]) => [name, Array.isArray(value) ? list(value.map(dimensionFields)) : typeof value === "object" ? dimensionFields(value) : mm(value as number)])
        )
    );

/**
 * Its sides, -Z then +Z, each measured from its half section (made positive): a molded one's core reaching its ends,
 * its `flange` as given.
 */
export function sidesOf(model: PulleyModel, molded: boolean, flange?: Flange): Side[] {
    const loops = turnedProfile(model);
    const core = coreRadius(model);
    const bore = spansAt(loops, 0)[0]![0];
    return [-1, 1].map((sign): Side => {
        const side = loops.map((loop) => loop.map(([r, z]): Point => [r, sign * z]));
        const edge = sign * model.teethSpan[sign < 0 ? 0 : 1];
        const end = Math.max(...side.flat().map(([, z]) => z));
        // A bore's cone is filled to the axis; a rim's, outward
        const cone = model.cones?.find((sliver) => sliver.some(([r]) => r === 0) && sliver.some(([, z]) => sign * z > 0));
        const opening = cone ? { countersink: countersinkOf(cone, end) } : boreEndOf(side, end, bore);
        if (molded) {
            const rings = end > edge + 1e-3 ? [{ diameter: round(2 * core), end: round(end) }] : [];
            return { ...(flange ? { flange } : {}), rings, ...opening };
        }
        const measured = flangeOf(side, edge);
        const found = flaredBy(measured, model.cones ?? [], sign, edge);
        const face = edge + found.thickness;
        const within = (measured.flatDiameter ?? measured.diameter) / 2 - 0.3;
        const recess = recessOf(side, edge, bore, core, face, within);
        return { flange: found, rings: ringsOf(side, face, within), ...(recess ? { recess } : {}), ...opening };
    });
}

/** What `buildTurnedPulley` builds a pulley from: its teeth, core and sides, holes, posts, pockets and bore. */
export function turnedFields(model: PulleyModel, molded = false, flange?: Flange): Record<string, string> {
    const loops = turnedProfile(model);
    const bore = boreField(model) ?? fsFields({ shape: string("round"), diameter: mm(round(2 * spansAt(loops, 0)[0]![0])) });
    const posts = holeRings(model.layers, "posts");
    const pockets = pocketSets(model.layers);
    return {
        teethBottom: mm(model.teethSpan[0]),
        teethTop: mm(model.teethSpan[1]),
        coreRadius: mm(round(coreRadius(model))),
        sides: list(sidesOf(model, molded, flange).map(dimensionFields)),
        ...(posts.length ? { posts: ringsField(posts) } : {}),
        holes: ringsField(holeRings(model.layers, "holes")),
        ...(pockets.length ? { pockets: pocketsField(pockets) } : {}),
        bore
    };
}

/** Its half section, what its layers hold about the axis outside its teeth: what its sides are measured from. */
export function turnedProfile(model: PulleyModel): Point[][] {
    return outline(slabsOf(model.layers, (faces) => sectionOf(faces).intervals));
}

/** How far its layers reach within its teeth: the teeth are a ring outside it. */
export function coreRadius(model: PulleyModel): number {
    const [bottom, top] = model.teethSpan;
    const within = model.layers.filter((layer) => layer.bottom < top - 1e-3 && layer.top > bottom + 1e-3);
    return Math.min(...within.flatMap((layer) => sectionOf(layer.faces).intervals.map(([, outer]) => outer).slice(-1)));
}

export const TURNED: PulleyKind = {
    id: "turned",
    models: [
        "WCP-0662",
        "WCP-0663",
        "WCP-0664",
        "WCP-0665",
        "WCP-1178",
        "WCP-1179",
        "WCP-0603",
        "WCP-0318",
        "WCP-0614",
        "WCP-0616",
        "WCP-0076",
        "WCP-0077",
        "WCP-1659",
        "WCP-1017",
        "WCP-1018",
        "WCP-0319",
        "REV-21-1908",
        "REV-21-1909",
        "am-4625",
        "am-4626",
        "TTB-0061",
        "TTB-0062",
        "TTB-0125",
        "TTB-0128",
        "240107",
        "240108",
        "240109",
        "240110",
        "240328",
        "240329",
        "240330",
        "am-4960"
    ],
    fields: (model) => turnedFields(model),
    tolerance: 0.04,
    // The Thrifty Bot's 11T teeth are fuller than Robot pulley's: 7% of so small a pulley
    tolerances: { "TTB-0061": 0.08, "TTB-0062": 0.08, "TTB-0125": 0.08 }
};
