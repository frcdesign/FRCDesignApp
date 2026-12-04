/**
 * Sections of parts measured from their vendors' models (pulleys, gears, sprockets, bevel gears, wheels), in mm: their entities,
 * how `skSection` (core/sketchData.fs) is given them, and the cleanup that keeps building them fast.
 */

import { number } from "../../../fs/src/cli/tables.ts";
import { pyRound } from "../../../fs/src/util/pyformat.ts";

/** A sketch entity of a section, in mm: a line's ends, an arc's start, middle and end, a circle, or a spline's points. */
export type SectionEntity =
    | { line: [number, number, number, number] }
    | { arc: [number, number, number, number, number, number] }
    | { circle: [number, number, number] }
    | { spline: [number, number][] };

/**
 * A layer of a part, between two heights (mm, from its center): its material's faces, each its loops (its outside
 * first, then its holes). Where its faces slope between its ends, `topFaces` are its section at its top, face for face
 * and loop for loop, and it's lofted from one to the other.
 */
export interface SectionLayer {
    bottom: number;
    top: number;
    faces: SectionEntity[][][];
    topFaces?: SectionEntity[][][];
}

type Point = [number, number];

/** How far a simplified section may stray from what's measured, in mm. */
export const SECTION_TOLERANCE = 0.005;

/**
 * An entity as `skSection` draws it, numbers in millimeters: a line `[0, its ends]`, an arc `[1, its start, middle and
 * end]`, a circle `[2, its center, its radius]`, a spline `[3, its points]`. A `SketchDataArray` of them would be twice
 * the size, and these are most of the tables.
 */
export function sectionEntity(entity: SectionEntity): string {
    const numbers = "line" in entity ? [0, ...entity.line] : "arc" in entity ? [1, ...entity.arc] : "circle" in entity ? [2, ...entity.circle] : [3, ...entity.spline.flat()];
    return "[" + numbers.map(number).join(", ") + "]";
}

/** An entity in inches as one in mm. */
export function fromInches(entity: number[]): SectionEntity {
    const mm = entity.slice(1).map((value) => pyRound(value * 25.4, 4));
    switch (entity[0]) {
        case 0:
            return { line: mm as [number, number, number, number] };
        case 1:
            return { arc: mm as [number, number, number, number, number, number] };
        case 2:
            return { circle: mm as [number, number, number] };
        default:
            return { spline: mm.filter((_, i) => i % 2 === 0).map((x, i): Point => [x, mm[2 * i + 1]!]) };
    }
}

function start(entity: SectionEntity): Point {
    if ("line" in entity) return [entity.line[0], entity.line[1]];
    if ("arc" in entity) return [entity.arc[0], entity.arc[1]];
    if ("spline" in entity) return entity.spline[0]!;
    return [entity.circle[0] + entity.circle[2], entity.circle[1]];
}

function end(entity: SectionEntity): Point {
    if ("line" in entity) return [entity.line[2], entity.line[3]];
    if ("arc" in entity) return [entity.arc[4], entity.arc[5]];
    if ("spline" in entity) return entity.spline.at(-1)!;
    return start(entity);
}

/** The circle through three points: its center and radius, or `undefined` if they're in a line. */
function circleThrough([ax, ay]: Point, [bx, by]: Point, [cx, cy]: Point): { center: Point; radius: number } | undefined {
    const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    if (Math.abs(d) < 1e-12) return undefined;
    const ux = ((ax ** 2 + ay ** 2) * (by - cy) + (bx ** 2 + by ** 2) * (cy - ay) + (cx ** 2 + cy ** 2) * (ay - by)) / d;
    const uy = ((ax ** 2 + ay ** 2) * (cx - bx) + (bx ** 2 + by ** 2) * (ax - cx) + (cx ** 2 + cy ** 2) * (bx - ax)) / d;
    return { center: [ux, uy], radius: Math.hypot(ax - ux, ay - uy) };
}

function distanceToLine([x, y]: Point, [ax, ay]: Point, [bx, by]: Point): number {
    const length = Math.hypot(bx - ax, by - ay);
    if (length === 0) return Math.hypot(x - ax, y - ay);
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / length ** 2));
    return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
}

const rounded = (point: Point): Point => [pyRound(point[0], 4), pyRound(point[1], 4)];

/**
 * A spline's points (its samples) as lines and arcs, each within `SECTION_TOLERANCE` of the samples it spans: a line
 * where they're straight, an arc through its ends and middle sample where they lie on one, or else split in two.
 */
export function arcsThrough(points: Point[]): SectionEntity[] {
    const first = points[0]!;
    const last = points.at(-1)!;
    const inner = points.slice(1, -1);
    if (inner.every((point) => distanceToLine(point, first, last) < SECTION_TOLERANCE)) {
        return [{ line: [...rounded(first), ...rounded(last)] }];
    }
    const middle = points[Math.floor(points.length / 2)]!;
    const circle = circleThrough(first, middle, last);
    // An arc spanning half a turn or less, its samples on it
    if (circle !== undefined && Math.hypot(last[0] - first[0], last[1] - first[1]) > 1e-3 && points.length >= 3 && inner.every((point) => Math.abs(Math.hypot(point[0] - circle.center[0], point[1] - circle.center[1]) - circle.radius) < SECTION_TOLERANCE)) {
        return [{ arc: [...rounded(first), ...rounded(middle), ...rounded(last)] }];
    }
    if (points.length <= 3) return [{ line: [...rounded(first), ...rounded(middle)] }, { line: [...rounded(middle), ...rounded(last)] }];
    const split = Math.floor(points.length / 2);
    return [...arcsThrough(points.slice(0, split + 1)), ...arcsThrough(points.slice(split))];
}

/** A loop with its splines drawn as lines and arcs (`arcsThrough`): sketched and extruded far faster. */
export function simplified(loop: SectionEntity[]): SectionEntity[] {
    return loop.flatMap((entity) => ("spline" in entity ? arcsThrough(entity.spline) : [entity]));
}

/** A loop as a polygon, in mm: each entity's points, an arc's through a circle, a circle's round it. */
export function polygon(loop: SectionEntity[]): Point[] {
    const points: Point[] = [];
    for (const entity of loop) {
        if ("line" in entity) points.push([entity.line[0], entity.line[1]]);
        else if ("spline" in entity) points.push(...entity.spline.slice(0, -1));
        else if ("circle" in entity) {
            const [x, y, r] = entity.circle;
            for (let i = 0; i < 64; i++) points.push([x + r * Math.cos((i * Math.PI) / 32), y + r * Math.sin((i * Math.PI) / 32)]);
        } else {
            // Through its start, middle and end: its center, and the sweep from its start through its middle
            const [ax, ay, bx, by, cx, cy] = entity.arc;
            const circle = circleThrough([ax, ay], [bx, by], [cx, cy]);
            if (circle === undefined) {
                points.push([ax, ay]);
                continue;
            }
            const [ux, uy] = circle.center;
            const angle = (x: number, y: number) => Math.atan2(y - uy, x - ux);
            const from = angle(ax, ay);
            const turn = (to: number) => ((to - from) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
            const counterclockwise = turn(angle(bx, by)) < turn(angle(cx, cy));
            const sweep = counterclockwise ? turn(angle(cx, cy)) : turn(angle(cx, cy)) - 2 * Math.PI;
            for (let i = 0; i < 16; i++) points.push([ux + circle.radius * Math.cos(from + (sweep * i) / 16), uy + circle.radius * Math.sin(from + (sweep * i) / 16)]);
        }
    }
    return points;
}

export function inside([x, y]: readonly [number, number], points: readonly Point[]): boolean {
    let found = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [xi, yi] = points[i]!;
        const [xj, yj] = points[j]!;
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) found = !found;
    }
    return found;
}

function distanceToSegments(point: Point, points: readonly Point[]): number {
    let nearest = Infinity;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) nearest = Math.min(nearest, distanceToLine(point, points[j]!, points[i]!));
    return nearest;
}

/** A polygon's area, in mm². */
function area(points: readonly Point[]): number {
    let twice = 0;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) twice += points[j]![0] * points[i]![1] - points[i]![0] * points[j]![1];
    return Math.abs(twice) / 2;
}

/**
 * A point inside a face (its first loop its outside, the rest its holes), to find its region by: beside the middle of
 * one of its loops' edges, as far in as it's clear of every edge (the first found, from the furthest in).
 */
export function interiorPoint(face: SectionEntity[][]): Point {
    const [outside, ...holes] = face.map((loop) => polygon(joined(loop)));
    const loops = [outside!, ...holes];
    for (const offset of [0.4, 0.2, 0.1, 0.05, 0.01]) {
        for (const loop of loops) {
            for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
                const [ax, ay] = loop[j]!;
                const [bx, by] = loop[i]!;
                const length = Math.hypot(bx - ax, by - ay);
                if (length < 2 * offset) continue;
                for (const side of [-1, 1]) {
                    const candidate: Point = [(ax + bx) / 2 - (side * offset * (by - ay)) / length, (ay + by) / 2 + (side * offset * (bx - ax)) / length];
                    if (!inside(candidate, outside!) || holes.some((hole) => inside(candidate, hole))) continue;
                    if (loops.every((each) => distanceToSegments(candidate, each) > offset / 2)) return [pyRound(candidate[0], 4), pyRound(candidate[1], 4)];
                }
            }
        }
    }
    throw new Error("No point inside a section's face");
}

/**
 * A loop whose pieces meet exactly: each starts where the one before it ends. OpenCascade samples each edge's ends on
 * its own curve, a few ten-thousandths of a millimeter from its neighbors', which leaves the loop open in a sketch. Its
 * arcs so short their points round into a line are lines, and pieces that round to nothing are left out.
 */
export function joined(original: SectionEntity[]): SectionEntity[] {
    const loop = original
        .map((entity): SectionEntity => {
            if (!("arc" in entity)) return entity;
            const [ax, ay, bx, by, cx, cy] = entity.arc;
            const cross = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
            return Math.abs(cross) < 1e-8 ? { line: [ax, ay, cx, cy] } : entity;
        })
        .filter((entity) => !("line" in entity) || Math.hypot(entity.line[2] - entity.line[0], entity.line[3] - entity.line[1]) > 1e-4);
    if (loop.length < 2) return loop;
    return loop.map((entity, i): SectionEntity => {
        const [x, y] = end(loop[(i + loop.length - 1) % loop.length]!);
        if ("line" in entity) return { line: [x, y, entity.line[2], entity.line[3]] };
        if ("arc" in entity) return { arc: [x, y, ...(entity.arc.slice(2) as [number, number, number, number])] };
        if ("spline" in entity) return { spline: [[x, y], ...entity.spline.slice(1)] };
        return entity;
    });
}

function numbersOf(entity: SectionEntity): number[] {
    return "line" in entity ? entity.line : "arc" in entity ? entity.arc : "circle" in entity ? entity.circle : entity.spline.flat();
}

function kindOf(entity: SectionEntity): string {
    return Object.keys(entity)[0]!;
}

/** Whether two loops are drawn alike, edge for edge, each number within `tolerance` mm. */
export function sameLoop(a: SectionEntity[], b: SectionEntity[], tolerance = SECTION_TOLERANCE): boolean {
    if (a.length !== b.length) return false;
    return a.every((entity, i) => {
        const other = b[i]!;
        if (kindOf(entity) !== kindOf(other)) return false;
        const [x, y] = [numbersOf(entity), numbersOf(other)];
        return x.length === y.length && x.every((value, j) => Math.abs(value - y[j]!) <= tolerance);
    });
}

/** Whether two loops match edge for edge: as many entities, each of the same kind, so a loft between them is ruled. */
export function matchesEdgeForEdge(a: SectionEntity[], b: SectionEntity[]): boolean {
    return a.length === b.length && a.every((entity, i) => kindOf(entity) === kindOf(b[i]!));
}

/** Whether two sections' faces are drawn alike, loop for loop. */
export function sameFaces(a: SectionEntity[][][], b: SectionEntity[][][]): boolean {
    return a.length === b.length && a.every((face, i) => face.length === b[i]!.length && face.every((loop, j) => sameLoop(loop, b[i]![j]!)));
}

const ORIGIN: Point = [0, 0];

/** The hole of `faces` round the axis, as `[face, loop]` indices, or `undefined` if none has one. */
function axialHole(faces: SectionEntity[][][]): [number, number] | undefined {
    for (const [f, face] of faces.entries()) {
        for (let l = 1; l < face.length; l++) if (inside(ORIGIN, polygon(face[l]!))) return [f, l];
    }
    return undefined;
}

/** Whether any of `faces` covers the axis. */
function coversAxis(faces: SectionEntity[][][]): boolean {
    return faces.some((face) => inside(ORIGIN, polygon(face[0]!)) && !face.slice(1).some((loop) => inside(ORIGIN, polygon(loop))));
}

/**
 * A part's bore, taken out of its layers to be cut once through it all: the narrowest of the holes its layers have
 * round the axis, where every other one encloses it. It's left out of each layer whose hole it is (within
 * `SECTION_TOLERANCE`), and a layer with a wider hole (a counterbore, a bearing's seat) keeps its own. `undefined`
 * where it can't be: where a layer covers the axis, or a hole doesn't enclose the narrowest.
 */
export function throughBore(layers: SectionLayer[]): { bore: SectionEntity[]; layers: SectionLayer[] } | undefined {
    const sections = layers.flatMap((layer) => [layer.faces, ...(layer.topFaces ? [layer.topFaces] : [])]);
    if (sections.some(coversAxis)) return undefined;
    const holes = sections.flatMap((faces) => {
        const found = axialHole(faces);
        return found === undefined ? [] : [joined(faces[found[0]]![found[1]]!)];
    });
    if (holes.length === 0) return undefined;
    const bore = holes.reduce((narrowest, hole) => (area(polygon(hole)) < area(polygon(narrowest)) ? hole : narrowest));
    const borePoints = polygon(bore);
    if (!holes.every((hole) => sameLoop(hole, bore) || borePoints.every((point) => inside(point, polygon(hole)) || distanceToSegments(point, polygon(hole)) < SECTION_TOLERANCE))) {
        return undefined;
    }
    const boreAt = (faces: SectionEntity[][][]): [number, number] | undefined => {
        const found = axialHole(faces);
        return found !== undefined && sameLoop(joined(faces[found[0]]![found[1]]!), bore) ? found : undefined;
    };
    const without = (faces: SectionEntity[][][], [f, l]: [number, number]): SectionEntity[][][] =>
        faces.map((face, i) => (i === f ? face.filter((_, j) => j !== l) : face));
    return {
        bore,
        layers: layers.map((layer) => {
            const bottom = boreAt(layer.faces);
            if (layer.topFaces === undefined) return bottom === undefined ? layer : { ...layer, faces: without(layer.faces, bottom) };
            // A loft's ends lose it together, or keep it, so they still match loop for loop
            const top = boreAt(layer.topFaces);
            if (bottom === undefined || top === undefined || bottom.join() !== top.join()) return layer;
            return { ...layer, faces: without(layer.faces, bottom), topFaces: without(layer.topFaces, top) };
        })
    };
}

// Faces as wheels measure them: where a sketch splits them, their areas, and those repeated round the axis

// Loops closer than this, in mm, touch: a sketch splits their face there
const TOUCHING = 0.01;
// A pinched face's points are at least this far apart, in mm: none of its pieces is narrower
const PIECE_SPACING = 1;

/**
 * Points inside a face that find every region a sketch of it makes. Where its loops touch, as a hex bore's flats touch
 * the circle inside them, the sketch splits it into pieces: a point beside each of its edges, at least `PIECE_SPACING`
 * apart. Otherwise its `interiorPoint`.
 */
export function regionPoints(face: SectionEntity[][]): [number, number][] {
    const [outside, ...holes] = face.map((loop) => polygon(joined(loop)));
    const loops = [outside!, ...holes];
    const touching = loops.some((a, i) => loops.some((b, j) => j !== i && a.some((point) => distanceToSegments(point, b) < TOUCHING)));
    if (!touching) {
        try {
            return [interiorPoint(face)];
        } catch {
            // A loop that touches itself pinches its face too: find its pieces as a touching face's
        }
    }
    const found: [number, number][] = [];
    for (const loop of loops) {
        for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
            const [ax, ay] = loop[j]!;
            const [bx, by] = loop[i]!;
            const length = Math.hypot(bx - ax, by - ay);
            for (const offset of [0.2, 0.1, 0.05]) {
                if (length < 2 * offset) continue;
                const candidate = [-1, 1]
                    .map((side): [number, number] => [(ax + bx) / 2 - (side * offset * (by - ay)) / length, (ay + by) / 2 + (side * offset * (bx - ax)) / length])
                    .find((point) => inside(point, outside!) && !holes.some((hole) => inside(point, hole)) && loops.every((each) => distanceToSegments(point, each) > offset / 2));
                if (candidate === undefined) continue;
                if (found.every((point) => Math.hypot(point[0] - candidate[0], point[1] - candidate[1]) >= PIECE_SPACING)) {
                    found.push([pyRound(candidate[0], 4), pyRound(candidate[1], 4)]);
                }
                break;
            }
        }
    }
    if (!found.length) throw new Error("No point inside a section's face");
    return found;
}

/** A face's area, in mm²: its outside loop's less its holes'. */
export function faceArea(face: SectionEntity[][]): number {
    const [outside, ...holes] = face.map((loop) => area(polygon(joined(loop))));
    return outside! - holes.reduce((sum, hole) => sum + hole, 0);
}

/** A face's centroid, in mm: its outside loop's less its holes'. */
export function faceCentroid(face: SectionEntity[][]): [number, number] {
    let [sum, x, y] = [0, 0, 0];
    face.forEach((loop, index) => {
        const points = polygon(joined(loop));
        let [twice, cx, cy] = [0, 0, 0];
        for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
            const cross = points[j]![0] * points[i]![1] - points[i]![0] * points[j]![1];
            twice += cross;
            cx += (points[j]![0] + points[i]![0]) * cross;
            cy += (points[j]![1] + points[i]![1]) * cross;
        }
        const sign = (index === 0 ? 1 : -1) * Math.sign(twice);
        sum += (sign * twice) / 2;
        x += (sign * cx) / 6;
        y += (sign * cy) / 6;
    });
    return [x / sum, y / sum];
}

/** A section's faces, those repeated round the origin given once: `sector`'s, `count` times a turn. */
export interface PatternedFaces {
    faces: SectionEntity[][][];
    sector?: SectionEntity[][][];
    count?: number;
}

// Faces whose centroids, in mm, and areas, as a fraction, are this near are taken as a pattern's copies
const PATTERN_TOLERANCE = 0.02;

/**
 * `faces`, with those repeated round the origin, as a wheel's spokes are, given once: the most copies a turn every face
 * off the origin repeats in. Faces round the origin, like a bore, aren't repeated.
 */
export function patterned(faces: SectionEntity[][][]): PatternedFaces {
    const measured = faces.map((face) => ({ face, centroid: faceCentroid(face), area: faceArea(face) }));
    const central = measured.filter(({ centroid }) => Math.hypot(...centroid) < 0.5);
    const around = measured.filter((each) => !central.includes(each));
    if (around.length < 2) return { faces };
    const angleOf = ([x, y]: [number, number]): number => Math.atan2(y, x);
    const matches = (count: number): boolean =>
        around.every(({ centroid, area }) => {
            const [cos, sin] = [Math.cos((2 * Math.PI) / count), Math.sin((2 * Math.PI) / count)];
            const turned: [number, number] = [centroid[0] * cos - centroid[1] * sin, centroid[0] * sin + centroid[1] * cos];
            return around.some((other) => Math.hypot(other.centroid[0] - turned[0], other.centroid[1] - turned[1]) < PATTERN_TOLERANCE && Math.abs(other.area - area) < PATTERN_TOLERANCE * area);
        });
    const count = [...Array(around.length).keys()].map((i) => around.length - i).find((n) => n > 1 && around.length % n === 0 && matches(n));
    if (count === undefined) return { faces };
    // Rounded centroids put the first face's next copy a little short of a turn on: the margin leaves it out
    const start = Math.min(...around.map(({ centroid }) => angleOf(centroid))) - 1e-3;
    const sector = around.filter(({ centroid }) => angleOf(centroid) - start < (2 * Math.PI) / count);
    if (sector.length * count !== around.length) return { faces };
    return { faces: central.map(({ face }) => face), sector: sector.map(({ face }) => face), count };
}
