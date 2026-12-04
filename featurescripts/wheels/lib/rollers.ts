/**
 * Measuring a roller wheel, omni or mecanum, as `buildRollerWheel` (rollerWheel.fs) builds it, in millimeters: its
 * rollers off the first kind of roller its model's reduction found, and its hub as bands of its outline, each with a ring
 * of windows leaving the band's measured area.
 */

import type { CutLayer, Roller, SectionFace } from "../../../fs/src/cli/reduce-model.ts";
import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { mm, number } from "../../../fs/src/cli/tables.ts";
import { faceArea, joined, polygon } from "../../core/lib/sections.ts";
import type { CatalogWheel, ModelMeasurements } from "../wheelTables.ts";
import { boreField, innerRadius, round } from "./common.ts";

type Point = [number, number];

/** How far a pocket stands off its roller, all round. */
const GAP = 0.5;
/** How far windows stand off the bore, the band's rim and where the axles meet the hub. */
const MARGIN = 2;
const FILLET = 1;
const MIN_SPOKE = 2;
/** How far an axle reaches into the hub past its pocket, at least. */
const AXLE_GRIP = 3;
/** A layer starts a new band where its outline's radius strays this far from the band's. */
const BAND_STEP = 2;
/** How far apart a band's samples are along the axis. */
const SAMPLE_HEIGHT = 0.5;
/** How finely a band's area is sampled. */
const SAMPLE_STEP = 0.3;
/** Added faces smaller than this, in mm², are skins where the outline was simplified, not plates. */
const MIN_ADDED_AREA = 20;
/** MAXSpline's bore reaches out to its splines' roots, 1.375 in across (`splineDiameter`). */
const MAX_SPLINE_RADIUS = 17.4625;

/** A barrel roller about Z, centered on the origin, on an axle through it. */
export interface RollerShape {
    /** Its radius at its middle, and at its ends, `half` either side: an arc through the three. */
    radius: number;
    endRadius: number;
    half: number;
    axleRadius: number;
    axleHalf: number;
}

/** A ring of `count` rollers, the first at `angle` from X, `radius` from the axis and `z` along it, tilted `tilt` from its tangent towards Z. */
export interface Row {
    radius: number;
    z: number;
    count: number;
    angle: number;
    tilt: number;
}

const loopsOf = (faces: SectionFace[]): Point[][] => faces.flatMap((face) => face.map((loop) => polygon(joined(loop)) as Point[]));

/** Where a horizontal line at `z` crosses loops, sorted. */
function crossings(loops: Point[][], z: number): number[] {
    const found: number[] = [];
    for (const points of loops) {
        points.forEach(([x1, z1], i) => {
            const [x2, z2] = points[(i + 1) % points.length]!;
            if (z1 < z !== z2 < z) found.push(x1 + ((z - z1) * (x2 - x1)) / (z2 - z1));
        });
    }
    return found.sort((a, b) => a - b);
}

/** The area of what's revolved of `loops` at `z`, across the axis. */
function ringArea(loops: Point[][], z: number): number {
    const xs = crossings(loops, z);
    let area = 0;
    for (let i = 0; i + 1 < xs.length; i += 2) area += Math.PI * (xs[i + 1]! ** 2 - xs[i]! ** 2);
    return area;
}

/** The radius of an arc through (`sag` short of its middle, `half` either side) and its middle. */
const arcRadius = (half: number, sag: number): number => (half ** 2 + sag ** 2) / (2 * sag);

export function rollerShape(roller: Roller): RollerShape {
    const points = loopsOf(roller.outline).flat();
    const radius = Math.max(...points.map(([x]) => x));
    const loops = loopsOf(roller.outline);
    const profile = (z: number): number => Math.max(0, ...crossings(loops, z));
    const zs = points.map(([, z]) => z);
    const ends = [Math.min(...zs), Math.max(...zs)];
    // Each side's barrel ends at its face, where the outline first falls below half its radius, short of the nuts beyond
    const faces = ends.map((end) => {
        let z = 0;
        while (Math.abs(z) < Math.abs(end) && profile(z) >= radius / 2) z += Math.sign(end) * 0.01;
        return Math.abs(z);
    });
    const half = (faces[0]! + faces[1]!) / 2;
    // The barrel's arc, fitted to its points between its middle and its ends
    const fitted = points.filter(([x, z]) => Math.abs(z) > 1 && Math.abs(z) < 0.9 * half && x >= radius / 2 && radius - x > 0.01);
    const arc = fitted.reduce((sum, [x, z]) => sum + arcRadius(Math.abs(z), radius - x), 0) / fitted.length;
    // Its axle's narrowest, between each face and its end; where it has none past its faces, as AndyMark's vectored
    // intake rollers, which turn on pins in the hub, the hole through it
    const axle = ends.flatMap((end, side) =>
        Math.abs(end) - faces[side]! < 1 ? [] : Array.from({ length: 9 }, (_, i) => profile(Math.sign(end) * (faces[side]! + 0.5 + ((Math.abs(end) - faces[side]! - 1) * i) / 8)))
    );
    const axleRadius = axle.length ? Math.min(...axle) : Math.min(...points.map(([x]) => x).filter((x) => x > 0));
    const axleHalf = Math.max((ends[1]! - ends[0]!) / 2, half + GAP + AXLE_GRIP);
    return {
        radius: round(radius),
        endRadius: round(radius - (arc - Math.sqrt(arc ** 2 - half ** 2))),
        half: round(half),
        axleRadius: round(axleRadius),
        axleHalf: round(axleHalf)
    };
}

export function rows(roller: Roller): Row[] {
    return roller.placements.map((placement) => {
        const [x, y, z] = placement.origin as [number, number, number];
        const angle = Math.atan2(y, x);
        let along = -placement.zAxis[0]! * Math.sin(angle) + placement.zAxis[1]! * Math.cos(angle);
        let up = placement.zAxis[2]!;
        if (along < 0) [along, up] = [-along, -up];
        const degrees = (radians: number): number => round((radians * 180) / Math.PI);
        return { radius: round(Math.hypot(x, y)), z: round(z), count: placement.count, angle: degrees(angle), tilt: degrees(Math.atan2(up, along)) };
    });
}

/** Each roller's center and axis. */
function rollerAxes(row: Row): { center: number[]; axis: number[] }[] {
    const tilt = (row.tilt * Math.PI) / 180;
    return Array.from({ length: row.count }, (_, k) => {
        const angle = (row.angle * Math.PI) / 180 + (2 * Math.PI * k) / row.count;
        const [c, s] = [Math.cos(angle), Math.sin(angle)];
        return { center: [row.radius * c, row.radius * s, row.z], axis: [-s * Math.cos(tilt), c * Math.cos(tilt), Math.sin(tilt)] };
    });
}

/** The radius of a roller's pocket, `gap` round it, at `s` along its axis, or none past its ends. */
function pocketRadius(shape: RollerShape, s: number, gap = GAP): number | undefined {
    const half = shape.half + gap;
    if (Math.abs(s) > half) return undefined;
    const sag = shape.radius - shape.endRadius;
    const arc = arcRadius(half, sag);
    return shape.radius + gap - (arc - Math.sqrt(arc ** 2 - s ** 2));
}

/**
 * What of a band's disc, at `z`, is hub: points every `step` within `radius` of the axis, outside the bore (a circle
 * `bore` round, of its area) and the rollers' pockets: how many, each `visit`ed with its distance from the axis and its
 * angle.
 */
function hubPoints(shape: RollerShape, all: Row[], z: number, radius: number, bore: number, step: number, gap = GAP, visit?: (r: number, angle: number) => void): number {
    const axes = all.flatMap(rollerAxes).filter(({ center }) => Math.abs(center[2]! - z) < shape.radius + shape.half + GAP);
    // Flat, as the loop below runs for every point
    const flat = new Float64Array(axes.flatMap(({ center, axis }) => [...center, ...axis]));
    // No pocket reaches further from its roller's middle than this
    const reach = (shape.half + gap) ** 2 + (shape.radius + gap) ** 2;
    const half = shape.half + gap;
    const arc = arcRadius(half, shape.radius - shape.endRadius);
    let found = 0;
    for (let x = -radius + step / 2; x < radius; x += step) {
        for (let y = -radius + step / 2; y < radius; y += step) {
            const r2 = x * x + y * y;
            if (r2 > radius * radius || r2 < bore * bore) continue;
            let pocketed = false;
            for (let i = 0; i < flat.length && !pocketed; i += 6) {
                const [dx, dy, dz] = [x - flat[i]!, y - flat[i + 1]!, z - flat[i + 2]!];
                const length = dx ** 2 + dy ** 2 + dz ** 2;
                if (length > reach) continue;
                const along = dx * flat[i + 3]! + dy * flat[i + 4]! + dz * flat[i + 5]!;
                if (Math.abs(along) > half) continue;
                const r = shape.radius + gap - (arc - Math.sqrt(arc ** 2 - along ** 2));
                pocketed = length - along * along <= r * r;
            }
            if (pocketed) continue;
            found++;
            visit?.(Math.sqrt(r2), Math.atan2(y, x));
        }
    }
    return found;
}

/** A ring of windows, as `cutWindows` (wheelGeometry.fs) cuts them, less their fillets. */
interface Windows {
    inner: number;
    outer: number;
    spoke: number;
    count: number;
    /** The first window's middle, in radians from X. */
    angle: number;
}

/** Whether a point (its distance from the axis and its angle) is in a window. */
function inWindow([r, angle]: Point, windows: Windows): boolean {
    if (r < windows.inner || r > windows.outer) return false;
    const pitch = (2 * Math.PI) / windows.count;
    // From the nearest spoke's middle, half a pitch from a window's
    const off = Math.abs((((angle - windows.angle - pitch / 2) % pitch) + pitch * 1.5) % pitch - pitch / 2);
    return r * Math.sin(Math.min(off, Math.PI / 2)) > windows.spoke / 2;
}

/**
 * The windows leaving a band its measured area, as near as they can, or none where it has no more than that. They reach
 * from the bore out to where the rollers' axles meet the hub, past their pockets, and are as many as a row's rollers.
 */
function bandWindows(band: Band, shape: RollerShape, all: Row[], bore: { area: number; reach: number }, step: number): Windows | undefined {
    if (!SOLVED.has(band)) SOLVED.set(band, solveWindows(band, shape, all, bore, step));
    return SOLVED.get(band);
}

/** Each band's windows, as solved for the wheel it's of. */
const SOLVED = new WeakMap<Band, Windows | undefined>();

function solveWindows(band: Band, shape: RollerShape, all: Row[], bore: { area: number; reach: number }, step: number): Windows | undefined {
    const count = all[0]!.count;
    const target = band.volume / (band.top - band.bottom);
    const gripped = Math.min(...all.map((row) => Math.hypot(row.radius, (shape.half + GAP) * Math.cos((row.tilt * Math.PI) / 180)))) - shape.axleRadius;
    const outer = Math.min(band.radius, gripped) - MARGIN;
    // Far enough out that a window fits between the narrowest spokes, its corners filleted
    const inner = Math.max(bore.reach + MARGIN, (MIN_SPOKE + 2 * FILLET + 1) / (2 * Math.sin(Math.PI / count)));
    if (outer - inner < 2 * FILLET + MARGIN) return undefined;
    const widest = 2 * inner * Math.sin(Math.PI / count) - 2 * FILLET - 1;
    // Pockets change quickly with height: a sample every `SAMPLE_HEIGHT`, five at least
    const heights = Math.max(5, Math.ceil((band.top - band.bottom) / SAMPLE_HEIGHT));
    const windows = (spoke: number, reach = outer): Windows => ({ inner, outer: reach, spoke, count, angle: ((all[0]!.angle + 180 / count) * Math.PI) / 180 });
    // Only points between `inner` and `outer` can be in a window: each with how far it is across from its nearest
    // spoke's middle. They're counted by binary search: sorted by how far across, and for one spoke, by how far out
    const pitch = (2 * Math.PI) / count;
    const first = windows(MIN_SPOKE).angle;
    const radii: number[] = [];
    const acrosses: number[] = [];
    let total = 0;
    for (let i = 0; i < heights; i++) {
        total += hubPoints(shape, all, band.bottom + ((i + 0.5) / heights) * (band.top - band.bottom), band.radius, Math.sqrt(bore.area / Math.PI), step, GAP, (r, angle) => {
            if (r < inner || r > outer) return;
            radii.push(r);
            acrosses.push(r * Math.sin(Math.min(Math.abs(((((angle - first - pitch / 2) % pitch) + pitch * 1.5) % pitch) - pitch / 2), Math.PI / 2)));
        });
    }
    const across = Float64Array.from(acrosses).sort();
    const reaching = new Map<number, Float64Array>();
    const outside = (values: Float64Array, limit: number): number => {
        let [lo, hi] = [0, values.length];
        while (lo < hi) {
            const middle = (lo + hi) >> 1;
            if (values[middle]! <= limit) lo = middle + 1;
            else hi = middle;
        }
        return lo;
    };
    const windowed = (ring: Windows): number => {
        if (ring.outer >= outer) return across.length - outside(across, ring.spoke / 2);
        if (!reaching.has(ring.spoke)) reaching.set(ring.spoke, Float64Array.from(radii.filter((_, i) => acrosses[i]! > ring.spoke / 2)).sort());
        return outside(reaching.get(ring.spoke)!, ring.outer);
    };
    const area = (ring: Windows): number => ((total - windowed(ring)) / heights) * step * step;
    // Narrower spokes leave less; where the widest leave too little, shorter windows
    const solve = (make: (value: number) => Windows, lo: number, hi: number): Windows => {
        for (let i = 0; i < 20; i++) {
            const middle = (lo + hi) / 2;
            if ((area(make(middle)) < target) === (make(lo).spoke < make(hi).spoke)) lo = middle;
            else hi = middle;
        }
        return make((lo + hi) / 2);
    };
    if (area(windows(MIN_SPOKE)) >= target) return windows(MIN_SPOKE);
    if (area(windows(widest)) >= target) return solve((spoke) => windows(spoke), MIN_SPOKE, widest);
    const shortest = inner + 2 * FILLET + MARGIN;
    if (area(windows(widest, shortest)) <= target) return undefined;
    return solve((reach) => windows(widest, reach), shortest, outer);
}

/** The highest point of a row's rollers. */
function rollerTop(shape: RollerShape, row: Row): number {
    const tilt = (row.tilt * Math.PI) / 180;
    const sag = shape.radius - shape.endRadius;
    const arc = arcRadius(shape.half, sag);
    let top = 0;
    for (let i = 0; i <= 100; i++) {
        const s = -shape.half + (2 * shape.half * i) / 100;
        top = Math.max(top, s * Math.sin(tilt) + (shape.radius - (arc - Math.sqrt(arc ** 2 - s ** 2))) * Math.cos(tilt));
    }
    return row.z + Math.max(top, shape.axleHalf * Math.abs(Math.sin(tilt)) + shape.axleRadius * Math.cos(tilt));
}

interface Band {
    radius: number;
    bottom: number;
    top: number;
    /** The model's volume between its heights, less its rollers. */
    volume: number;
}

/** A layer's area at `middle`: the outline's, less its cuts, with what's added beyond it. */
const layerArea = (loops: Point[][], layer: CutLayer, middle: number): number =>
    ringArea(loops, middle) - layer.faces.reduce((sum, face) => sum + faceArea(face), 0) + (layer.added ?? []).reduce((sum, face) => sum + faceArea(face), 0);

/** The outline's bands above the middle: the layers, run together while the outline's radius stays within `BAND_STEP`. */
function bands(measured: ModelMeasurements, top: number): Band[] {
    const loops = loopsOf(measured.outline);
    const found: Band[] = [];
    for (const layer of [...measured.cuts].sort((a, b) => a.bottom - b.bottom)) {
        const [bottom, layerTop] = [Math.max(0, layer.bottom), layer.top];
        if (layerTop <= bottom) continue;
        const middle = (bottom + layerTop) / 2;
        // The outline's sections miss plates between them, as REV's 3 in wheel's upper half, which layers add back
        const addedReach = loopsOf((layer.added ?? []).filter((face) => faceArea(face) > MIN_ADDED_AREA))
            .flat()
            .map(([x, y]) => Math.hypot(x, y));
        const radius = Math.max(...crossings(loops, middle), ...addedReach);
        const area = layerArea(loops, layer, middle);
        const last = found.at(-1);
        if (last && Math.abs(radius - last.radius) <= BAND_STEP) {
            last.top = layerTop;
            last.volume += area * (layerTop - bottom);
        } else {
            found.push({ radius, bottom, top: layerTop, volume: area * (layerTop - bottom) });
        }
    }
    // The hub reaches the wheel's faces where its rollers don't
    found.at(-1)!.top = Math.max(found.at(-1)!.top, top);
    return found;
}

/**
 * A layout's hub bands, each holding the model's volume between its heights less what of it is rollers: its model's
 * reduction holds them together.
 */
function layoutBands(measured: ModelMeasurements, hub: RollerLayout["hub"], shape: RollerShape, all: Row[]): Band[] {
    const loops = loopsOf(measured.outline);
    const reach = Math.max(...loops.flat().map(([x]) => x));
    const rollerArea = (z: number): number =>
        (hubPoints(shape, [], z, reach, 0, SAMPLE_STEP) - hubPoints(shape, all, z, reach, 0, SAMPLE_STEP, 0)) * SAMPLE_STEP ** 2;
    return hub.map(({ radius, top, volume: solids }, i) => {
        const bottom = i === 0 ? 0 : hub[i - 1]!.top;
        if (solids !== undefined) return { radius, bottom, top, volume: solids };
        let volume = 0;
        for (const layer of measured.cuts) {
            const [lo, hi] = [Math.max(bottom, layer.bottom), Math.min(top, layer.top)];
            if (hi > lo) volume += (layerArea(loops, layer, (lo + hi) / 2) - rollerArea((lo + hi) / 2)) * (hi - lo);
        }
        return { radius, bottom, top, volume };
    });
}

/** Whether a band holds the rollers' axles' ends: their heights, past their pockets, overlap it. */
function gripping(band: Band, shape: RollerShape, all: Row[]): boolean {
    return all.some((row) => {
        const rise = Math.sin((Math.abs(row.tilt) * Math.PI) / 180);
        const ends = [shape.half + GAP, shape.axleHalf].map((s) => Math.abs(row.z) + s * rise);
        return ends[0]! - shape.axleRadius < band.top && ends[1]! + shape.axleRadius > band.bottom;
    });
}

/**
 * A band too heavy for its windows to leave its measured area, narrowed to the radius that does, solid, where it holds
 * no axles: never into its bore's wall.
 */
function narrowed(band: Band, shape: RollerShape, all: Row[], bore: { area: number; reach: number }): Band {
    if (gripping(band, shape, all)) return band;
    const windows = bandWindows(band, shape, all, bore, SAMPLE_STEP);
    if (windows === undefined || windows.spoke > MIN_SPOKE) return band;
    const area = (radius: number): number => hubPoints(shape, all, (band.bottom + band.top) / 2, radius, Math.sqrt(bore.area / Math.PI), SAMPLE_STEP) * SAMPLE_STEP ** 2;
    const target = band.volume / (band.top - band.bottom);
    let [lo, hi] = [bore.reach + MIN_SPOKE, band.radius];
    if (area(lo) >= target) return { ...band, radius: lo };
    for (let i = 0; i < 20; i++) {
        const middle = (lo + hi) / 2;
        if (area(middle) < target) lo = middle;
        else hi = middle;
    }
    return { ...band, radius: (lo + hi) / 2 };
}

/** A hand-read band too light for its measured area even solid, widened to the radius that holds it. */
function widened(band: Band, shape: RollerShape, all: Row[], bore: { area: number; reach: number }, reach: number): Band {
    const area = (radius: number): number => hubPoints(shape, all, (band.bottom + band.top) / 2, radius, Math.sqrt(bore.area / Math.PI), SAMPLE_STEP) * SAMPLE_STEP ** 2;
    const target = band.volume / (band.top - band.bottom);
    if (area(band.radius) >= target) return band;
    let [lo, hi] = [band.radius, reach];
    for (let i = 0; i < 20; i++) {
        const middle = (lo + hi) / 2;
        if (area(middle) < target) lo = middle;
        else hi = middle;
    }
    return { ...band, radius: hi };
}

/** The area of the bore's hole: a hex's across its flats, a round one's, a spline's to its splines' middles. */
function boreArea(measured: ModelMeasurements, wheel: CatalogWheel): { area: number; reach: number } {
    const inner = innerRadius(measured);
    if (wheel.bore === "MAX_SPLINE") return { area: Math.PI * ((inner + MAX_SPLINE_RADIUS) / 2) ** 2, reach: MAX_SPLINE_RADIUS };
    if (wheel.bore.startsWith("HEX")) return { area: 2 * Math.sqrt(3) * inner ** 2, reach: (2 * inner) / Math.sqrt(3) };
    return { area: Math.PI * inner ** 2, reach: inner };
}

/** A section of lines, as `skSection` takes it, through `points` and back to the first. */
const closed = (points: Point[]): string =>
    "[" + points.map(([x, y], i) => "[0, " + [x, y, ...points[(i + 1) % points.length]!].map((value) => number(round(value))).join(", ") + "]").join(", ") + "]";

const fsArray = (items: string[]): string => "[" + items.join(", ") + "]";

/**
 * A wheel whose model's reduction holds its rollers and hub together: its rollers and hub, as read off the model's
 * sections, in millimeters.
 */
export interface RollerLayout {
    roller: RollerShape;
    rows: Row[];
    /**
     * The hub's discs above its middle, from the middle out, each up to `top`. A disc's `volume` is its solids', where
     * they're measured one at a time: its model's layers are read otherwise.
     */
    hub: { radius: number; top: number; volume?: number }[];
}

export interface RollerWheelOptions {
    /** Built as `measured`'s mirror across XZ: a right handed mecanum wheel from its left handed one. */
    mirrored?: boolean;
    /** Its rollers and hub, where its reduction holds them together. */
    layout?: RollerLayout;
}

/** A roller wheel's fields: its rollers, its hub's profile and windows, and its bore. */
export function rollerWheelFields(measured: ModelMeasurements, wheel: CatalogWheel, { mirrored = false, layout }: RollerWheelOptions = {}): Record<string, string> {
    const roller = measured.rollers?.[0];
    if (roller === undefined && layout === undefined) throw new Error(`${wheel.model} has no rollers measured`);
    const shape = layout?.roller ?? rollerShape(roller!);
    // Turned so a roller is on X: its diameter is across X, which a row of an even count spans
    const measuredRows = layout?.rows ?? rows(roller!);
    const turned = measuredRows.map((row) => ({ ...row, angle: round(row.angle - measuredRows[0]!.angle) }));
    const all = mirrored ? turned.map((row) => ({ ...row, angle: 0 - row.angle, tilt: 0 - row.tilt })) : turned;
    const halfWidth = measured.width / 2;
    const hubTop = all.some((row) => rollerTop(shape, row) >= halfWidth - 0.01) ? 0 : halfWidth;
    const bore = boreArea(measured, wheel);
    const outerRadius = Math.max(...loopsOf(measured.outline).flat().map(([x]) => x));
    const found = (layout ? layoutBands(measured, layout.hub, shape, all).map((band) => widened(band, shape, all, bore, outerRadius)) : bands(measured, hubTop)).map((band) =>
        narrowed(band, shape, all, bore)
    );
    const windows: string[] = [];
    for (const band of found) {
        const ring = bandWindows(band, shape, all, bore, SAMPLE_STEP);
        if (ring === undefined) continue;
        const field = (bottom: number, top: number): string =>
            fsFields({
                inner: mm(round(ring.inner)),
                outer: mm(round(ring.outer)),
                spoke: mm(round(ring.spoke)),
                count: String(ring.count),
                innerFillet: mm(FILLET),
                outerFillet: mm(FILLET),
                angle: `${number(round((ring.angle * 180) / Math.PI))} * degree`,
                bottom: mm(round(bottom)),
                top: mm(round(top))
            });
        if (band.bottom === 0) windows.push(field(-band.top, band.top));
        else windows.push(field(band.bottom, band.top), field(-band.top, -band.bottom));
    }

    // Its profile in the XZ plane, round the bands' corners from the bottom face's middle to the top face's
    const upper: Point[] = found.flatMap((band): Point[] => [
        [band.radius, band.bottom],
        [band.radius, band.top]
    ]);
    const lower: Point[] = upper.map(([x, z]): Point => [x, -z]).reverse();
    const profile = ([[0, -found.at(-1)!.top], ...lower, ...upper, [0, found.at(-1)!.top]] as Point[]).filter(
        (point, i, points) => i === 0 || point[0] !== points[i - 1]![0] || point[1] !== points[i - 1]![1]
    );

    return {
        rollers: fsFields({
            radius: mm(shape.radius),
            endRadius: mm(shape.endRadius),
            half: mm(shape.half),
            axleRadius: mm(shape.axleRadius),
            axleHalf: mm(shape.axleHalf),
            gap: mm(GAP),
            rows: fsArray(
                all.map((row) =>
                    fsFields({
                        radius: mm(row.radius),
                        z: mm(row.z),
                        count: String(row.count),
                        angle: `${number(row.angle)} * degree`,
                        tilt: `${number(row.tilt)} * degree`
                    })
                )
            )
        }),
        profile: closed(profile),
        windows: fsArray(windows),
        bore: boreField(measured, wheel)
    };
}

