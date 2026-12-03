/**
 * AndyMark's molded wheels, built by `buildMoldedWheel` (moldedWheel.fs): the Plaction wheels and the 6 in SmoothGrip.
 *
 * Their profile is measured off the model's outline, and every pocket, window and hole off its cut layers: each layer's
 * cuts are grouped into patterns, followed from layer to layer while they keep their shape, and cut between the heights
 * they span, either side of the middle plane. Each is shaped as at the middle of its heights, its width fitted to their
 * mean area, which takes in its drafted walls.
 */

import type { CutLayer, SectionFace } from "../../../fs/src/cli/reduce-model.ts";
import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { mm, number, string } from "../../../fs/src/cli/tables.ts";
import type { SectionEntity } from "../../core/lib/sections.ts";
import type { ModelMeasurements } from "../wheelTables.ts";
import { boreField, innerRadius, outlinePoints, round } from "./common.ts";
import type { WheelKind } from "./kind.ts";

type Point = [number, number];

// Measured lengths this close are the same
const SAME = 0.02;
// A pattern changes shape where its section moves this far between one layer and the next, in mm
const STEP = 0.75;
// A pattern removing less than this fraction of the model's volume isn't cut
const SMALLEST = 0.001;

const hypot = ([x, y]: Point): number => Math.hypot(x, y);
const angleOf = ([x, y]: Point): number => Math.atan2(y, x);
const toDegrees = (radians: number): number => (radians * 180) / Math.PI;

/** The points an entity runs through, in order: an arc's start, middle and end, a spline's points. */
function entityPoints(entity: SectionEntity): Point[] {
    if ("line" in entity) return [[entity.line[0], entity.line[1]], [entity.line[2], entity.line[3]]];
    if ("arc" in entity) return [[entity.arc[0], entity.arc[1]], [entity.arc[2], entity.arc[3]], [entity.arc[4], entity.arc[5]]];
    if ("spline" in entity) return entity.spline;
    return [];
}

/** The circle through three points: its center and radius. */
function circleThrough([ax, ay]: Point, [bx, by]: Point, [cx, cy]: Point): { center: Point; radius: number } {
    const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    const a2 = ax * ax + ay * ay;
    const b2 = bx * bx + by * by;
    const c2 = cx * cx + cy * cy;
    const center: Point = [(a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d, (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d];
    return { center, radius: Math.hypot(ax - center[0], ay - center[1]) };
}

/** An entity's points, closely enough to measure its loop's area by: arcs sampled along their circles. */
function densePoints(entity: SectionEntity): Point[] {
    if ("circle" in entity) {
        const [x, y, r] = entity.circle;
        return Array.from({ length: 128 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 64), y + r * Math.sin((i * Math.PI) / 64)] as Point);
    }
    if (!("arc" in entity)) return entityPoints(entity);
    const [start, mid, end] = entityPoints(entity) as [Point, Point, Point];
    const { center } = circleThrough(start, mid, end);
    const turn = (p: Point): number => Math.atan2(p[1] - center[1], p[0] - center[0]);
    const a0 = turn(start);
    const wrap = (a: number): number => ((a - a0) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    // The arc runs through its middle: the way from start that meets it before the end
    const sweep = wrap(turn(mid)) < wrap(turn(end)) ? wrap(turn(end)) : wrap(turn(end)) - 2 * Math.PI;
    const r = Math.hypot(start[0] - center[0], start[1] - center[1]);
    return Array.from({ length: 33 }, (_, i) => [center[0] + r * Math.cos(a0 + (sweep * i) / 32), center[1] + r * Math.sin(a0 + (sweep * i) / 32)] as Point);
}

function loopArea(loop: SectionEntity[]): number {
    const points = loop.flatMap(densePoints);
    let twice = 0;
    points.forEach(([x, y], i) => {
        const [nx, ny] = points[(i + 1) % points.length]!;
        twice += x * ny - nx * y;
    });
    return Math.abs(twice) / 2;
}

const faceArea = (face: SectionFace): number => loopArea(face[0]!) - face.slice(1).reduce((sum, hole) => sum + loopArea(hole), 0);

/** A pocket's section, as `moldedSection` (moldedWheel.fs) draws it, centered on X; lengths in mm. */
type Shape =
    | { shape: "window"; inner: number; outer: number; spoke: number; innerFillet: number; outerFillet: number }
    | { shape: "slot"; inner: number; outer: number; slotWidth: number; innerFillet: number; outerFillet: number }
    | { shape: "round"; radius: number; diameter: number }
    | { shape: "hex"; radius: number; across: number; turn: number };

interface Instance {
    shape: Shape;
    angle: number;
    area: number;
}

/** A line's distance from the origin: from the centerline of the spoke or slot it's parallel to. */
function lineOffset(entity: { line: [number, number, number, number] }): number {
    const [x1, y1, x2, y2] = entity.line;
    return Math.abs(x1 * y2 - x2 * y1) / Math.hypot(x2 - x1, y2 - y1);
}

/** What one face of a layer's cuts is, centered on X, or none for a face no pattern is cut as. */
function measureFace(face: SectionFace, count: number): Shape | undefined {
    if (face.length > 1) return undefined;
    const loop = face[0]!;
    const points = loop.flatMap(entityPoints);
    if (loop.length === 1 && "circle" in loop[0]!) {
        const [x, y, r] = loop[0].circle;
        return { shape: "round", radius: Math.hypot(x, y), diameter: 2 * r };
    }
    const center: Point = [points.reduce((sum, p) => sum + p[0], 0) / points.length, points.reduce((sum, p) => sum + p[1], 0) / points.length];
    const lines = loop.filter((entity): entity is { line: [number, number, number, number] } => "line" in entity);
    // A hex, though one of its sides may be read as a line and a spline
    if (lines.length >= 5 && loop.length - lines.length <= 1 && loop.length <= 7 && loop.every((entity) => "line" in entity || "spline" in entity)) {
        // Its center is its bounding box's: a spline's points would pull their centroid aside
        const xs = points.map(([x]) => x);
        const ys = points.map(([, y]) => y);
        const middle: Point = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
        const corner = points.reduce((far, p) => (Math.hypot(p[0] - middle[0], p[1] - middle[1]) > Math.hypot(far[0] - middle[0], far[1] - middle[1]) ? p : far));
        const across = 2 * Math.min(...lines.map(({ line: [x1, y1, x2, y2] }) => Math.abs((x2 - x1) * (y1 - middle[1]) - (x1 - middle[0]) * (y2 - y1)) / Math.hypot(x2 - x1, y2 - y1)));
        const turn = toDegrees(angleOf([corner[0] - middle[0], corner[1] - middle[1]]) - angleOf(middle));
        return { shape: "hex", radius: hypot(middle), across, turn: ((turn % 60) + 60) % 60 };
    }
    if (lines.length !== 2) return undefined;
    const radii = points.map(hypot);
    const inner = Math.min(...radii);
    const outer = Math.max(...radii);
    const offset = (lineOffset(lines[0]!) + lineOffset(lines[1]!)) / 2;
    // Its sides are parallel to its own centerline (a slot), or to the spokes either side (a window)
    const along = (entity: { line: [number, number, number, number] }): number => {
        const [x1, y1, x2, y2] = entity.line;
        const relative = Math.abs(toDegrees(Math.atan2(y2 - y1, x2 - x1) - angleOf(center))) % 180;
        return Math.min(relative, 180 - relative);
    };
    const fillets = { inner: [] as number[], outer: [] as number[] };
    for (const entity of loop) {
        if ("line" in entity) continue;
        const through = entityPoints(entity);
        const { center: at, radius } = circleThrough(through[0]!, through[Math.floor(through.length / 2)]!, through.at(-1)!);
        // Arcs about the axis are the pocket's ends, not its fillets
        if (hypot(at) < 1) continue;
        const mean = through.reduce((sum, p) => sum + hypot(p), 0) / through.length;
        fillets[mean < (inner + outer) / 2 ? "inner" : "outer"].push(radius);
    }
    const average = (values: number[]): number => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0);
    const ends = { inner, outer, innerFillet: average(fillets.inner), outerFillet: average(fillets.outer) };
    if (lines.every((line) => along(line) < 3)) return { shape: "slot", slotWidth: 2 * offset, ...ends };
    if (lines.every((line) => Math.abs(along(line) - 180 / count) < 3)) return { shape: "window", spoke: 2 * offset, ...ends };
    return undefined;
}

/** Each face's angle about the axis: its points' centroid's. */
function faceAngle(face: SectionFace): number {
    const points = face[0]!.flatMap((entity) => ("circle" in entity ? [[entity.circle[0], entity.circle[1]] as Point] : entityPoints(entity)));
    return angleOf([points.reduce((sum, p) => sum + p[0], 0), points.reduce((sum, p) => sum + p[1], 0)]);
}

/** A shape's lengths, to tell its patterns apart and follow one from layer to layer. */
function signature(shape: Shape): number[] {
    switch (shape.shape) {
        case "window":
            return [shape.inner, shape.outer, shape.spoke];
        case "slot":
            return [shape.inner, shape.outer, shape.slotWidth];
        case "round":
            return [shape.radius, shape.diameter];
        case "hex":
            return [shape.radius, shape.across];
    }
}

const near = (a: Shape, b: Shape, within: number): boolean =>
    a.shape === b.shape && signature(a).every((value, i) => Math.abs(value - signature(b)[i]!) <= within);

interface Pattern {
    shape: Shape;
    count: number;
    /** Its first copy's angle, in degrees, from X. */
    angle: number;
    /** One copy's section's area, in mm². */
    area: number;
}

/** A layer's cuts, as patterns of copies evenly round the axis. */
function layerPatterns(layer: CutLayer): Pattern[] {
    // Each face is measured as if it were one of as many as share its size, which is what a window's spokes depend on
    const sized = layer.faces.map((face) => ({ face, area: faceArea(face) }));
    const instances: Instance[] = [];
    for (const { face, area } of sized) {
        const count = sized.filter((other) => Math.abs(other.area - area) < 0.02 * area).length;
        const angle = faceAngle(face);
        const turned = face.map((loop) => loop.map((entity) => turnEntity(entity, -angle)));
        const shape = measureFace(turned, count);
        if (shape) instances.push({ shape, angle, area });
    }
    const patterns: { shape: Shape; members: Instance[] }[] = [];
    for (const instance of instances) {
        const pattern = patterns.find((p) => near(p.shape, instance.shape, 0.1));
        if (pattern) pattern.members.push(instance);
        else patterns.push({ shape: instance.shape, members: [instance] });
    }
    return patterns.map(({ shape, members }) => {
        const count = members.length;
        const spacing = (2 * Math.PI) / count;
        // The copies' offset from an even spacing, averaged round the circle
        const offsets = members.map((member) => ((member.angle % spacing) + spacing) % spacing);
        const mean = angleOf([offsets.reduce((s, a) => s + Math.cos((a * 2 * Math.PI) / spacing), 0), offsets.reduce((s, a) => s + Math.sin((a * 2 * Math.PI) / spacing), 0)]);
        const angle = (((mean * spacing) / (2 * Math.PI)) % spacing + spacing) % spacing;
        return { shape, count, angle: toDegrees(angle), area: members.reduce((sum, m) => sum + m.area, 0) / count };
    });
}

function turnEntity(entity: SectionEntity, angle: number): SectionEntity {
    const turn = ([x, y]: Point): Point => [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)];
    if ("line" in entity) return { line: [...turn([entity.line[0], entity.line[1]]), ...turn([entity.line[2], entity.line[3]])] };
    if ("arc" in entity) return { arc: [...turn([entity.arc[0], entity.arc[1]]), ...turn([entity.arc[2], entity.arc[3]]), ...turn([entity.arc[4], entity.arc[5]])] };
    if ("circle" in entity) return { circle: [...turn([entity.circle[0], entity.circle[1]]), entity.circle[2]] };
    return { spline: entity.spline.map(turn) };
}

interface Cut extends Pattern {
    bottom: number;
    top: number;
}

/**
 * Every pattern cut from the model, each between the heights it spans: followed up the layers while its shape and count
 * hold, and split at the middle plane, so that each half is measured at its own middle, as its drafts are.
 */
function measureCuts(measured: ModelMeasurements, faces: number[]): Cut[] {
    // The outline strays from the layers by microns: a cut ending at a face ends on it, leaving no skin over it
    const snap = (z: number): number => {
        const face = faces.find((height) => Math.abs(Math.abs(z) - height) < SAME);
        return face === undefined ? z : Math.sign(z) * face;
    };
    interface Run {
        layers: { layer: CutLayer; pattern: Pattern }[];
    }
    const open: Run[] = [];
    const runs: Run[] = [];
    for (const layer of [...measured.cuts].sort((a, b) => a.bottom - b.bottom)) {
        const next: Run[] = [];
        for (const pattern of layerPatterns(layer)) {
            const run = open.find(
                (r) => !next.includes(r) && r.layers.at(-1)!.pattern.count === pattern.count && near(r.layers.at(-1)!.pattern.shape, pattern.shape, STEP)
            );
            if (run && Math.abs(run.layers.at(-1)!.layer.top - layer.bottom) < SAME) {
                run.layers.push({ layer, pattern });
                next.push(run);
            } else {
                const started = { layers: [{ layer, pattern }] };
                runs.push(started);
                next.push(started);
            }
        }
        open.splice(0, open.length, ...next);
    }
    const cuts: Cut[] = [];
    for (const run of runs) {
        const halves = [run.layers.filter(({ layer }) => layer.bottom < -SAME), run.layers.filter(({ layer }) => layer.top > SAME)];
        for (const [i, half] of halves.entries()) {
            if (!half.length) continue;
            const bottom = i === 0 ? half[0]!.layer.bottom : Math.max(half[0]!.layer.bottom, 0);
            const top = i === 0 ? Math.min(half.at(-1)!.layer.top, 0) : half.at(-1)!.layer.top;
            const middle = (bottom + top) / 2;
            const { pattern } = half.find(({ layer }) => layer.bottom <= middle && middle <= layer.top)!;
            const thickness = ({ layer }: (typeof half)[number]): number => Math.min(layer.top, top) - Math.max(layer.bottom, bottom);
            const area = half.reduce((sum, entry) => sum + entry.pattern.area * thickness(entry), 0) / (top - bottom);
            if (area * pattern.count * (top - bottom) < SMALLEST * measured.volume) continue;
            cuts.push({ ...pattern, shape: fitArea(pattern.shape, pattern.count, area), area, bottom: snap(bottom), top: snap(top) });
        }
    }
    return cuts;
}

/** A section's outline, in order round it, as `moldedSection` (moldedWheel.fs) draws it. */
function sectionLoop(shape: Shape, count: number): SectionEntity[] {
    if (shape.shape === "round") return [{ circle: [shape.radius, 0, shape.diameter / 2] }];
    if (shape.shape === "hex") {
        const corner = (k: number): Point => {
            const angle = ((shape.turn + 60 * k) * Math.PI) / 180;
            return [shape.radius + (shape.across / Math.sqrt(3)) * Math.cos(angle), (shape.across / Math.sqrt(3)) * Math.sin(angle)];
        };
        return Array.from({ length: 6 }, (_, k) => ({ line: [...corner(k), ...corner(k + 1)] }));
    }
    // Its corners below X, each where its fillet meets its side, its middle, and where it meets its circle: a window's
    // in the frame of the spoke below it, a slot's in its own
    const window = shape.shape === "window";
    const side = (window ? shape.spoke : shape.slotWidth) / 2;
    const half = Math.PI / count;
    const corner = (radius: number, fillet: number, outside: boolean): { side: Point; mid: Point; circle: Point } => {
        const centerRadius = outside ? radius - fillet : radius + fillet;
        const cy = window ? side + fillet : fillet - side;
        const center: Point = [Math.sqrt(centerRadius ** 2 - cy ** 2), cy];
        const onSide: Point = [center[0], window ? side : -side];
        const onCircle: Point = [(center[0] * radius) / centerRadius, (center[1] * radius) / centerRadius];
        const chord: Point = [(onSide[0] + onCircle[0]) / 2 - center[0], (onSide[1] + onCircle[1]) / 2 - center[1]];
        const length = hypot(chord);
        const mid: Point = fillet === 0 || length === 0 ? onSide : [center[0] + (chord[0] * fillet) / length, center[1] + (chord[1] * fillet) / length];
        return { side: onSide, mid, circle: onCircle };
    };
    const turn = ([x, y]: Point, angle: number): Point => [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)];
    const lower = (point: Point): Point => (window ? turn(point, -half) : point);
    const upper = ([x, y]: Point): Point => (window ? turn([x, -y], half) : [x, -y]);
    const hub = corner(shape.inner, shape.innerFillet, false);
    const rim = corner(shape.outer, shape.outerFillet, true);
    const arc = (a: Point, b: Point, c: Point): SectionEntity[] => (hypot([a[0] - c[0], a[1] - c[1]]) < 1e-9 ? [] : [{ arc: [...a, ...b, ...c] }]);
    return [
        ...arc(lower(hub.circle), [shape.inner, 0], upper(hub.circle)),
        ...arc(upper(hub.circle), upper(hub.mid), upper(hub.side)),
        { line: [...upper(hub.side), ...upper(rim.side)] },
        ...arc(upper(rim.side), upper(rim.mid), upper(rim.circle)),
        ...arc(upper(rim.circle), [shape.outer, 0], lower(rim.circle)),
        ...arc(lower(rim.circle), lower(rim.mid), lower(rim.side)),
        { line: [...lower(rim.side), ...lower(hub.side)] },
        ...arc(lower(hub.side), lower(hub.mid), lower(hub.circle))
    ];
}

/**
 * The shape with its width fitted, so that its section's area is `area`: a window's spokes, a slot's or hole's width, a
 * hex's size across. That makes up for what the shape leaves out, and for the draft across the heights it's cut between.
 */
function fitArea(shape: Shape, count: number, area: number): Shape {
    const sized = (width: number): Shape => {
        switch (shape.shape) {
            case "window":
                return { ...shape, spoke: width };
            case "slot":
                return { ...shape, slotWidth: width };
            case "round":
                return { ...shape, diameter: width };
            case "hex":
                return { ...shape, across: width };
        }
    };
    // Every width but a window's spokes grows the section
    const growing = shape.shape !== "window";
    let [lo, hi] = [0, 2 * signature(shape).at(-1)!];
    for (let i = 0; i < 50; i++) {
        const width = (lo + hi) / 2;
        const sectionArea = loopArea(sectionLoop(sized(width), count));
        if (Number.isNaN(sectionArea) || sectionArea > area === growing) hi = width;
        else lo = width;
    }
    return sized((lo + hi) / 2);
}

function shapeFields(shape: Shape): Record<string, string> {
    switch (shape.shape) {
        case "window":
            return { inner: mm(round(shape.inner)), outer: mm(round(shape.outer)), spoke: mm(round(shape.spoke)), innerFillet: mm(round(shape.innerFillet)), outerFillet: mm(round(shape.outerFillet)) };
        case "slot":
            return { inner: mm(round(shape.inner)), outer: mm(round(shape.outer)), slotWidth: mm(round(shape.slotWidth)), innerFillet: mm(round(shape.innerFillet)), outerFillet: mm(round(shape.outerFillet)) };
        case "round":
            return { radius: mm(round(shape.radius)), diameter: mm(round(shape.diameter)) };
        case "hex":
            return { radius: mm(round(shape.radius)), across: mm(round(shape.across)), turn: `${number(round(shape.turn))} * degree` };
    }
}

function cutFields(cut: Cut): string {
    return fsFields({
        shape: string(cut.shape.shape),
        count: number(cut.count),
        angle: `${number(round(cut.angle))} * degree`,
        bottom: mm(round(cut.bottom)),
        top: mm(round(cut.top)),
        ...shapeFields(cut.shape)
    });
}

/**
 * The profile's dimensions, off its outline's upper half: a bearing seat each side of the bore, a hub, its faces out to
 * the rim, and the rim, chamfered or grooved for its tread.
 */
function profileFields(measured: ModelMeasurements): { fields: Record<string, string>; faces: number[] } {
    const points = outlinePoints(measured.outline).filter(([, z]) => z >= -SAME);
    const at = (z: number): Point[] => points.filter(([, h]) => Math.abs(h - z) < SAME);
    const outer = measured.diameter / 2;
    const half = measured.width / 2;
    const bore = innerRadius(measured);
    const bearing = Math.min(...at(half).map(([r]) => r));
    const seat = Math.max(...points.filter(([r]) => Math.abs(r - bore) < SAME).map(([, z]) => z));
    const hubTop = Math.max(...at(half).map(([r]) => r));
    // Past the hub: its faces, out to the rim
    const beyond = points.filter(([r, z]) => r > hubTop + SAME && z < half - SAME);
    const faceHalf = Math.max(...beyond.map(([, z]) => z));
    const faceStart = Math.min(...at(faceHalf).filter(([r]) => r > hubTop).map(([r]) => r));
    const faceDiameter = Math.min(2 * Math.max(...at(faceHalf).map(([r]) => r)), measured.diameter);
    const outerZ = Math.max(...points.filter(([r]) => Math.abs(r - outer) < SAME).map(([, z]) => z));
    const rimCorner = beyond.filter(([, z]) => z > outerZ + SAME).sort((a, b) => b[0] - a[0])[0];
    const rimHalf = rimCorner ? rimCorner[1] : Math.max(outerZ, faceHalf);
    const chamfer = rimCorner ? outer - rimCorner[0] : 0;
    const rimInner = Math.min(...at(rimHalf).filter(([r]) => r >= faceDiameter / 2 - SAME).map(([r]) => r), outer);
    const hub = hubDiameter(measured, half, faceHalf, (hubTop + faceStart) / 2);
    const fields: Record<string, string> = {
        diameter: mm(measured.diameter),
        bearingDiameter: mm(round(2 * bearing)),
        bearingDepth: mm(round(half - seat)),
        hubDiameter: mm(round(hub)),
        faceWidth: mm(round(2 * faceHalf)),
        faceDiameter: mm(round(faceDiameter)),
        rimWidth: mm(round(2 * rimHalf)),
        rimInnerDiameter: mm(round(2 * rimInner)),
        chamfer: mm(round(chamfer))
    };
    const groove = points.filter(([r, z]) => r < outer - SAME && r > outer - 10 && z < rimHalf - chamfer - SAME);
    if (groove.length) {
        const grooveHalf = Math.max(...groove.map(([, z]) => z));
        const undercut = undercutOf(measured, grooveHalf);
        fields.groove = fsFields({
            width: mm(round(2 * grooveHalf)),
            edgeDiameter: mm(round(2 * Math.min(...groove.filter(([, z]) => Math.abs(z - grooveHalf) < SAME).map(([r]) => r)))),
            floorDiameter: mm(round(2 * Math.min(...groove.filter(([, z]) => Math.abs(z) < SAME).map(([r]) => r)))),
            undercutDiameter: mm(round(2 * undercut.radius)),
            undercutDepth: mm(round(undercut.depth))
        });
    }
    return { fields, faces: [half, faceHalf, rimHalf] };
}

/**
 * The hub's diameter: where its outline's drafted side is halfway, or, where the hub is scalloped between its screws
 * (the SmoothGrip's), the round hub of the same area.
 */
function hubDiameter(measured: ModelMeasurements, half: number, faceHalf: number, drafted: number): number {
    const layer = measured.cuts.find((l) => l.bottom >= faceHalf - SAME && l.top <= half + SAME);
    const ring = layer?.faces.find((face) => face.length > 1 && face[0]!.length === 1 && "circle" in face[0]![0]! && Math.abs(face[0]![0].circle[2] - drafted) < 1);
    if (!ring) return 2 * drafted;
    return 2 * Math.sqrt(loopArea(ring[1]!) / Math.PI);
}

/** The ring cut under each of the rim's lips, that holds its tread: its outer radius, and how far it reaches up the lip. */
function undercutOf(measured: ModelMeasurements, grooveHalf: number): { radius: number; depth: number } {
    const rings = measured.cuts.filter((layer) => layer.bottom >= grooveHalf - SAME && layer.faces.some((face) => face.length > 1));
    if (!rings.length) return { radius: 0, depth: 0 };
    const radius = Math.max(...rings.flatMap((layer) => layer.faces.filter((face) => face.length > 1).map((face) => ("circle" in face[0]![0]! ? face[0]![0].circle[2] : 0))));
    return { radius, depth: Math.max(...rings.map((layer) => layer.top)) - grooveHalf };
}

export const MOLDED: WheelKind = {
    id: "molded",
    models: ["doc/am-0144a", "doc/am-0198", "doc/am-0199", "doc/am-0512"],
    fields(measured, wheel) {
        const profile = profileFields(measured);
        return {
            ...profile.fields,
            bore: boreField(measured, wheel),
            cuts: "[" + measureCuts(measured, profile.faces).map(cutFields).join(", ") + "]"
        };
    },
    tolerance: 0.01
};
