/**
 * A turned gear, measured off the layers `measureSectioned` cut its vendor's model into: what's round about the axis
 * (its teeth's faces and chamfers, hubs, pockets, countersinks and a round bore), and what's cut through it (a hex,
 * keyed, Falcon or spline bore, a notch, and holes). `buildTurnedGear` (turnedGear.fs) builds one from these. Lengths
 * are mm, from the teeth's middle along the axis; angles are degrees.
 */

import { mm, number, string } from "../../../fs/src/cli/tables.ts";
import { pyRound } from "../../../fs/src/util/pyformat.ts";
import { inside, polygon, type SectionEntity, type SectionLayer } from "../../core/lib/sections.ts";

export type Side = "bottom" | "top";
export const SIDES: readonly Side[] = ["bottom", "top"];

/** A circle: its center and radius. */
export type Circle = [number, number, number];

export type TurnedBore =
    | { shape: "round"; diameter: number }
    | { shape: "hex"; across: number; angle: number; roundedDiameter?: number }
    // A round bore with a key's slot `width` wide, its end `reach` from the axis at `angle`
    | { shape: "key"; diameter: number; width: number; reach: number; angle: number }
    // `count` grooves out to `major`, the first centered at `angle`, between arcs `minorWidth` across of the circle at
    // `minor`. A groove's flanks run straight to its arc of the major circle, `majorWidth` across; with none, it's an arc
    // through its ends and its middle on the major circle
    | { shape: "falcon"; count: number; minor: number; major: number; minorWidth: number; majorWidth: number; angle: number }
    | { shape: "splineXs" }
    // Its first tooth at `angle`
    | { shape: "splineXl"; angle: number };

export interface Turned {
    faceWidth: number;
    bottom: number;
    top: number;
    // A hub past a face of the teeth, out to its end, its edge chamfered
    hubs: Partial<Record<Side, { diameter: number; chamfer: number }>>;
    // An annular pocket in from a face of the teeth to `floor`
    /** A pocket's walls and floor; its floor's corners filleted `fillet`, if they are. */
    pockets: Partial<Record<Side, { inner: number; outer: number; floor: number; fillet?: number }>>;
    // The chamfer on the teeth's tips at each face: how far it reaches along the axis, and in from their tips
    tipChamfers: Partial<Record<Side, { axial: number; radial: number }>>;
    // A 45 degree countersink at the bore's end
    countersinks: Partial<Record<Side, { diameter: number; depth: number }>>;
    bore: TurnedBore;
    // A round bore's counterbore from the bottom end up to `top`, its drill point's cone narrowing to the bore at `point`
    counterbore?: { diameter: number; top: number; point: number };
    // A slot from the axis out to `outerRadius`, `depth` into an end
    notches: { angle: number; top: boolean; depth: number; width: number; outerRadius: number }[];
    // Holes between two heights, each a circle or the hull of two
    holes: { bottom: number; top: number; shapes: Circle[][] }[];
}

/** What `measureSectioned` saves of a gear: its teeth in inches, its layers and cones in mm. */
export interface SectionedModel {
    tipRadius: number;
    rootRadius: number;
    faceWidth: number;
    bottom: number;
    top: number;
    coreRadius: number;
    layers: SectionLayer[];
    cones: { bottom: number; top: number; bottomRadius: number; topRadius: number; hole: boolean }[];
}

type Point = [number, number];

const MM_PER_INCH = 25.4;
// Layers thinner than this, in mm, are lettering: REV's, raised on its hubs' ends
const LETTERING = 0.35;
// How far apart, in mm, two measurements of one size may be
const CLOSE = 0.02;

const round = (value: number): number => pyRound(value, 4);
const degrees = (radians: number): number => ((((radians * 180) / Math.PI) % 360) + 360) % 360;

/** The circle an arc lies on. */
function arcCircle(arc: number[]): Circle | undefined {
    const [ax, ay, bx, by, cx, cy] = arc as [number, number, number, number, number, number];
    const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    if (Math.abs(d) < 1e-9) return undefined;
    const ux = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / d;
    const uy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / d;
    return [ux, uy, Math.hypot(ax - ux, ay - uy)];
}

const circles = (loop: SectionEntity[]): Circle[] =>
    loop.flatMap((entity) => ("circle" in entity ? [entity.circle] : "arc" in entity ? [arcCircle(entity.arc)].filter((c) => c !== undefined) : []));
const onAxis = ([x, y]: Circle): boolean => Math.hypot(x, y) < 0.05;
const radii = (loop: SectionEntity[]): number[] => polygon(loop).map(([x, y]) => Math.hypot(x, y));

/** A loop's radius, if it's a circle about the axis: a circle, its arcs about the axis, or splines along one. */
function circleRadius(loop: SectionEntity[]): number | undefined {
    if (loop.some((entity) => "line" in entity)) return undefined;
    if (loop.some((entity) => "arc" in entity && !onAxis(arcCircle(entity.arc) ?? [1, 1, 0]))) return undefined;
    const each = radii(loop);
    const [low, high] = [Math.min(...each), Math.max(...each)];
    return high - low < CLOSE ? (low + high) / 2 : undefined;
}

const enclosesAxis = (loop: SectionEntity[]): boolean => inside([0, 0], polygon(loop));

/** A face of a layer: out to `outer`, in to a circle at `inner` or to the bore, its holes off the axis. */
interface Face {
    outer: number;
    inner: number | "bore";
    bore?: SectionEntity[];
    // Its outline, where a notch joins the bore to it
    notched?: SectionEntity[];
    holes: SectionEntity[][];
}

function readFace([outline, ...loops]: SectionEntity[][]): Face {
    const about = circles(outline!).filter(onAxis).map(([, , r]) => r);
    const outer = about.length ? Math.max(...about) : Math.max(...radii(outline!));
    const central = loops.find(enclosesAxis);
    const holes = loops.filter((loop) => loop !== central);
    if (!enclosesAxis(outline!)) return { outer, inner: "bore", notched: outline!, holes };
    if (central === undefined) throw new Error("A face is solid to the axis");
    const radius = circleRadius(central);
    return radius === undefined ? { outer, inner: "bore", bore: central, holes } : { outer, inner: radius, holes };
}

/** A bore's loop, measured. */
export function readBore(loop: SectionEntity[]): TurnedBore {
    const lines = loop.flatMap((entity) => ("line" in entity ? [entity.line] : []));
    const arcs = circles(loop);
    const each = radii(loop);
    const [low, high] = [Math.min(...each), Math.max(...each)];
    const distance = ([ax, ay, bx, by]: number[]): number => Math.abs(ax! * (by! - ay!) - ay! * (bx! - ax!)) / Math.hypot(bx! - ax!, by! - ay!);
    const middleAngle = ([ax, ay, bx, by]: number[]): number => Math.atan2((ay! + by!) / 2, (ax! + bx!) / 2);
    // A hex: six flats, about the axis
    const flats = lines.filter((line) => Math.hypot(line[2]! - line[0]!, line[3]! - line[1]!) > 1);
    if (flats.length === 6 && flats.every((line) => Math.abs(distance(line) - distance(flats[0]!)) < CLOSE)) {
        const across = (2 * flats.reduce((sum, line) => sum + distance(line), 0)) / 6;
        const rounded = arcs.filter(onAxis);
        return {
            shape: "hex",
            across: round(across),
            // A corner's angle: 30 degrees from a flat's middle
            angle: round(degrees(middleAngle(flats[0]!) + Math.PI / 6) % 60) % 60,
            ...(rounded.length ? { roundedDiameter: round(2 * rounded[0]![2]) } : {})
        };
    }
    // A key: its round bore's arcs, and its slot's sides and end
    if (lines.length >= 2 && lines.length <= 4 && arcs.length && arcs.every(onAxis)) {
        const end = lines.reduce((a, b) => (distance(a) > distance(b) ? a : b));
        return {
            shape: "key",
            diameter: round(2 * arcs[0]![2]),
            width: round(Math.hypot(end[2]! - end[0]!, end[3]! - end[1]!)),
            reach: round(distance(end)),
            angle: round(degrees(middleAngle(end)))
        };
    }
    // SplineXL: six round teeth, centered 13.1 mm out
    const teeth = arcs.filter(([x, y, r]) => Math.abs(Math.hypot(x, y) - 13.1) < 0.1 && r > 4);
    if (teeth.length >= 6) return { shape: "splineXl", angle: round(degrees(Math.atan2(teeth[0]![1], teeth[0]![0])) % 60) % 60 };
    // SplineXS: 15 teeth, 8 mm across
    if (high > 4 && high < 4.3 && low > 3.4) return { shape: "splineXs" };
    // Falcon: grooves out to its major circle, between arcs of its minor
    const minorSpans = arcSpans(loop, low);
    if (minorSpans.length >= 10) {
        const majorSpans = arcSpans(loop, high);
        const count = minorSpans.length;
        const width = (found: [number, number][]): number => found.reduce((sum, [a, b]) => sum + b - a, 0) / found.length;
        return {
            shape: "falcon",
            count,
            minor: round(low),
            major: round(high),
            minorWidth: round(degrees(width(minorSpans))),
            majorWidth: majorSpans.length === count ? round(degrees(width(majorSpans))) : 0,
            // Past the first minor arc, half a groove on
            angle: round(degrees(minorSpans[0]![1] + (2 * Math.PI / count - width(minorSpans)) / 2))
        };
    }
    throw new Error(`Can't tell what bore this is: ${loop.length} pieces from ${low.toFixed(3)} to ${high.toFixed(3)} mm`);
}

/** The angles a loop's arcs about the axis at `radius` span, those meeting end to end joined, in the loop's order. */
function arcSpans(loop: SectionEntity[], radius: number): [number, number][] {
    const found: [number, number][] = [];
    for (const entity of loop) {
        if (!("arc" in entity)) continue;
        // Its points, not its circle: a short arc's rounded points put its center well off the axis
        const [ax, ay, bx, by, cx, cy] = entity.arc;
        if ([Math.hypot(ax, ay), Math.hypot(bx, by), Math.hypot(cx, cy)].some((r) => Math.abs(r - radius) > CLOSE)) continue;
        const from = Math.atan2(ay, ax);
        const turn = (x: number, y: number): number => (((Math.atan2(y, x) - from) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
        const sweep = turn(bx, by) < turn(cx, cy) ? turn(cx, cy) : turn(cx, cy) - 2 * Math.PI;
        const span: [number, number] = sweep > 0 ? [from, from + sweep] : [from + sweep, from];
        const meets = (a: number, b: number): boolean => Math.abs(Math.cos(a - b) - 1) < 1e-6;
        const before = found.find(([, high]) => meets(high, span[0]));
        const after = found.find(([low]) => meets(low, span[1]));
        if (before !== undefined) before[1] += span[1] - span[0];
        else if (after !== undefined) after[0] -= span[1] - span[0];
        else found.push(span);
    }
    return found;
}

/** The lines of a loop along a radius, a little off it: a notch's sides. */
function radialSides(loop: SectionEntity[]): number[][] {
    return loop
        .flatMap((entity) => ("line" in entity ? [entity.line] : []))
        .filter(([ax, ay, bx, by]) => {
            const length = Math.hypot(bx - ax, by - ay);
            const cross = Math.abs(ax * (by - ay) - ay * (bx - ax)) / length;
            const along = Math.abs((ax + bx) * (bx - ax) + (ay + by) * (by - ay)) / (length * Math.hypot(ax + bx, ay + by));
            return length > 0.3 && cross < 1.5 && along > 0.99;
        });
}

/** A notch's sides in an outline joining it to the bore: two lines alike in direction, near either side of a radius. */
function readNotch(outline: SectionEntity[], outer: number): { angle: number; width: number; outerRadius: number } {
    const radial = radialSides(outline);
    if (radial.length !== 2) throw new Error(`A notch has ${radial.length} sides`);
    const ends = radial.flatMap(([ax, ay, bx, by]): Point[] => [[ax!, ay!], [bx!, by!]]);
    const x = ends.reduce((sum, [px]) => sum + px, 0);
    const y = ends.reduce((sum, [, py]) => sum + py, 0);
    const angle = Math.atan2(y, x);
    const across = ends.map(([px, py]) => -px * Math.sin(angle) + py * Math.cos(angle));
    const reach = Math.max(...ends.map(([px, py]) => px * Math.cos(angle) + py * Math.sin(angle)));
    return {
        angle: round(degrees(angle)),
        width: round(Math.max(...across) - Math.min(...across)),
        // Through the face's edge, or ending inside it
        outerRadius: round(reach > outer - 0.1 ? outer + 1 : reach)
    };
}

/** A hole's shape: the one or two largest circles its arcs lie on, as their hull, within 3% of its area. */
export function readHole(loop: SectionEntity[]): Circle[] {
    const shape = fitHull(loop);
    if (shape === undefined) throw new Error(`A hole's ${area(polygon(loop)).toFixed(2)} mm² isn't a circle or a hull of two`);
    return shape;
}

/** The one or two largest circles a hole's arcs lie on, if their hull is within 3% of its area. */
export function fitHull(loop: SectionEntity[]): Circle[] | undefined {
    const length = new Map<string, { circle: Circle; length: number }>();
    for (const entity of loop) {
        if (!("arc" in entity) && !("circle" in entity)) continue;
        const circle = "circle" in entity ? entity.circle : arcCircle(entity.arc)!;
        const key = circle.map((value) => value.toFixed(1)).join();
        const swept = "circle" in entity ? 2 * Math.PI * circle[2] : Math.hypot(entity.arc[2] - entity.arc[0], entity.arc[3] - entity.arc[1]) + Math.hypot(entity.arc[4] - entity.arc[2], entity.arc[5] - entity.arc[3]);
        const each = length.get(key) ?? { circle, length: 0 };
        each.length += swept;
        length.set(key, each);
    }
    const found = [...length.values()].sort((a, b) => b.length - a.length).slice(0, 2);
    if (!found.length) throw new Error("A hole has no arcs");
    // A small arc joining the hull's lines is a fillet, not a second circle
    const kept = found.filter((each, i) => i === 0 || each.circle[2] > 0.5 * found[0]!.circle[2]);
    const shape = kept.map(({ circle }) => circle.map(round) as Circle);
    const measured = area(polygon(loop));
    return Math.abs(hullArea(shape) / measured - 1) > 0.03 ? undefined : shape;
}

function area(points: Point[]): number {
    let twice = 0;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) twice += points[j]![0] * points[i]![1] - points[i]![0] * points[j]![1];
    return Math.abs(twice) / 2;
}

/** A circle's or two circles' hull's area: both circles' halves beyond the lines touching them, and between them. */
export function hullArea(shape: Circle[]): number {
    const [[ax, ay, ar], second] = [shape[0]!, shape[1]];
    if (second === undefined) return Math.PI * ar ** 2;
    const [bx, by, br] = second;
    const apart = Math.hypot(bx - ax, by - ay);
    const turn = Math.acos((ar - br) / apart);
    // Each circle's sector beyond the lines, and the two right trapezoids from the centers to the lines
    return ar ** 2 * (Math.PI - turn) + br ** 2 * turn + (ar + br) * apart * Math.sin(turn);
}

/** A gear's turned shape, from its layers and cones. `tipRadius` in mm. */
export function measureTurned(model: SectionedModel, partNumber: string): Turned {
    const tip = model.tipRadius * MM_PER_INCH;
    const core = model.coreRadius * MM_PER_INCH;
    const face = (model.faceWidth * MM_PER_INCH) / 2;
    const [bottom, top] = [model.bottom * MM_PER_INCH, model.top * MM_PER_INCH];
    const fail = (message: string): never => {
        throw new Error(`${partNumber}: ${message}`);
    };
    const layers = model.layers.map((layer) => ({ ...layer, read: layer.faces.map(readFace) }));
    const within = (layer: { bottom: number; top: number }): boolean => layer.bottom > -face - CLOSE && layer.top < face + CLOSE;
    const sideOf = (layer: { bottom: number; top: number }): Side => (layer.top <= -face + CLOSE ? "bottom" : "top");
    const at = (side: Side): number => (side === "bottom" ? bottom : top);
    const faceAt = (side: Side): number => (side === "bottom" ? -face : face);
    const touches = (z: number, value: number): boolean => Math.abs(z - value) < CLOSE;
    const fortyFive = (cone: SectionedModel["cones"][number]): boolean =>
        Math.abs(Math.abs(cone.topRadius - cone.bottomRadius) - (cone.top - cone.bottom)) < 0.03;

    // Across the teeth, every layer reaches them
    for (const layer of layers.filter(within)) {
        if (!layer.read.some((each) => Math.abs(each.outer - core) < 0.05)) fail(`its layer at ${layer.bottom} mm doesn't reach its teeth`);
    }

    // Hubs: past each face, out to the widest of their layers or chamfers
    const hubs: Turned["hubs"] = {};
    for (const side of SIDES) {
        if (Math.abs(at(side)) < face + CLOSE) continue;
        const past = layers.filter((layer) => !within(layer) && sideOf(layer) === side);
        let diameter = 2 * Math.max(...past.flatMap((layer) => layer.read.map((each) => each.outer)));
        let chamfer = 0;
        for (const cone of model.cones) {
            const [low, high] = side === "bottom" ? [at(side), -face] : [face, at(side)];
            if (cone.hole || cone.bottom < low - CLOSE || cone.top > high + CLOSE || Math.max(cone.bottomRadius, cone.topRadius) > tip - 0.1) continue;
            if (!touches(side === "bottom" ? cone.bottom : cone.top, at(side))) continue;
            if (!fortyFive(cone)) fail(`its ${side} hub's chamfer isn't 45 degrees`);
            diameter = Math.max(diameter, 2 * Math.max(cone.bottomRadius, cone.topRadius));
            chamfer = Math.max(chamfer, cone.top - cone.bottom);
        }
        hubs[side] = { diameter: round(diameter), chamfer: round(chamfer) };
    }

    // The teeth's chamfers: a cone from a face reaching their tips, and any in line with it further in
    const tipChamfers: Turned["tipChamfers"] = {};
    const slope = (cone: SectionedModel["cones"][number]): number => Math.abs(cone.topRadius - cone.bottomRadius) / (cone.top - cone.bottom);
    for (const side of SIDES) {
        const fromFace = model.cones.filter((cone) => !cone.hole && touches(side === "bottom" ? cone.bottom : cone.top, faceAt(side)));
        const reaching = fromFace.filter((cone) => Math.max(cone.bottomRadius, cone.topRadius) > tip - 0.05);
        if (!reaching.length) continue;
        const inLine = fromFace.filter((cone) => Math.abs(slope(cone) / slope(reaching[0]!) - 1) < 0.05);
        tipChamfers[side] = {
            axial: round(Math.max(...reaching.map((cone) => cone.top - cone.bottom))),
            radial: round(tip - Math.min(...inLine.map((cone) => Math.min(cone.bottomRadius, cone.topRadius))))
        };
    }
    if (model.cones.some((cone) => !cone.hole && Math.max(cone.bottomRadius, cone.topRadius) > tip - 0.05 && !touches(cone.bottom, -face) && !touches(cone.top, face))) {
        fail("a chamfer on its teeth is off their faces");
    }

    // Countersinks: cones into the bore at its ends
    const countersinks: Turned["countersinks"] = {};
    for (const cone of model.cones.filter((each) => each.hole)) {
        const side = SIDES.find((each) => touches(each === "bottom" ? cone.bottom : cone.top, at(each)));
        if (side === undefined) continue;
        if (!fortyFive(cone)) fail(`its ${side} countersink isn't 45 degrees`);
        countersinks[side] = { diameter: round(2 * Math.max(cone.bottomRadius, cone.topRadius)), depth: round(cone.top - cone.bottom) };
    }

    // Pockets: layers across the teeth in two faces, a rim and a hub, in from a face
    const pockets: Turned["pockets"] = {};
    const pocketed = layers.filter((layer) => within(layer) && layer.read.length === 2);
    for (const side of SIDES) {
        const run: typeof pocketed = [];
        let z = faceAt(side);
        for (;;) {
            const next = pocketed.find((layer) => touches(side === "bottom" ? layer.bottom : layer.top, z));
            if (next === undefined) break;
            run.push(next);
            z = side === "bottom" ? next.top : next.bottom;
        }
        if (!run.length) continue;
        const rims = run.map((layer) => layer.read.reduce((a, b) => (a.outer > b.outer ? a : b)));
        const inners = run.map((layer) => layer.read.reduce((a, b) => (a.outer < b.outer ? a : b)).outer);
        const outer = rims.map((rim) => (typeof rim.inner === "number" ? rim.inner : fail("its pocket's rim isn't round")));
        pockets[side] = { inner: round(Math.max(...inners)), outer: round(Math.min(...outer)), floor: round(z) };
    }
    if (pocketed.some((layer) => !Object.entries(pockets).some(([side, pocket]) => (side === "bottom" ? layer.top <= pocket.floor + CLOSE : layer.bottom >= pocket.floor - CLOSE)))) {
        fail("it has a pocket off its faces");
    }

    // The bore: what's inside the innermost face, round or not
    const innermost = layers.map((layer) => layer.read.reduce((a, b) => (a.outer < b.outer ? a : b)));
    const shaped = innermost.find((each) => each.bore !== undefined);
    let bore: TurnedBore;
    let counterbore: Turned["counterbore"];
    if (shaped !== undefined) {
        bore = readBore(shaped.bore!);
    } else {
        const round_ = layers.map((layer, i) => ({ layer, radius: innermost[i]!.inner }));
        if (round_.some(({ radius }) => radius === "bore")) fail("its round bore is notched");
        const smallest = Math.min(...round_.map(({ radius }) => radius as number));
        bore = { shape: "round", diameter: round(2 * smallest) };
        const wider = round_.filter(({ radius }) => (radius as number) > smallest + CLOSE);
        if (wider.length) {
            if (!touches(wider[0]!.layer.bottom, bottom)) fail("its bore widens off its bottom end");
            const cbTop = Math.max(...wider.map(({ layer }) => layer.top));
            const point = model.cones.find((cone) => cone.hole && touches(cone.bottom, cbTop));
            counterbore = {
                diameter: round(2 * (wider[0]!.radius as number)),
                top: round(cbTop),
                point: round(point === undefined ? cbTop : point.top)
            };
        }
    }

    // Notches: layers from an end whose bore opens into their outline
    const notches: Turned["notches"] = [];
    for (const side of SIDES) {
        let z = at(side);
        let found: ReturnType<typeof readNotch> | undefined;
        for (;;) {
            const next = layers.find((layer) => touches(side === "bottom" ? layer.bottom : layer.top, z));
            // Its outline joined to the bore, or the bore's loop reaching out to it
            const notched = next?.read.find((each) => each.notched !== undefined || (each.bore !== undefined && radialSides(each.bore).length === 2));
            if (next === undefined || notched === undefined) break;
            // Lettering beside a notch shows only in its thinnest layers
            if (next.top - next.bottom >= LETTERING || found === undefined) found = readNotch(notched.notched ?? notched.bore!, notched.outer);
            z = side === "bottom" ? next.top : next.bottom;
        }
        if (found !== undefined) notches.push({ ...found, top: side === "top", depth: round(Math.abs(z - at(side))) });
    }

    // Holes: off the axis, in layers thicker than lettering, each between the heights it's found at
    const holes = new Map<string, { bottom: number; top: number; shape: Circle[] }>();
    for (const layer of layers) {
        if (layer.top - layer.bottom < LETTERING) continue;
        for (const each of layer.read) {
            for (const loop of each.holes) {
                const shape = readHole(loop);
                const key = shape.map((circle) => circle.map((value) => value.toFixed(2)).join()).join(";");
                const found = holes.get(key);
                if (found === undefined) holes.set(key, { bottom: layer.bottom, top: layer.top, shape });
                else [found.bottom, found.top] = [Math.min(found.bottom, layer.bottom), Math.max(found.top, layer.top)];
            }
        }
    }
    // A hole reaches on through a layer where nothing's around its middle, as where it opens into a pocket or notch
    const material = (point: Point, layer: (typeof layers)[number]): boolean =>
        layer.faces.some(([outline, ...loops]) => inside(point, polygon(outline!)) && !loops.some((loop) => inside(point, polygon(loop))));
    for (const hole of holes.values()) {
        const [x, y] = hole.shape[0]!;
        for (;;) {
            const below = layers.find((layer) => touches(layer.top, hole.bottom));
            if (below === undefined || material([x, y], below)) break;
            hole.bottom = below.bottom;
        }
        for (;;) {
            const above = layers.find((layer) => touches(layer.bottom, hole.top));
            if (above === undefined || material([x, y], above)) break;
            hole.top = above.top;
        }
    }
    const byHeights = new Map<string, Turned["holes"][number]>();
    for (const hole of holes.values()) {
        const key = `${hole.bottom} ${hole.top}`;
        if (!byHeights.has(key)) byHeights.set(key, { bottom: round(hole.bottom), top: round(hole.top), shapes: [] });
        byHeights.get(key)!.shapes.push(hole.shape);
    }

    return {
        faceWidth: round(2 * face),
        bottom: round(bottom),
        top: round(top),
        hubs,
        pockets,
        tipChamfers,
        countersinks,
        bore,
        ...(counterbore ? { counterbore } : {}),
        notches,
        holes: [...byHeights.values()]
    };
}

// FeatureScript

const fields = (values: Record<string, string>): string =>
    "{ " + Object.entries(values).map(([key, value]) => `${string(key)} : ${value}`).join(", ") + " }";
export const list = (values: string[]): string => `[${values.join(", ")}]`;
const angle = (value: number): string => `${number(value)} * degree`;

function boreFields(bore: TurnedBore): string {
    switch (bore.shape) {
        case "round":
            return fields({ shape: string("round"), diameter: mm(bore.diameter) });
        case "hex":
            return fields({
                shape: string("hex"),
                across: mm(bore.across),
                angle: angle(bore.angle),
                ...(bore.roundedDiameter !== undefined ? { roundedDiameter: mm(bore.roundedDiameter) } : {})
            });
        case "key":
            return fields({ shape: string("key"), diameter: mm(bore.diameter), width: mm(bore.width), reach: mm(bore.reach), angle: angle(bore.angle) });
        case "falcon":
            return fields({
                shape: string("falcon"),
                count: number(bore.count),
                minor: mm(bore.minor),
                major: mm(bore.major),
                minorWidth: angle(bore.minorWidth),
                majorWidth: angle(bore.majorWidth),
                angle: angle(bore.angle)
            });
        case "splineXs":
            return fields({ shape: string("splineXs") });
        case "splineXl":
            return fields({ shape: string("splineXl"), angle: angle(bore.angle) });
    }
}

/** A turned gear's fields, as `buildTurnedGear` reads them. */
export function turnedFields(turned: Turned): Record<string, string> {
    const sides = <T>(values: Partial<Record<Side, T>>, each: (value: T) => string): string =>
        fields(Object.fromEntries(SIDES.filter((side) => values[side] !== undefined).map((side) => [side, each(values[side]!)])));
    return {
        faceWidth: mm(turned.faceWidth),
        bottom: mm(turned.bottom),
        top: mm(turned.top),
        hubs: sides(turned.hubs, (hub) => fields({ diameter: mm(hub.diameter), chamfer: mm(hub.chamfer) })),
        pockets: sides(turned.pockets, (pocket) =>
            fields({ inner: mm(pocket.inner), outer: mm(pocket.outer), floor: mm(pocket.floor), ...(pocket.fillet === undefined ? {} : { fillet: mm(pocket.fillet) }) })
        ),
        tipChamfers: sides(turned.tipChamfers, (chamfer) => fields({ axial: mm(chamfer.axial), radial: mm(chamfer.radial) })),
        countersinks: sides(turned.countersinks, (countersink) => fields({ diameter: mm(countersink.diameter), depth: mm(countersink.depth) })),
        bore: boreFields(turned.bore),
        ...(turned.counterbore
            ? { counterbore: fields({ diameter: mm(turned.counterbore.diameter), top: mm(turned.counterbore.top), point: mm(turned.counterbore.point) }) }
            : {}),
        notches: list(
            turned.notches.map((notch) =>
                fields({ angle: angle(notch.angle), top: String(notch.top), depth: mm(notch.depth), width: mm(notch.width), outerRadius: mm(notch.outerRadius) })
            )
        ),
        holes: list(
            turned.holes.map((holes) =>
                fields({
                    bottom: mm(holes.bottom),
                    top: mm(holes.top),
                    shapes: list(holes.shapes.map((shape) => list(shape.map((circle) => list(circle.map(number))))))
                })
            )
        )
    };
}
