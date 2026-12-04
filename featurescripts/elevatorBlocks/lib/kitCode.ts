/**
 * Kits as FeatureScript, for `elevatorBlocks.fs`'s `buildKit`, written to build each in as few operations as make the
 * same part. Numbers are in inches, rounded to 0.00001.
 *
 * - Bodies of one colour and material are one piece, their steps built as one body: they're united anyway.
 * - Consecutive extrusions with the same plane, depth and cut share a sketch.
 * - Each distinct step and piece is written once, in `ELEVATOR_BLOCK_STEPS` and `BODIES`; kits refer to them.
 * - A bearing, screw, nut or pulley used more than once is built once and patterned.
 */

import { string } from "../../../fs/src/cli/tables.ts";
import type { Body, Kit, Loop, Material, P3, Placement, Step } from "./blockGeometry.ts";

type Rgb = readonly [number, number, number];

/** Bodies of one colour and material, as `buildBody` builds them: one body, the union of theirs. */
export interface Piece {
    color: Rgb;
    material: Material;
    steps: Step[];
}

const hasCut = (steps: readonly Step[]) => steps.some((step) => step.cut);
const sameColor = (a: Rgb, b: Rgb) => a.every((value, i) => value === b[i]);

/**
 * A kit's bodies as pieces. A body's cuts are meant for it alone, so a piece holds one body with cuts, first, and the
 * bodies it adds after.
 */
export function pieces(bodies: readonly Body[]): Piece[] {
    const found: Piece[] = [];
    for (const body of bodies) {
        const cuts = hasCut(body.steps);
        const piece = found.find((each) => sameColor(each.color, body.color) && each.material === body.material && !(cuts && hasCut(each.steps)));
        if (piece === undefined) found.push({ color: body.color, material: body.material, steps: [...body.steps] });
        else piece.steps = cuts ? [...body.steps, ...piece.steps] : [...piece.steps, ...body.steps];
    }
    return found.map((piece) => ({ ...piece, steps: shareSketches(piece.steps) }));
}

const round = (value: number) => {
    const rounded = Math.round(value * 1e5) / 1e5;
    return rounded === 0 ? 0 : rounded;
};
const nums = (values: readonly number[]) => `[${values.map((value) => String(round(value))).join(", ")}]`;

// Steps in a row that all cut, or all add, give the same part in any order: those on one plane, to one depth, share a
// sketch. A revolve or tapped hole keeps its own.
function shareSketches(steps: readonly Step[]): Step[] {
    const plane = (step: Step, i: number) =>
        step.revolve || step.thread ? `#${i}` : [nums(step.origin), nums(step.normal), nums(step.x), round(step.depth!)].join();
    const shared: Step[] = [];
    let run = new Map<string, Step>();
    steps.forEach((step, i) => {
        if (i > 0 && step.cut !== steps[i - 1]!.cut) {
            shared.push(...run.values());
            run = new Map();
        }
        const key = plane(step, i);
        const found = run.get(key);
        run.set(key, found === undefined ? step : { ...found, loops: [...found.loops, ...step.loops] });
    });
    shared.push(...run.values());
    return shared;
}

/** Items in brackets, wrapped to lines of about 120 characters at `indent`. */
function wrapped(items: readonly string[], indent: string): string {
    const lines: string[] = [];
    let line = "";
    for (const item of items) {
        if (line && line.length + item.length + 2 > 120 - indent.length) {
            lines.push(line + ",");
            line = item;
        } else line = line ? `${line}, ${item}` : item;
    }
    lines.push(line);
    return lines.length === 1 ? `[${lines[0]}]` : `[\n${lines.map((each) => indent + "    " + each).join("\n")}\n${indent}]`;
}

const fsMap = (entries: [string, string | undefined][]) =>
    "{ " +
    entries
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => `${string(key)} : ${value}`)
        .join(", ") +
    " }";

// A circle is [x, y, radius]; a path is its start, then each segment's end, and an arc's point on the way
function loopCode(loop: Loop, indent: string): string {
    if ("radius" in loop) return nums([...loop.center, loop.radius]);
    return wrapped([nums(loop.start), ...loop.segments.map((segment) => nums(segment.through ? [...segment.to, ...segment.through] : segment.to))], indent);
}

const add = (a: P3, b: P3, scale = 1): P3 => [a[0] + b[0] * scale, a[1] + b[1] * scale, a[2] + b[2] * scale];
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Where a tapped hole opens, into it, and a blind one's depth
function threadCode(step: Step): string | undefined {
    const thread = step.thread;
    if (thread === undefined) return undefined;
    const circle = step.loops[0];
    if (step.revolve || step.loops.length !== 1 || circle === undefined || !("radius" in circle)) throw new Error("A tapped hole is one circle, extruded");
    const low = add(add(step.origin, step.x, circle.center[0]), cross(step.normal, step.x), circle.center[1]);
    const high = add(low, step.normal, step.depth!);
    const fromHigh = Math.abs(thread.opening - dot(high, step.normal)) < 1e-9;
    return fsMap([
        ["size", `FastenerSize.${thread.size}`],
        ["diameter", String(round(circle.radius * 2))],
        ["origin", nums(fromHigh ? high : low)],
        ["direction", nums(fromHigh ? step.normal.map((value) => -value) : step.normal)],
        ["depth", thread.blind ? String(round(step.depth!)) : undefined]
    ]);
}

function stepCode(step: Step): string {
    const indent = "    ";
    return fsMap([
        ["origin", nums(step.origin)],
        ["normal", nums(step.normal)],
        ["x", nums(step.x)],
        ["depth", step.depth === undefined ? undefined : String(round(step.depth))],
        ["revolve", step.revolve ? "true" : undefined],
        ["cut", step.cut ? "true" : undefined],
        ["thread", threadCode(step)],
        ["loops", wrapped(step.loops.map((loop) => loopCode(loop, indent + "    ")), indent)]
    ]);
}

const colorCode = (rgb: Rgb) => `[${rgb.map((c) => String(Math.round((c / 255) * 1e4) / 1e4)).join(", ")}]`;

const ENUMS = {
    bearing: { vendor: "BearingVendor", bearingType: "BearingType", bore: "BearingBore", size: "BearingSize", dimensions: "BearingDimensions", seal: "BearingSeal", catalog: "BearingCatalog" },
    screw: { vendor: "FastenerVendor", size: "FastenerSize", head: "ScrewHead", finish: "ScrewFinish", length: "ScrewLength" },
    nut: { vendor: "FastenerVendor", size: "FastenerSize", nutType: "NutType", finish: "NutFinish" },
    pulley: { vendor: "PulleyVendor", belt: "PulleyBelt", bore: "PulleyBore", teeth: "PulleyTeeth", width: "PulleyWidth" }
} as const;

const STEEL: Rgb = [179, 179, 179];
// Each finish's colour, as the fasteners set gives it: zinc-plated nuts zinc-coated steel, zinc-plated screws medium grey
const SCREW_FINISHES: Record<string, Rgb> = { BLACK: [55, 55, 55], ZINC_PLATED: [198, 198, 198], ALUMINUM: [198, 198, 198], STAINLESS: [179, 179, 179] };
const NUT_FINISHES: Record<string, Rgb> = { ...SCREW_FINISHES, ZINC_PLATED: [225, 231, 236] };
const ALUMINUM: Rgb = [230, 230, 230];

interface Use {
    choices: Record<string, string | undefined>;
    placements: Placement[];
    color?: Rgb;
}

// Uses of the same part in the same colour, as one
function usesCode(uses: readonly Use[], enums: Record<string, string>, color: (use: Use) => Rgb): string {
    const merged = new Map<string, { choices: Use["choices"]; color: Rgb; placements: Placement[] }>();
    for (const use of uses) {
        const key = JSON.stringify([use.choices, color(use)]);
        if (!merged.has(key)) merged.set(key, { choices: use.choices, color: color(use), placements: [] });
        merged.get(key)!.placements.push(...use.placements);
    }
    const choices = (values: Use["choices"]) =>
        fsMap(Object.entries(values).map(([key, value]): [string, string | undefined] => [key, value === undefined ? undefined : `${enums[key]}.${value}`]));
    const placement = (p: Placement) => fsMap([["origin", nums(p.origin)], ["z", nums(p.z)], ["x", nums(p.x)]]);
    return wrapped(
        [...merged.values()].map((use) =>
            fsMap([
                ["choices", choices(use.choices)],
                ["color", colorCode(use.color)],
                ["placements", wrapped(use.placements.map(placement), "        ")]
            ])
        ),
        "    "
    );
}

/** What names the part a kit is united into. */
export interface KitPart {
    name: string;
    vendor: string;
    partNumber?: string;
    // Its vendor's published weight, in kilograms
    mass?: number;
}

/** Writes kits, and the steps and pieces they share. */
export class KitWriter {
    private readonly steps = new Map<string, number>();
    private readonly bodies = new Map<string, number>();

    kit(kit: Kit, part: KitPart): string {
        const built = pieces(kit.bodies);
        return (
            "{\n" +
            [
                ["name", string(part.name)],
                ["vendor", string(part.vendor)],
                ["partNumber", part.partNumber && string(part.partNumber)],
                ["mass", part.mass === undefined ? undefined : `${part.mass} * kilogram`],
                ["material", string(built[0]!.material)],
                ["color", colorCode(built[0]!.color)],
                ["bodies", wrapped(built.map((piece) => `BODIES[${this.body(piece)}]`), "    ")],
                ["bearings", usesCode(kit.bearings, ENUMS.bearing, () => STEEL)],
                ["screws", usesCode(kit.screws, ENUMS.screw, (use) => SCREW_FINISHES[use.choices.finish!] ?? STEEL)],
                ["nuts", usesCode(kit.nuts ?? [], ENUMS.nut, (use) => NUT_FINISHES[use.choices.finish!] ?? STEEL)],
                ["pulleys", usesCode(kit.pulleys ?? [], ENUMS.pulley, (use) => use.color ?? ALUMINUM)]
            ]
                .filter(([, value]) => value !== undefined)
                .map(([key, value]) => `    ${string(key!)} : ${value}`)
                .join(",\n") +
            "\n}"
        );
    }

    /** The steps' table, each step on its own line. */
    stepsCode(): string {
        return "[\n" + [...this.steps.keys()].map((code) => "    " + code).join(",\n") + "\n]";
    }

    bodiesCode(): string {
        return "[\n" + [...this.bodies.keys()].map((code) => "    " + code).join(",\n") + "\n]";
    }

    private body(piece: Piece): number {
        const steps = piece.steps.map((step) => this.index(this.steps, stepCode(step)));
        return this.index(this.bodies, fsMap([["color", colorCode(piece.color)], ["material", string(piece.material)], ["steps", wrapped(steps.map(String), "    ")]]));
    }

    private index(table: Map<string, number>, code: string): number {
        if (!table.has(code)) table.set(code, table.size);
        return table.get(code)!;
    }
}
