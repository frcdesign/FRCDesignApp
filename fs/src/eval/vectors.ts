/** 3D vector math, in plain arrays. */

export type Vec3 = [number, number, number];

export function add(a: Vec3, b: Vec3): Vec3 {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function sub(a: Vec3, b: Vec3): Vec3 {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

export function scale(a: Vec3, factor: number): Vec3 {
    return [a[0] * factor, a[1] * factor, a[2] * factor];
}

export function dot(a: Vec3, b: Vec3): number {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function cross(a: Vec3, b: Vec3): Vec3 {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

export function norm(a: Vec3): number {
    return Math.sqrt(dot(a, a));
}

export function unit(a: Vec3): Vec3 {
    const length = norm(a);
    if (length === 0) throw new Error("a zero-length direction");
    return scale(a, 1 / length);
}

/** Some unit vector perpendicular to `a`, as std's `perpendicularVector` picks it. */
export function perpendicular(a: Vec3): Vec3 {
    a = unit(a);
    return unit(cross(a, Math.abs(a[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
}

/** A point turned by `angle` around an axis: a point on it, and its unit direction. */
export function rotated(p: Vec3, [origin, axis]: readonly [Vec3, Vec3], angle: number): Vec3 {
    const from = sub(p, origin);
    const along = scale(axis, dot(from, axis) * (1 - Math.cos(angle)));
    return add(origin, add(add(scale(from, Math.cos(angle)), scale(cross(axis, from), Math.sin(angle))), along));
}
