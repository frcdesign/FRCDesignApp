import { eased } from "../assemblies/playback";

type Point = [number, number];

/** A plate, in each step of drawing it. */
export interface PlateDrawing {
    circles: { at: Point; hole: number; radius: number }[];
    /** Along its edge, each just touching two of the circles. */
    lines: [Point, Point][];
    outline: Point[];
    ribs: [Point, Point][];
    pockets: Point[][];
}

export type PlateStep = "holes" | "circles" | "outline" | "ribs" | "pockets";

/** When each one of a step starts and how long it takes, in seconds. */
interface Stretch {
    start: number;
    each: number;
    takes: number;
}

export interface PlateTimes {
    steps: Record<PlateStep, Stretch>;
    /** When the edge is closed, and the plate is filled in. */
    filled: Stretch;
    seconds: number;
}

/** Between steps, to read the next one's name. */
const PAUSE = 0.5;

export function timesOf(drawing: PlateDrawing): PlateTimes {
    const { circles, lines, ribs, pockets } = drawing;
    let at = 0;
    const next = (count: number, each: number, takes: number): Stretch => {
        const start = at;
        at = start + each * (count - 1) + takes + PAUSE;
        return { start, each, takes };
    };
    const holes = next(circles.length, 0.15, 0.5);
    const around = next(circles.length, 0.15, 0.5);
    const outline = next(lines.length, 0.4, 0.5);
    at -= PAUSE;
    const filled = next(1, 0, 0.8);
    const steps = {
        holes,
        circles: around,
        outline,
        ribs: next(ribs.length, 0.25, 0.5),
        pockets: next(pockets.length, 0.15, 0.5)
    };
    return { steps, filled, seconds: at };
}

/** How much of a step's nth is drawn by then, from 0 to 1. */
export function drawnBy(time: number, stretch: Stretch, n = 0): number {
    const { start, each, takes } = stretch;
    const part = (time - start - each * n) / takes;
    return eased(Math.min(1, Math.max(0, part)));
}

const ORDER: PlateStep[] = ["holes", "circles", "outline", "ribs", "pockets"];

export function stepAt(time: number, { steps }: PlateTimes): PlateStep {
    return ORDER.findLast((step) => time >= steps[step].start) ?? "holes";
}
