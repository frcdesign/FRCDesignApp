/**
 * Flywheels, built by `buildFlywheel` (flywheel.fs): a flat disc, chamfered on its bottom edge, with its bore, bolt
 * patterns, rings cut round its hub, windows between spokes and nut pockets, each read off its model's cuts.
 */

import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { mm, number } from "../../../fs/src/cli/tables.ts";
import { inside, polygon, sectionEntity, type SectionEntity } from "../../core/lib/sections.ts";
import type { ModelMeasurements } from "../wheelTables.ts";
import { boreField, outlineBoreField, outlinePoints, round } from "./common.ts";
import type { WheelKind } from "./kind.ts";

type Point = [number, number];
type Arc = [number, number, number, number, number, number];

const degrees = (value: number): string => `${number(Math.round(value * 100) / 100)} * degree`;
const list = (items: string[]): string => "[" + items.join(", ") + "]";
const section = (loop: SectionEntity[]): string => list(loop.map(sectionEntity));

/** The center and radius of the circle through an arc's three points. */
function arcCircle(arc: Arc): { center: Point; radius: number } {
    const [ax, ay, bx, by, cx, cy] = arc;
    const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    const ux = ((ax ** 2 + ay ** 2) * (by - cy) + (bx ** 2 + by ** 2) * (cy - ay) + (cx ** 2 + cy ** 2) * (ay - by)) / d;
    const uy = ((ax ** 2 + ay ** 2) * (cx - bx) + (bx ** 2 + by ** 2) * (ax - cx) + (cx ** 2 + cy ** 2) * (bx - ax)) / d;
    return { center: [ux, uy], radius: Math.hypot(ax - ux, ay - uy) };
}

const angleOf = ([x, y]: Point): number => (Math.atan2(y, x) * 180) / Math.PI;
const modulo = (angle: number, period: number): number => ((angle % period) + period) % period;
/** An angle in [0, `period`), to a hundredth of a degree. */
const within = (angle: number, period: number): number => modulo(Math.round(modulo(angle, period) * 100) / 100, period);

function rotated(entity: SectionEntity, angle: number): SectionEntity {
    const [c, s] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
    const turn = (values: number[]): number[] => values.flatMap((_, i) => (i % 2 ? [] : [round(values[i]! * c - values[i + 1]! * s), round(values[i]! * s + values[i + 1]! * c)]));
    if ("line" in entity) return { line: turn(entity.line) as [number, number, number, number] };
    if ("arc" in entity) return { arc: turn(entity.arc) as Arc };
    if ("circle" in entity) return { circle: [...turn(entity.circle.slice(0, 2)), entity.circle[2]] as [number, number, number] };
    return { spline: entity.spline.map((point) => turn(point) as Point) };
}

/** A loop with each entity starting where the one before ends: the model's ends can miss by a micron, leaving it open. */
function closed(loop: SectionEntity[]): SectionEntity[] {
    return loop.map((entity, i) => {
        const before = loop.at(i - 1)!;
        const end = "line" in before ? before.line.slice(2) : "arc" in before ? before.arc.slice(4) : undefined;
        if (end === undefined) return entity;
        if ("line" in entity) return { line: [end[0]!, end[1]!, entity.line[2], entity.line[3]] };
        if ("arc" in entity) return { arc: [end[0]!, end[1]!, ...entity.arc.slice(2)] as Arc };
        return entity;
    });
}

const isOriginCircle = (loop: SectionEntity[]): boolean => loop.length === 1 && "circle" in loop[0]! && Math.hypot(loop[0].circle[0], loop[0].circle[1]) < 0.01;
/** An arc about the axis: all three of its points as far from it, to a hundredth of a millimeter. */
const isOriginArc = (entity: SectionEntity): entity is { arc: Arc } => {
    if (!("arc" in entity)) return false;
    const [a, b, c] = [0, 2, 4].map((i) => Math.hypot(entity.arc[i]!, entity.arc[i + 1]!));
    return Math.abs(a! - b!) < 0.01 && Math.abs(b! - c!) < 0.01;
};
const originArcs = (loop: SectionEntity[]) => loop.filter(isOriginArc);

interface Hole {
    pitch: number;
    diameter: number;
    angle: number;
}

/** Holes on one circle as patterns of evenly spaced holes: all of them, or every other one. */
function boltPatterns(holes: Hole[], model: string): string[] {
    const sorted = [...holes].sort((a, b) => modulo(a.angle, 360) - modulo(b.angle, 360));
    const evenly = (group: Hole[]): boolean =>
        group.every((hole) => {
            const off = modulo(hole.angle - group[0]!.angle, 360 / group.length);
            return Math.min(off, 360 / group.length - off) < 0.05;
        });
    const groups = evenly(sorted) ? [sorted] : [sorted.filter((_, i) => i % 2 === 0), sorted.filter((_, i) => i % 2 === 1)];
    if (!groups.every(evenly)) throw new Error(`${model}'s holes on a ${sorted[0]!.pitch} mm circle aren't evenly spaced`);
    return groups.map((group) =>
        fsFields({
            count: String(group.length),
            radius: mm(group[0]!.pitch),
            diameter: mm(group[0]!.diameter),
            angle: degrees(within(group[0]!.angle, 360 / group.length))
        })
    );
}

/** A window between spokes, as `cutWindows` (wheelGeometry.fs) takes it, from its loops in one layer. */
function windowsField(loops: SectionEntity[][], bottom: number, top: number): string {
    const loop = loops[0]!;
    const arcs = originArcs(loop);
    const radii = arcs.map(({ arc }) => Math.hypot(arc[2], arc[3]));
    const [inner, outer] = [Math.min(...radii), Math.max(...radii)];
    const rim = arcs[radii.indexOf(outer)]!;
    const side = loop.find((entity) => "line" in entity) as { line: [number, number, number, number] };
    const [x1, y1, x2, y2] = side.line;
    const spoke = (2 * Math.abs(x1 * y2 - x2 * y1)) / Math.hypot(x2 - x1, y2 - y1);
    const fillets = loop.flatMap((entity) => {
        if (!("arc" in entity) || isOriginArc(entity)) return [];
        const { arc } = entity as { arc: Arc };
        return [{ radius: arcCircle(arc).radius, at: Math.hypot(arc[2], arc[3]) }];
    });
    const fillet = (atHub: boolean): number => fillets.find(({ at }) => at < (inner + outer) / 2 === atHub)?.radius ?? 0;
    return fsFields({
        count: String(loops.length),
        angle: degrees(within(angleOf([rim.arc[2]!, rim.arc[3]!]), 360 / loops.length)),
        inner: mm(round(inner)),
        outer: mm(round(outer)),
        spoke: mm(round(spoke)),
        innerFillet: mm(round(fillet(true))),
        outerFillet: mm(round(fillet(false))),
        bottom: mm(bottom),
        top: mm(top)
    });
}

/** A ring of pockets in one layer: one's section, turned onto X, and how many there are. */
function pocketsField(loops: SectionEntity[][], bottom: number, top: number): string {
    const points = polygon(loops[0]!);
    const angle = Math.round(angleOf([points.reduce((sum, [x]) => sum + x, 0), points.reduce((sum, [, y]) => sum + y, 0)]) * 100) / 100;
    return fsFields({
        count: String(loops.length),
        angle: degrees(within(angle, 360 / loops.length)),
        section: section(closed(loops[0]!.map((entity) => rotated(entity, -angle)))),
        bottom: mm(bottom),
        top: mm(top)
    });
}

export const FLYWHEEL: WheelKind = {
    id: "flywheel",
    models: [
        "doc/sds-brass-flywheel",
        "doc/stealth-flywheel-3in",
        "doc/stealth-flywheel-4in",
        "doc/ttb-solid-rubber-flywheel-3in",
        "doc/swyft-steel-flywheel-72mm",
        "doc/swyft-steel-flywheel-96mm",
        "doc/swyft-steel-flywheel-4in"
    ],
    fields(measured: ModelMeasurements, wheel) {
        const model = wheel.model;
        const half = measured.width / 2;
        const radius = measured.diameter / 2;
        // Its chamfer: how far in from its rim its bottom face ends
        const bottomRim = Math.max(...outlinePoints(measured.outline).filter(([, z]) => Math.abs(z + half) < 0.001).map(([x]) => x));
        let bore: string | undefined;
        const holes = new Map<string, Hole>();
        const rings: string[] = [];
        const windows: string[] = [];
        const pockets: string[] = [];
        for (const layer of measured.cuts) {
            const windowLoops: SectionEntity[][] = [];
            const pocketLoops: SectionEntity[][] = [];
            for (const [outside, ...rest] of layer.faces) {
                if (isOriginCircle(outside!)) {
                    // A ring round the hub, unless it's empty
                    const [outer, inner] = [outside![0]!, rest[0]![0]!].map((entity) => (entity as { circle: number[] }).circle[2]!);
                    if (outer! - inner! > 0.01) rings.push(fsFields({ inner: mm(inner!), outer: mm(outer!), bottom: mm(layer.bottom), top: mm(layer.top) }));
                } else if (inside([0, 0], polygon(outside!))) {
                    bore ??= outlineBoreField(closed(outside!));
                } else if (outside!.length === 1 && "circle" in outside![0]!) {
                    const [x, y, r] = outside![0].circle;
                    const pitch = round(Math.hypot(x, y));
                    holes.set(`${x.toFixed(2)},${y.toFixed(2)}`, { pitch, diameter: round(2 * r), angle: angleOf([x, y]) });
                } else if (originArcs(outside!).length) {
                    windowLoops.push(outside!);
                } else {
                    pocketLoops.push(outside!);
                }
            }
            if (windowLoops.length) windows.push(windowsField(windowLoops, layer.bottom, layer.top));
            if (pocketLoops.length) pockets.push(pocketsField(pocketLoops, layer.bottom, layer.top));
        }
        const circles = new Map<string, Hole[]>();
        for (const hole of holes.values()) {
            const key = `${hole.pitch.toFixed(2)},${hole.diameter.toFixed(2)}`;
            circles.set(key, [...(circles.get(key) ?? []), hole]);
        }
        return {
            diameter: mm(measured.diameter),
            width: mm(measured.width),
            chamfer: mm(round(radius - bottomRim)),
            bore: bore ?? boreField(measured, wheel),
            holes: list([...circles.values()].flatMap((group) => boltPatterns(group, model))),
            rings: list(rings),
            windows: list(windows),
            pockets: list(pockets)
        };
    },
    tolerance: 0.01
};
