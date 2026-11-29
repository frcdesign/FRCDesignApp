/**
 * Sketch profiles for generated Feature Studios (see gen.ts).
 *
 * A profile is a list of lines, arcs, and circles, rendered as a `SketchDataArray` (see core/sketchData.fs) which
 * `skDataArray` adds to a sketch. Generated files using them should `new Import("core/sketchData.fs")`.
 *
 * Lengths are in inches (multiply by MM for millimeters), and angles are in degrees, counterclockwise from the x axis.
 */

import { pyMod, pyRound } from "../util/pyformat.ts";
import { number } from "./tables.ts";

export const MM = 1 / 25.4;

// Coordinates are rounded to this many decimal places (of an inch), well below Onshape's tolerances
export const PRECISION = 12;

// As Python's math.radians and math.degrees compute them, so results match to the bit
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
export const radians = (degrees: number): number => degrees * DEG_TO_RAD;
export const degrees = (radians: number): number => radians * RAD_TO_DEG;

export class Point {
    constructor(
        readonly x: number,
        readonly y: number
    ) {}

    add(other: Point): Point {
        return new Point(this.x + other.x, this.y + other.y);
    }

    sub(other: Point): Point {
        return new Point(this.x - other.x, this.y - other.y);
    }

    mul(scale: number): Point {
        return new Point(this.x * scale, this.y * scale);
    }

    get length(): number {
        return Math.hypot(this.x, this.y);
    }

    get angle(): number {
        return degrees(Math.atan2(this.y, this.x));
    }

    rotated(degrees: number): Point {
        const c = Math.cos(radians(degrees));
        const s = Math.sin(radians(degrees));
        return new Point(this.x * c - this.y * s, this.x * s + this.y * c);
    }

    equals(other: Point): boolean {
        return this.x === other.x && this.y === other.y;
    }

    render(): string {
        return `vector(${coordinate(this.x)}, ${coordinate(this.y)}) * inch`;
    }
}

export const ORIGIN = new Point(0, 0);

export function polar(radius: number, degrees: number, center: Point = ORIGIN): Point {
    return center.add(new Point(radius, 0).rotated(degrees));
}

export class Line {
    constructor(
        readonly start: Point,
        readonly end: Point
    ) {}

    rotated(degrees: number): Line {
        return new Line(this.start.rotated(degrees), this.end.rotated(degrees));
    }

    translated(offset: Point): Line {
        return new Line(this.start.add(offset), this.end.add(offset));
    }

    render(): string {
        return `{ "operation" : SketchOperation.LINE, "start" : ${this.start.render()}, "end" : ${this.end.render()} }`;
    }
}

export class Arc {
    constructor(
        readonly start: Point,
        readonly mid: Point,
        readonly end: Point
    ) {}

    /** The arc about center from angle start counterclockwise to angle end. */
    static around(center: Point, radius: number, start: number, end: number): Arc {
        while (end <= start) end += 360;
        return new Arc(polar(radius, start, center), polar(radius, (start + end) / 2, center), polar(radius, end, center));
    }

    /** The arc about center joining two points on a circle: the shorter way, unless major. */
    static between(center: Point, start: Point, end: Point, major = false): Arc {
        const a = start.sub(center).angle;
        const b = end.sub(center).angle;
        const sweep = pyMod(b - a, 360);
        const counterclockwise = sweep <= 180 !== major;
        const radius = start.sub(center).length;
        const arc = counterclockwise ? Arc.around(center, radius, a, b) : Arc.around(center, radius, b, a);
        return counterclockwise ? arc : arc.reversed();
    }

    reversed(): Arc {
        return new Arc(this.end, this.mid, this.start);
    }

    rotated(degrees: number): Arc {
        return new Arc(this.start.rotated(degrees), this.mid.rotated(degrees), this.end.rotated(degrees));
    }

    translated(offset: Point): Arc {
        return new Arc(this.start.add(offset), this.mid.add(offset), this.end.add(offset));
    }

    render(): string {
        return (
            `{ "operation" : SketchOperation.ARC, "start" : ${this.start.render()}, ` +
            `"mid" : ${this.mid.render()}, "end" : ${this.end.render()} }`
        );
    }
}

export class Circle {
    constructor(
        readonly center: Point,
        readonly radius: number
    ) {}

    rotated(degrees: number): Circle {
        return new Circle(this.center.rotated(degrees), this.radius);
    }

    translated(offset: Point): Circle {
        return new Circle(this.center.add(offset), this.radius);
    }

    render(): string {
        return (
            `{ "operation" : SketchOperation.CIRCLE, "center" : ${this.center.render()}, ` +
            `"radius" : ${coordinate(this.radius)} * inch }`
        );
    }
}

/** A smooth spline through points (see `skFitSpline`), for curves which aren't lines or arcs. */
export class FitSpline {
    constructor(readonly points: readonly Point[]) {}

    get start(): Point {
        return this.points[0]!;
    }

    get end(): Point {
        return this.points[this.points.length - 1]!;
    }

    rotated(degrees: number): FitSpline {
        return new FitSpline(this.points.map((point) => point.rotated(degrees)));
    }

    translated(offset: Point): FitSpline {
        return new FitSpline(this.points.map((point) => point.add(offset)));
    }

    render(): string {
        const points = this.points.map((point) => point.render()).join(", ");
        return `{ "operation" : SketchOperation.SPLINE, "points" : [${points}] }`;
    }
}

export type Entity = Line | Arc | Circle | FitSpline;

export function rotated(entities: readonly Entity[], degrees: number): Entity[] {
    return entities.map((entity) => entity.rotated(degrees));
}

export function translated(entities: readonly Entity[], offset: Point): Entity[] {
    return entities.map((entity) => entity.translated(offset));
}

/**
 * Sketch entities, in the order they're added to a sketch.
 *
 * skDataArray names each entity by its position, and those names end up in the ids of the faces it creates. Changing
 * the order of a released profile would break references to its faces in documents using it, so `order` can list (by
 * index into entities) the order an older version of the profile used.
 */
export class Profile {
    constructor(
        readonly entities: readonly Entity[],
        readonly order: readonly number[] | null = null
    ) {
        if (order !== null) {
            const sorted = [...order].sort((a, b) => a - b);
            if (sorted.length !== entities.length || sorted.some((index, i) => index !== i)) {
                throw new Error(
                    `order must list each of the ${entities.length} entities once, got [${order.join(", ")}]`
                );
            }
        }
    }

    ordered(): Entity[] {
        if (this.order === null) return [...this.entities];
        return this.order.map((index) => this.entities[index]!);
    }

    render(indent: number): string {
        const pad = " ".repeat(indent);
        const lines = this.ordered().map((entity) => `${pad}    ${entity.render()},`);
        return "[\n" + lines.join("\n") + `\n${pad}] as SketchDataArray`;
    }
}

/** An exported constant holding a profile. */
export class Sketch {
    constructor(
        readonly name: string,
        readonly profile: Profile
    ) {}

    render(): string {
        return `export const ${this.name} = ${this.profile.render(8)};\n`;
    }
}

/** An exported constant mapping FeatureScript expressions (e.g. "ProfileSide.INSIDE") to profiles. */
export class SketchMap {
    readonly profiles: Map<string, Profile>;

    constructor(
        readonly name: string,
        profiles: Map<string, Profile> | Record<string, Profile> | [string, Profile][]
    ) {
        this.profiles = profiles instanceof Map ? profiles : new Map(Array.isArray(profiles) ? profiles : Object.entries(profiles));
    }

    render(): string {
        const entries = [...this.profiles]
            .map(([key, profile]) => `        ${key} : ${profile.render(12)},\n`)
            .join("");
        return `export const ${this.name} = {\n${entries}    };\n`;
    }
}

function coordinate(value: number): string {
    const rounded = pyRound(value, PRECISION);
    return number(rounded === 0 ? 0 : rounded);
}
