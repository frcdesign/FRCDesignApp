/**
 * Flex wheels, built by `buildFlexWheel` (flexWheel.fs): a revolved profile with rings of windows cut through it, each
 * window a loop of lines and arcs with its corners filleted. WCP's straight flex wheels, AndyMark's compliant wheels,
 * The Thrifty Bot's squish wheels and Swyft's intake wheels.
 */

import type { SectionFace } from "../../../fs/src/cli/reduce-model.ts";
import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { mm, number } from "../../../fs/src/cli/tables.ts";
import { faceArea, faceCentroid, inside, polygon, type SectionEntity } from "../../core/lib/sections.ts";
import type { ModelMeasurements } from "../wheelTables.ts";
import { boreField, innerRadius, nubBoreField, round } from "./common.ts";
import type { WheelKind } from "./kind.ts";

type Point = [number, number];

const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
const dot = (a: Point, b: Point): number => a[0] * b[0] + a[1] * b[1];
const cross = (a: Point, b: Point): number => a[0] * b[1] - a[1] * b[0];
const length = (a: Point): number => Math.hypot(a[0], a[1]);
const turned = ([x, y]: Point, angle: number): Point => [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)];

/** One side of a window: a line with the window on its left, or a circle with the window inside or outside it. */
type Curve =
    | { kind: "line"; normal: number; offset: number }
    | { kind: "circle"; center: Point; radius: number; inside: boolean }
    | { kind: "rim"; radius: number };

/** A step of a window's loop: one of its curves, or a fillet between two. */
type Piece = { curve: Curve; from: Walked } | { fillet: Walked };

/** A window as a loop of curves, counterclockwise, and the fillet at each curve's end: negative rounds the part's corner. */
interface Window {
    curves: Curve[];
    fillets: number[];
}

/** An entity of a loop, as walked: its ends, and for an arc its center, radius and turn. */
interface Walked {
    start: Point;
    end: Point;
    entity: SectionEntity;
    center?: Point;
    radius?: number;
    /** An arc turning left, counterclockwise. */
    left?: boolean;
}

function circleThrough(a: Point, b: Point, c: Point): { center: Point; radius: number } {
    const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
    const squares = [a, b, c].map((p) => dot(p, p)) as [number, number, number];
    const center: Point = [
        (squares[0] * (b[1] - c[1]) + squares[1] * (c[1] - a[1]) + squares[2] * (a[1] - b[1])) / d,
        (squares[0] * (c[0] - b[0]) + squares[1] * (a[0] - c[0]) + squares[2] * (b[0] - a[0])) / d
    ];
    return { center, radius: length(sub(a, center)) };
}

/** A loop's entities, counterclockwise. */
function walk(loop: SectionEntity[]): Walked[] {
    const walked = loop.map((entity): Walked => {
        if ("line" in entity) return { start: [entity.line[0], entity.line[1]], end: [entity.line[2], entity.line[3]], entity };
        if ("arc" in entity) {
            const [start, mid, end] = [entity.arc.slice(0, 2), entity.arc.slice(2, 4), entity.arc.slice(4)] as [Point, Point, Point];
            return { start, end, entity, ...circleThrough(start, mid, end), left: cross(sub(mid, start), sub(end, mid)) > 0 };
        }
        if ("spline" in entity) return { start: entity.spline[0]!, end: entity.spline.at(-1)!, entity };
        throw new Error("A window is a circle");
    });
    let twice = 0;
    for (const { start, end } of walked) twice += cross(start, end);
    if (twice > 0) return walked;
    return walked.reverse().map((step) => ({ ...step, start: step.end, end: step.start, ...(step.left === undefined ? {} : { left: !step.left }) }));
}

/** The line through two points, the window on its left. */
function lineThrough(start: Point, end: Point): Curve {
    const along = sub(end, start);
    const normal = Math.atan2(along[0], -along[1]);
    return { kind: "line", normal, offset: dot(start, [Math.cos(normal), Math.sin(normal)]) };
}

/**
 * A window, from its face in a layer, turned so its centroid is on X. Its fillets are arcs tangent to the curves
 * either side, or splines, whose radius is found from where the line beside them ends.
 */
function measureWindow(face: SectionFace, angle: number, rim: number): Window {
    const steps = walk(face[0]!).map((step) => ({
        ...step,
        start: turned(step.start, -angle),
        end: turned(step.end, -angle),
        ...(step.center ? { center: turned(step.center, -angle) } : {})
    }));
    const radii = steps.flatMap(({ start, end }) => [length(start), length(end)]);
    const extent = Math.max(...radii) - Math.min(...radii);
    const tangent = (a: Walked, b: Walked): boolean => {
        const direction = (step: Walked, at: Point): Point => {
            if (step.center === undefined) {
                const along = sub(step.end, step.start);
                return [along[0] / length(along), along[1] / length(along)];
            }
            const out = sub(at, step.center);
            const sign = step.left ? 1 : -1;
            return [(-out[1] * sign) / length(out), (out[0] * sign) / length(out)];
        };
        return Math.abs(cross(direction(a, a.end), direction(b, b.start))) < 0.05;
    };

    const split: Piece[] = steps.map((step, i): Piece => {
        const before = steps.at(i - 1)!;
        const after = steps[(i + 1) % steps.length]!;
        if ("line" in step.entity) return { curve: lineThrough(step.start, step.end), from: step };
        if ("spline" in step.entity) return { fillet: step };
        const center = step.center!;
        const radius = step.radius!;
        if (length(center) < 0.6 && radius > 3) {
            if (radius > rim - 0.05) return { curve: { kind: "rim", radius }, from: step };
            return { curve: { kind: "circle", center: [0, 0], radius, inside: step.left! }, from: step };
        }
        // Fillets meet at a corner where a window's too narrow for them
        if (radius < 3.2 || (tangent(before, step) && tangent(step, after) && radius < extent / 2)) return { fillet: step };
        return { curve: { kind: "circle", center, radius, inside: step.left! }, from: step };
    });
    // A short arc running on from the side before it is that side, as REV-21-6555's are; and one side drawn as two
    // arcs round the axis is one circle: concentric circles never meet
    const pieces = mergeAxisArcs(
        split.filter((piece, i) => {
            const before = split.at(i - 1)!;
            if (!("curve" in piece) || piece.curve.kind !== "circle" || !("curve" in before)) return true;
            return length(sub(piece.from.end, piece.from.start)) > 1 || !tangent(before.from, piece.from);
        })
    );

    // Start on a curve; two fillets in a row meet past the line they're both tangent to, which the face doesn't hold
    const first = pieces.findIndex((piece) => "curve" in piece);
    const ordered = [...pieces.slice(first), ...pieces.slice(0, first)];
    const curves: Curve[] = [];
    const fillets: number[] = [];
    const centroid: Point = [length(faceCentroid(face)), 0];
    const reaches: number[] = [];
    for (let i = 0; i < ordered.length; i++) {
        const piece = ordered[i]!;
        if ("curve" in piece) {
            curves.push(piece.curve);
            fillets.push(0);
            continue;
        }
        const step = piece.fillet;
        if (step.center === undefined) {
            fillets[fillets.length - 1] = splineFillet(ordered[i - 1]!, ordered[(i + 1) % ordered.length]!);
            continue;
        }
        const radius = (step.left ? 1 : -1) * step.radius!;
        const next = ordered[(i + 1) % ordered.length]!;
        fillets[fillets.length - 1] = radius;
        if (radius < 0) reaches.push(length(step.center) + step.radius!);
        if ("fillet" in next && next.fillet.center !== undefined) {
            curves.push(tangentLine(step, next.fillet, centroid));
            fillets.push(0);
        }
    }
    // A rim's corners are rounded about centers a fillet in from it, or less where, as on Swyft's 1.5 in wheel, the
    // rounds meet the rim at an angle
    const reach = reaches.reduce((sum, value) => sum + value, 0) / reaches.length;
    touchTangentCircles(curves, fillets);
    return { curves: curves.map((curve) => (curve.kind === "rim" && reaches.length ? { kind: "rim", radius: Math.max(curve.radius, reach) } : curve)), fillets };
}

// How far apart, in mm, two circles meeting at a corner with no fillet may lie and still be tangent
const TANGENT_GAP = 0.3;
// How far, in mm, they then overlap, so they still cross once rounded to the tables' precision
const OVERLAP = 0.002;

/**
 * Circles meeting tangent at an unfilleted corner, as REV-21-6555's end rounds meet its rim side, which their measured
 * radii leave a hair apart: the smaller is sized to touch the other.
 */
function touchTangentCircles(curves: Curve[], fillets: number[]): void {
    curves.forEach((curve, i) => {
        const next = curves[(i + 1) % curves.length]!;
        if (fillets[i] !== 0 || curve.kind !== "circle" || next.kind !== "circle") return;
        const between = length(sub(curve.center, next.center));
        const [small, large] = curve.radius < next.radius ? [curve, next] : [next, curve];
        const inner = large.radius - between;
        const outer = between - large.radius;
        if (small.radius < inner && inner - small.radius < TANGENT_GAP) small.radius = inner + OVERLAP;
        else if (small.radius + large.radius < between && between - large.radius - small.radius < TANGENT_GAP) small.radius = outer + OVERLAP;
    });
}

const isAxisCircle =(piece: Piece | undefined): piece is { curve: Curve & { kind: "circle" }; from: Walked } =>
    piece !== undefined && "curve" in piece && piece.curve.kind === "circle" && length(piece.curve.center) === 0;

/** Pieces with each run of circles round the axis on one side merged into one, its radius their mean by length. */
function mergeAxisArcs(pieces: Piece[]): Piece[] {
    const merged: Piece[] = [];
    const spans: number[] = [];
    for (const piece of pieces) {
        const last = merged.at(-1);
        const span = "curve" in piece ? length(sub(piece.from.end, piece.from.start)) : 0;
        if (isAxisCircle(piece) && isAxisCircle(last) && last.curve.inside === piece.curve.inside) {
            const total = spans.at(-1)! + span;
            last.curve = { ...last.curve, radius: (last.curve.radius * spans.at(-1)! + piece.curve.radius * span) / total };
            last.from = { ...last.from, end: piece.from.end };
            spans[spans.length - 1] = total;
            continue;
        }
        merged.push("curve" in piece ? { ...piece } : piece);
        spans.push(span);
    }
    const [first, last] = [merged[0], merged.at(-1)];
    if (merged.length > 1 && isAxisCircle(first) && isAxisCircle(last) && first.curve.inside === last.curve.inside) {
        const total = spans[0]! + spans.at(-1)!;
        first.curve = { ...first.curve, radius: (first.curve.radius * spans[0]! + last.curve.radius * spans.at(-1)!) / total };
        first.from = { ...first.from, start: last.from.start };
        merged.pop();
    }
    return merged;
}

/**
 * The line tangent to two fillets, on the side away from the window's centroid: the side of a window too narrow for
 * its fillets, whose fillets meet before reaching it.
 */
function tangentLine(a: Walked, b: Walked, centroid: Point): Curve {
    const along = sub(a.center!, b.center!);
    const turn = Math.acos((a.radius! - b.radius!) / length(along));
    for (const sign of [1, -1]) {
        const normal = Math.atan2(along[1], along[0]) + sign * turn;
        const n: Point = [Math.cos(normal), Math.sin(normal)];
        const offset = dot(n, a.center!) - a.radius!;
        if (dot(n, centroid) > offset) return { kind: "line", normal, offset };
    }
    throw new Error("No line is tangent to a window's fillets");
}

/**
 * A spline fillet's radius, between a line and a circle round the origin: from where the line ends, its radius `r` and
 * its distance `d` along the line's normal, toward the window. A fillet's center is `f` from the line, and `f` farther
 * from the origin than the circle it rounds (nearer, inside one), so `f = (r² − R²) / (2R − 2d)` from a hub circle `R`
 * and `(R² − r²) / (2R + 2d)` from a rim.
 */
function splineFillet(...pieces: Piece[]): number {
    const line = pieces.find((piece) => "curve" in piece && piece.curve.kind === "line") as { curve: Curve & { kind: "line" }; from: Walked } | undefined;
    const circle = pieces.find((piece) => "curve" in piece && piece.curve.kind === "circle") as { curve: Curve & { kind: "circle" } } | undefined;
    if (line === undefined || circle === undefined || length(circle.curve.center) > 1e-9) throw new Error("A spline fillet is between a line and a circle round the origin");
    const end = line === pieces[0] ? line.from.end : line.from.start;
    const r = length(end);
    const d = dot(end, [Math.cos(line.curve.normal), Math.sin(line.curve.normal)]);
    const R = circle.curve.radius;
    return circle.curve.inside ? (R * R - r * r) / (2 * R + 2 * d) : (r * r - R * R) / (2 * R - 2 * d);
}

// Faces of a layer

/** Every point an entity is drawn through, for its radii. */
const entityRadii = (entity: SectionEntity): number[] => {
    if ("line" in entity) return [Math.hypot(entity.line[0], entity.line[1]), Math.hypot(entity.line[2], entity.line[3])];
    if ("arc" in entity) return [0, 2, 4].map((i) => Math.hypot(entity.arc[i]!, entity.arc[i + 1]!));
    if ("circle" in entity) return [Math.hypot(entity.circle[0], entity.circle[1]) - entity.circle[2], Math.hypot(entity.circle[0], entity.circle[1]) + entity.circle[2]];
    return entity.spline.map(([x, y]) => Math.hypot(x, y));
};

const faceRadii = (face: SectionFace): [number, number] => {
    const radii = face[0]!.flatMap(entityRadii);
    return [Math.min(...radii), Math.max(...radii)];
};

const isCircle = (loop: SectionEntity[]): boolean => loop.length === 1 && "circle" in loop[0]!;

/** A face between two circles: a groove, which cuts what windows it holds itself. */
const isAnnulus = (face: SectionFace): boolean => face.length === 2 && face.every(isCircle);

/** A layer's windows: faces of one loop, clear of the bore, too big to be lettering. */
function windowFaces(faces: SectionFace[], bore: number): SectionFace[] {
    return faces.filter((face) => face.length === 1 && !isCircle(face[0]!) && faceRadii(face)[0] > bore + 0.3 && faceArea(face) > 3);
}

interface Ring {
    count: number;
    /** Its windows' radii, in its first layer. */
    radii: [number, number];
    layers: { bottom: number; top: number; face: SectionFace; angle: number }[];
}

const angleOf = (face: SectionFace): number => Math.atan2(faceCentroid(face)[1], faceCentroid(face)[0]);

/** The rings of windows through the layers: windows alike, evenly round the axis, in layers one above another. */
function rings(measured: ModelMeasurements): Ring[] {
    const bore = innerRadius(measured);
    const found: Ring[] = [];
    for (const layer of measured.cuts) {
        const faces = windowFaces(layer.faces, bore);
        const groups: SectionFace[][] = [];
        for (const face of faces) {
            const [lo, hi] = faceRadii(face);
            const group = groups.find((g) => Math.abs(faceRadii(g[0]!)[0] - lo) < 0.6 && Math.abs(faceRadii(g[0]!)[1] - hi) < 0.6);
            if (group) group.push(face);
            else groups.push([face]);
        }
        for (const group of groups) {
            const area = faceArea(group[0]!);
            if (group.length < 2 || group.some((face) => Math.abs(faceArea(face) / area - 1) > 0.05)) continue;
            const [lo, hi] = faceRadii(group[0]!);
            const ring = found.find(
                (r) => r.count === group.length && r.layers.at(-1)!.top === layer.bottom && Math.abs(r.radii[0] - lo) < 1.5 && Math.abs(r.radii[1] - hi) < 1.5
            );
            // The window nearest the ring's first, in angle, to follow one window up through the layers
            const reference = ring?.layers[0]!.angle ?? 0;
            const offAngle = (face: SectionFace) => Math.abs(remainder(angleOf(face) - reference));
            const face = [...group].sort((a, b) => offAngle(a) - offAngle(b))[0]!;
            const entry = { bottom: layer.bottom, top: layer.top, face, angle: angleOf(face) };
            if (ring) ring.layers.push(entry);
            else found.push({ count: group.length, radii: [lo, hi], layers: [entry] });
        }
    }
    return found;
}

const remainder = (angle: number): number => angle - 2 * Math.PI * Math.round(angle / (2 * Math.PI));

/** Whether a point is in a face: inside its outside loop, outside its holes. */
const inFace = (point: Point, face: SectionFace): boolean => face.every((loop, i) => inside(point, polygon(loop)) === (i === 0));

/**
 * The heights a ring's windows reach: its layers', and those beside them where a bigger cut holds its windows, as the
 * recess round WCP's 4 in wheels' faces does.
 */
function ringReach(ring: Ring, measured: ModelMeasurements): [number, number] {
    const point = faceCentroid(ring.layers[0]!.face);
    const holds = (layer: ModelMeasurements["cuts"][number]) => layer.faces.some((face) => !isAnnulus(face) && inFace(point, face));
    let [bottom, top] = [ring.layers[0]!.bottom, ring.layers.at(-1)!.top];
    for (let below = measured.cuts.find((layer) => layer.top === bottom); below && holds(below); below = measured.cuts.find((layer) => layer.top === bottom)) bottom = below.bottom;
    for (let above = measured.cuts.find((layer) => layer.bottom === top); above && holds(above); above = measured.cuts.find((layer) => layer.bottom === top)) top = above.top;
    return [bottom, top];
}

/** A curve's numbers, to average. */
const curveNumbers = (curve: Curve): number[] =>
    curve.kind === "line" ? [curve.normal, curve.offset] : curve.kind === "rim" ? [curve.radius] : [...curve.center, curve.radius];

/**
 * A ring's window: its middle layer's, drafted, where it's narrowest there (`waistDraft`), or given `molded`, a draft
 * for a ring in one layer; its layers' averaged by their heights where they're alike otherwise, as AndyMark's drafted
 * ones are; else its middle layer's.
 */
function ringWindow(ring: Ring, rim: number, molded?: number): RingWindow {
    const first = ring.layers[0]!.angle;
    const measuredLayers = ring.layers.map((layer) => {
        const angle = first + remainder(layer.angle - first);
        return { ...layer, height: layer.top - layer.bottom, angle, window: measureWindow(layer.face, angle, rim) };
    });
    const layers = measuredLayers.map((layer) => ({ ...layer, window: aligned(layer.window, measuredLayers[0]!.window) }));
    const shape = (window: Window) => window.curves.map(curveKind).join() + window.fillets.map(Math.sign).join();
    const alike = layers.every((layer) => shape(layer.window) === shape(layers[0]!.window));
    const middle = (ring.layers[0]!.bottom + ring.layers.at(-1)!.top) / 2;
    const index = ring.layers.findIndex((layer) => layer.bottom <= middle && middle <= layer.top);
    if (!alike) return { window: layers[index]!.window, angle: layers[index]!.angle };
    const draft = layers.length === 1 ? molded : waistDraft(layers, index, middle);
    if (draft !== undefined) return { window: layers[index]!.window, angle: layers[index]!.angle, draft, waist: middle };
    const total = layers.reduce((sum, layer) => sum + layer.height, 0);
    const mean = (pick: (layer: (typeof layers)[number]) => number) => layers.reduce((sum, layer) => sum + pick(layer) * layer.height, 0) / total;
    const base = layers[0]!.window;
    const curves = base.curves.map((curve, i): Curve => {
        const values = curveNumbers(curve).map((_, j) => mean((layer) => curveNumbers(layer.window.curves[i]!)[j]!));
        if (curve.kind === "line") return { kind: "line", normal: values[0]!, offset: values[1]! };
        if (curve.kind === "rim") return { kind: "rim", radius: values[0]! };
        return { kind: "circle", center: [values[0]!, values[1]!], radius: values[2]!, inside: curve.inside };
    });
    const fillets = base.fillets.map((_, i) => mean((layer) => layer.window.fillets[i]!));
    return { window: { curves, fillets }, angle: mean((layer) => layer.angle) };
}

/** A ring's window, and where its windows are drafted, how far its sides move out a millimeter off its waist. */
interface RingWindow {
    window: Window;
    angle: number;
    draft?: number;
    waist?: number;
}

const curveKind = (curve: Curve): string => curve.kind + ("inside" in curve ? String(curve.inside) : "");

/** A window's curves and fillets, its loop started where they best match `reference`'s. */
function aligned(window: Window, reference: Window): Window {
    const count = window.curves.length;
    if (count !== reference.curves.length) return window;
    const cost = (start: number): number =>
        reference.curves.reduce((sum, curve, i) => {
            const other = window.curves[(i + start) % count]!;
            if (curveKind(other) !== curveKind(curve)) return Infinity;
            const values = curveNumbers(curve);
            return sum + curveNumbers(other).reduce((total, value, j) => total + Math.abs(value - values[j]!), 0);
        }, 0);
    const start = Array.from({ length: count }, (_, i) => i).reduce((best, i) => (cost(i) < cost(best) ? i : best), 0);
    const turn = <T>(values: T[]): T[] => [...values.slice(start), ...values.slice(0, start)];
    return { curves: turn(window.curves), fillets: turn(window.fillets) };
}

/** How far a curve lies out from `reference`, away from the window; none for the rim, which the window runs past. */
function outward(curve: Curve, reference: Curve): number | undefined {
    if (curve.kind === "line" && reference.kind === "line") return reference.offset - curve.offset;
    if (curve.kind === "circle" && reference.kind === "circle") return (curve.radius - reference.radius) * (curve.inside ? 1 : -1);
    return undefined;
}

const median = (values: number[]): number => {
    const sorted = [...values].sort((a, b) => a - b);
    return (sorted[Math.floor((sorted.length - 1) / 2)]! + sorted[Math.ceil((sorted.length - 1) / 2)]!) / 2;
};

// A draft under this, in mm a mm, is a window's sides measured a hair apart
const LEAST_DRAFT = 0.02;

/**
 * The draft of windows narrowest at the middle layer, `waist`, and wider in every layer either side of it, as REV's
 * molded wheels' are: their sides' offset from the middle layer's, fitted against height off the waist. A middle layer
 * whose ends are alike isn't split, so its one section is the window at its narrowest.
 */
function waistDraft(layers: { bottom: number; top: number; height: number; window: Window }[], index: number, waist: number): number | undefined {
    const middle = layers[index]!.window;
    const others = layers.filter((_, i) => i !== index);
    if (!layers.slice(0, index).length || !layers.slice(index + 1).length) return undefined;
    const fitted = others.map((layer) => ({
        height: layer.height,
        off: Math.abs((layer.bottom + layer.top) / 2 - waist),
        offset: median(layer.window.curves.flatMap((curve, i) => outward(curve, middle.curves[i]!) ?? []))
    }));
    if (fitted.some((layer) => !(layer.offset > 0))) return undefined;
    const draft = fitted.reduce((sum, layer) => sum + layer.height * layer.off * layer.offset, 0) / fitted.reduce((sum, layer) => sum + layer.height * layer.off ** 2, 0);
    return draft > LEAST_DRAFT ? draft : undefined;
}

const list = (values: string[]): string => "[" + values.join(", ") + "]";

function curveField(curve: Curve): string {
    if (curve.kind === "rim") return fsFields({ rim: number(round(curve.radius)) });
    if (curve.kind === "circle") return fsFields({ circle: list([...curve.center, curve.radius].map((value) => number(round(value)))), inside: String(curve.inside) });
    const n: Point = [Math.cos(curve.normal), Math.sin(curve.normal)];
    // A point on it, and its direction, the window on its left
    return fsFields({ line: list([n[0] * curve.offset, n[1] * curve.offset, n[1], -n[0]].map((value) => number(pyRound6(value)))) });
}

const pyRound6 = (value: number): number => Math.round(value * 1e6) / 1e6 || 0;

/** A ring of windows, as `cutFlexWindows` (flexWheel.fs) takes it. */
function ringField(ring: Ring, rim: number, measured: ModelMeasurements, molded?: number): string {
    const { window, angle, draft, waist } = ringWindow(ring, rim, molded);
    const [bottom, top] = ringReach(ring, measured);
    const [x, y] = faceCentroid(ring.layers[0]!.face);
    return fsFields({
        count: String(ring.count),
        angle: `${number(round((angle * 180) / Math.PI))} * degree`,
        bottom: mm(bottom),
        top: mm(top),
        ...(draft === undefined ? {} : { draft: number(Math.round(draft * 1e4) / 1e4), waist: mm(round(waist!)) }),
        curves: list(window.curves.map(curveField)),
        fillets: list(window.fillets.map((fillet) => number(round(fillet)))),
        center: list([number(round(Math.hypot(x, y))), "0"])
    });
}

// Grooves round the axis in a face

/** Annuli cut into the faces: a face between two circles round the origin, clear of the bore and the rim. */
function grooves(measured: ModelMeasurements, rim: number): string[] {
    const bore = innerRadius(measured);
    const found: { inner: number; outer: number; bottom: number; top: number; height: number }[] = [];
    for (const layer of measured.cuts) {
        for (const face of layer.faces) {
            if (!isAnnulus(face) || faceArea(face) < 5) continue;
            const [outer, inner] = face.map((loop) => (loop[0] as { circle: [number, number, number] }).circle[2]) as [number, number];
            if (inner < bore + 1 || outer > rim - 1) continue;
            const groove = found.find((g) => g.top === layer.bottom && Math.abs(g.outer - outer) < 1);
            const height = layer.top - layer.bottom;
            if (groove) {
                // Averaged by height: AndyMark's are drafted
                groove.inner = (groove.inner * groove.height + inner * height) / (groove.height + height);
                groove.outer = (groove.outer * groove.height + outer * height) / (groove.height + height);
                groove.height += height;
                groove.top = layer.top;
            } else found.push({ inner, outer, bottom: layer.bottom, top: layer.top, height });
        }
    }
    return [...found, ...recesses(measured)].map(bandField);
}

/**
 * Recesses round a ring's windows, in the layers its windows reach past its own (`ringReach`): an annulus out from its
 * windows, as big as what those layers cut besides them. WCP-1302's holds lettering, so only its area is kept.
 */
function recesses(measured: ModelMeasurements): { inner: number; outer: number; bottom: number; top: number }[] {
    return rings(measured).flatMap((ring) => {
        const [bottom, top] = ringReach(ring, measured);
        const window = ring.layers[0]!.face;
        const area = faceArea(window);
        const outer = faceRadii(window)[1];
        const centroid = faceCentroid(window);
        const windows = Array.from({ length: ring.count }, (_, k) => turned(centroid, (2 * Math.PI * k) / ring.count));
        return measured.cuts
            .filter((layer) => (layer.top <= ring.layers[0]!.bottom && layer.bottom >= bottom) || (layer.bottom >= ring.layers.at(-1)!.top && layer.top <= top))
            .flatMap((layer) => {
                const extra = layer.faces.reduce((sum, face) => {
                    const held = windows.filter((point) => inFace(point, face)).length;
                    return held && !isAnnulus(face) ? sum + faceArea(face) - held * area : sum;
                }, 0);
                return extra > 5 ? [{ inner: outer, outer: Math.sqrt(outer ** 2 + extra / Math.PI), bottom: layer.bottom, top: layer.top }] : [];
            });
    });
}

// The profile

// How far the profile strays from the outline, in mm: OpenCascade's cuts of a body revolved from AndyMark's edge rounds,
// in segments a few hundredths long, leave windows uncut
const PROFILE_TOLERANCE = 0.05;

/** The points of a chain to keep, `tolerance` from it at most (Douglas–Peucker). */
function simplify(chain: Point[], tolerance: number): Point[] {
    const [first, last] = [chain[0]!, chain.at(-1)!];
    const along = sub(last, first);
    let [farthest, index] = [0, 0];
    for (let i = 1; i < chain.length - 1; i++) {
        const off = Math.abs(cross(sub(chain[i]!, first), along)) / length(along);
        if (off > farthest) [farthest, index] = [off, i];
    }
    if (farthest <= tolerance) return [first, last];
    return [...simplify(chain.slice(0, index + 1), tolerance).slice(0, -1), ...simplify(chain.slice(index), tolerance)];
}

/** The outline's points, (radius, height). */
function outlineLoop(outline: SectionFace[]): Point[] {
    if (outline.length !== 1 || outline[0]!.length !== 1) throw new Error("A flex wheel's outline is one loop");
    return outline[0]![0]!.map((entity) => {
        if (!("line" in entity)) throw new Error("A flex wheel's outline is lines");
        return [entity.line[0], entity.line[1]] as Point;
    });
}

/**
 * The outline's points between heights `bottom` and `top`, simplified, those near a face on it: OpenCascade's cuts
 * through a face sloped a few hundredths leave windows uncut.
 */
function profile(outline: SectionFace[], [bottom, top]: [number, number] = [-Infinity, Infinity]): Point[] {
    const points = outlineLoop(outline)
        .map(([x, z]): Point => [x, Math.min(Math.max(z, bottom), top)])
        .filter((point, i, all) => length(sub(point, all.at(i - 1)!)) > 1e-9);
    // Split at the rim's widest point and the bore's: both stay
    const outer = points.findIndex(([x]) => x === Math.max(...points.map(([r]) => r)));
    const inner = points.findIndex(([x]) => x === Math.min(...points.map(([r]) => r)));
    const [a, b] = [Math.min(outer, inner), Math.max(outer, inner)];
    const loop = [...points, points[0]!];
    const half = Math.max(...points.map(([, z]) => Math.abs(z)));
    const flat = ([x, z]: Point): Point => [x, Math.abs(Math.abs(z) - half) < PROFILE_TOLERANCE ? Math.sign(z) * half : z];
    return [...simplify(loop.slice(a, b + 1), PROFILE_TOLERANCE).slice(0, -1), ...simplify([...loop.slice(b), ...loop.slice(1, a + 1)], PROFILE_TOLERANCE).slice(0, -1)].map(flat);
}

// A face's layer thinner than this, in mm, holds lettering raised off the face, as REV's wheels' do
const LETTERING = 0.3;

type Band = { inner: number; outer: number; bottom: number; top: number };

/** The layers of lettering raised off the faces. */
function letteringLayers(measured: ModelMeasurements): ModelMeasurements["cuts"] {
    const ends = [measured.cuts[0]!, measured.cuts.at(-1)!];
    return ends.filter((layer, i) => layer.top - layer.bottom < LETTERING && (i === 0 || layer !== ends[0]));
}

/** The heights between the layers of lettering. */
function bodyReach(measured: ModelMeasurements): [number, number] {
    const lettering = letteringLayers(measured);
    const [first, last] = [measured.cuts[0]!, measured.cuts.at(-1)!];
    return [lettering.includes(first) ? first.top : first.bottom, lettering.includes(last) ? last.bottom : last.top];
}

/** The radii where the outline crosses height `z`, in pairs: each band of material's inside and outside. */
function bands(outline: SectionFace[], z: number): [number, number][] {
    const loop = outlineLoop(outline);
    const crossings = loop
        .flatMap(([x0, z0], i) => {
            const [x1, z1] = loop[(i + 1) % loop.length]!;
            return (z0 - z) * (z1 - z) < 0 ? [x0 + ((x1 - x0) * (z - z0)) / (z1 - z0)] : [];
        })
        .sort((a, b) => a - b);
    return Array.from({ length: crossings.length / 2 }, (_, i): [number, number] => [crossings[2 * i]!, crossings[2 * i + 1]!]);
}

/**
 * The lettering raised off each face, as an annulus of its area out from its innermost point, as thick as its layer:
 * the outline's material there, less what's cut, with what's added.
 */
function lettering(measured: ModelMeasurements): Band[] {
    return letteringLayers(measured).flatMap((layer) => {
        const held = bands(measured.outline, (layer.bottom + layer.top) / 2);
        const added = layer.added ?? [];
        const area =
            held.reduce((sum, [inner, outer]) => sum + Math.PI * (outer ** 2 - inner ** 2), 0) -
            layer.faces.reduce((sum, face) => sum + faceArea(face), 0) +
            added.reduce((sum, face) => sum + faceArea(face), 0);
        if (area < 1) return [];
        const inner = Math.min(...held.map(([radius]) => radius), ...added.map((face) => faceRadii(face)[0]));
        return [{ inner, outer: Math.sqrt(inner ** 2 + area / Math.PI), bottom: layer.bottom, top: layer.top }];
    });
}

const bandField = (band: Band): string => fsFields({ inner: mm(round(band.inner)), outer: mm(round(band.outer)), bottom: mm(band.bottom), top: mm(band.top) });

/** The rim's radius: the outline's farthest point. */
const rimRadius = (measured: ModelMeasurements): number => Math.max(...profile(measured.outline).map(([x]) => x));

/**
 * The draft of windows the model's layers can't show, each in one layer narrowest at its middle: REV's 2 in ION
 * compliant wheels, molded as its 3 and 4 in ones are, whose windows measure 0.088 mm a mm.
 */
const MOLDED_DRAFTS: Record<string, number> = {
    "rev/REV-21-2029": 0.088,
    "rev/REV-21-2030": 0.088,
    "rev/REV-21-2031": 0.088,
    "rev/REV-21-6555": 0.088
};

export const FLEX: WheelKind = {
    id: "flex",
    models: [
        "wcp/WCP-1287",
        "wcp/WCP-1288",
        "wcp/WCP-1289",
        "wcp/WCP-1290",
        "wcp/WCP-1291",
        "wcp/WCP-1292",
        "wcp/WCP-1293",
        "wcp/WCP-1294",
        "wcp/WCP-1295",
        "wcp/WCP-1296",
        "wcp/WCP-1297",
        "wcp/WCP-1298",
        "wcp/WCP-1299",
        "wcp/WCP-1300",
        "wcp/WCP-1301",
        "wcp/WCP-1302",
        "wcp/WCP-1303",
        "wcp/WCP-1304",
        "wcp/WCP-1073",
        "wcp/WCP-1074",
        "wcp/WCP-1075",
        "wcp/WCP-1281",
        "wcp/WCP-1282",
        "wcp/WCP-1283",
        "wcp/WCP-1284",
        "wcp/WCP-1285",
        "wcp/WCP-1286",
        "wcp/WCP-1358",
        "wcp/WCP-1359",
        "wcp/WCP-1360",
        "wcp/WCP-1361",
        "wcp/WCP-1362",
        "wcp/WCP-1363",
        "am/am-3949",
        "am/am-3945",
        "am/am-3480",
        "am/am-3571",
        "am/am-3950",
        "am/am-3946",
        "am/am-3562",
        "am/am-4537",
        "am/am-3572",
        "am/am-3563",
        "ttb/squish-2in",
        "ttb/squish-3in",
        "ttb/squish-4in",
        "doc/swyft-1.5in",
        "doc/swyft-3.5in",
        "doc/swyft-4.5in",
        "rev/REV-21-2029",
        "rev/REV-21-2030",
        "rev/REV-21-2031",
        "rev/REV-21-6555",
        "rev/Compliant-Wheel-3in-MAXSpline",
        "rev/Compliant-Wheel-4in-MAXSpline",
        "doc/swyft-2.5in",
        "am/am-3462"
    ],
    fields(model, wheel) {
        const rim = rimRadius(model);
        // Lettering's layers hold no windows or grooves
        const measured = { ...model, cuts: model.cuts.filter((layer) => !letteringLayers(model).includes(layer)) };
        return {
            diameter: mm(model.diameter),
            width: mm(model.width),
            profile: list(profile(model.outline, bodyReach(model)).map((point) => list(point.map((value) => number(round(value)))))),
            windows: list(rings(measured).map((ring) => ringField(ring, rim, measured, MOLDED_DRAFTS[wheel.model]))),
            grooves: list(grooves(measured, rim)),
            lettering: list(lettering(model).map(bandField)),
            bore: wheel.bore === "NUB_8MM" ? nubBoreField(measured) : boreField(measured, wheel)
        };
    },
    tolerance: 0.02
};
