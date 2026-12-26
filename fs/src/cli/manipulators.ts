/**
 * How Onshape draws a feature's manipulators and answers the mouse, with its graphics area's own sizes, colors and
 * snapping, for the pictures (raster.ts) and the parts viewer (part-page.js, which gen-assets.ts compiles this into).
 * Sizes are in CSS pixels, the same at any zoom, and drawn over whatever is in front. Lengths are in meters.
 *
 * See docs/featurescripts/rendering.md#manipulators.
 */

import { add, cross, dot, norm, scale, sub, unit, type Vec3 } from "../eval/vectors.ts";

export type ManipulatorStyle = "DEFAULT" | "SECONDARY" | "SIMPLE" | "TANGENTIAL";

export interface LinearManipulator {
    type: "LINEAR_1D";
    key: string;
    base: Vec3;
    direction: Vec3;
    offset: number;
    minValue: number;
    maxValue: number;
    style: ManipulatorStyle;
}

export interface AngularManipulator {
    type: "ANGULAR";
    key: string;
    axisOrigin: Vec3;
    axisDirection: Vec3;
    rotationOrigin: Vec3;
    angle: number;
    minValue: number;
    maxValue: number;
    style: ManipulatorStyle;
    disableMinimumOffset: boolean;
}

export interface FlipManipulator {
    type: "FLIP";
    key: string;
    base: Vec3;
    direction: Vec3;
    otherDirection?: Vec3;
    flipped: boolean;
    style: ManipulatorStyle;
}

export interface PointsManipulator {
    type: "POINTS";
    key: string;
    points: Vec3[];
    index: number;
}

export interface TogglePointsManipulator {
    type: "TOGGLE_POINTS";
    key: string;
    points: Vec3[];
    selectedIndices: number[];
    suppressedIndices: number[];
}

export type Manipulator = LinearManipulator | AngularManipulator | FlipManipulator | PointsManipulator | TogglePointsManipulator;

/** An orthographic view: the way it looks, into the screen, and a pixel's size. */
export interface View {
    forward: Vec3;
    pixel: number;
}

export interface Ray {
    origin: Vec3;
    direction: Vec3;
}

/** `locked` is the faint copy left where the feature has it while it's dragged. */
export type ManipulatorState = "idle" | "hovered" | "dragged" | "locked";
export type Theme = "light" | "dark";

/** RGB, 0 to 1, in sRGB, and opacity. */
type Color = [number, number, number, number];

export interface Stroke {
    /** The ends of each of its lines */
    lines: [Vec3, Vec3][];
    color: Color;
    width: number;
    /** What's drawn over what: higher is later */
    order: number;
}

/** A point: a ring as wide as a quarter of its diameter, around a disc. */
export interface Dot {
    at: Vec3;
    diameter: number;
    ring: Color;
    disc: Color;
    order: number;
    /** Its index in the manipulator's points, for one that can be clicked */
    index?: number;
}

export interface Drawing {
    strokes: Stroke[];
    dots: Dot[];
    /** Where it can be grabbed: a rectangle's corners, in order */
    grab?: [Vec3, Vec3, Vec3, Vec3];
}

type Paint = Record<ManipulatorState, Color>;

const COLORS: Record<Theme, { line: Paint; outline: Paint; background: Color }> = {
    light: {
        line: { idle: rgb(0xffffff), hovered: rgb(0xa2b9df), dragged: rgb(0x134e96), locked: rgb(0x000000) },
        outline: { idle: rgb(0x606a72), hovered: rgb(0x134e96), dragged: rgb(0xa2b9df), locked: rgb(0xffffff, 0) },
        background: rgb(0xffffff)
    },
    dark: {
        line: { idle: rgb(0xffffff), hovered: rgb(0x134e96), dragged: rgb(0xa2b9df), locked: rgb(0xffffff) },
        outline: { idle: rgb(0x606a72), hovered: rgb(0xa2b9df), dragged: rgb(0x134e96), locked: rgb(0xffffff) },
        background: rgb(0x333333)
    }
};

/** Points go over lines, and what's highlighted over the rest. A line's outline is at its order, and the line after it. */
const LINE_ORDER = { idle: 0, highlighted: 3 };
const POINT_ORDER = { idle: 2, highlighted: 5 };

const LINE_WIDTH = 1.5;
const OUTLINE_WIDTH = 1;
const LOCKED_OPACITY = 0.1;
const CIRCLE_SEGMENTS = 24;

const LINEAR = { shaft: 30, head: 30, radius: 10 };
const LINEAR_SIMPLE = { shaft: 0, head: 20, radius: 10 };
const LINEAR_SECONDARY = { shaft: 15, head: 30, radius: 10 };
const TANGENTIAL = { shaft: 18, head: 18, radius: 7, base: 10 };
const ANGULAR = { shaft: 30, head: 20, radius: 8 };
const ANGULAR_LEADER = 20;
const ANGULAR_LEAST_RADIUS = 75;
const HANDLE = { radius: 8, arcRadius: 15, arcSegments: 12 };

/** Where a manipulator fades out as it's seen end on (a linear one) or edge on (an angular one), in degrees */
const LINEAR_FADE = [5, 10] as const;
const ANGULAR_FADE = [80, 85] as const;

const POINT = { small: 8, large: 16, near: 40, far: 160 };

const ANGLE_STEPS = [36, 180, 1800];
const ANGLE_STEP_PIXELS = 50;
const ANGLE_STEP_REACH = 0.4;
const LENGTH_STEP_PIXELS = 100;

function rgb(hex: number, alpha = 1): Color {
    return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255, alpha];
}

function clamp(value: number, low: number, high: number): number {
    return Math.min(high, Math.max(low, value));
}

function smoothstep(from: number, to: number, value: number): number {
    const t = clamp((value - from) / (to - from), 0, 1);
    return t * t * (3 - 2 * t);
}

/** The angle between a direction and the way the view looks, either way along it, in degrees. */
function angleToView(view: View, direction: Vec3): number {
    return (Math.acos(Math.min(Math.abs(dot(view.forward, unit(direction))), 1)) * 180) / Math.PI;
}

/** A unit vector across `direction` in the screen's plane, so what's drawn along both faces the viewer. */
function across(view: View, direction: Vec3): Vec3 {
    const side = cross(view.forward, direction);
    // Seen end on, there's no such vector, and nothing to see
    return norm(side) < 1e-9 ? [0, 0, 0] : unit(side);
}

type Flat = [number, number];

/** An arrow's lines, as (across, along): its shaft, and its head, a triangle, or two that overlap. */
function arrow({ shaft, head, radius }: { shaft: number; head: number; radius: number }, double = false): [Flat, Flat][] {
    const triangle = (base: number, tip: number): [Flat, Flat][] => [
        [[-radius, base], [radius, base]],
        [[-radius, base], [0, tip]],
        [[radius, base], [0, tip]]
    ];
    const lines: [Flat, Flat][] = [[[0, 0], [0, shaft]]];
    if (!double) return [...lines, ...triangle(shaft, shaft + head)];
    return [...lines, ...triangle(shaft, shaft + head / 2), ...triangle(shaft + head / 2, shaft + head)];
}

function arc(center: Vec3, x: Vec3, y: Vec3, radius: number, from: number, to: number, segments: number): [Vec3, Vec3][] {
    const count = Math.floor(Math.max(3, segments));
    const at = (i: number): Vec3 => {
        const angle = from + ((to - from) * i) / count;
        return add(center, add(scale(x, radius * Math.cos(angle)), scale(y, radius * Math.sin(angle))));
    };
    return Array.from({ length: count }, (_, i) => [at(i), at(i + 1)]);
}

/** Lines as they're drawn: each over its own outline, and one that's highlighted over the others. */
function outlined(lines: [Vec3, Vec3][], state: ManipulatorState, theme: Theme, opacity: number): Stroke[] {
    const alpha = opacity * (state === "locked" ? LOCKED_OPACITY : 1);
    const { line, outline } = COLORS[theme];
    const faded = ([r, g, b, a]: Color): Color => [r, g, b, a * alpha];
    const order = isHighlighted(state) ? LINE_ORDER.highlighted : LINE_ORDER.idle;
    return [
        { lines, color: faded(outline[state]), width: LINE_WIDTH + 2 * OUTLINE_WIDTH, order },
        { lines, color: faded(line[state]), width: LINE_WIDTH, order: order + 1 }
    ];
}

function isHighlighted(state: ManipulatorState): boolean {
    return state === "hovered" || state === "dragged";
}

/** What to draw for a manipulator, back to front by `order`. `hovered` is the point under the mouse, for one with points. */
export function drawManipulator(manipulator: Manipulator, view: View, state: ManipulatorState = "idle", theme: Theme = "light", hovered = -1): Drawing {
    switch (manipulator.type) {
        case "LINEAR_1D": {
            const at = add(manipulator.base, scale(manipulator.direction, manipulator.offset));
            const turned = manipulator.offset < 0 && manipulator.style !== "SIMPLE";
            return drawLinear(at, scale(manipulator.direction, turned ? -1 : 1), manipulator.style, view, state, theme);
        }
        case "FLIP": {
            const { base, direction, otherDirection, flipped, style } = manipulator;
            return drawLinear(base, flipped ? (otherDirection ?? scale(direction, -1)) : direction, style, view, state, theme);
        }
        case "ANGULAR":
            return drawAngular(manipulator, view, state, theme);
        case "POINTS":
        case "TOGGLE_POINTS":
            return drawPoints(manipulator, view, theme, hovered);
    }
}

function drawLinear(at: Vec3, along: Vec3, style: ManipulatorStyle, view: View, state: ManipulatorState, theme: Theme): Drawing {
    const opacity = state === "dragged" ? 1 : smoothstep(...LINEAR_FADE, angleToView(view, along));
    if (opacity <= 0) return { strokes: [], dots: [] };
    const side = across(view, along);
    const place = ([x, z]: Flat): Vec3 => add(at, add(scale(side, x * view.pixel), scale(along, z * view.pixel)));
    const placed = (lines: [Flat, Flat][]) => lines.map(([a, b]): [Vec3, Vec3] => [place(a), place(b)]);
    const rectangle = (halfWidth: number, from: number, to: number): Drawing["grab"] => [
        place([-halfWidth, from]),
        place([halfWidth, from]),
        place([halfWidth, to]),
        place([-halfWidth, to])
    ];
    if (style === "TANGENTIAL") {
        const { base, shaft, head } = TANGENTIAL;
        const up = arrow(TANGENTIAL).map((line) => line.map(([x, z]) => [x, z + base]) as [Flat, Flat]);
        const down = up.map((line) => line.map(([x, z]) => [x, -z]) as [Flat, Flat]);
        const circle = arc(at, side, along, base * view.pixel, 0, 2 * Math.PI, CIRCLE_SEGMENTS);
        const half = shaft + head + base / 2;
        return { strokes: outlined([...circle, ...placed(up), ...placed(down)], state, theme, opacity), dots: [], grab: rectangle(base, -half, half) };
    }
    const shape = style === "SIMPLE" ? LINEAR_SIMPLE : style === "SECONDARY" ? LINEAR_SECONDARY : LINEAR;
    return {
        strokes: outlined(placed(arrow(shape, style === "SECONDARY")), state, theme, opacity),
        dots: [],
        grab: rectangle(shape.radius, 0, shape.shaft + shape.head)
    };
}

/** An angular manipulator's axis, the direction its angle is measured from, the one a quarter turn on, and its radius. */
function angularFrame({ axisOrigin, axisDirection, rotationOrigin }: AngularManipulator) {
    const from = sub(rotationOrigin, axisOrigin);
    const radius = norm(from);
    const zero = radius === 0 ? ([0, 0, 0] as Vec3) : scale(from, 1 / radius);
    return { radius, zero, quarter: cross(axisDirection, zero) };
}

function drawAngular(manipulator: AngularManipulator, view: View, state: ManipulatorState, theme: Theme): Drawing {
    const { axisOrigin: center, axisDirection: axis, angle, style, disableMinimumOffset } = manipulator;
    const { radius, zero, quarter } = angularFrame(manipulator);
    const opacity = state === "dragged" ? 1 : 1 - smoothstep(...ANGULAR_FADE, angleToView(view, axis));
    if (opacity <= 0) return { strokes: [], dots: [] };
    const px = view.pixel;
    const outward = (turn: number): Vec3 => add(scale(zero, Math.cos(turn)), scale(quarter, Math.sin(turn)));
    const at = (turn: number, distance: number): Vec3 => add(center, scale(outward(turn), distance));

    if (style === "SIMPLE") {
        // A ring where it turns, and an arc either side of it, in multiples of the ring's radius
        const unitSize = HANDLE.radius * px;
        const out = outward(angle);
        const on = cross(axis, out);
        const place = at(angle, radius);
        const half = Math.atan(1 / HANDLE.arcRadius);
        const middle = sub(place, scale(out, HANDLE.arcRadius * unitSize));
        const side = (sign: number) => arc(middle, out, on, HANDLE.arcRadius * unitSize, sign * half, sign * 3 * half, HANDLE.arcSegments);
        const corner = (x: number, y: number): Vec3 => add(place, add(scale(out, x * unitSize), scale(on, y * unitSize)));
        const reach = 3 * HANDLE.arcRadius * half;
        return {
            strokes: outlined([...arc(place, out, on, unitSize, 0, 2 * Math.PI, CIRCLE_SEGMENTS), ...side(1), ...side(-1)], state, theme, opacity),
            dots: [],
            grab: [corner(-1, reach), corner(-1, -reach), corner(1, -reach), corner(1, reach)]
        };
    }

    const drawn = disableMinimumOffset ? radius : Math.max(radius, ANGULAR_LEAST_RADIUS * px);
    const tip = at(angle, drawn);
    const along = scale(cross(axis, outward(angle)), angle < 0 ? -1 : 1);
    const side = across(view, along);
    const place = ([x, z]: Flat): Vec3 => add(tip, add(scale(side, x * px), scale(along, z * px)));
    const leader = drawn + ANGULAR_LEADER * px;
    const leaders: [Vec3, Vec3][] = [[center, at(0, leader)], [center, at(angle, leader)]];
    const swept = arc(center, zero, quarter, drawn, 0, angle, (Math.abs(angle) * drawn) / px / 10);
    const length = ANGULAR.shaft + ANGULAR.head;
    return {
        strokes: [
            ...outlined(leaders, state, theme, opacity / 2),
            ...outlined(swept, state, theme, opacity / 2),
            ...outlined(arrow(ANGULAR, style === "SECONDARY").map(([a, b]) => [place(a), place(b)]), state, theme, opacity)
        ],
        dots: [],
        grab: [place([-ANGULAR.radius, 0]), place([-ANGULAR.radius, length]), place([ANGULAR.radius, length]), place([ANGULAR.radius, 0])]
    };
}

/** Smaller the nearer the closest two points are on the screen. */
function pointDiameter(points: readonly Vec3[], pixel: number): number {
    let nearest = Infinity;
    points.forEach((point, i) => {
        for (const other of points.slice(i + 1)) {
            const distance = norm(sub(point, other));
            if (distance > 1e-8) nearest = Math.min(nearest, distance);
        }
    });
    if (nearest === Infinity) return POINT.large;
    const t = clamp((nearest / pixel - POINT.near) / (POINT.far - POINT.near), 0, 1);
    return POINT.small + (POINT.large - POINT.small) * t;
}

function drawPoints(manipulator: PointsManipulator | TogglePointsManipulator, view: View, theme: Theme, hovered: number): Drawing {
    const { outline, background } = COLORS[theme];
    const diameter = pointDiameter(manipulator.points, view.pixel);
    const toggles = manipulator.type === "TOGGLE_POINTS";
    const dots = manipulator.points.map((at, index): Dot => {
        if (toggles && manipulator.suppressedIndices.includes(index)) {
            return { at, diameter: diameter / 1.5, ring: outline.locked, disc: background, order: POINT_ORDER.idle };
        }
        const selected = toggles ? manipulator.selectedIndices.includes(index) : manipulator.index === index;
        // Of points one is chosen from, the chosen one doesn't show the mouse is on it
        const state = index === hovered && (toggles || !selected) ? "hovered" : selected ? "dragged" : "idle";
        return { at, diameter, ring: outline[state], disc: background, order: state === "idle" ? POINT_ORDER.idle : POINT_ORDER.highlighted, index };
    });
    return { strokes: [], dots };
}

/** A drag under way: how far the mouse was from the manipulator's own offset or angle when it began. */
export interface Drag {
    manipulator: LinearManipulator | AngularManipulator;
    grabbed: number;
}

/** Where along a linear manipulator's line the mouse is. */
function alongLine({ base, direction }: LinearManipulator, ray: Ray): number {
    const [aa, ab, bb] = [dot(direction, direction), dot(direction, ray.direction), dot(ray.direction, ray.direction)];
    const between = aa * bb - ab * ab;
    if (Math.abs(between) < 1e-11) return 0;
    const from = sub(base, ray.origin);
    return (ab * dot(ray.direction, from) - bb * dot(direction, from)) / between;
}

/** Where the mouse is in an angular manipulator's plane: how far around, unwound, and how far out. */
function aroundAxis(manipulator: AngularManipulator, ray: Ray): { angle: number; distance: number } | undefined {
    const { axisOrigin, axisDirection } = manipulator;
    const facing = dot(ray.direction, axisDirection);
    if (Math.abs(facing) < 1e-11) return undefined;
    const reach = dot(sub(axisOrigin, ray.origin), axisDirection) / facing;
    const from = sub(add(ray.origin, scale(ray.direction, reach)), axisOrigin);
    const { zero, quarter } = angularFrame(manipulator);
    const distance = norm(from);
    if (distance < 1e-8) return undefined;
    return { angle: Math.atan2(dot(from, quarter), dot(from, zero)), distance };
}

const TURN = 2 * Math.PI;

/** An angle as the one of its turns within limits, nearest the last, or the nearer limit if none is. */
function withinLimits(angle: number, last: number, low: number, high: number): number {
    const from = (limit: number, value: number) => value - TURN * Math.floor((value - limit) / TURN);
    if (high - low < TURN) {
        const found = from(low, angle);
        if (found <= high) return found;
        return found - high > low + TURN - found ? low : high;
    }
    const found = angle - TURN * Math.round((angle - last) / TURN);
    if (found > high) return from(low, found);
    if (found < low) return found + TURN * Math.floor((high - found) / TURN);
    return found;
}

/** To a step of a power of ten of the document's units (`unitSize`), a thousandth to a hundredth of 100 pixels. */
function snapLength(value: number, pixel: number, unitSize: number): number {
    const span = (LENGTH_STEP_PIXELS * pixel) / unitSize;
    const step = (10 ** (Math.round(Math.log10(span)) - 1) / 10) * unitSize;
    return Math.round(value / step) * step;
}

/** To 5, 1 or 0.1 degrees, finer the farther out the mouse is, when it's near enough to one. */
function snapAngle(angle: number, distance: number, pixel: number): number {
    const level = ANGLE_STEPS.findIndex((steps) => ((distance / pixel) * Math.PI) / steps <= ANGLE_STEP_PIXELS);
    if (level < 0) return angle;
    const steps = ANGLE_STEPS[level]!;
    const at = (angle * steps) / Math.PI;
    const nearest = Math.round(at);
    return Math.abs(nearest - at) <= ANGLE_STEP_REACH * (1 + level / ANGLE_STEPS.length) ? (nearest * Math.PI) / steps : angle;
}

/** Begins dragging a manipulator, if it's one that can be. */
export function startDrag(manipulator: Manipulator, ray: Ray): Drag | undefined {
    if (manipulator.type === "LINEAR_1D") return { manipulator, grabbed: alongLine(manipulator, ray) - manipulator.offset };
    if (manipulator.type !== "ANGULAR") return undefined;
    const around = aroundAxis(manipulator, ray);
    if (around === undefined) return undefined;
    const { angle, minValue, maxValue } = manipulator;
    return { manipulator, grabbed: withinLimits(around.angle, angle, minValue, maxValue) - angle };
}

/** The drag as the mouse moves. `snap` is off while Shift is held. */
export function moveDrag({ manipulator, grabbed }: Drag, ray: Ray, view: View, { snap = true, unitSize = 0.0254 } = {}): Drag {
    const rounded = (value: number) => Number(value.toFixed(8));
    const { minValue, maxValue } = manipulator;
    if (manipulator.type === "LINEAR_1D") {
        const offset = clamp(alongLine(manipulator, ray) - grabbed, minValue, maxValue);
        const snapped = snap ? clamp(snapLength(offset, view.pixel, unitSize), minValue, maxValue) : offset;
        return { manipulator: { ...manipulator, offset: rounded(snapped) }, grabbed };
    }
    const around = aroundAxis(manipulator, ray);
    if (around === undefined) return { manipulator, grabbed };
    const angle = rounded(withinLimits(around.angle - grabbed, manipulator.angle, minValue, maxValue));
    const snapped = snap ? snapAngle(angle, around.distance, view.pixel) : angle;
    return { manipulator: { ...manipulator, angle: clamp(snapped, minValue, maxValue) }, grabbed };
}

/** What a click changes: an arrow turns around, and a point is chosen, or toggled. Undefined for nothing. */
export function clickManipulator(manipulator: Manipulator, point = -1): Manipulator | undefined {
    switch (manipulator.type) {
        case "LINEAR_1D": {
            const offset = -manipulator.offset;
            return manipulator.offset === 0 || offset < manipulator.minValue || offset > manipulator.maxValue ? undefined : { ...manipulator, offset };
        }
        case "ANGULAR":
            return manipulator.minValue * manipulator.maxValue >= 0 ? undefined : { ...manipulator, angle: -manipulator.angle };
        case "FLIP":
            return { ...manipulator, flipped: !manipulator.flipped };
        case "POINTS":
            return point < 0 || point === manipulator.index ? undefined : { ...manipulator, index: point };
        case "TOGGLE_POINTS": {
            if (point < 0 || manipulator.suppressedIndices.includes(point)) return undefined;
            const selectedIndices = manipulator.points.map((_, i) => i).filter((i) => manipulator.selectedIndices.includes(i) !== (i === point));
            return { ...manipulator, selectedIndices };
        }
    }
}
