/**
 * The shapes elevator blocks are described in: each of a kit's own parts as steps of sketched loops, extruded or
 * revolved, added or cut, as `elevatorBlocks.fs`'s `buildBody` builds them; and its bearings and screws as the bearings'
 * and fasteners' choices, placed. Lengths are in inches. `kitCode.ts` writes them as FeatureScript.
 *
 * A kit's frame: the face of the tube it rides on, or mounts to, is the XY plane, the block out of it along +Z, its travel
 * along X.
 */

export type P2 = readonly [number, number];
export type P3 = readonly [number, number, number];
export type Axis = "x" | "y" | "z";

/** A line to `to`, or an arc to it through `through`. */
export interface Segment {
    to: P2;
    through?: P2;
}

export type Loop = { center: P2; radius: number } | { start: P2; segments: Segment[] };

export interface Step {
    origin: P3;
    normal: P3;
    x: P3;
    loops: Loop[];
    // Extruded along `normal` this far, or else revolved about the plane's y axis through `origin`
    depth?: number;
    revolve?: boolean;
    cut?: boolean;
    // A tapped hole's thread
    thread?: Thread;
}

/** The threads a kit's open tapped holes have: `FastenerSize`s. */
export type ThreadSize = "NO_8_32" | "NO_10_32" | "QUARTER_20" | "M3";

/** A tapped hole's thread: where it opens, along its step's axis, and whether it ends inside the part. */
export interface Thread {
    size: ThreadSize;
    opening: number;
    blind: boolean;
}

export type Material = "ALUMINUM" | "STEEL" | "PLASTIC" | "NYLON" | "ACETAL";

export interface Body {
    name: string;
    vendor: string;
    partNumber?: string;
    material: Material;
    // sRGB, 0 to 255
    color: readonly [number, number, number];
    steps: Step[];
}

/** Where a COTS part goes: its own origin onto `origin`, its Z onto `z` and X onto `x`. */
export interface Placement {
    origin: P3;
    z: P3;
    x: P3;
}

/** A bearing from the bearings' catalog: its feature's parameters, by option id. Its catalog is FRC unless it says. */
export interface BearingUse {
    choices: { vendor: string; bearingType: string; bore: string; size: string; dimensions: string; seal: string; catalog?: "FRC" | "FRC_SPECIALTY" | "FTC" };
    placements: Placement[];
}

/** A screw from the fasteners' catalog: its feature's parameters, by option id. Seated under its head at its origin, its shank down -Z. */
export interface ScrewUse {
    choices: { vendor: string; size: string; head: string; finish: string; length: string };
    placements: Placement[];
}

/** A nut from the fasteners' catalog: its feature's parameters, by option id. Built on its origin, up +Z. */
export interface NutUse {
    choices: { vendor: string; size: string; nutType: string; finish: string };
    placements: Placement[];
}

/** A pulley from the pulleys' catalog: its feature's parameters, by option id. Centered on its origin, its axis Z. */
export interface PulleyUse {
    choices: { vendor: string; belt: string; bore: string; teeth: string; width: string };
    placements: Placement[];
    // Its faces' colour (sRGB, 0 to 255) once united with the block: else clear aluminum
    color?: readonly [number, number, number];
}

export interface Kit {
    bodies: Body[];
    bearings: BearingUse[];
    screws: ScrewUse[];
    nuts?: NutUse[];
    pulleys?: PulleyUse[];
}

// Profiles

export const circle = (center: P2, diameter: number): Loop => ({ center, radius: diameter / 2 });

export const polygon = (points: readonly P2[]): Loop => ({
    start: points[0]!,
    segments: [...points.slice(1), points[0]!].map((to) => ({ to }))
});

export const rect = (lo: P2, hi: P2): Loop =>
    polygon([
        [lo[0], lo[1]],
        [hi[0], lo[1]],
        [hi[0], hi[1]],
        [lo[0], hi[1]]
    ]);

/** A polygon with each corner rounded by its radius (a number for all, or one per corner; 0 leaves it sharp). */
export function rounded(points: readonly P2[], radii: number | readonly number[]): Loop {
    const n = points.length;
    const radius = (i: number) => (typeof radii === "number" ? radii : radii[i]!);
    const corners = points.map((p, i) => {
        const r = radius(i);
        if (r <= 0) return { in: p, out: p, mid: undefined };
        const prev = points[(i + n - 1) % n]!;
        const next = points[(i + 1) % n]!;
        const a = unit([prev[0] - p[0], prev[1] - p[1]]);
        const b = unit([next[0] - p[0], next[1] - p[1]]);
        const half = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) / 2;
        const along = r / Math.tan(half);
        const bisector = unit([a[0] + b[0], a[1] + b[1]]);
        const toCenter = r / Math.sin(half);
        const center: P2 = [p[0] + bisector[0] * toCenter, p[1] + bisector[1] * toCenter];
        return {
            in: [p[0] + a[0] * along, p[1] + a[1] * along] as P2,
            out: [p[0] + b[0] * along, p[1] + b[1] * along] as P2,
            mid: [center[0] - bisector[0] * r, center[1] - bisector[1] * r] as P2
        };
    });
    // From the first corner's end round the loop: a line to each corner, then round it
    const segments: Segment[] = [];
    corners.forEach((_, i) => {
        const next = corners[(i + 1) % n]!;
        segments.push({ to: next.in });
        if (next.mid !== undefined) segments.push({ to: next.out, through: next.mid });
    });
    return { start: corners[0]!.out, segments };
}

export const roundedRect = (lo: P2, hi: P2, radius: number): Loop =>
    rounded(
        [
            [lo[0], lo[1]],
            [hi[0], lo[1]],
            [hi[0], hi[1]],
            [lo[0], hi[1]]
        ],
        radius
    );

/** A slot: two centers, joined, `width` across. */
export function slot(a: P2, b: P2, width: number): Loop {
    const r = width / 2;
    const d = unit([b[0] - a[0], b[1] - a[1]]);
    const n: P2 = [-d[1] * r, d[0] * r];
    return {
        start: [a[0] + n[0], a[1] + n[1]],
        segments: [
            { to: [b[0] + n[0], b[1] + n[1]] },
            { to: [b[0] - n[0], b[1] - n[1]], through: [b[0] + d[0] * r, b[1] + d[1] * r] },
            { to: [a[0] - n[0], a[1] - n[1]] },
            { to: [a[0] + n[0], a[1] + n[1]], through: [a[0] - d[0] * r, a[1] - d[1] * r] }
        ]
    };
}

function unit(v: P2): P2 {
    const length = Math.hypot(v[0], v[1]);
    return [v[0] / length, v[1] / length];
}

// Steps

// Each axis's sketch plane: its two coordinates (u, v), right-handed with the axis
const PLANES: Record<Axis, { normal: P3; x: P3; at: (u: number, v: number, w: number) => P3 }> = {
    x: { normal: [1, 0, 0], x: [0, 1, 0], at: (u, v, w) => [w, u, v] },
    y: { normal: [0, 1, 0], x: [0, 0, 1], at: (u, v, w) => [v, w, u] },
    z: { normal: [0, 0, 1], x: [1, 0, 0], at: (u, v, w) => [u, v, w] }
};

/**
 * Loops on a plane across `axis`, extruded along it from `from` to `to`. Their coordinates are (y, z) across X, (z, x)
 * across Y and (x, y) across Z.
 */
export function prism(axis: Axis, [from, to]: readonly [number, number], loops: Loop[]): Step {
    const plane = PLANES[axis];
    return { origin: plane.at(0, 0, Math.min(from, to)), normal: plane.normal, x: plane.x, loops, depth: Math.abs(to - from) };
}

export const cut = (step: Step): Step => ({ ...step, cut: true });

/**
 * A round hole of `diameter` along `axis` through `center` (in the plane's coordinates), over `span`. A tapped hole a
 * screw doesn't fill has its `thread`, and opens at `span[0]`.
 */
export function hole(axis: Axis, center: P2, diameter: number, span: readonly [number, number], thread?: { size: ThreadSize; blind?: boolean }): Step {
    const step = cut(prism(axis, span, [circle(center, diameter)]));
    if (thread === undefined) return step;
    return { ...step, thread: { size: thread.size, opening: span[0], blind: thread.blind ?? false } };
}

/**
 * A profile of (radius, height) points revolved about the axis through `origin` along `direction` (a unit vector along
 * X, Y or Z).
 */
export function revolved(origin: P3, direction: P3, profile: readonly P2[]): Step {
    const x: P3 = Math.abs(direction[2]) > 0.5 ? [1, 0, 0] : [0, 0, 1];
    // The plane's y axis is `direction`: its normal is x × direction
    const normal: P3 = [x[1] * direction[2] - x[2] * direction[1], x[2] * direction[0] - x[0] * direction[2], x[0] * direction[1] - x[1] * direction[0]];
    return { origin, normal, x, loops: [polygon(profile)], revolve: true };
}

/** A tube (a spacer, a sleeve) of `inner` and `outer` diameters along `direction` from `origin`, `length` long. */
export const tube = (origin: P3, direction: P3, inner: number, outer: number, length: number): Step =>
    revolved(origin, direction, [
        [inner / 2, 0],
        [outer / 2, 0],
        [outer / 2, length],
        [inner / 2, length]
    ]);

/** Each step mirrored across the plane through the origin normal to `axis`. */
export function mirrored(steps: Step[], axis: Axis): Step[] {
    const i = { x: 0, y: 1, z: 2 }[axis];
    const flip = (p: P3): P3 => p.map((value, j) => (j === i ? -value : value)) as unknown as P3;
    return steps.map((step) => {
        if (step.revolve) return { ...step, origin: flip(step.origin), normal: flip(step.normal).map((v) => -v) as unknown as P3, x: flip(step.x) };
        const plane = PLANES[(["x", "y", "z"] as Axis[]).find((a) => PLANES[a].normal.join() === step.normal.join())!];
        // Extruded along the mirrored axis, its plane moves to its far side, so it extrudes back over the mirrored span
        const start = step.normal[i] === 1 ? (step.origin.map((v, j) => v + step.normal[j]! * step.depth!) as unknown as P3) : step.origin;
        const thread = step.thread === undefined || step.normal[i] === 0 ? step.thread : { ...step.thread, opening: -step.thread.opening };
        return { ...step, origin: flip(start), loops: step.loops.map((loop) => mirrorLoop(loop, plane, i)), ...(thread ? { thread } : {}) };
    });
}

function mirrorLoop(loop: Loop, plane: (typeof PLANES)[Axis], index: number): Loop {
    // Which of the plane's (u, v) is the mirrored axis, if either
    const u = plane.at(1, 0, 0).indexOf(1) === index;
    const v = plane.at(0, 1, 0).indexOf(1) === index;
    const flip = (p: P2): P2 => [u ? -p[0] : p[0], v ? -p[1] : p[1]];
    if ("radius" in loop) return { center: flip(loop.center), radius: loop.radius };
    return { start: flip(loop.start), segments: loop.segments.map((s) => ({ to: flip(s.to), ...(s.through ? { through: flip(s.through) } : {}) })) };
}

