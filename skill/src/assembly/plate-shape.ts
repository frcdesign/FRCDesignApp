import { cross, dot, frame, norm, scale, sub, type Vec3 } from "./frames.ts";
import type { Mesh } from "./geometry.ts";
import type { PlateShape } from "./scene.ts";

/** The thickest a team cuts as a plate, in millimeters. */
const THICKEST = 20;
/** The least across, or it's a washer or spacer, in millimeters. */
const LEAST_ACROSS = 20;
/** How many times as wide as it's thick a plate is at least. */
const FLATNESS = 3;
/** The most of its surface that's neither flat nor straight through, such as countersinks. */
const MOST_SLOPED = 0.1;
/** The least one side's outline is of the other's, or it's an angle or a channel. */
const LEAST_ALIKE = 0.6;
const PARALLEL = 0.9999;
const SQUARE = 0.01;
/** In millimeters. */
const SAME_PLACE = 0.01;
/** How many ways across it's measured. */
const WAYS = 36;

interface Triangle {
    corners: [Vec3, Vec3, Vec3];
    /** Out of the part. */
    normal: Vec3;
    area: number;
}

const known = new WeakMap<Mesh, { shape?: PlateShape }>();

/** A flat part of one thickness, however it was modeled. None for anything else. */
export function plateShapeOf(mesh: Mesh): PlateShape | undefined {
    const found = known.get(mesh) ?? { shape: measured(mesh) };
    known.set(mesh, found);
    return found.shape;
}

function measured(mesh: Mesh): PlateShape | undefined {
    const triangles = trianglesOf(mesh);
    const normal = widestWay(triangles);
    if (!normal) return undefined;
    let low = Infinity;
    let high = -Infinity;
    let whole = 0;
    let sloped = 0;
    let volume = 0;
    for (const { corners, normal: out, area } of triangles) {
        for (const corner of corners) {
            const height = dot(corner, normal);
            low = Math.min(low, height);
            high = Math.max(high, height);
        }
        const facing = Math.abs(dot(out, normal));
        if (facing > SQUARE && facing < PARALLEL) sloped += area;
        whole += area;
        volume += (dot(corners[0], out) * area) / 3;
    }
    const thickness = high - low;
    if (thickness > THICKEST || sloped > MOST_SLOPED * whole) return undefined;

    const [larger, smaller] = [low, high]
        .map((height) =>
            outlineOf(
                triangles.filter(({ corners }) =>
                    corners.every(
                        (corner) =>
                            Math.abs(dot(corner, normal) - height) < SAME_PLACE
                    )
                ),
                normal
            )
        )
        .sort((a, b) => b.area - a.area);
    if (smaller.area < LEAST_ALIKE * larger.area) return undefined;
    // A belt, chain or bushing is a rim on its side
    if (larger.rim < thickness) return undefined;
    if (larger.across < Math.max(LEAST_ACROSS, FLATNESS * thickness)) {
        return undefined;
    }
    return {
        thickness,
        normal,
        area: larger.area,
        cutAway: Math.max(0, 1 - volume / (larger.area * thickness))
    };
}

function trianglesOf({ triangles: t, normals: n }: Mesh): Triangle[] {
    const found: Triangle[] = [];
    for (let i = 0; i < t.length; i += 9) {
        const at = (k: number): Vec3 => [t[i + k], t[i + k + 1], t[i + k + 2]];
        const [a, b, c] = [at(0), at(3), at(6)];
        const turned = cross(sub(b, a), sub(c, a));
        const size = norm(turned);
        if (size < 1e-9) continue;
        const flat = scale(turned, 1 / size);
        const isOut = dot(flat, [n[i / 3], n[i / 3 + 1], n[i / 3 + 2]]) >= 0;
        found.push({
            corners: isOut ? [a, b, c] : [a, c, b],
            normal: isOut ? flat : scale(flat, -1),
            area: size / 2
        });
    }
    return found;
}

/** The way most of its surface faces, up rather than down. */
function widestWay(triangles: readonly Triangle[]): Vec3 | undefined {
    let best: { area: number; way: Vec3 } | undefined;
    const areas = new Map<number, { area: number; way: Vec3 }>();
    for (const { normal, area } of triangles) {
        const largest = normal.reduce((a, b) =>
            Math.abs(b) > Math.abs(a) + 1e-6 ? b : a
        );
        const way = largest < 0 ? scale(normal, -1) : normal;
        // Its three numbers to a thousandth, as one
        const key = way.reduce(
            (sum, value) => sum * 4096 + Math.round(value * 1000) + 1000,
            0
        );
        const found = areas.get(key) ?? { area: 0, way };
        found.area += area;
        areas.set(key, found);
        if (!best || found.area > best.area) best = found;
    }
    return best?.way;
}

/** Inside a flat face's outermost edge: its area, holes and all, its least distance across, and how wide what goes around its largest hole is. */
function outlineOf(
    face: readonly Triangle[],
    normal: Vec3
): { area: number; across: number; rim: number } {
    // An edge between two of its triangles is in both, once each way
    const edges = new Map<string, [Vec3, Vec3]>();
    const nameOf = (point: Vec3) =>
        point.map((value) => Math.round(value * 1000) + 0).join();
    for (const { corners } of face) {
        for (const [i, from] of corners.entries()) {
            const to = corners[(i + 1) % 3];
            const [a, b] = [nameOf(from), nameOf(to)];
            if (!edges.delete(`${b} ${a}`)) edges.set(`${a} ${b}`, [from, to]);
        }
    }
    const loopOf = new Map<string, string>();
    const rootOf = (name: string): string => {
        let root = name;
        while (loopOf.has(root)) root = loopOf.get(root)!;
        return root;
    };
    for (const [from, to] of edges.values()) {
        const [a, b] = [rootOf(nameOf(from)), rootOf(nameOf(to))];
        if (a !== b) loopOf.set(a, b);
    }
    const loops = Map.groupBy(edges.values(), ([from]) => rootOf(nameOf(from)));
    const { x, y } = frame([0, 0, 0], normal);
    const [outer, hole] = [...loops.values()]
        .map((each) => ({
            edges: each,
            area:
                Math.abs(
                    each.reduce(
                        (sum, [from, to]) => sum + dot(cross(from, to), normal),
                        0
                    )
                ) / 2
        }))
        .sort((a, b) => b.area - a.area);
    if (!outer) return { area: 0, across: 0, rim: 0 };
    const flat = outer.edges.map(([from]) => [dot(from, x), dot(from, y)]);
    const widths = Array.from({ length: WAYS }, (_, i) => {
        const turn = (i * Math.PI) / WAYS;
        let least = Infinity;
        let most = -Infinity;
        for (const [across, up] of flat) {
            const at = across * Math.cos(turn) + up * Math.sin(turn);
            least = Math.min(least, at);
            most = Math.max(most, at);
        }
        return most - least;
    });
    return {
        area: outer.area,
        across: Math.min(...widths),
        rim: hole ? (outer.area - hole.area) / lengthOf(hole.edges) : Infinity
    };
}

function lengthOf(edges: readonly [Vec3, Vec3][]): number {
    return edges.reduce((sum, [from, to]) => sum + norm(sub(to, from)), 0);
}
