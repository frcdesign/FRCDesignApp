/**
 * How a cosmetic thread is drawn: its face stays smooth, and its normals tilt along the axis as a helix's flanks would,
 * darker toward the root. In software for `raster.ts`, and as GLSL for the 3D viewers, which must match it. A leaf, so
 * the browser's viewers import it.
 */

type Vec3 = [number, number, number];

/** A face's cosmetic thread, from std's `CosmeticThreadData`, in meters. */
export interface CosmeticThread {
    /** Where the thread starts, on its axis */
    origin: Vec3;
    /** Along the axis, into the thread */
    axis: Vec3;
    /** Perpendicular to the axis: where the helix starts */
    xAxis: Vec3;
    pitch: number;
    /** How far along the axis it reaches */
    depth: number;
}

/** The flanks' steepest slope. */
const SLOPE = 0.6;
/** How much darker the root is than the crest. */
const ROOT = 0.1;
/** The pixels a turn covers where the thread starts to show, and where it shows in full: finer than a pixel, it would only shimmer. */
const HIDDEN_PIXELS = 1;
const FULL_PIXELS = 2;

function smoothstep(from: number, to: number, value: number): number {
    const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
    return t * t * (3 - 2 * t);
}

/** How strongly a thread shows, 0 to 1, when a turn covers `pixels`. */
export function threadStrength(pixels: number): number {
    return smoothstep(HIDDEN_PIXELS, FULL_PIXELS, pixels);
}

/**
 * The thread at a point on its face: `tilt`, how far along the axis its unit normal leans, and `shade`, what its color
 * is multiplied by. Undefined past the thread's ends.
 */
export function threadAt(thread: CosmeticThread, x: number, y: number, z: number): { tilt: number; shade: number } | undefined {
    const { origin, axis, xAxis, pitch, depth } = thread;
    const dx = x - origin[0];
    const dy = y - origin[1];
    const dz = z - origin[2];
    const along = dx * axis[0] + dy * axis[1] + dz * axis[2];
    if (along < 0 || along > depth) return undefined;
    const across = dx * xAxis[0] + dy * xAxis[1] + dz * xAxis[2];
    const upward =
        dx * (axis[1] * xAxis[2] - axis[2] * xAxis[1]) +
        dy * (axis[2] * xAxis[0] - axis[0] * xAxis[2]) +
        dz * (axis[0] * xAxis[1] - axis[1] * xAxis[0]);
    // Right-handed: up the axis as it turns counterclockwise about it
    const turn = (2 * Math.PI * along) / pitch - Math.atan2(upward, across);
    return { tilt: SLOPE * Math.sin(turn), shade: 1 - (ROOT * (1 - Math.cos(turn))) / 2 };
}

/**
 * The same in a three.js material's shaders: each part goes after the `#include` named, and the uniforms are a
 * `CosmeticThread`'s fields, as `threadOrigin`, `threadAxis`, `threadXAxis`, `threadPitch` and `threadDepth`.
 */
export const THREAD_SHADER: { vertex: Record<string, string>; fragment: Record<string, string> } = {
    vertex: {
        common: "varying vec3 vThreadPoint;\nvarying vec3 vThreadAxis;\nuniform vec3 threadAxis;",
        begin_vertex: "vThreadPoint = position;\nvThreadAxis = normalMatrix * threadAxis;"
    },
    fragment: {
        common: `varying vec3 vThreadPoint;
varying vec3 vThreadAxis;
uniform vec3 threadOrigin, threadAxis, threadXAxis;
uniform float threadPitch, threadDepth;`,
        normal_fragment_maps: `{
    vec3 from = vThreadPoint - threadOrigin;
    float along = dot(from, threadAxis);
    float strength = smoothstep(${HIDDEN_PIXELS.toFixed(1)}, ${FULL_PIXELS.toFixed(1)}, threadPitch / max(length(vec2(dFdx(along), dFdy(along))), 1e-9));
    if (along >= 0.0 && along <= threadDepth) {
        float turn = ${(2 * Math.PI).toFixed(6)} * along / threadPitch - atan(dot(from, cross(threadAxis, threadXAxis)), dot(from, threadXAxis));
        normal = normalize(normal + normalize(vThreadAxis) * (strength * ${SLOPE.toFixed(2)} * sin(turn)));
        diffuseColor.rgb *= 1.0 - strength * ${(ROOT / 2).toFixed(4)} * (1.0 - cos(turn));
    }
}`
    }
};
