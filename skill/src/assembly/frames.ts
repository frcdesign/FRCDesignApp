import {
    add,
    cross,
    dot,
    norm,
    perpendicular,
    rotated,
    scale,
    sub,
    unit,
    type Vec3
} from "../../../fs/src/eval/vectors.ts";

/** Where a part or a connector is, in millimeters: its axes' directions, and its origin. */
export interface Frame {
    origin: Vec3;
    x: Vec3;
    y: Vec3;
    z: Vec3;
}

export const WORLD: Frame = {
    origin: [0, 0, 0],
    x: [1, 0, 0],
    y: [0, 1, 0],
    z: [0, 0, 1]
};

/** A frame with this Z, and its X as near `xAxis` as it can be. */
export function frame(origin: Vec3, zAxis: Vec3, xAxis?: Vec3): Frame {
    const z = unit(zAxis);
    const across = xAxis && sub(xAxis, scale(z, dot(xAxis, z)));
    const x =
        across && norm(across) > 1e-6
            ? unit(across)
            : // Off world X, so that an upright frame is the world's own
              Math.abs(z[0]) < 0.9
              ? unit(sub([1, 0, 0], scale(z, z[0])))
              : perpendicular(z);
    return { origin, x, y: cross(z, x), z };
}

/** `inner`, given in `outer`'s axes, in the axes `outer` is in. */
export function within(outer: Frame, inner: Frame): Frame {
    return {
        origin: pointFrom(outer, inner.origin),
        x: directionFrom(outer, inner.x),
        y: directionFrom(outer, inner.y),
        z: directionFrom(outer, inner.z)
    };
}

export function pointFrom({ origin, x, y, z }: Frame, p: Vec3): Vec3 {
    return add(
        origin,
        add(scale(x, p[0]), add(scale(y, p[1]), scale(z, p[2])))
    );
}

export function directionFrom({ x, y, z }: Frame, d: Vec3): Vec3 {
    return add(scale(x, d[0]), add(scale(y, d[1]), scale(z, d[2])));
}

/** What undoes a frame: the world, in its axes. */
export function inverse({ origin, x, y, z }: Frame): Frame {
    return {
        origin: [-dot(origin, x), -dot(origin, y), -dot(origin, z)],
        x: [x[0], y[0], z[0]],
        y: [x[1], y[1], z[1]],
        z: [x[2], y[2], z[2]]
    };
}

export function turnedAbout(axis: "x" | "y" | "z", degrees: number): Frame {
    const line: [Vec3, Vec3] = [[0, 0, 0], WORLD[axis]];
    const angle = (degrees * Math.PI) / 180;
    return {
        origin: [0, 0, 0],
        x: rotated(WORLD.x, line, angle),
        y: rotated(WORLD.y, line, angle),
        z: rotated(WORLD.z, line, angle)
    };
}

export function slidAlong(axis: "x" | "y" | "z", distance: number): Frame {
    return { ...WORLD, origin: scale(WORLD[axis], distance) };
}

export { add, cross, dot, norm, rotated, scale, sub, unit, type Vec3 };
