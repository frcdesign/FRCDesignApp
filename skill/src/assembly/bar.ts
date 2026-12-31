/** Whether a part from CAD is a length of bar or tube, by its shape. */
import {
    add,
    cross,
    dot,
    type Frame,
    norm,
    scale,
    sub,
    unit,
    type Vec3
} from "./frames.ts";
import type { Mesh } from "./geometry.ts";

export interface Bar {
    profile: "hex" | "round" | "rectangle";
    isHollow: boolean;
    /** Along its Z, from its start, with X out of one of its flats. */
    at: Frame;
    /** In millimeters: how long it is, and how far across its flats. */
    long: number;
    across: [number, number];
}

/** How much of its surface has to be along it: the rest is its ends, taps and holes across. */
const LEAST_ALONG = 0.85;
/** How far its middle can be from its box's, or it's an angle or a channel, as a share of its width. */
const OFF_MIDDLE = 0.05;
/** How alike the ways its sides face are, from 0 where they're all around to 1 where they're a rectangle's or a hexagon's. */
const SQUARE = 0.98;
const NOT_SQUARE = 0.2;
const SIX_SIDED = 0.15;
/** How far a hexagon's corners are out, of half its width across flats. Shafts' are often cut down a little. */
const HEX_CORNERS = [1.03, 1.17];
const ROUND_CORNERS = 1.02;
/** How full of material a box around a tube is at most, and one around a bar at least. */
const TUBE_FILL = 0.6;
const BAR_FILL = 0.45;

const known = new WeakMap<Mesh, { bar?: Bar }>();

export function barOf(mesh: Mesh): Bar | undefined {
    const found = known.get(mesh) ?? { bar: measured(mesh) };
    known.set(mesh, found);
    return found.bar;
}

function measured(mesh: Mesh): Bar | undefined {
    const { triangles } = mesh;
    const { volume, whole, middle, facing } = wholeOf(mesh);
    if (!volume) return undefined;
    const { axis, share } = leastWay(facing);
    if (share > (1 - LEAST_ALONG) * whole) return undefined;

    const faces = facesOf(mesh);
    const along = faces.filter(({ out }) => Math.abs(dot(out, axis)) < 0.02);
    const sides = along.reduce((sum, { area }) => sum + area, 0);
    if (sides < LEAST_ALONG * whole) return undefined;
    const x = unit(widest(along));
    const y = cross(axis, x);
    const alike = (corners: number) => {
        const [cos, sin] = along.reduce(
            ([u, v], { out, area }) => {
                const turn = corners * Math.atan2(dot(out, y), dot(out, x));
                return [u + area * Math.cos(turn), v + area * Math.sin(turn)];
            },
            [0, 0]
        );
        return Math.hypot(cos, sin) / sides;
    };

    const low = [Infinity, Infinity, Infinity];
    const high = [-Infinity, -Infinity, -Infinity];
    let radius = 0;
    for (let i = 0; i < triangles.length; i += 3) {
        const from = sub([...triangles.subarray(i, i + 3)] as Vec3, middle);
        const own = [dot(from, x), dot(from, y), dot(from, axis)];
        own.forEach((value, k) => {
            low[k] = Math.min(low[k], value);
            high[k] = Math.max(high[k], value);
        });
        radius = Math.max(radius, Math.hypot(own[0], own[1]));
    }
    const [wide, tall, long] = high.map((value, k) => value - low[k]);
    const isCentered = [wide, tall].every(
        (width, k) => Math.abs(low[k] + high[k]) / 2 < OFF_MIDDLE * width
    );
    if (!isCentered) return undefined;
    const fill = volume / (wide * tall * long);
    const bar = {
        at: { origin: add(middle, scale(axis, low[2])), x, y, z: axis },
        long
    };

    if (alike(4) > SQUARE) {
        return fill < TUBE_FILL
            ? {
                  ...bar,
                  profile: "rectangle",
                  isHollow: true,
                  across: [wide, tall]
              }
            : undefined;
    }
    if (alike(4) > NOT_SQUARE) return undefined;
    const least = Math.min(wide, tall);
    const corners = (2 * radius) / least;
    const isHollow = fill < BAR_FILL;
    if (
        alike(6) > SIX_SIDED &&
        corners > HEX_CORNERS[0] &&
        corners < HEX_CORNERS[1]
    ) {
        return { ...bar, profile: "hex", isHollow, across: [least, least] };
    }
    return corners < ROUND_CORNERS
        ? { ...bar, profile: "round", isHollow, across: [least, least] }
        : undefined;
}

/** Its volume, surface and middle, and how much of the surface faces each way. As plain numbers, since every part's is read. */
function wholeOf({ triangles: t, normals }: Mesh) {
    let [volume, whole] = [0, 0];
    let [mx, my, mz] = [0, 0, 0];
    let [xx, yy, zz, xy, xz, yz] = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < t.length; i += 9) {
        const [ux, uy, uz] = [
            t[i + 3] - t[i],
            t[i + 4] - t[i + 1],
            t[i + 5] - t[i + 2]
        ];
        const [vx, vy, vz] = [
            t[i + 6] - t[i],
            t[i + 7] - t[i + 1],
            t[i + 8] - t[i + 2]
        ];
        let nx = uy * vz - uz * vy;
        let ny = uz * vx - ux * vz;
        let nz = ux * vy - uy * vx;
        const size = Math.sqrt(nx * nx + ny * ny + nz * nz);
        if (size < 1e-9) continue;
        const k = i / 3;
        const isOut =
            nx * normals[k] + ny * normals[k + 1] + nz * normals[k + 2] >= 0;
        const by = (isOut ? 1 : -1) / size;
        nx *= by;
        ny *= by;
        nz *= by;
        const area = size / 2;
        const inside = ((t[i] * nx + t[i + 1] * ny + t[i + 2] * nz) * area) / 3;
        volume += inside;
        whole += area;
        mx += (inside * (t[i] + t[i + 3] + t[i + 6])) / 4;
        my += (inside * (t[i + 1] + t[i + 4] + t[i + 7])) / 4;
        mz += (inside * (t[i + 2] + t[i + 5] + t[i + 8])) / 4;
        xx += area * nx * nx;
        yy += area * ny * ny;
        zz += area * nz * nz;
        xy += area * nx * ny;
        xz += area * nx * nz;
        yz += area * ny * nz;
    }
    const middle: Vec3 = [mx / volume, my / volume, mz / volume];
    const facing = [
        [xx, xy, xz],
        [xy, yy, yz],
        [xz, yz, zz]
    ];
    return { volume, whole, middle, facing };
}

function facesOf({ triangles, normals }: Mesh): { out: Vec3; area: number }[] {
    const faces: { out: Vec3; area: number }[] = [];
    for (let i = 0; i < triangles.length; i += 9) {
        const [a, b, c] = [0, 3, 6].map(
            (k) => [...triangles.subarray(i + k, i + k + 3)] as Vec3
        );
        const turned = cross(sub(b, a), sub(c, a));
        const size = norm(turned);
        if (size < 1e-9) continue;
        const [x, y, z] = normals.subarray(i / 3, i / 3 + 3);
        const way = dot(turned, [x, y, z]) < 0 ? -1 : 1;
        faces.push({ out: scale(turned, way / size), area: size / 2 });
    }
    return faces;
}

/** Of the ways across, the one its largest side faces. */
function widest(faces: readonly { out: Vec3; area: number }[]): Vec3 {
    const areas = new Map<string, { out: Vec3; area: number }>();
    let best = { out: faces[0].out, area: 0 };
    for (const { out, area } of faces) {
        const key = out.map((value) => Math.round(value * 100) + 0).join();
        const found = areas.get(key) ?? { out, area: 0 };
        found.area += area;
        areas.set(key, found);
        if (found.area > best.area) best = found;
    }
    return best.out;
}

/** The way a symmetric 3 by 3 is least along, and how much that is, by turning it until nothing's off its diagonal. */
function leastWay(rows: readonly number[][]): { axis: Vec3; share: number } {
    const own = rows.map((row) => [...row]);
    const ways: Vec3[] = [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1]
    ];
    for (let i = 0; i < 30; i++) {
        const [p, q] = [
            [0, 1],
            [0, 2],
            [1, 2]
        ].reduce((a, b) =>
            Math.abs(own[b[0]][b[1]]) > Math.abs(own[a[0]][a[1]]) ? b : a
        );
        if (Math.abs(own[p][q]) < 1e-12 * (own[p][p] + own[q][q])) break;
        const turn = Math.atan2(2 * own[p][q], own[q][q] - own[p][p]) / 2;
        const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
        for (const row of own) {
            [row[p], row[q]] = [
                cos * row[p] - sin * row[q],
                sin * row[p] + cos * row[q]
            ];
        }
        for (let k = 0; k < 3; k++) {
            [own[p][k], own[q][k]] = [
                cos * own[p][k] - sin * own[q][k],
                sin * own[p][k] + cos * own[q][k]
            ];
        }
        [ways[p], ways[q]] = [
            sub(scale(ways[p], cos), scale(ways[q], sin)),
            add(scale(ways[p], sin), scale(ways[q], cos))
        ];
    }
    const least = [0, 1, 2].reduce((a, b) => (own[b][b] < own[a][a] ? b : a));
    // The way most of it is along, so that two of one part turn the same way
    const way = unit(ways[least]);
    const largest = way.reduce((a, b) =>
        Math.abs(b) > Math.abs(a) + 1e-6 ? b : a
    );
    // No further off an axis than it can be told from
    const exact = way.map((each) => (Math.abs(each) < 1e-6 ? 0 : each));
    return {
        axis: scale(unit(exact as Vec3), largest < 0 ? -1 : 1),
        share: own[least][least]
    };
}
