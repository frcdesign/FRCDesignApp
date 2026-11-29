/**
 * Feature icons drawn from shapes, in the style of Onshape's own.
 *
 * An icon definition is a `.ts` module in the code folder, beside the feature, which exports ICON: an `Icon`, or a
 * function making one. `fs gen` writes it to the .svg file of the same name (released/lighten/robotLightenIcon.ts
 * writes released/lighten/robotLightenIcon.svg). See docs/featurescripts/icons.md.
 *
 * Icons are 20 units square, drawn in Onshape's oblique view: the face toward you, with what's behind it going back up
 * and to the left. Shapes are polygons in those units (y down, as in SVG), combined, offset and moved before they're
 * drawn.
 *
 * The geometry (buffering, boolean operations, simplifying) is GEOS's, as shapely's was, so the SVGs match the
 * committed ones byte for byte. It comes from a `GeometryEngine` set with `setGeometryEngine` (icons-geos.ts's `useGeos`
 * sets GEOS compiled to WebAssembly); without one, drawing throws `GeometryUnavailable` and `fs gen` leaves icons as they are.
 */

import { pyFixed } from "../util/pyformat.ts";
import { htmlEscape } from "../util/text.ts";

export const SIZE = 20;

// Onshape's icon colors (as its sprite names them)
export const OUTLINE = "#333333"; // outline-primary: outlines, and openings you see through
export const FACE = "#999999"; // fill-secondary: the face toward you, and walls inside cuts
export const SIDE = "#D7D7D7"; // fill-quaternary: faces going back
export const WHITE = "#FFFFFF"; // fill-primary: sketch faces, and parts' faces in Onshape's Rib and Shell

// Onshape's outlines are about 1.3 units; a cut's rim, inside a face, is thinner
export const OUTLINE_WIDTH = 1.3;
export const RIM = 0.45;

// Enough points that curves look smooth at 120 px
const SEGMENTS = 16;

export type XY = [number, number];

/** A shape: shapely's geometry, as the engine holds it. */
export interface Shape {
    readonly kind: "shape";
}

/** The GEOS operations icons use, with shapely's semantics and defaults. */
export interface GeometryEngine {
    polygon(points: readonly XY[]): Shape;
    box(x0: number, y0: number, x1: number, y1: number): Shape;
    point(center: XY): Shape;
    lineString(points: readonly XY[]): Shape;
    /** `shape.buffer(distance, quad_segs=quadSegs, cap_style=capStyle)` (1 round, 2 flat, 3 square). */
    buffer(shape: Shape, distance: number, quadSegs: number, capStyle?: 1 | 2 | 3): Shape;
    translate(shape: Shape, dx: number, dy: number): Shape;
    union(shapes: readonly Shape[]): Shape;
    difference(a: Shape, b: Shape): Shape;
    intersection(a: Shape, b: Shape): Shape;
    /** Each coordinate rounded to `digits` (numpy's `round`), then `simplify(tolerance)` (topology preserving). */
    roundAndSimplify(shape: Shape, digits: number, tolerance: number): Shape;
    /** Its polygons' rings, exterior first, each without its closing point; none for an empty polygon. */
    polygons(shape: Shape): XY[][][];
    bounds(shape: Shape): [number, number, number, number];
    area(shape: Shape): number;
    covers(a: Shape, b: Shape): boolean;
    /** The exterior ring's points of a polygon, without its closing point. */
    exterior(shape: Shape): XY[];
}

export class GeometryUnavailable extends Error {
    constructor() {
        super("Icons need a geometry engine (GEOS): none is set (see setGeometryEngine in fs/src/cli/icons.ts).");
    }
}

let engine: GeometryEngine | null = null;

export function setGeometryEngine(value: GeometryEngine | null): void {
    engine = value;
}

export function geometryAvailable(): boolean {
    return engine !== null;
}

export function geometry(): GeometryEngine {
    if (engine === null) throw new GeometryUnavailable();
    return engine;
}

export function polygon(points: readonly XY[]): Shape {
    return geometry().polygon(points);
}

export function lineString(points: readonly XY[]): Shape {
    return geometry().lineString(points);
}

export function union(shapes: readonly Shape[]): Shape {
    return geometry().union(shapes);
}

export function difference(a: Shape, b: Shape): Shape {
    return geometry().difference(a, b);
}

export function intersection(a: Shape, b: Shape): Shape {
    return geometry().intersection(a, b);
}

/** `shape.buffer(distance, cap_style=...)` with shapely's default 16 segments a quarter circle. */
export function buffer(shape: Shape, distance: number, capStyle: 1 | 2 | 3 = 1): Shape {
    return geometry().buffer(shape, distance, 16, capStyle);
}

export function roundedRectangle(x0: number, y0: number, x1: number, y1: number, radius: number): Shape {
    const g = geometry();
    return g.buffer(g.buffer(g.box(x0, y0, x1, y1), -radius, SEGMENTS), radius, SEGMENTS);
}

export function circle(center: XY, radius: number): Shape {
    const g = geometry();
    return g.buffer(g.point(center), radius, 2 * SEGMENTS);
}

/** Grows shape by distance (or shrinks it, negative), rounding the corners it grows. */
export function offset(shape: Shape, distance: number): Shape {
    return geometry().buffer(shape, distance, SEGMENTS);
}

/** Rounds shape's convex corners (as a router bit cuts a pocket's). */
export function roundCorners(shape: Shape, radius: number): Shape {
    return offset(offset(shape, -radius), radius);
}

/** Shape moved back by depth: up and to the left. */
export function back(shape: Shape, depth: number): Shape {
    return geometry().translate(shape, -depth, -depth);
}

/** Everything shape covers as it goes back by depth: what an extrusion of it shows. */
export function sweep(shape: Shape, depth: number): Shape {
    const steps = Math.max(1, Math.trunc(depth / 0.05));
    const shapes: Shape[] = [];
    for (let i = 0; i <= steps; i++) shapes.push(back(shape, (depth * i) / steps));
    return union(shapes);
}

/** Shape as an SVG path's data, simplified to within tolerance. */
export function path(shape: Shape, tolerance = 0.02): string {
    // Platforms' sines and cosines differ in their last bits, which decides between points simplifying could keep
    // equally well; rounding first makes every platform keep the same ones
    const g = geometry();
    let data = "";
    for (const rings of g.polygons(g.roundAndSimplify(shape, 9, tolerance))) {
        for (const ring of rings) {
            data += "M" + ring.map(([x, y]) => `${svgNumber(x)} ${svgNumber(y)}`).join("L") + "Z";
        }
    }
    return data;
}

/** `f"{value:.2f}".rstrip("0").rstrip(".")`. */
export function svgNumber(value: number): string {
    return pyFixed(value, 2).replace(/0+$/, "").replace(/\.$/, "");
}

/** An icon, drawn in order: later shapes over earlier ones. */
export class Icon {
    elements: string[] = [];
    private clips = 0;
    // What you see through, past the icon's back (see `through`)
    private open: Shape[] = [];

    fill(shape: Shape, color: string): this {
        this.elements.push(`<path d="${path(shape)}" fill="${color}"/>`);
        return this;
    }

    /** Shape filled with color, with an outline (centered on its edge). */
    outlined(shape: Shape, color: string, width = OUTLINE_WIDTH): this {
        return this.fill(offset(shape, width / 2), OUTLINE).fill(offset(shape, -width / 2), color);
    }

    /** A solid: its front face (color), and its sides going back by depth (side), outlined. */
    extrusion(front: Shape, depth: number, color = WHITE, side = SIDE): this {
        const sides = sweep(front, depth);
        return this.outlined(sides, side).outlined(front, color);
    }

    /**
     * A cut through a face (a hole or pocket), its outside edge `outline`: a dark rim, the wall you see inside it (on its
     * lower right, as the cut goes back up and to the left), and the dark opening at its back. With seeThrough (depth
     * then being the part's thickness), the opening is open instead: what's behind the icon shows through it. corners
     * draws a polygonal cut's corners going back along its wall, as lines that wide.
     */
    through(
        outline: Shape,
        options: { depth?: number; rim?: number; seeThrough?: boolean; corners?: number } = {}
    ): this {
        const { depth = 1.0, rim = RIM, seeThrough = false, corners = 0.0 } = options;
        const g = geometry();
        const inside = offset(outline, -rim);
        this.clips += 1;
        const clip = `c${this.clips}`;
        this.fill(outline, OUTLINE);
        this.elements.push(
            `<clipPath id="${clip}"><path d="${path(inside)}"/></clipPath><g clip-path="url(#${clip})">` +
                `<path d="${path(inside)}" fill="${FACE}"/><path d="${path(back(inside, depth))}" fill="${OUTLINE}"/></g>`
        );
        if (corners) {
            for (const [x, y] of g.exterior(inside)) {
                const edge = g.buffer(g.lineString([[x, y], [x - depth, y - depth]]), corners / 2, 16);
                this.fill(g.intersection(edge, inside), OUTLINE);
            }
        }
        if (seeThrough) {
            // The opening, a rim's width in from its back edge, which stays dark
            this.open.push(g.intersection(inside, offset(back(inside, depth), -rim)));
        }
        return this;
    }

    render(): string {
        let body = this.elements.join("");
        if (this.open.length) {
            const g = geometry();
            const visible = g.difference(g.box(-1, -1, SIZE + 1, SIZE + 1), g.union(this.open));
            body =
                `<clipPath id="open"><path d="${path(visible)}" clip-rule="evenodd"/></clipPath>` +
                `<g clip-path="url(#open)">${body}</g>`;
        }
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}">${body}</svg>\n`;
    }
}

// Previews

/**
 * A page showing each icon big, and at the size Onshape shows them (20 px) on light and dark.
 *
 * @param icons Each icon's file url and name (its file's stem).
 */
export function previewPage(icons: readonly { uri: string; name: string }[], big = 120): string {
    const cells = icons.map(
        ({ uri, name }) =>
            "<div style='text-align:center;font:13px sans-serif;width:150px'>" +
            `<img src='${uri}' style='width:${big}px;height:${big}px'>` +
            `<div style='margin:6px 0'>${htmlEscape(name)}</div>` +
            `<img src='${uri}' style='width:20px;height:20px'> ` +
            "<span style='background:#333;padding:4px;display:inline-block'>" +
            `<img src='${uri}' style='width:20px;height:20px;vertical-align:middle'></span></div>`
    );
    return (
        "<body style='margin:0;padding:12px;display:flex;flex-wrap:wrap;gap:16px;background:#fff'>" +
        cells.join("") +
        "</body>"
    );
}
