/**
 * Wheels with a crowned tread over a recessed, pocketed hub, built by `buildStealthWheel` (stealthWheel.fs): AndyMark's
 * Stealth wheels, recessed on one face; The Thrifty Bot's 3 in solid wheel, recessed and pocketed from both; and REV's
 * 2 in ION grip wheels, a rim on a wider hub.
 */

import type { CutLayer, SectionFace } from "../../../fs/src/cli/reduce-model.ts";
import type { SectionEntity } from "../../core/lib/sections.ts";
import { faceArea, faceCentroid, joined, polygon } from "../../core/lib/sections.ts";
import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { mm, number } from "../../../fs/src/cli/tables.ts";
import type { ModelMeasurements } from "../wheelTables.ts";
import { boreField, innerRadius, outlinePoints, round, roundNubBoreField } from "./common.ts";
import type { WheelKind } from "./kind.ts";

type Point = [number, number];

const EPSILON = 0.001;
const degrees = (radians: number): string => `${number(round((radians * 180) / Math.PI))} * degree`;
const list = (items: string[]): string => "[" + items.join(", ") + "]";
const middle = (layer: CutLayer): number => (layer.bottom + layer.top) / 2;
const thickness = (layer: CutLayer): number => layer.top - layer.bottom;

/** The circle through three points, or none for points in a line. */
function circleThrough([ax, ay]: Point, [bx, by]: Point, [cx, cy]: Point): { center: Point; radius: number } | undefined {
    const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    if (Math.abs(d) < 1e-9) return undefined;
    const [a, b, c] = [ax * ax + ay * ay, bx * bx + by * by, cx * cx + cy * cy];
    const center: Point = [(a * (by - cy) + b * (cy - ay) + c * (ay - by)) / d, (a * (cx - bx) + b * (ax - cx) + c * (bx - ax)) / d];
    return { center, radius: Math.hypot(ax - center[0], ay - center[1]) };
}

/** An entity's start, middle and end. */
function threePoints(entity: SectionEntity): [Point, Point, Point] | undefined {
    if ("arc" in entity) return [entity.arc.slice(0, 2), entity.arc.slice(2, 4), entity.arc.slice(4)] as [Point, Point, Point];
    if ("spline" in entity) return [entity.spline[0]!, entity.spline[Math.floor(entity.spline.length / 2)]!, entity.spline.at(-1)!];
    return undefined;
}

/** A least squares line through (z, value) pairs, weighted, at `z`. */
function fitAt(samples: [number, number, number][], z: number): number {
    const total = samples.reduce((sum, [, , weight]) => sum + weight, 0);
    const meanZ = samples.reduce((sum, [x, , weight]) => sum + x * weight, 0) / total;
    const meanValue = samples.reduce((sum, [, y, weight]) => sum + y * weight, 0) / total;
    const spread = samples.reduce((sum, [x, , weight]) => sum + weight * (x - meanZ) ** 2, 0);
    const slope = spread === 0 ? 0 : samples.reduce((sum, [x, y, weight]) => sum + weight * (x - meanZ) * (y - meanValue), 0) / spread;
    return meanValue + slope * (z - meanZ);
}

/** The rim, crown and hub, from the outline, assumed alike on both faces. */
function profileFields(measured: ModelMeasurements): Record<string, string> {
    const half = measured.width / 2;
    const points = outlinePoints(measured.outline);
    const apex = Math.max(...points.map(([x]) => x));
    // The crown runs from the apex to its edge in a line
    const crown = measured.outline
        .flat(2)
        .flatMap((entity) => ("line" in entity ? [[entity.line.slice(0, 2), entity.line.slice(2)] as Point[]] : []))
        .map((ends) => ends.sort((a, b) => b[0] - a[0]))
        .find(([top, other]) => Math.abs(top![0] - apex) < EPSILON && other![1] > EPSILON);
    if (crown === undefined) throw new Error("Its outline has no crown");
    const [edgeRadius, edgeHeight] = crown[1]!;
    const rim = points.filter(([x]) => x > edgeRadius - 3);
    const rimHalf = Math.max(...rim.map(([, z]) => Math.abs(z)));
    const faceRadius = Math.max(...points.filter(([, z]) => Math.abs(Math.abs(z) - rimHalf) < EPSILON).map(([x]) => x));
    const fields: Record<string, string> = {
        diameter: mm(measured.diameter),
        width: mm(measured.width),
        rimWidth: mm(round(2 * rimHalf)),
        faceDiameter: mm(round(2 * faceRadius)),
        edgeDiameter: mm(round(2 * edgeRadius)),
        edgeWidth: mm(round(2 * edgeHeight))
    };
    if (rimHalf < half - EPSILON) {
        fields.hubDiameter = mm(round(2 * Math.max(...points.filter(([, z]) => Math.abs(Math.abs(z) - half) < EPSILON).map(([x]) => x))));
        fields.hubBaseDiameter = mm(round(2 * Math.min(...points.filter(([x, z]) => x > innerRadius(measured) + EPSILON && Math.abs(Math.abs(z) - rimHalf) < EPSILON).map(([x]) => x))));
    }
    return fields;
}

interface Recess {
    side: 1 | -1;
    floor: number;
    fields: string;
}

/**
 * Each face's recess: an annulus from its cuts, its walls drafted as fit through each layer's. A wavy wall is taken as
 * a circle of the same area.
 */
function recesses(measured: ModelMeasurements): Recess[] {
    const half = measured.width / 2;
    const bore = innerRadius(measured);
    const found = new Map<1 | -1, [CutLayer, number, number][]>();
    for (const layer of measured.cuts) {
        for (const face of layer.faces) {
            if (face.length !== 2 || Math.hypot(...faceCentroid(face)) > 0.5) continue;
            const radii = polygon(joined(face[0]!)).map(([x, y]) => Math.hypot(x, y));
            const outer = Math.max(...radii);
            const inner = Math.sqrt(outer ** 2 - faceArea(face) / Math.PI);
            const least = Math.min(...face.flatMap((loop) => polygon(joined(loop))).map(([x, y]) => Math.hypot(x, y)));
            if (least < bore + 1 || outer > measured.diameter / 2 - 1) continue;
            const side = middle(layer) > 0 ? 1 : -1;
            found.set(side, [...(found.get(side) ?? []), [layer, inner, outer]]);
        }
    }
    return [...found].map(([side, layers]) => {
        const reach = Math.max(...layers.map(([layer]) => (side > 0 ? layer.top : -layer.bottom)));
        const depth = half - Math.min(...layers.map(([layer]) => (side > 0 ? layer.bottom : -layer.top)));
        if (Math.abs(reach - half) > EPSILON) throw new Error("A recess doesn't reach its face");
        const at = (index: 1 | 2, z: number): number => round(fitAt(layers.map((found) => [middle(found[0]), found[index], thickness(found[0])]), z));
        const [face, floor] = [side * half, side * (half - depth)];
        return {
            side,
            floor,
            fields: fsFields({
                side: String(side),
                depth: mm(round(depth)),
                inner: mm(at(1, face)),
                outer: mm(at(2, face)),
                innerFloor: mm(at(1, floor)),
                outerFloor: mm(at(2, floor))
            })
        };
    });
}

interface Hole {
    center: Point;
    diameter: number;
}

/** The holes round the bore: each a circle through the cuts, its diameter averaged over them. */
function holes(measured: ModelMeasurements): Hole[] {
    const found = new Map<string, { center: Point; area: number; length: number }>();
    for (const layer of measured.cuts) {
        for (const face of layer.faces) {
            const [loop] = face;
            if (face.length !== 1 || loop!.length !== 1 || !("circle" in loop![0]!)) continue;
            const [x, y, radius] = loop![0]!.circle;
            if (Math.hypot(x, y) < 0.5) continue;
            const key = `${Math.round(x * 10)},${Math.round(y * 10)}`;
            const hole = found.get(key) ?? { center: [x, y], area: 0, length: 0 };
            hole.area += radius * thickness(layer);
            hole.length += thickness(layer);
            found.set(key, hole);
        }
    }
    return [...found.values()]
        .sort((a, b) => Math.atan2(a.center[1], a.center[0]) - Math.atan2(b.center[1], b.center[0]))
        .map(({ center, area, length }) => ({ center, diameter: (2 * area) / length }));
}

const holeField = ({ center, diameter }: Hole): string =>
    fsFields({
        distance: mm(round(Math.hypot(...center))),
        angle: degrees(Math.atan2(center[1], center[0])),
        diameter: mm(round(diameter))
    });

/** A layer's pockets: alike faces of one loop between the bore and the tread. */
function pocketFaces(measured: ModelMeasurements, layer: CutLayer): SectionFace[] {
    const faces = layer.faces.filter((face) => {
        if (face.length !== 1 || face[0]!.some((entity) => "circle" in entity)) return false;
        const radii = polygon(joined(face[0]!)).map(([x, y]) => Math.hypot(x, y));
        return Math.min(...radii) > innerRadius(measured) + 2 && Math.max(...radii) < measured.diameter / 2 - 2;
    });
    return faces.length >= 3 ? faces : [];
}

/**
 * The pockets, as `windowSection` draws them, from the section nearest the mean of their first run of layers, less a
 * boss round each hole they reach. Each run opens onto a recess's floor, and is as deep as gives its volume: a fillet
 * at its floor is folded into its depth.
 */
function pocketFields(measured: ModelMeasurements, floors: number[], holes: Hole[]): string | undefined {
    const layers = measured.cuts.map((layer) => ({ layer, faces: pocketFaces(measured, layer) })).filter(({ faces }) => faces.length);
    if (!layers.length) return undefined;
    const runs: (typeof layers)[] = [];
    for (const found of layers) {
        const last = runs.at(-1);
        if (last && Math.abs(last.at(-1)!.layer.top - found.layer.bottom) < EPSILON) last.push(found);
        else runs.push([found]);
    }
    const half = measured.width / 2;
    const area = (found: (typeof layers)[number]): number => found.faces.reduce((sum, face) => sum + faceArea(face), 0);
    const volume = (run: typeof layers): number => run.reduce((sum, found) => sum + thickness(found.layer) * area(found), 0);
    // The section nearest the run's mean
    const representative = (run: typeof layers) => {
        const mean = volume(run) / (run.at(-1)!.layer.top - run[0]!.layer.bottom);
        return run.reduce((best, found) => (Math.abs(area(found) - mean) < Math.abs(area(best) - mean) ? found : best));
    };
    const depths = runs.map((run) => {
        const [bottom, top] = [run[0]!.layer.bottom, run.at(-1)!.layer.top];
        const depth = volume(run) / area(representative(run));
        // Open to the face, past the recess, so the cut shares no face with it
        if (floors.some((floor) => Math.abs(floor - top) < EPSILON)) return [top - depth, half];
        if (floors.some((floor) => Math.abs(floor - bottom) < EPSILON)) return [-half, bottom + depth];
        throw new Error(`Pockets from ${bottom} to ${top} mm open onto no recess`);
    });

    const { faces } = representative(runs[0]!);
    const count = faces.length;
    const pitch = (2 * Math.PI) / count;
    const [cx, cy] = faceCentroid(faces[0]!);
    const turns = Math.atan2(cy, cx) / pitch;
    const angle = (turns - Math.round(turns)) * pitch;
    const sides: number[] = [];
    const fillets: [number, number][] = [];
    const bosses: number[] = [];
    const radii = faces.flatMap((face) => polygon(joined(face[0]!)).map(([x, y]) => Math.hypot(x, y)));
    const [inner, outer] = [Math.min(...radii), Math.max(...radii)];
    for (const face of faces) {
        const [fx, fy] = faceCentroid(face);
        const turn = -Math.atan2(fy, fx);
        const turned = ([x, y]: Point): Point => [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn)];
        for (const entity of face[0]!) {
            if ("line" in entity) {
                const [a, b] = [turned(entity.line.slice(0, 2) as Point), turned(entity.line.slice(2) as Point)];
                // A side runs alongside the spoke past it, half a pitch round from the pocket's middle
                const spoke = (Math.sign(a[1] + b[1]) * pitch) / 2;
                const along = Math.atan2(b[1] - a[1], b[0] - a[0]);
                if (Math.abs(Math.sin(along - spoke)) > Math.sin((5 * Math.PI) / 180)) continue;
                const mid: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
                sides.push(Math.abs(mid[0] * Math.sin(spoke) - mid[1] * Math.cos(spoke)));
                continue;
            }
            const points = threePoints(entity);
            const circle = points && circleThrough(...points);
            if (!points || !circle) continue;
            const [ox, oy] = circle.center;
            if (holes.some(({ center: [hx, hy] }) => Math.hypot(hx - ox, hy - oy) < 0.5)) {
                bosses.push(2 * circle.radius);
                continue;
            }
            // A corner's fillet, at the hub or the rim; others join a boss to a side
            const radius = points.reduce((sum, [x, y]) => sum + Math.hypot(x, y), 0) / 3;
            const near = (outer - inner) / 4;
            if (circle.radius > near) continue;
            if (radius < inner + near) fillets.push([0, circle.radius]);
            else if (radius > outer - near) fillets.push([1, circle.radius]);
        }
    }
    if (!sides.length) throw new Error("Its pockets have no straight sides");
    const fillet = (which: number): number => {
        const found = fillets.filter(([at]) => at === which).map(([, radius]) => radius);
        return found.length ? round(found.reduce((sum, radius) => sum + radius, 0) / found.length) : 0;
    };
    return fsFields({
        count: String(count),
        angle: degrees(angle),
        inner: mm(round(inner)),
        outer: mm(round(outer)),
        spoke: mm(round((2 * sides.reduce((sum, side) => sum + side, 0)) / sides.length)),
        innerFillet: mm(fillet(0)),
        outerFillet: mm(fillet(1)),
        ...(bosses.length ? { boss: mm(round(bosses.reduce((sum, boss) => sum + boss, 0) / bosses.length)) } : {}),
        depths: list(depths.map(([bottom, top]) => fsFields({ bottom: mm(round(bottom!)), top: mm(round(top!)) })))
    });
}

export const STEALTH: WheelKind = {
    id: "stealth",
    models: [
        "am/am-3155",
        "am/am-3436",
        "am/am-3156",
        "am/am-3664",
        "am/am-4716",
        "am/am-4717",
        "am/am-4718",
        "am/am-4719",
        "am/am-2647",
        "am/am-3435",
        "am/am-2648",
        "am/am-3665",
        "ttb/solid-3in",
        "rev/REV-21-2044",
        "rev/REV-21-2043",
        "rev/REV-21-2026"
    ],
    fields(measured, wheel) {
        const found = recesses(measured);
        const through = holes(measured);
        const pockets = pocketFields(
            measured,
            found.map((recess) => recess.floor),
            through
        );
        return {
            ...profileFields(measured),
            recesses: list(found.map((recess) => recess.fields)),
            ...(pockets ? { pockets } : {}),
            holes: list(through.map(holeField)),
            bore: wheel.bore === "NUB_8MM" ? roundNubBoreField(measured) : boreField(measured, wheel)
        };
    },
    tolerance: 0.01
};
