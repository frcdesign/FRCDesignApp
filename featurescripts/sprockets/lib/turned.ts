/**
 * A turned sprocket, built by `buildTurnedSprocket` (turnedSprocket.fs): its rows of teeth, and inside them a section
 * revolved about the axis, measured off the layers `measureLayers` reads from its STEP file: each layer's outer radius,
 * sloped down its coaxial cones. Its pockets are read off the layers' holes (lib/pockets.ts), and the marking grooves on
 * its hub's ends off where a layer's edge reaches into its bore. In inches.
 */

import { fsFields } from "../../../fs/src/cli/part-sets.ts";
import { inch, number } from "../../../fs/src/cli/tables.ts";
import type { MeasuredSprocket } from "../sprocketTables.ts";
import { arcCircle, entityPoints, groupPockets, pocketFields, readLoop, type Entity, type Placed, type PocketGroup, type Point } from "./pockets.ts";

type Cone = MeasuredSprocket["cones"][number];

/** How far past a sprocket's end a pocket through it is cut from, so its ends don't meet the faces. */
const PAST = 0.01;

const round = (value: number, places = 5): number => Math.round(value * 10 ** places) / 10 ** places;
const radius = ([x, y]: Point): number => Math.hypot(x, y);

/** Whether a cone is a countersink in the bore: facing in, near the bore's edge. */
export function isCountersink(cone: Cone, measured: MeasuredSprocket): boolean {
    return !cone.out && Math.min(...cone.radii) < measured.bore.circumscribed / 2 + 0.1;
}

/** A layer's outer radius: the furthest its outer edge reaches. */
function outerRadius(loop: Entity[]): number {
    return Math.max(
        ...loop.flatMap((entity) => {
            if (entity[0] === 2) return [radius([entity[1]!, entity[2]!]) + entity[3]!];
            if (entity[0] === 1) {
                const { center, radius: r } = arcCircle(entity);
                // An arc about the axis reaches its radius; any other, its points
                if (radius(center) < 0.01) return [radius(center) + r];
            }
            return entityPoints(entity).map(radius);
        })
    );
}

/**
 * The section revolved: its outer edge from bottom to top, as (radius, height) points, each layer's radius, sloped
 * down each cone on it (its outer chamfers), then back down the axis.
 */
export function turnedSection(measured: MeasuredSprocket): Point[] {
    const layers = measured.layers.filter((layer) => layer.faces.length).map((layer) => ({ bottom: layer.bottom, top: layer.top, radius: outerRadius(layer.faces[0]![0]!) }));
    const cones = measured.cones.filter((cone) => !isCountersink(cone, measured));
    const heights = [...new Set([...layers.flatMap((layer) => [layer.bottom, layer.top]), ...cones.flatMap((cone) => [cone.bottom, cone.top])].map((z) => round(z)))].sort((a, b) => a - b);
    const layerAt = (z: number) => layers.find((layer) => layer.bottom - 1e-6 <= z && z <= layer.top + 1e-6);
    const points: Point[] = [];
    for (let i = 0; i + 1 < heights.length; i++) {
        const [z0, z1] = [heights[i]!, heights[i + 1]!];
        const layer = layerAt((z0 + z1) / 2);
        if (!layer) continue;
        const cone = cones.find((each) => each.bottom - 1e-6 <= z0 && z1 <= each.top + 1e-6);
        // Down a cone, but no further out than its layer: a cone into the teeth is theirs
        const at = (z: number): number =>
            cone ? Math.min(cone.radii[0] + ((cone.radii[1] - cone.radii[0]) * (z - cone.bottom)) / (cone.top - cone.bottom), layer.radius + 0.005) : layer.radius;
        points.push([at(z0), z0], [at(z1), z1]);
    }
    // A step under 0.0001 in is measuring's error, and too short for a sketch
    const distinct: Point[] = [];
    for (const [r, z] of points.map(([r, z]): Point => [round(r), round(z)])) {
        const last = distinct[distinct.length - 1];
        if (!last || Math.hypot(r - last[0], z - last[1]) > 1e-4) distinct.push([r, z]);
    }
    const [bottom, top] = [distinct[0]![1], distinct[distinct.length - 1]![1]];
    return [[0, bottom], ...distinct, [0, top]];
}

/**
 * A layer's marking groove, where its outer edge reaches in to its bore: the groove's sides, two lines along it either
 * side of a line through the axis.
 */
function readGroove(loop: Entity[], outer: number): Placed | undefined {
    const inner = Math.min(...loop.flatMap((entity) => entityPoints(entity)).map(radius));
    if (inner > 0.8 * outer) return undefined;
    const sides = loop
        .filter((entity) => entity[0] === 0)
        .map((line) => {
            const [a, b] = entityPoints(line) as [Point, Point];
            const [near, far] = radius(a) < radius(b) ? [a, b] : [b, a];
            const d: Point = [far[0] - near[0], far[1] - near[1]];
            const l = Math.hypot(...d);
            const middle: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
            return { angle: (Math.atan2(d[1], d[0]) * 180) / Math.PI, offset: (near[0] * d[1] - near[1] * d[0]) / l, radial: Math.abs(middle[0] * d[0] + middle[1] * d[1]) / l / radius(middle) };
        })
        .filter((side) => side.radial > 0.95);
    for (let i = 0; i < sides.length; i++) {
        for (let j = i + 1; j < sides.length; j++) {
            const [a, b] = [sides[i]!, sides[j]!];
            if (Math.abs(a.angle - b.angle) < 1 && a.offset * b.offset < 0 && Math.abs(Math.abs(a.offset) - Math.abs(b.offset)) < 0.002) {
                return { shape: { shape: "groove", width: round(Math.abs(a.offset) + Math.abs(b.offset), 4), reach: round(outer + PAST, 4) }, angle: round((a.angle + b.angle) / 2, 2) };
            }
        }
    }
    return undefined;
}

/** A turned sprocket's pockets and grooves, through its ends where they reach them. */
export function turnedPockets(measured: MeasuredSprocket): PocketGroup[] {
    const slices = measured.layers
        .filter((layer) => layer.faces.length)
        .map((layer) => {
            const [outer, ...holes] = layer.faces[0]!;
            const groove = readGroove(outer!, outerRadius(outer!));
            return { bottom: layer.bottom, top: layer.top, placed: [...holes.map((loop) => readLoop(loop)), ...(groove ? [groove] : [])] };
        });
    const [bottom, top] = sprocketEnds(measured);
    return groupPockets(slices).map((group) => ({
        ...group,
        bottom: group.bottom <= bottom + 1e-6 ? round(bottom - PAST) : group.bottom,
        top: group.top >= top - 1e-6 ? round(top + PAST) : group.top
    }));
}

/** A measured sprocket's ends: its lowest and highest faces. */
export function sprocketEnds(measured: MeasuredSprocket): [number, number] {
    return [
        Math.min(...measured.layers.map((layer) => layer.bottom), ...measured.rows.map((row) => row.bottom)),
        Math.max(...measured.layers.map((layer) => layer.top), ...measured.rows.map((row) => row.top))
    ];
}

/** A turned sprocket's geometry, as `buildTurnedSprocket` takes it: its rows, core, section and pockets. */
export function turnedFields(measured: MeasuredSprocket): Record<string, string> {
    const rows = measured.rows.map((row) =>
        fsFields({
            bottom: inch(row.bottom),
            top: inch(row.top),
            ...(row.chamfer ? { chamfer: fsFields({ axial: inch(row.chamfer[0]), radial: inch(row.chamfer[1]) }) } : {})
        })
    );
    const pockets = turnedPockets(measured);
    return {
        builder: '"turned"',
        rows: "[" + rows.join(", ") + "]",
        core: inch(measured.core),
        section: "[" + turnedSection(measured).map(([r, z]) => `vector(${number(r)}, ${number(z)}) * inch`).join(", ") + "]",
        ...(pockets.length ? { pockets: pocketFields(pockets) } : {})
    };
}
