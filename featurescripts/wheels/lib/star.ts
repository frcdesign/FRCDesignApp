/**
 * Star and flap wheels, built by `buildStarWheel` (starWheel.fs): straight tapered teeth round a hub, as WCP's star and
 * 2 tooth flex wheels, AndyMark's compliant stars, REV's flap wheels and the Entrapption star.
 *
 * Each is measured off its model's thickest layer of cuts: the teeth's shape from the section there, sampled, and their
 * thickness along the axis through its layers.
 */

import type { SectionFace } from "../../../fs/src/cli/reduce-model.ts";
import { faceArea, inside, polygon, type SectionEntity } from "../../core/lib/sections.ts";
import { mm, number } from "../../../fs/src/cli/tables.ts";
import type { ModelMeasurements } from "../wheelTables.ts";
import { boreField, outlinePoints, round } from "./common.ts";
import type { WheelKind } from "./kind.ts";

type Point = [number, number];

const thickestLayer = (measured: ModelMeasurements) =>
    measured.cuts.reduce((thickest, each) => (each.top - each.bottom > thickest.top - thickest.bottom ? each : thickest));

/** Whether a point of a layer's section is the model's: inside its outline and no face cut from it, or in one added. */
function sectionTest(measured: ModelMeasurements, outer: number): (point: Point) => boolean {
    const layer = thickestLayer(measured);
    const polygons = (faces: SectionFace[]) => faces.map((face) => face.map((loop) => polygon(loop)));
    const cut = polygons(layer.faces);
    const added = polygons(layer.added ?? []);
    const within = (point: Point, faces: Point[][][]) => faces.some(([outside, ...holes]) => inside(point, outside!) && !holes.some((hole) => inside(point, hole)));
    return (point) => (Math.hypot(...point) < outer && !within(point, cut)) || within(point, added);
}

/** How many teeth cross a circle, and the first's angle from X, in radians: the mean of their middles there. */
function toothAngle(isMaterial: (point: Point) => boolean, radius: number): { count: number; angle: number } {
    const steps = 7200;
    const at = (i: number) => isMaterial([radius * Math.cos((2 * Math.PI * i) / steps), radius * Math.sin((2 * Math.PI * i) / steps)]);
    const start = [...Array(steps).keys()].find((i) => !at(i))!;
    const middles: number[] = [];
    let runStart: number | undefined;
    for (let k = 1; k <= steps; k++) {
        const i = start + k;
        if (at(i) && runStart === undefined) runStart = i;
        if (!at(i) && runStart !== undefined) {
            middles.push((Math.PI * (runStart + i - 1)) / steps);
            runStart = undefined;
        }
    }
    const count = middles.length;
    const sin = middles.reduce((sum, angle) => sum + Math.sin(count * angle), 0);
    const cos = middles.reduce((sum, angle) => sum + Math.cos(count * angle), 0);
    return { count, angle: Math.atan2(sin, cos) / count };
}

/** The radius of the longest arc not centered on the axis whose middle is `select`ed, in mm: a fillet's. */
function filletRadius(entities: SectionEntity[], select: (middleRadius: number) => boolean): number {
    let best = { length: 0, radius: 0 };
    for (const entity of entities) {
        if (!("arc" in entity)) continue;
        const [ax, ay, bx, by, cx, cy] = entity.arc;
        const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
        if (Math.abs(d) < 1e-9) continue;
        const ux = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / d;
        const uy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / d;
        const radius = Math.hypot(ax - ux, ay - uy);
        if (Math.hypot(ux, uy) < 3 || !select(Math.hypot(bx, by))) continue;
        const length = Math.hypot(bx - ax, by - ay) + Math.hypot(cx - bx, cy - by);
        if (length > best.length) best = { length, radius };
    }
    return best.radius;
}

/** A least-squares line through points, as [its value at 0, its slope], weighted. */
function fitLine(points: [number, number, number][]): [number, number] {
    const total = points.reduce((sum, [, , w]) => sum + w, 0);
    const mx = points.reduce((sum, [x, , w]) => sum + x * w, 0) / total;
    const my = points.reduce((sum, [, y, w]) => sum + y * w, 0) / total;
    const sxx = points.reduce((sum, [x, , w]) => sum + w * (x - mx) ** 2, 0);
    const sxy = points.reduce((sum, [x, y, w]) => sum + w * (x - mx) * (y - my), 0);
    const slope = sxx === 0 ? 0 : sxy / sxx;
    return [my - slope * mx, slope];
}

/** The teeth, seen along the axis. */
function measureTeeth(measured: ModelMeasurements) {
    const outer = Math.max(...outlinePoints(measured.outline).map(([x]) => x));
    const isMaterial = sectionTest(measured, outer);
    const { count, angle } = toothAngle(isMaterial, 0.7 * outer);
    // A tooth's frame: its axis along X
    const material = ([x, y]: Point) => isMaterial([x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)]);
    const gap = Math.PI / count;
    // In along the gap's axis to the hub, past whatever's cut round the bore
    let rootRadius = outer - 1;
    while (!material([rootRadius * Math.cos(gap), rootRadius * Math.sin(gap)])) rootRadius -= 0.005;

    // A flank's distance from the tooth's axis at x, found between the axis and the gap's
    const halfWidth = (x: number): number => {
        let [lo, hi] = [0, Math.min(x * Math.tan(gap), outer)];
        for (let i = 0; i < 40; i++) {
            const mid = (lo + hi) / 2;
            if (material([x, mid])) lo = mid;
            else hi = mid;
        }
        return lo;
    };
    // The flank's straight middle, less a rib or step across it
    const span = outer - rootRadius;
    const samples = Array.from({ length: 41 }, (_, i): [number, number, number] => {
        const x = rootRadius + span * (0.3 + (0.4 * i) / 40);
        return [x, halfWidth(x), 1];
    });
    let [offset, slope] = fitLine(samples);
    [offset, slope] = fitLine(samples.filter(([x, y]) => Math.abs(y - offset - slope * x) < 0.05));

    const entities = thickestLayer(measured).faces.flat(2);
    const middle = (rootRadius + outer) / 2;
    return {
        count,
        angle,
        rootRadius,
        /** The flank's distance from the tooth's axis at `x` */
        flank: (x: number) => offset + slope * x,
        rootFillet: filletRadius(entities, (r) => r < middle),
        tipFillet: filletRadius(entities, (r) => r > middle)
    };
}

/** The outline's thickness along the axis at radius `x`: how much of the line across it there lies inside it. */
function thicknessAt(loops: Point[][], x: number): number {
    const crossings: number[] = [];
    for (const loop of loops) {
        for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
            const [[x0, z0], [x1, z1]] = [loop[j]!, loop[i]!];
            if (x0 > x !== x1 > x) crossings.push(z0 + ((x - x0) * (z1 - z0)) / (x1 - x0));
        }
    }
    crossings.sort((a, b) => a - b);
    let length = 0;
    for (let i = 0; i + 1 < crossings.length; i += 2) length += crossings[i + 1]! - crossings[i]!;
    return length;
}

/**
 * How thick the model is along the axis through a point seen along it: the outline's thickness at its radius, less the
 * layers cutting it, plus those adding to it.
 */
function layeredThickness(measured: ModelMeasurements): (point: Point) => number {
    const loops = measured.outline.flatMap((face) => face.map((loop) => polygon(loop)));
    const inOutline = (point: Point) => loops.filter((loop) => inside(point, loop)).length % 2 === 1;
    const polygons = (faces: SectionFace[]) => faces.map((face) => face.map((loop) => polygon(loop)));
    const layers = measured.cuts.map((layer) => ({ ...layer, cut: polygons(layer.faces), added: polygons(layer.added ?? []) }));
    const within = (point: Point, faces: Point[][][]) => faces.some(([outside, ...holes]) => inside(point, outside!) && !holes.some((hole) => inside(point, hole)));
    const half = measured.width / 2;
    const step = 0.01;
    return (point) => {
        const radius = Math.hypot(...point);
        const layered = layers.filter((layer) => within(point, layer.cut) || within(point, layer.added));
        let thickness = 0;
        for (let z = -half + step / 2; z < half; z += step) {
            const layer = layered.find(({ bottom, top }) => bottom <= z && z < top);
            const material = layer === undefined ? inOutline([radius, z]) : within(point, layer.added) || (inOutline([radius, z]) && !within(point, layer.cut));
            if (material) thickness += step;
        }
        return thickness;
    };
}

// A taper this slight, in mm, is built flat: OpenCascade fails intersecting a cone so nearly flat
const LEAST_TAPER = 0.3;

/**
 * The thickness along the axis, from the outline: a recess round the bore in each face, if there is one, the hub's full
 * width out to `hubRadius`, then the teeth's, tapering from `toothThickness` there to `tipThickness` at the tip. The
 * teeth's is fitted to their thickness through the layers beyond the hub and their roots; `hubRadius` holds the hub's
 * volume, steps and all, but reaches at least as far as its full width.
 */
function measureThickness(measured: ModelMeasurements, rootRadius: number, tipRadius: number, toothThickness: (x: number) => number) {
    const width = measured.width;
    const points = outlinePoints(measured.outline);
    const fullRadius = Math.max(...points.filter(([, z]) => Math.abs(z) > width / 2 - 0.02).map(([x]) => x));
    const teethFrom = Math.max(fullRadius, rootRadius);
    // The teeth's half thickness along their straight middle, weighted by the volume it bounds
    const span = tipRadius - teethFrom;
    const sampled = Array.from({ length: 25 }, (_, i): [number, number, number] => {
        const x = teethFrom + span * (0.1 + (0.8 * i) / 24);
        return [x, toothThickness(x) / 2, x];
    });
    // Less where a rounded tip falls away
    const thickest = Math.max(...sampled.map(([, z]) => z));
    const faces = sampled.filter(([, z]) => z > 0.8 * thickest);
    if (fullRadius >= tipRadius) return { hubRadius: tipRadius, toothThickness: width, tipThickness: width };
    const loops = measured.outline.flatMap((face) => face.map((loop) => polygon(loop)));
    const inner = Math.min(...points.map(([x]) => x));
    const step = 0.01;

    // A recess is the hub thinner just outside the bore than its full width
    const nearBore = thicknessAt(loops, inner + 1);
    let recess: { radius: number; depth: number } | undefined;
    if (width - nearBore > 0.5) {
        let radius = inner + 1;
        while (thicknessAt(loops, radius) < nearBore + 0.25) radius += step;
        recess = { radius, depth: (width - nearBore) / 2 };
    }
    let [offset, slope] = fitLine(faces);
    if (2 * Math.abs(slope) * (tipRadius - teethFrom) < LEAST_TAPER) {
        offset = faces.reduce((sum, [, z, w]) => sum + z * w, 0) / faces.reduce((sum, [, , w]) => sum + w, 0);
        slope = 0;
    }
    const teeth = (x: number) => 2 * (offset + slope * x);

    // The hub's volume beyond the teeth's thickness, and the radius a full width disc holds it to
    const hubFrom = recess?.radius ?? inner;
    let excess = 0;
    for (let x = hubFrom + step / 2; x < teethFrom; x += step) excess += (thicknessAt(loops, x) - teeth(x)) * x * step;
    // Less what the outline doesn't show: pockets and lettering cut from the hub, clear of the bore, which the bore cuts
    for (const layer of measured.cuts) {
        for (const [faces, sign] of [[layer.faces, -1], [layer.added ?? [], 1]] as const) {
            for (const face of faces) {
                const radii = polygon(face[0]!).map((point) => Math.hypot(...point));
                if (Math.min(...radii) > hubFrom + 0.05 && Math.max(...radii) <= teethFrom) excess += (sign * (layer.top - layer.bottom) * faceArea(face)) / (2 * Math.PI);
            }
        }
    }
    let hubRadius = hubFrom;
    for (let held = 0; held < excess && hubRadius < teethFrom; hubRadius += step) held += (width - teeth(hubRadius + step / 2)) * (hubRadius + step / 2) * step;
    hubRadius = Math.max(hubRadius, fullRadius);
    return { recess, hubRadius, toothThickness: teeth(hubRadius), tipThickness: teeth(tipRadius) };
}

export const STAR: WheelKind = {
    id: "star",
    models: [
        "wcp/WCP-2204",
        "wcp/WCP-2205",
        "wcp/WCP-2206",
        "wcp/WCP-1811",
        "wcp/WCP-1812",
        "wcp/WCP-1813",
        "wcp/WCP-1356",
        "wcp/WCP-0406",
        "wcp/WCP-1357",
        "wcp/WCP-2088",
        "wcp/WCP-2089",
        "wcp/WCP-2090",
        "doc/entrapption-5in",
        "am/am-5740",
        "am/am-5709",
        "am/am-5123",
        "am/am-5124",
        "rev/REV-21-6567",
        "rev/REV-21-6568",
        "rev/REV-21-2704"
    ],
    fields(measured, wheel) {
        const teeth = measureTeeth(measured);
        // With an even count, a tooth on X reaches across the model; with an odd one, two teeth either side of X do
        const even = teeth.count % 2 === 0;
        const tipRadius = even ? measured.diameter / 2 : Math.max(...outlinePoints(measured.outline).map(([x]) => x));
        const through = layeredThickness(measured);
        // Across the tooth, clear of its flanks: ribs and grooves on its faces count by their share of its width
        const toothThickness = (x: number) => {
            const across = [-0.8, -0.4, 0, 0.4, 0.8].map((share) => share * teeth.flank(x));
            const turn = ([u, v]: Point): Point => [u * Math.cos(teeth.angle) - v * Math.sin(teeth.angle), u * Math.sin(teeth.angle) + v * Math.cos(teeth.angle)];
            return across.reduce((sum, y) => sum + through(turn([x, y])), 0) / across.length;
        };
        const thickness = measureThickness(measured, teeth.rootRadius, tipRadius, toothThickness);
        return {
            count: number(teeth.count),
            angle: even ? "0 * degree" : "90 * degree",
            rootRadius: mm(round(teeth.rootRadius)),
            tipRadius: mm(round(tipRadius)),
            rootToothWidth: mm(round(2 * teeth.flank(teeth.rootRadius))),
            tipToothWidth: mm(round(2 * teeth.flank(tipRadius))),
            rootFillet: mm(round(teeth.rootFillet)),
            tipFillet: mm(round(teeth.tipFillet)),
            width: mm(measured.width),
            ...(thickness.recess ? { recessRadius: mm(round(thickness.recess.radius)), recessDepth: mm(round(thickness.recess.depth)) } : {}),
            hubRadius: mm(round(thickness.hubRadius)),
            toothThickness: mm(round(thickness.toothThickness)),
            tipThickness: mm(round(thickness.tipThickness)),
            bore: boreField(measured, wheel)
        };
    },
    tolerance: 0.03
};
