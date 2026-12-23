/**
 * How Onshape draws a mate connector, as its graphics area's own geometry has it, for the pictures (raster.ts) and the
 * parts viewer (part-page.ts). In pixels, in the connector's axes: it's the same size on screen at any zoom, over
 * whatever is in front of it. The quadrant between +X and +Y is filled to its center; the rest is a ring.
 */

import type { Vec3 } from "../eval/vectors.ts";

export interface GlyphStroke {
    points: Vec3[];
    /** RGB, 0 to 1, in sRGB */
    color: Vec3;
    width: number;
    /** Part of its outline, which the viewer colors to highlight it */
    outline?: boolean;
}

export interface MateGlyph {
    radius: number;
    fill: { triangles: [Vec3, Vec3, Vec3][]; color: Vec3; alpha: number };
    strokes: GlyphStroke[];
}

const OUTER = 18;
const INNER = 14;
const INK = rgb(0, 40, 71);

function rgb(red: number, green: number, blue: number): Vec3 {
    return [red / 255, green / 255, blue / 255];
}

/** Points on a circle, from one angle to another, in degrees. */
function arc(radius: number, from: number, to: number): Vec3[] {
    const count = (to - from) / 9;
    return Array.from({ length: count + 1 }, (_, i): Vec3 => {
        const angle = ((from + i * 9) * Math.PI) / 180;
        return [radius * Math.cos(angle), radius * Math.sin(angle), 0];
    });
}

function filled(): [Vec3, Vec3, Vec3][] {
    const quadrant = arc(OUTER, 0, 90);
    const outer = arc(OUTER, 90, 360);
    const inner = arc(INNER, 90, 360);
    return [
        ...quadrant.slice(1).map((point, i): [Vec3, Vec3, Vec3] => [[0, 0, 0], quadrant[i]!, point]),
        ...outer.slice(1).flatMap((point, i): [Vec3, Vec3, Vec3][] => [
            [inner[i]!, outer[i]!, point],
            [inner[i]!, point, inner[i + 1]!]
        ])
    ];
}

export const MATE_GLYPH: MateGlyph = {
    radius: OUTER,
    fill: { triangles: filled(), color: [1, 1, 1], alpha: 0.8 },
    strokes: [
        { points: arc(OUTER, 0, 360), color: INK, width: 1, outline: true },
        { points: [[0, 0, 0], ...arc(INNER, 90, 360), [0, 0, 0]], color: INK, width: 1, outline: true },
        { points: [[21, 0, 0], [33, 0, 0]], color: rgb(205, 0, 0), width: 2 },
        { points: [[0, 21, 0], [0, 33, 0]], color: rgb(0, 148, 0), width: 2 },
        { points: [[0, 0, 3], [0, 0, 23]], color: rgb(0, 0, 208), width: 3 }
    ]
};

/** The farthest it reaches from its origin, in pixels. */
export const MATE_GLYPH_REACH = 34;
