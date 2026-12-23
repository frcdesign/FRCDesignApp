/**
 * The regions a sketch's curves bound, in its plane, in meters, as Onshape finds them: curves are cut where they meet,
 * loose ends are left out, and each face of what remains is a region, with the loops inside it as its holes.
 */

import { dist, type Curve, type Point } from "./sketch.ts";

/** How near points are the same, in meters (Onshape's zero length tolerance) */
const TOLERANCE = 1e-8;
const TURN = 2 * Math.PI;

/** A piece of a sketch's curve, from `start` to `end`: a line, an arc (a whole circle when they're the same), or a spline. */
export type Piece =
    | { kind: "line"; start: Point; end: Point }
    | { kind: "arc"; start: Point; end: Point; center: Point; radius: number; /** Counterclockwise when positive */ sweep: number }
    | { kind: "spline"; start: Point; end: Point; points: readonly Point[] };

/** Pieces end to end, closed: counterclockwise around a region, clockwise around a hole. */
export type RegionLoop = readonly Piece[];

export interface Region {
    outer: RegionLoop;
    holes: readonly RegionLoop[];
    /** Whether it's inside another region's hole */
    nested: boolean;
}

export class RegionError extends Error {}

// Pieces

function positiveTurn(angle: number): number {
    return ((angle % TURN) + TURN) % TURN;
}

function angleAt(center: Point, p: Point): number {
    return Math.atan2(p[1] - center[1], p[0] - center[0]);
}

/** A whole curve as a piece. */
export function toPiece(curve: Curve): Piece {
    if (curve.kind === "line") return { kind: "line", start: curve.start, end: curve.end };
    if (curve.kind === "spline") return { kind: "spline", start: curve.start, end: curve.end, points: curve.points! };
    if (curve.kind !== "arc" && curve.kind !== "circle") throw new RegionError(`a sketch's ${curve.kind} isn't supported`);
    const center = curve.center!;
    const turned = positiveTurn(angleAt(center, curve.end) - angleAt(center, curve.start));
    const sweep = curve.kind === "circle" ? TURN : curve.counterClockwise ? turned : turned - TURN;
    return { kind: "arc", start: curve.start, end: curve.end, center, radius: curve.radius!, sweep };
}

/** A piece the other way along. */
export function reversed(piece: Piece): Piece {
    const ends = { start: piece.end, end: piece.start };
    if (piece.kind === "line") return { ...piece, ...ends };
    if (piece.kind === "arc") return { ...piece, ...ends, sweep: -piece.sweep };
    return { ...piece, ...ends, points: [...piece.points].reverse() };
}

function lengthOf(piece: Piece): number {
    if (piece.kind === "line") return dist(piece.start, piece.end);
    if (piece.kind === "arc") return Math.abs(piece.sweep) * piece.radius;
    return piece.points.slice(1).reduce((total, p, i) => total + dist(p, piece.points[i]!), 0);
}

/** The point `t` (0 to 1) of the way along a line or arc; a spline's, along its points. */
export function pointAt(piece: Piece, t: number): Point {
    if (piece.kind === "arc") {
        const angle = angleAt(piece.center, piece.start) + piece.sweep * t;
        return [piece.center[0] + piece.radius * Math.cos(angle), piece.center[1] + piece.radius * Math.sin(angle)];
    }
    if (piece.kind === "line") return between(piece.start, piece.end, t);
    let left = t * lengthOf(piece);
    for (let i = 1; i < piece.points.length; i++) {
        const [a, b] = [piece.points[i - 1]!, piece.points[i]!];
        const step = dist(a, b);
        if (left <= step) return between(a, b, step === 0 ? 0 : left / step);
        left -= step;
    }
    return piece.end;
}

function between(a: Point, b: Point, t: number): Point {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function cross(a: Point, b: Point): number {
    return a[0] * b[1] - a[1] * b[0];
}

function minus(a: Point, b: Point): Point {
    return [a[0] - b[0], a[1] - b[1]];
}

/** How far along a line or arc a point on it is, 0 to 1, or undefined for one that isn't on it. */
function parameterOf(piece: Piece, p: Point): number | undefined {
    if (piece.kind === "line") {
        const along = minus(piece.end, piece.start);
        const length = Math.hypot(...along);
        const from = minus(p, piece.start);
        if (Math.abs(cross(along, from)) / length > TOLERANCE) return undefined;
        const t = (along[0] * from[0] + along[1] * from[1]) / length ** 2;
        return t * length >= -TOLERANCE && (t - 1) * length <= TOLERANCE ? t : undefined;
    }
    if (piece.kind === "arc") {
        if (Math.abs(dist(p, piece.center) - piece.radius) > TOLERANCE) return undefined;
        const slack = TOLERANCE / piece.radius;
        const sign = Math.sign(piece.sweep);
        const turned = positiveTurn(sign * (angleAt(piece.center, p) - angleAt(piece.center, piece.start)));
        const t = (turned > TURN - slack ? turned - TURN : turned) / Math.abs(piece.sweep);
        return t * Math.abs(piece.sweep) >= -slack && (t - 1) * Math.abs(piece.sweep) <= slack ? t : undefined;
    }
    return undefined;
}

// Where curves meet

type Line = Extract<Piece, { kind: "line" }>;
type Arc = Extract<Piece, { kind: "arc" }>;

/** Where the line through a line's ends meets an arc's circle: once, where it's tangent to it. */
function lineOnCircle(line: Line, arc: Arc): Point[] {
    const along = minus(line.end, line.start);
    const length = Math.hypot(...along);
    const u: Point = [along[0] / length, along[1] / length];
    const from = minus(arc.center, line.start);
    const middle = from[0] * u[0] + from[1] * u[1];
    const away = Math.abs(cross(u, from));
    const foot: Point = [line.start[0] + u[0] * middle, line.start[1] + u[1] * middle];
    if (away > arc.radius + TOLERANCE) return [];
    if (away > arc.radius - TOLERANCE) return [foot];
    const half = Math.sqrt(arc.radius ** 2 - away ** 2);
    return [half, -half].map((d) => [foot[0] + u[0] * d, foot[1] + u[1] * d]);
}

function circleOnCircle(a: Arc, b: Arc): Point[] {
    const apart = dist(a.center, b.center);
    if (apart < TOLERANCE) return [];
    const u: Point = [(b.center[0] - a.center[0]) / apart, (b.center[1] - a.center[1]) / apart];
    if (apart > a.radius + b.radius + TOLERANCE || apart < Math.abs(a.radius - b.radius) - TOLERANCE) return [];
    const middle = (apart ** 2 + a.radius ** 2 - b.radius ** 2) / (2 * apart);
    const foot: Point = [a.center[0] + u[0] * middle, a.center[1] + u[1] * middle];
    const tangent = apart > a.radius + b.radius - TOLERANCE || apart < Math.abs(a.radius - b.radius) + TOLERANCE;
    if (tangent) return [foot];
    const half = Math.sqrt(Math.max(0, a.radius ** 2 - middle ** 2));
    return [half, -half].map((d) => [foot[0] - u[1] * d, foot[1] + u[0] * d]);
}

function lineOnLine(a: Line, b: Line): Point[] {
    const [da, db] = [minus(a.end, a.start), minus(b.end, b.start)];
    const turn = cross(da, db);
    // Parallel lines meet only at their ends, if at all
    if (Math.abs(turn) < 1e-12 * Math.hypot(...da) * Math.hypot(...db)) return [];
    return [between(a.start, a.end, cross(minus(b.start, a.start), db) / turn)];
}

/** Points where two pieces cross or touch, but at one's own ends, which `cuts` looks for on every other piece. */
function meetings(a: Piece, b: Piece): Point[] {
    if (a.kind === "spline" || b.kind === "spline") {
        if (splineCrosses(a, b)) throw new RegionError("a sketch's spline crossing another curve isn't supported");
        return [];
    }
    if (a.kind === "line") return b.kind === "line" ? lineOnLine(a, b) : lineOnCircle(a, b);
    return b.kind === "line" ? lineOnCircle(b, a) : circleOnCircle(a, b);
}

/** Whether loops bound a face, the first around the rest: none crosses or touches itself or another. */
export function boundFace(loops: readonly (readonly Piece[])[]): boolean {
    const pieces = loops.flat();
    const boxes = pieces.map(boxOf);
    const isEnd = (piece: Piece, p: Point) => dist(piece.start, p) < 2 * TOLERANCE || dist(piece.end, p) < 2 * TOLERANCE;
    const crossing = pieces.some((a, i) =>
        pieces.slice(i + 1).some((b, j) => {
            const [mine, other] = [boxes[i]!, boxes[i + 1 + j]!];
            if (![0, 1].every((k) => mine[0][k]! <= other[1][k]! && other[0][k]! <= mine[1][k]!)) return false;
            if (a.kind === "spline" || b.kind === "spline") return splineCrosses(a, b);
            return meetings(a, b).some((p) => parameterOf(a, p) !== undefined && parameterOf(b, p) !== undefined && !(isEnd(a, p) && isEnd(b, p)));
        })
    );
    if (crossing) return false;
    const [outer, ...holes] = loops;
    return holes.every((hole, i) => {
        const inside = (loop: readonly Piece[]) => isInside(loop, hole[0]!.start);
        return outer !== undefined && inside(outer) && !holes.some((other, j) => i !== j && inside(other));
    });
}

/** Whether a point is inside a loop, whichever way each of its pieces goes. */
function isInside(loop: readonly Piece[], [x, y]: Point): boolean {
    let inside = false;
    for (const piece of loop) {
        const points = samples(piece);
        for (let i = 1; i < points.length; i++) {
            const [a, b] = [points[i - 1]!, points[i]!];
            if (a[1] > y !== b[1] > y && x < a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])) inside = !inside;
        }
    }
    return inside;
}

function samples(piece: Piece): readonly Point[] {
    if (piece.kind === "spline") return piece.points;
    const count = piece.kind === "line" ? 1 : Math.max(2, Math.ceil(Math.abs(piece.sweep) / 0.1));
    return Array.from({ length: count + 1 }, (_, i) => pointAt(piece, i / count));
}

function splineCrosses(a: Piece, b: Piece): boolean {
    const [mine, others] = [samples(a), samples(b)];
    for (let i = 1; i < mine.length; i++) {
        for (let j = 1; j < others.length; j++) {
            const [p, q, r, s] = [mine[i - 1]!, mine[i]!, others[j - 1]!, others[j]!];
            const sides = [cross(minus(q, p), minus(r, p)), cross(minus(q, p), minus(s, p)), cross(minus(s, r), minus(p, r)), cross(minus(s, r), minus(q, r))];
            if ([p, q].some((end) => [r, s].some((other) => dist(end, other) < TOLERANCE))) continue;
            if (sides[0]! * sides[1]! < 0 && sides[2]! * sides[3]! < 0) return true;
        }
    }
    return false;
}

/** Bounds a piece is within: an arc's, its whole circle's. */
function boxOf(piece: Piece): [Point, Point] {
    const around = piece.kind === "arc" ? [-piece.radius, piece.radius].map((d) => [piece.center[0] + d, piece.center[1] + d] as Point) : samples(piece);
    return [
        [0, 1].map((k) => Math.min(...around.map((p) => p[k]!)) - TOLERANCE) as Point,
        [0, 1].map((k) => Math.max(...around.map((p) => p[k]!)) + TOLERANCE) as Point
    ];
}

interface Edge {
    piece: Piece;
    from: number;
    to: number;
}

/** The curves cut into pieces that meet only at their ends, each once, their ends numbered in `points`. */
function edgesOf(curves: readonly Piece[]): { edges: Edge[]; points: Point[] } {
    const points: Point[] = [];
    const vertex = (p: Point): number => {
        const found = points.findIndex((other) => dist(other, p) < TOLERANCE);
        return found >= 0 ? found : points.push(p) - 1;
    };
    const pieces = curves.filter((piece) => lengthOf(piece) > TOLERANCE);
    // A circle's start is no vertex of it, unless something else meets it there
    const closed = (piece: Piece) => piece.kind === "arc" && Math.abs(piece.sweep) === TURN;
    for (const piece of pieces) if (!closed(piece)) [piece.start, piece.end].forEach(vertex);
    const cuts: Point[][] = pieces.map(() => []);
    const boxes = pieces.map(boxOf);
    const near = (i: number, j: number) => [0, 1].every((k) => boxes[i]![0][k]! <= boxes[j]![1][k]! && boxes[j]![0][k]! <= boxes[i]![1][k]!);
    pieces.forEach((a, i) => {
        for (let j = i + 1; j < pieces.length; j++) {
            if (!near(i, j)) continue;
            for (const p of meetings(a, pieces[j]!)) {
                if (parameterOf(a, p) === undefined || parameterOf(pieces[j]!, p) === undefined) continue;
                cuts[i]!.push(p);
                cuts[j]!.push(p);
            }
        }
        pieces.forEach((other, j) => {
            if (i !== j && !closed(other) && near(i, j)) cuts[i]!.push(...[other.start, other.end].filter((p) => parameterOf(a, p) !== undefined));
        });
    });
    const edges: Edge[] = [];
    pieces.forEach((piece, i) => {
        for (const part of split(piece, cuts[i]!.map((p) => points[vertex(p)]!))) {
            const [from, to] = [vertex(part.start), vertex(part.end)];
            const edge = { piece: { ...part, start: points[from]!, end: points[to]! }, from, to };
            if (edge.from === edge.to && lengthOf(part) < 4 * TOLERANCE) continue;
            const middle = pointAt(part, 0.5);
            const same = (other: Edge) =>
                ((other.from === edge.from && other.to === edge.to) || (other.from === edge.to && other.to === edge.from)) &&
                dist(pointAt(other.piece, 0.5), middle) < 4 * TOLERANCE;
            if (!edges.some(same)) edges.push(edge);
        }
    });
    return { edges, points };
}

/** A piece cut at points on it. */
function split(piece: Piece, cuts: readonly Point[]): Piece[] {
    if (piece.kind === "spline" || !cuts.length) return [piece];
    const whole = piece.kind === "arc" && Math.abs(piece.sweep) === TURN;
    const at = cuts
        .map((p): [number, Point] => [parameterOf(piece, p) ?? 0, p])
        .sort((a, b) => a[0] - b[0])
        .filter(([, p], i, all) => i === 0 || dist(p, all[i - 1]![1]) >= TOLERANCE);
    if (whole && at.length > 1 && dist(at[0]![1], at.at(-1)![1]) < TOLERANCE) at.pop();
    const inside = at.filter(([, p]) => whole || (dist(p, piece.start) >= TOLERANCE && dist(p, piece.end) >= TOLERANCE)).map(([, p]) => p);
    const stops = whole ? [...inside, inside[0]!] : [piece.start, ...inside, piece.end];
    return stops.slice(1).map((end, i): Piece => {
        const start = stops[i]!;
        if (piece.kind === "line") return { kind: "line", start, end };
        if (inside.length === 0 || (whole && inside.length === 1)) return { ...piece, start, end };
        const sign = Math.sign(piece.sweep);
        return { ...piece, start, end, sweep: sign * positiveTurn(sign * (angleAt(piece.center, end) - angleAt(piece.center, start))) };
    });
}

// Loops

/** One way along an edge. */
interface Half {
    piece: Piece;
    from: number;
    to: number;
    twin: number;
}

/**
 * Every loop traced with its inside on its left. An edge with the same loop on both its sides bounds nothing: a loose
 * end, or a line joining two outlines.
 */
function traceLoops(edges: readonly Edge[]): Half[][] {
    for (;;) {
        const halves = edges.flatMap(({ piece, from, to }, i): Half[] => [
            { piece, from, to, twin: 2 * i + 1 },
            { piece: reversed(piece), from: to, to: from, twin: 2 * i }
        ]);
        const next = nextHalves(halves);
        const loopOf = new Array<number>(halves.length).fill(-1);
        const loops: number[][] = [];
        halves.forEach((_, first) => {
            if (loopOf[first] !== -1) return;
            const loop: number[] = [];
            for (let h = first; loopOf[h] === -1; h = next[h]!) {
                loopOf[h] = loops.length;
                loop.push(h);
            }
            loops.push(loop);
        });
        const bounding = edges.filter((_, i) => loopOf[2 * i] !== loopOf[2 * i + 1]);
        if (bounding.length === edges.length) return loops.map((loop) => loop.map((h) => halves[h]!));
        edges = bounding;
    }
}

/** For each half, the one a loop continues on: from its end, the next clockwise from the way back along it. */
function nextHalves(halves: readonly Half[]): number[] {
    const leaving = Map.groupBy(halves.keys(), (h) => halves[h]!.from);
    const next = new Array<number>(halves.length);
    for (const group of leaving.values()) {
        // Curves tangent where they leave differ a little way along
        const reach = Math.min(...group.map((h) => lengthOf(halves[h]!.piece))) * 0.05;
        const heading = (h: number): number => {
            const { piece } = halves[h]!;
            return angleAt(piece.start, pointAt(piece, reach / lengthOf(piece)));
        };
        const sorted = group.map((h): [number, number] => [heading(h), h]).sort((a, b) => a[0] - b[0]);
        sorted.forEach(([, h], i) => {
            next[halves[h]!.twin] = sorted[(i + sorted.length - 1) % sorted.length]![1];
        });
    }
    return next;
}

/** A loop that passes through a vertex twice, as the loops it's made of. */
function simpleLoops(loop: readonly Half[]): Half[][] {
    const found: Half[][] = [];
    const open: Half[] = [];
    for (const half of loop) {
        open.push(half);
        const start = open.findIndex((each) => each.from === half.to);
        if (start >= 0) found.push(open.splice(start));
    }
    return found;
}

/** The area inside a loop, negative when it's clockwise. */
function areaOf(loop: RegionLoop): number {
    return loop.reduce((total, piece) => {
        const points = piece.kind === "spline" ? piece.points : [piece.start, piece.end];
        for (let i = 1; i < points.length; i++) total += cross(points[i - 1]!, points[i]!) / 2;
        return piece.kind === "arc" ? total + (piece.radius ** 2 * (piece.sweep - Math.sin(piece.sweep))) / 2 : total;
    }, 0);
}

/** Whether a point, not on the loop, is inside it. */
function contains(loop: RegionLoop, p: Point): boolean {
    let turned = 0;
    for (const piece of loop) {
        const points = piece.kind === "spline" ? piece.points : [piece.start, piece.end];
        for (let i = 1; i < points.length; i++) {
            const [a, b] = [minus(points[i - 1]!, p), minus(points[i]!, p)];
            turned += Math.atan2(cross(a, b), a[0] * b[0] + a[1] * b[1]);
        }
        if (piece.kind !== "arc" || dist(p, piece.center) >= piece.radius) continue;
        // Between the arc and its chord, the arc goes around it where the chord doesn't
        const side = cross(minus(piece.end, piece.start), minus(p, piece.start));
        const whole = Math.abs(piece.sweep) === TURN;
        if (whole || side * piece.sweep < 0) turned += Math.sign(piece.sweep) * TURN;
    }
    return Math.abs(turned) > Math.PI;
}

/** The regions curves bound. */
export function sketchRegions(curves: readonly Curve[]): Region[] {
    const { edges, points } = edgesOf(curves.map(toPiece));
    const outlines: { loop: RegionLoop; area: number; holes: RegionLoop[]; component: number }[] = [];
    const outsides: { loop: RegionLoop; component: number }[] = [];
    const componentOf = components(edges, points.length);
    for (const traced of traceLoops(edges)) {
        const loops = simpleLoops(traced).map((loop) => {
            const pieces = loop.map((half) => half.piece);
            return { loop: pieces, area: areaOf(pieces), component: componentOf[loop[0]!.from]! };
        });
        const outline = loops.find((each) => each.area > 0);
        // A region's own holes can touch its outline; what's traced clockwise alone is the outside of what it goes around
        if (outline !== undefined) outlines.push({ ...outline, holes: loops.filter((each) => each !== outline).map((each) => each.loop) });
        else outsides.push(...loops);
    }
    const nested = new Set<number>();
    for (const { loop, component } of outsides) {
        const around = outlines
            .filter((each) => each.component !== component && contains(each.loop, loop[0]!.start))
            .sort((a, b) => a.area - b.area)[0];
        if (around === undefined) continue;
        around.holes.push(loop);
        nested.add(component);
    }
    return outlines.map(({ loop, holes, component }) => ({ outer: loop, holes, nested: nested.has(component) }));
}

/** Which connected part of the sketch each vertex is in. */
function components(edges: readonly Edge[], count: number): number[] {
    const parent = Array.from({ length: count }, (_, i) => i);
    const root = (i: number): number => (parent[i] === i ? i : (parent[i] = root(parent[i]!)));
    for (const { from, to } of edges) parent[root(from)] = root(to);
    return parent.map((_, i) => root(i));
}
