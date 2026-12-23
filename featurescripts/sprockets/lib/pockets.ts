/**
 * Reading a sprocket's pockets off the loops measured from its STEP file, as the shapes `cutPockets`
 * (sprocketPockets.fs) cuts: holes, slots (two circles' hull), windows between spokes (`windowSection`), and any other
 * loop as an outline. Each shape is kept once, with the angles it's turned to, and the heights it's cut between.
 * Lengths are in inches, angles in degrees.
 */

import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { inch, number, string } from "../../../fs/src/cli/tables.ts";

export type Point = [number, number];
/** A section's entity, in inches: a line `[0, its ends]`, an arc `[1, its start, middle and end]`, a circle `[2, its center, its radius]`, a spline `[3, its points]`. */
export type Entity = number[];

export interface Hole {
    shape: "hole";
    radius: number;
    diameter: number;
}
export interface Slot {
    shape: "slot";
    inner: { radius: number; diameter: number };
    outer: { radius: number; diameter: number; angle: number };
}
/** A window as `windowSection` draws it; `inner` is missing where a boss stands in for its inner edge. */
export interface Window {
    shape: "window";
    inner?: number;
    outer: number;
    spoke: number;
    count: number;
    innerFillet: number;
    outerFillet: number;
    /** The circles of bosses it's clipped round, about the axis: each center and radius. */
    bosses?: { center: Point; radius: number }[];
}
/** A window with parallel sides, `width` apart, between circles about the axis `inner` and `outer` in radius, its corners filleted. */
export interface Band {
    shape: "band";
    inner: number;
    outer: number;
    width: number;
    innerFillet: number;
    outerFillet: number;
}
/** A hexagon, `across` its flats, its center `radius` from the axis, a corner `turn` from pointing out, its corners filleted. */
export interface Hex {
    shape: "hex";
    radius: number;
    across: number;
    turn: number;
    fillet: number;
}
export interface Outline {
    shape: "outline";
    entities: Entity[];
}
/** A slot from the axis out past `reach`, `width` wide: a hub's marking groove. */
export interface Groove {
    shape: "groove";
    width: number;
    reach: number;
}
export type Shape = Hole | Slot | Window | Band | Hex | Groove | Outline;

/** A shape, turned `angle` from X. */
export interface Placed {
    shape: Shape;
    angle: number;
}

const TOLERANCE = 0.002;
const deg = (radians: number): number => (radians * 180) / Math.PI;
const rad = (degrees: number): number => (degrees * Math.PI) / 180;
const wrap = (degrees: number): number => ((((degrees + 180) % 360) + 360) % 360) - 180;
const turn = ([x, y]: Point, degrees: number): Point => [x * Math.cos(rad(degrees)) - y * Math.sin(rad(degrees)), x * Math.sin(rad(degrees)) + y * Math.cos(rad(degrees))];
const length = ([x, y]: Point): number => Math.hypot(x, y);
const round = (value: number, places = 4): number => Math.round(value * 10 ** places) / 10 ** places;

/** The circle through an arc's three points. */
export function arcCircle(entity: Entity): { center: Point; radius: number } {
    const [x1, y1, x2, y2, x3, y3] = entity.slice(1) as [number, number, number, number, number, number];
    const d = 2 * (x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2));
    const ux = ((x1 * x1 + y1 * y1) * (y2 - y3) + (x2 * x2 + y2 * y2) * (y3 - y1) + (x3 * x3 + y3 * y3) * (y1 - y2)) / d;
    const uy = ((x1 * x1 + y1 * y1) * (x3 - x2) + (x2 * x2 + y2 * y2) * (x1 - x3) + (x3 * x3 + y3 * y3) * (x2 - x1)) / d;
    return { center: [ux, uy], radius: Math.hypot(x1 - ux, y1 - uy) };
}

/** The points an entity runs through: a line's ends, an arc's three, sixteen round a circle, a spline's. */
export function entityPoints(entity: Entity): Point[] {
    if (entity[0] === 2) {
        return Array.from({ length: 16 }, (_, i) => [entity[1]! + entity[3]! * Math.cos((i * Math.PI) / 8), entity[2]! + entity[3]! * Math.sin((i * Math.PI) / 8)]);
    }
    const points: Point[] = [];
    for (let i = 1; i < entity.length; i += 2) points.push([entity[i]!, entity[i + 1]!]);
    return points;
}

/** A loop's area, inside its arcs, by the shoelace formula over points along it. */
export function loopArea(loop: Entity[]): number {
    const points = loopPolygon(loop);
    let sum = 0;
    for (let i = 0; i < points.length; i++) {
        const [x1, y1] = points[i]!;
        const [x2, y2] = points[(i + 1) % points.length]!;
        sum += x1 * y2 - x2 * y1;
    }
    return Math.abs(sum) / 2;
}

/** Points along a loop, in order, its arcs in steps: its entities chained end to end. */
export function loopPolygon(loop: Entity[]): Point[] {
    if (loop.length === 1 && loop[0]![0] === 2) {
        const [, cx, cy, r] = loop[0]!;
        return Array.from({ length: 128 }, (_, i) => [cx! + r! * Math.cos((i * Math.PI) / 64), cy! + r! * Math.sin((i * Math.PI) / 64)]);
    }
    const pieces = loop.map((entity) => {
        if (entity[0] !== 1) return entityPoints(entity);
        const { center, radius } = arcCircle(entity);
        const [start, mid, end] = entityPoints(entity) as [Point, Point, Point];
        const angleOf = (p: Point) => Math.atan2(p[1] - center[1], p[0] - center[0]);
        const a0 = angleOf(start);
        let sweep = angleOf(end) - a0;
        let toMid = angleOf(mid) - a0;
        while (toMid < 0) toMid += 2 * Math.PI;
        while (sweep < 0) sweep += 2 * Math.PI;
        if (toMid > sweep) sweep -= 2 * Math.PI;
        const steps = Math.max(2, Math.ceil(Math.abs(sweep) / 0.05));
        return Array.from({ length: steps + 1 }, (_, i): Point => [center[0] + radius * Math.cos(a0 + (sweep * i) / steps), center[1] + radius * Math.sin(a0 + (sweep * i) / steps)]);
    });
    // Chain them: each piece starts where the last ended, reversed if it ends there
    const chained: Point[] = [...pieces[0]!];
    const left = pieces.slice(1);
    while (left.length) {
        const last = chained[chained.length - 1]!;
        let best = 0;
        let reversed = false;
        let distance = Infinity;
        left.forEach((piece, i) => {
            const toStart = length([piece[0]![0] - last[0], piece[0]![1] - last[1]]);
            const toEnd = length([piece[piece.length - 1]![0] - last[0], piece[piece.length - 1]![1] - last[1]]);
            if (toStart < distance) [best, reversed, distance] = [i, false, toStart];
            if (toEnd < distance) [best, reversed, distance] = [i, true, toEnd];
        });
        const [piece] = left.splice(best, 1);
        chained.push(...(reversed ? [...piece!].reverse() : piece!));
    }
    return chained;
}

const sameCircle = (a: { center: Point; radius: number }, b: { center: Point; radius: number }): boolean =>
    length([a.center[0] - b.center[0], a.center[1] - b.center[1]]) < TOLERANCE && Math.abs(a.radius - b.radius) < TOLERANCE;

/** The distinct circles of a loop's arcs and circles. */
function circlesOf(loop: Entity[]): { center: Point; radius: number }[] {
    const circles: { center: Point; radius: number }[] = [];
    for (const entity of loop) {
        const circle = entity[0] === 2 ? { center: [entity[1]!, entity[2]!] as Point, radius: entity[3]! } : entity[0] === 1 ? arcCircle(entity) : undefined;
        if (circle && !circles.some((each) => sameCircle(each, circle))) circles.push(circle);
    }
    return circles;
}

/** A loop with each run of arcs on one circle as one arc, as a measured loop has a circle split where it crosses an axis. */
export function mergedArcs(original: Entity[]): Entity[] {
    const loop = [...original];
    const near = (a: Point, b: Point): boolean => length([a[0] - b[0], a[1] - b[1]]) < 1e-4;
    for (let merged = true; merged; ) {
        merged = false;
        for (let i = 0; i < loop.length && !merged; i++) {
            for (let j = 0; j < loop.length && !merged; j++) {
                const [a, b] = [loop[i]!, loop[j]!];
                if (i === j || a[0] !== 1 || b[0] !== 1 || !sameCircle(arcCircle(a), arcCircle(b))) continue;
                const [aStart, , aEnd] = entityPoints(a) as [Point, Point, Point];
                const [bStart, , bEnd] = entityPoints(b) as [Point, Point, Point];
                // Through the point they share, from one's far end to the other's
                const joined = near(aEnd, bStart) ? [aStart, aEnd, bEnd] : near(aEnd, bEnd) ? [aStart, aEnd, bStart] : undefined;
                if (!joined || near(joined[0]!, joined[2]!)) continue;
                loop.splice(Math.max(i, j), 1);
                loop.splice(Math.min(i, j), 1, [1, ...joined.flat()]);
                merged = true;
            }
        }
    }
    return loop;
}

/**
 * Reads one loop (a pocket's edge) as a shape turned to an angle. `boss` is the radius of the bosses a window may be
 * clipped round, if any.
 */
export function readLoop(measured: Entity[], boss?: number): Placed {
    const loop = mergedArcs(measured);
    const lines = loop.filter((entity) => entity[0] === 0);
    const arcs = loop.filter((entity) => entity[0] === 1 || entity[0] === 2);
    const circles = circlesOf(loop);
    if (lines.length === 0 && arcs.length === loop.length && circles.length === 1) {
        const [{ center, radius }] = circles as [{ center: Point; radius: number }];
        return { shape: { shape: "hole", radius: round(length(center)), diameter: round(2 * radius) }, angle: round(deg(Math.atan2(center[1], center[0])), 3) };
    }
    if (lines.length === 2 && lines.length + arcs.length === loop.length && circles.length === 2) {
        const [a, b] = [...circles].sort((x, y) => length(x.center) - length(y.center)) as [{ center: Point; radius: number }, { center: Point; radius: number }];
        const angle = deg(Math.atan2(a.center[1], a.center[0]));
        return {
            shape: {
                shape: "slot",
                inner: { radius: round(length(a.center)), diameter: round(2 * a.radius) },
                outer: { radius: round(length(b.center)), diameter: round(2 * b.radius), angle: round(wrap(deg(Math.atan2(b.center[1], b.center[0])) - angle), 3) }
            },
            angle: round(angle, 3)
        };
    }
    const hex = lines.length === 6 && lines.length + arcs.length === loop.length ? readHex(lines, circles) : undefined;
    if (hex) return hex;
    const window = lines.length === 2 && lines.length + arcs.length === loop.length ? readWindow(lines, circles, boss) : undefined;
    if (window) return window;
    const band = lines.length === 2 && lines.length + arcs.length === loop.length ? readBand(lines, circles) : undefined;
    if (band) return band;
    return outline(loop);
}

/**
 * A window between spokes: its sides parallel to the spokes' centerlines either side, `spoke / 2` from them; the rest
 * arcs about the axis (its edges), fillets, and arcs of bosses `boss` in radius.
 */
function readWindow(lines: Entity[], circles: { center: Point; radius: number }[], boss?: number): Placed | undefined {
    // Each side as its direction out from the axis, and its distance from it
    const sides = lines.map((line) => {
        const [a, b] = entityPoints(line) as [Point, Point];
        const [near, far] = length(a) < length(b) ? [a, b] : [b, a];
        const direction: Point = [(far[0] - near[0]) / length([far[0] - near[0], far[1] - near[1]]), (far[1] - near[1]) / length([far[0] - near[0], far[1] - near[1]])];
        return { angle: deg(Math.atan2(direction[1], direction[0])), distance: Math.abs(near[0] * direction[1] - near[1] * direction[0]) };
    });
    const [lower, upper] = [...sides].sort((x, y) => wrap(x.angle - y.angle)) as [(typeof sides)[0], (typeof sides)[0]];
    const halfAngle = wrap(upper.angle - lower.angle) / 2;
    if (halfAngle < 1) return undefined;
    const count = 180 / halfAngle;
    if (Math.abs(count - Math.round(count)) > 0.01 || Math.abs(lower.distance - upper.distance) > TOLERANCE) return undefined;
    const angle = wrap(lower.angle + halfAngle);
    const onAxis = circles.filter((circle) => length(circle.center) < 0.01);
    if (!onAxis.length) return undefined;
    const outer = Math.max(...onAxis.map((circle) => circle.radius));
    const innerCircles = onAxis.filter((circle) => circle.radius < outer - 0.05);
    const inner = innerCircles.length ? Math.min(...innerCircles.map((circle) => circle.radius)) : undefined;
    const others = circles.filter((circle) => length(circle.center) >= 0.01);
    const bosses = boss === undefined ? [] : others.filter((circle) => Math.abs(circle.radius - boss) < TOLERANCE);
    const fillets = others.filter((circle) => !bosses.includes(circle));
    const middle = ((inner ?? outer / 2) + outer) / 2;
    const innerFillets = fillets.filter((circle) => length(circle.center) < middle).map((circle) => circle.radius);
    const outerFillets = fillets.filter((circle) => length(circle.center) >= middle).map((circle) => circle.radius);
    const mean = (values: number[]): number | undefined => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : undefined);
    const spread = (values: number[]): number => (values.length ? Math.max(...values) - Math.min(...values) : 0);
    if (spread(innerFillets) > TOLERANCE || spread(outerFillets) > TOLERANCE) return undefined;
    if (inner === undefined && !bosses.length) return undefined;
    return {
        shape: {
            shape: "window",
            ...(inner === undefined ? {} : { inner: round(inner) }),
            outer: round(outer),
            spoke: round(lower.distance + upper.distance),
            count: Math.round(count),
            innerFillet: round(mean(innerFillets) ?? 0),
            outerFillet: round(mean(outerFillets) ?? 0),
            ...(bosses.length ? { bosses: bosses.map((circle) => ({ center: circle.center.map((v) => round(v)) as Point, radius: round(circle.radius) })) } : {})
        },
        angle: round(angle, 3)
    };
}

/** A band: two sides along one line through the axis, either side of it alike; the rest arcs about the axis and fillets. */
function readBand(lines: Entity[], circles: { center: Point; radius: number }[]): Placed | undefined {
    const sides = lines.map((line) => {
        const [a, b] = entityPoints(line) as [Point, Point];
        const [near, far] = length(a) < length(b) ? [a, b] : [b, a];
        const direction: Point = [(far[0] - near[0]) / length([far[0] - near[0], far[1] - near[1]]), (far[1] - near[1]) / length([far[0] - near[0], far[1] - near[1]])];
        return { angle: deg(Math.atan2(direction[1], direction[0])), offset: near[0] * direction[1] - near[1] * direction[0] };
    });
    const [a, b] = sides as [(typeof sides)[0], (typeof sides)[0]];
    if (Math.abs(wrap(a.angle - b.angle)) > 0.5 || a.offset * b.offset >= 0 || Math.abs(Math.abs(a.offset) - Math.abs(b.offset)) > TOLERANCE) return undefined;
    const onAxis = circles.filter((circle) => length(circle.center) < 0.01).map((circle) => circle.radius);
    if (onAxis.length !== 2) return undefined;
    const [inner, outer] = [Math.min(...onAxis), Math.max(...onAxis)];
    const middle = (inner + outer) / 2;
    const fillets = circles.filter((circle) => length(circle.center) >= 0.01);
    const innerFillets = fillets.filter((circle) => length(circle.center) < middle).map((circle) => circle.radius);
    const outerFillets = fillets.filter((circle) => length(circle.center) >= middle).map((circle) => circle.radius);
    const spread = (values: number[]): number => (values.length ? Math.max(...values) - Math.min(...values) : 0);
    const mean = (values: number[]): number => (values.length ? values.reduce((x, y) => x + y, 0) / values.length : 0);
    if (spread(innerFillets) > TOLERANCE || spread(outerFillets) > TOLERANCE) return undefined;
    return {
        shape: { shape: "band", inner: round(inner), outer: round(outer), width: round(Math.abs(a.offset) + Math.abs(b.offset)), innerFillet: round(mean(innerFillets)), outerFillet: round(mean(outerFillets)) },
        angle: round(wrap((a.angle + b.angle) / 2), 3)
    };
}

/** A hexagon: six sides, each as far from their middle, its corners filleted alike. */
function readHex(lines: Entity[], circles: { center: Point; radius: number }[]): Placed | undefined {
    const middles = lines.map((line) => {
        const [a, b] = entityPoints(line) as [Point, Point];
        return { point: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as Point, direction: [b[0] - a[0], b[1] - a[1]] as Point };
    });
    const center: Point = [middles.reduce((sum, m) => sum + m.point[0], 0) / 6, middles.reduce((sum, m) => sum + m.point[1], 0) / 6];
    const distances = middles.map(({ point, direction }) => Math.abs((point[0] - center[0]) * direction[1] - (point[1] - center[1]) * direction[0]) / length(direction));
    const radii = circles.map((circle) => circle.radius);
    if (Math.max(...distances) - Math.min(...distances) > TOLERANCE || (radii.length && Math.max(...radii) - Math.min(...radii) > TOLERANCE)) return undefined;
    const angle = deg(Math.atan2(center[1], center[0]));
    // A corner is 30 degrees from a side's middle
    const flat = deg(Math.atan2(middles[0]!.point[1] - center[1], middles[0]!.point[0] - center[0]));
    const corner = ((((flat + 30 - angle) % 60) + 60) % 60);
    return {
        shape: {
            shape: "hex",
            radius: round(length(center)),
            across: round(distances.reduce((a, b) => a + b, 0) / 3),
            turn: round(corner > 29.5 ? corner - 60 : corner, 2),
            fillet: round(radii.length ? radii.reduce((a, b) => a + b, 0) / radii.length : 0)
        },
        angle: round(angle, 3)
    };
}

/** A loop none of the shapes fit: its entities, turned so its centroid is on +X. */
function outline(loop: Entity[]): Placed {
    const points = loopPolygon(loop);
    const cx = points.reduce((sum, [x]) => sum + x, 0) / points.length;
    const cy = points.reduce((sum, [, y]) => sum + y, 0) / points.length;
    const angle = round(deg(Math.atan2(cy, cx)), 3);
    const entities = loop.map((entity) =>
        entity[0] === 2
            ? [2, ...turn([entity[1]!, entity[2]!], -angle).map((v) => round(v, 5)), round(entity[3]!, 5)]
            : [entity[0]!, ...entityPoints(entity).flatMap((point) => turn(point, -angle).map((v) => round(v, 5)))]
    );
    return { shape: { shape: "outline", entities }, angle };
}

/** Whether two shapes are the same, their dimensions within measuring's error. */
export function sameShape(a: Shape, b: Shape, tolerance = 0.005): boolean {
    if (a.shape !== b.shape) return false;
    if (a.shape === "outline" && b.shape === "outline") {
        if (a.entities.length !== b.entities.length) return false;
        const unmatched = [...b.entities];
        return a.entities.every((entity) => {
            const i = unmatched.findIndex((other) => other[0] === entity[0] && samePoints(entityPoints(entity), entityPoints(other), tolerance));
            return i >= 0 && unmatched.splice(i, 1).length === 1;
        });
    }
    return sameValues(a, b, tolerance);
}

function samePoints(a: Point[], b: Point[], tolerance: number): boolean {
    const close = (p: Point, q: Point) => length([p[0] - q[0], p[1] - q[1]]) < tolerance;
    return a.length === b.length && (a.every((p, i) => close(p, b[i]!)) || a.every((p, i) => close(p, b[b.length - 1 - i]!)));
}

function sameValues(a: unknown, b: unknown, tolerance: number): boolean {
    if (typeof a === "number" && typeof b === "number") return Math.abs(a - b) <= tolerance;
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((value, i) => sameValues(value, b[i], tolerance));
    if (a && b && typeof a === "object" && typeof b === "object") {
        const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
        return [...keys].every((key) => sameValues((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key], tolerance));
    }
    return a === b;
}

/** Pockets cut between two heights: each shape with the angles it's turned to. */
export interface PocketGroup {
    bottom: number;
    top: number;
    shapes: { shape: Shape; angles: number[] }[];
}

/**
 * Groups placed shapes, each cut between its heights, by those heights: each shape once, with its angles. A shape
 * at the same angle in slices that touch is one pocket through them.
 */
export function groupPockets(slices: { bottom: number; top: number; placed: Placed[] }[]): PocketGroup[] {
    // Each pocket's heights: slices it's in, joined where they touch
    const pockets: { shape: Shape; angle: number; spans: [number, number][] }[] = [];
    for (const slice of [...slices].sort((a, b) => a.bottom - b.bottom)) {
        for (const { shape, angle } of slice.placed) {
            let entry = pockets.find((each) => Math.abs(wrap(each.angle - angle)) < 0.5 && sameShape(each.shape, shape));
            if (!entry) pockets.push((entry = { shape, angle, spans: [] }));
            const last = entry.spans[entry.spans.length - 1];
            if (last && Math.abs(last[1] - slice.bottom) < 1e-6) last[1] = slice.top;
            else entry.spans.push([slice.bottom, slice.top]);
        }
    }
    const groups = new Map<string, PocketGroup>();
    for (const { shape, angle, spans: each } of pockets) {
        for (const [bottom, top] of each) {
            const heights = `${bottom} ${top}`;
            const group = groups.get(heights) ?? { bottom, top, shapes: [] };
            const same = group.shapes.find((entry) => sameShape(entry.shape, shape));
            if (same) same.angles.push(angle);
            else group.shapes.push({ shape, angles: [angle] });
            groups.set(heights, group);
        }
    }
    return [...groups.values()].sort((a, b) => a.bottom - b.bottom || a.top - b.top);
}

const MM = 25.4;
const degrees = (value: number): string => `${number(value)} * degree`;

/** A shape's fields, as `cutPockets` takes them, with its angles. */
function shapeFields(shape: Shape, angles: number[]): string {
    const common = { shape: string(shape.shape), angles: "[" + angles.map(degrees).join(", ") + "]" };
    switch (shape.shape) {
        case "hole":
            return fsFields({ ...common, radius: inch(shape.radius), diameter: inch(shape.diameter) });
        case "slot":
            return fsFields({
                ...common,
                inner: fsFields({ radius: inch(shape.inner.radius), diameter: inch(shape.inner.diameter) }),
                outer: fsFields({ radius: inch(shape.outer.radius), diameter: inch(shape.outer.diameter), angle: degrees(shape.outer.angle) })
            });
        case "window":
            if (shape.inner === undefined) throw new Error("A window's inner edge is measured before it's written");
            return fsFields({
                ...common,
                inner: inch(shape.inner),
                outer: inch(shape.outer),
                spoke: inch(shape.spoke),
                count: String(shape.count),
                innerFillet: inch(shape.innerFillet),
                outerFillet: inch(shape.outerFillet),
                ...(shape.bosses?.length
                    ? {
                          bosses:
                              "[" +
                              shape.bosses
                                  .map((boss) =>
                                      fsFields({ center: `vector(${boss.center.map(number).join(", ")}) * inch`, radius: inch(boss.radius), fillet: inch(shape.innerFillet) })
                                  )
                                  .join(", ") +
                              "]"
                      }
                    : {})
            });
        case "band":
            return fsFields({ ...common, inner: inch(shape.inner), outer: inch(shape.outer), width: inch(shape.width), innerFillet: inch(shape.innerFillet), outerFillet: inch(shape.outerFillet) });
        case "hex":
            return fsFields({ ...common, radius: inch(shape.radius), across: inch(shape.across), turn: degrees(shape.turn), fillet: inch(shape.fillet) });
        case "groove":
            return fsFields({ ...common, width: inch(shape.width), reach: inch(shape.reach) });
        case "outline":
            return fsFields({ ...common, entities: "[" + shape.entities.map((entity) => "[" + [entity[0]!, ...entity.slice(1).map((v) => Math.round(v * MM * 1e4) / 1e4)].map(number).join(", ") + "]").join(", ") + "]" });
    }
}

/** Pocket groups' fields, as `cutPockets` takes them. */
export function pocketFields(groups: PocketGroup[]): string {
    return "[" + groups.map((group) => fsFields({ bottom: inch(group.bottom), top: inch(group.top), shapes: "[" + group.shapes.map(({ shape, angles }) => shapeFields(shape, angles)).join(", ") + "]" })).join(", ") + "]";
}
