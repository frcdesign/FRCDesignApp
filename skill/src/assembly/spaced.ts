import { PartsError } from "../library.ts";
import type { AssemblyFile } from "./file.ts";
import { type Around, gearOf } from "./names.ts";
import type { Operations } from "./operations.ts";
import { type Loop, loopLength, loopOf, sizeOf, teethOf } from "./runs.ts";
import { MM_IN } from "./shapes.ts";

type Point = [number, number];

/** A gear, pulley or sprocket by the name a file gives it. */
export interface Named {
    name: string;
    around: Around;
}

/** Where a pair's other one is, and how far from it to go, in millimeters. */
export interface Circle {
    center: Point;
    radius: number;
}

export function gearsApart(pitch: number, one: number, other: number): number {
    return ((one + other) / (2 * pitch)) * MM_IN.in;
}

/** How far apart two are for a loop this long to be tight around them, or nothing where it's too short. */
export function apartFor(long: number, loop: Loop): number | undefined {
    const [least, most] = loop.radii;
    let [low, high] = [least + most, long / 2];
    if (high <= low || loopLength(loop, low) > long) return undefined;
    for (let i = 0; i < 60; i++) {
        const middle = (low + high) / 2;
        if (loopLength(loop, middle) > long) high = middle;
        else low = middle;
    }
    return low;
}

/** How far apart two gears go, or the two that one of a file's belts or chains goes around, in millimeters. */
export function spacingOf(
    operations: Operations,
    { runs = {} }: AssemblyFile,
    one: Named,
    other: Named
): number {
    const both = `${one.name} and ${other.name}`;
    const gears = [one, other].map(({ around }) => gearOf(around.part));
    const [a, b] = gears;
    if (a && b) {
        if (a.pitch !== b.pitch) {
            throw new PartsError(
                `${both} can't mesh: one is ${a.pitch} DP and the other ${b.pitch} DP`
            );
        }
        return gearsApart(a.pitch, a.spaced, b.spaced);
    }
    const found = Object.entries(runs).find(
        ([, { around }]) =>
            around.length === 2 &&
            around.includes(one.name) &&
            around.includes(other.name)
    );
    if (!found) {
        throw new PartsError(
            `${both} aren't two gears, and no belt or chain goes around only them`
        );
    }
    const [name, run] = found;
    const size = run.size ?? sizeOf(one.around) ?? sizeOf(other.around);
    const teeth = [one, other].map(({ around }) => teethOf(around));
    const [less, more] = teeth.toSorted((x = 0, y = 0) => x - y);
    if (!size || !less || !more) {
        throw new PartsError(`${both} don't say how many teeth they have`);
    }
    if (!run.teeth) {
        throw new PartsError(
            `${name} needs its teeth, which is how many ${run.type === "chain" ? "links" : "teeth"} it has, to space ${both}`
        );
    }
    const { pitch } = operations.band(size);
    const loop = loopOf([less, more], pitch, run.type === "chain");
    const apart = apartFor(run.teeth * pitch, loop);
    if (apart === undefined) {
        throw new PartsError(
            `${name} is too short to go around ${both} with ${run.teeth}`
        );
    }
    return apart;
}

/** Where is this far from one point, in a direction in degrees, or from two, on the side that's more that way. */
export function placeAt(circles: readonly Circle[], toward: number): Point {
    const angle = (toward * Math.PI) / 180;
    const way: Point = [Math.cos(angle), Math.sin(angle)];
    const [{ center, radius }, second] = circles;
    const from = ([x, y]: Point, far: number): Point => [
        center[0] + x * far,
        center[1] + y * far
    ];
    if (!second) return from(way, radius);
    const away = [0, 1].map((i) => second.center[i] - center[i]);
    const between = Math.hypot(...away);
    const along =
        (between ** 2 + radius ** 2 - second.radius ** 2) / (2 * between);
    const out = Math.sqrt(radius ** 2 - along ** 2);
    if (Number.isNaN(out)) {
        throw new PartsError(
            between > radius + second.radius
                ? "they're too far apart to reach both"
                : "they're too close together to fit between"
        );
    }
    const [x, y] = away.map((each) => each / between);
    const side = Math.sign(way[1] * x - way[0] * y) || 1;
    return [
        center[0] + x * along - y * out * side,
        center[1] + y * along + x * out * side
    ];
}
