import type { Run } from "./file.ts";
import {
    add,
    cross,
    dot,
    type Frame,
    frame,
    pointFrom,
    scale,
    sub,
    within
} from "./frames.ts";
import type { Assembly, Entry, Model, Part } from "./load.ts";
import { type Around, aroundNamed, eachFile, layersOf } from "./names.ts";
import type { Band, BeltSize, Made, Operations, Pulley } from "./operations.ts";
import { PartsError } from "../library.ts";
import { type Finding, labelOf } from "./report.ts";
import { MM_IN } from "./shapes.ts";
import { length } from "./world.ts";

/** What each size of pulley and sprocket takes, by the library's names for them. */
const SIZES: Record<string, BeltSize> = {
    HTD_5MM: "5mm HTD",
    GT2_3MM: "3mm GT2",
    _5_MM_HTD: "5mm HTD",
    _3_MM_GT2: "3mm GT2",
    RT25: "RT25",
    ANSI_25: "#25",
    ANSI_35: "#35"
};
const BELT_WIDTHS: Record<string, number> = {
    MM_9: 9,
    MM_15: 15,
    MM_18: 18,
    IN_5_16: 7.9375,
    _9_MM: 9,
    _15_MM: 15,
    _18_MM: 18,
    _1_2_IN: 12.7
};
/** The only one RT25 belts come in. */
const RT25_WIDTH = 12.7;
/** Across a chain's pins, and what a meter of it weighs in kilograms. */
const CHAINS: Partial<Record<BeltSize, { across: number; mass: number }>> = {
    "#25": { across: 7.9, mass: 0.14 },
    "#35": { across: 12.7, mass: 0.33 }
};

/** What a cable's rope weighs in grams per cubic millimeter: Dyneema, its strands filling about 3/4 of it. */
const ROPE_DENSITY = 0.00073;

/**
 * How thick a constant force spring's strip is drawn, in millimeters, and how far it goes past what it's on. It's thicker
 * than it is, to cover the start of it that's drawn with its coil.
 */
const STRIP_THICKNESS = 0.9;
const STRIP_END = 6.35;

/** A belt, chain, cable or spring's strip, and how it goes around what it's on. */
export interface RunPart extends Part {
    run: Run;
    /** The parts it's around, in the file's order. */
    around: Around[];
    band: Band;
    /** Of its pitch line, in millimeters. */
    length: number;
    /** Where it is with its parts at these frames. */
    frameWith: (frameOf: (part: Part) => Frame) => Frame;
}

/** Where a pulley's belt goes, in the assembly's axes. */
export function middleOfPulley(
    { part: { model }, layer }: Around,
    at: Frame
): Frame {
    const named = layer && model.connectors.get(layer)?.[0];
    if (named) return within(at, named);
    const main = model.connectors.get("main")?.[0];
    if (main) return within(at, main);
    const [low, high] = model.geometry.bounds;
    return { ...at, origin: pointFrom(at, [0, 0, (low[2] + high[2]) / 2]) };
}

/** A printed pulley's teeth, or those of a hub's layer. */
function printedPulley({ part: { entry }, layer }: Around) {
    const { entry: made } = entry;
    if ("belt" in made) return made;
    return layersOf(made)
        .filter((each) => "belt" in each)
        .find(({ name }) => name === layer);
}

/** What a pulley, sprocket or roller says of the belt around it. */
function sizeOf(around: Around): BeltSize | undefined {
    const printed = printedPulley(around);
    if (printed) return printed.belt;
    const { belt, beltType, chain } = around.part.model.choices ?? {};
    return SIZES[belt ?? beltType ?? chain ?? ""];
}

/** The widest belt a pulley takes, in millimeters. */
function beltWidthOf(around: Around): number {
    const { model, entry } = around.part;
    const printed = printedPulley(around);
    if (printed) {
        return (printed.beltWidth ?? 0) * MM_IN[entry.units] || RT25_WIDTH;
    }
    const wide = model.choices?.beltWidth ?? model.choices?.width;
    return BELT_WIDTHS[wide ?? ""] ?? 15;
}

function radiusOf(
    around: Around,
    band: Band,
    size: BeltSize
): number | undefined {
    const { model, entry } = around.part;
    const teeth = printedPulley(around)?.teeth ?? model.choices?.teeth;
    const [, count] = /^T?(\d+)/.exec(`${teeth ?? ""}`) ?? [];
    if (count) {
        return size.startsWith("#")
            ? band.pitch / 2 / Math.sin(Math.PI / Number(count))
            : (Number(count) * band.pitch) / (2 * Math.PI);
    }
    const { entry: made, units } = entry;
    if (!("shape" in made) || made.shape !== "cylinder") return undefined;
    return (made.diameter / 2) * MM_IN[units] + band.inside;
}

/** Where a run's shape is: in the middle of its first pulley, with X toward its second. */
export function frameOfRun(
    around: readonly Around[],
    frameOf: (around: Around) => Frame
): Frame {
    const [first, second] = around.map((each) =>
        middleOfPulley(each, frameOf(each))
    );
    const { origin, z } = first;
    const away = sub(second.origin, origin);
    return frame(origin, z, sub(away, scale(z, dot(away, z))));
}

/** How long a spring's strip is, and where: along X, off its coil's +X side to what its end is on. */
function stripOf(
    [coil, end]: readonly Around[],
    frameOf: (part: Part) => Frame
): { at: Frame; length: number } {
    const middle = middleOfPulley(coil, frameOf(coil.part));
    const { origin, x, z } = middle;
    const radius = coil.part.model.geometry.bounds[1][0] - STRIP_THICKNESS / 3;
    const away = sub(frameOf(end.part).origin, origin);
    const flat = sub(away, scale(z, dot(away, z)));
    const distance = Math.hypot(...flat);
    if (distance <= radius) {
        throw new PartsError(
            `${end.part.id} is inside ${coil.part.id}, so its strip can't reach it`
        );
    }
    const straight = Math.sqrt(distance ** 2 - radius ** 2);
    // The two ways a line from the end can touch the coil
    const [touch] = [1, -1]
        .map((side) =>
            add(
                scale(flat, (radius / distance) ** 2),
                scale(
                    cross(z, flat),
                    (side * radius * straight) / distance ** 2
                )
            )
        )
        .sort((a, b) => dot(b, x) - dot(a, x));
    const at = frame(add(origin, touch), z, sub(flat, touch));
    return { at, length: straight + STRIP_END };
}

/** What a belt's or chain's shape makes of it, kept by its key. */
type Build = (
    key: string,
    looks: { material?: string; color: string },
    make: () => Made
) => Pick<Model, "geometry" | "drawn" | "massGrams">;

/** Every run whose pulleys say how big they are, as a part. */
export function runParts(
    assembly: Pick<Assembly, "file" | "assemblies" | "parts">,
    frameOf: (part: Part) => Frame,
    operations: Operations,
    build: Build
): RunPart[] {
    return eachFile(assembly).flatMap(({ file, folder }) =>
        Object.entries(file.runs ?? {}).flatMap(([name, run]): RunPart[] => {
            const { units } = file;
            const id = folder + name;
            const around = run.around.flatMap((each) =>
                aroundNamed(assembly, folder + each)
            );
            if (run.type === "spring") {
                return springPart(
                    { id, folder, run, units },
                    around,
                    frameOf,
                    operations,
                    build
                );
            }
            if (run.type === "cable") {
                return cablePart(
                    { id, folder, run, units },
                    around,
                    frameOf,
                    operations,
                    build
                );
            }
            const size = run.size ?? around.map(sizeOf).find(Boolean);
            if (size === undefined || around.length < 2) return [];
            const isChain = size.startsWith("#");
            if (isChain !== (run.type === "chain")) {
                throw new PartsError(
                    `${id} is a ${run.type}, but goes around ${isChain ? "sprockets" : "pulleys"}`
                );
            }
            const band = operations.band(size);
            const at = frameOfRun(around, ({ part }) => frameOf(part));
            const pulleys = pulleysIn(at, around, frameOf, (each) =>
                radiusOf(each, band, size)
            );
            if (pulleys.length < around.length) return [];
            const width = isChain
                ? CHAINS[size]!.across
                : run.width
                  ? run.width * MM_IN[units]
                  : Math.min(...around.map(beltWidthOf));
            const key = JSON.stringify([size, width, steady(pulleys)]);
            const made = build(
                key,
                isChain
                    ? { color: "#8c9199" }
                    : { material: "rubber", color: "#212124" },
                () => operations.belt(pulleys, band, width)
            );
            const needed = operations.beltLength(pulleys);
            const count = run.teeth ?? Math.round(needed / band.pitch);
            const what = isChain
                ? `${size} chain, ${count} links`
                : `${size} belt, ${Number(width.toFixed(2))} mm wide, ${count} teeth`;
            const model: Model = {
                ...made,
                key,
                name: run.buy?.name ?? what,
                vendor: run.buy?.vendor,
                partNumber: run.buy?.partNumber,
                url: run.buy?.url,
                isStandIn: false,
                connectors: new Map(),
                taps: [],
                ...(isChain && { massGrams: CHAINS[size]!.mass * needed })
            };
            const entry: Entry = {
                id,
                folder,
                entry: run,
                units,
                model,
                connectors: model.connectors
            };
            const frameWith = (frameNow: (part: Part) => Frame) =>
                frameOfRun(around, ({ part }) => frameNow(part));
            return [
                {
                    id,
                    entry,
                    model,
                    run,
                    around,
                    band,
                    length: needed,
                    frameWith
                }
            ];
        })
    );
}

/** Each pulley in a run's own plane, but for those that don't say how big they are. */
function pulleysIn(
    at: Frame,
    around: readonly Around[],
    frameOf: (part: Part) => Frame,
    radiusOf: (around: Around) => number | undefined
): Pulley[] {
    return around.flatMap((each): Pulley[] => {
        const radius = radiusOf(each);
        if (radius === undefined) return [];
        const { origin } = middleOfPulley(each, frameOf(each.part));
        const away = sub(origin, at.origin);
        return [{ center: [dot(away, at.x), dot(away, at.y)], radius }];
    });
}

const steady = (pulleys: readonly Pulley[]): number[][] =>
    pulleys.map(({ center, radius }) =>
        [...center, radius].map((value) => Number(value.toFixed(4)))
    );

function cablePart(
    {
        id,
        folder,
        run,
        units
    }: Pick<Entry, "id" | "folder" | "units"> & { run: Run },
    around: Around[],
    frameOf: (part: Part) => Frame,
    operations: Operations,
    build: Build
): RunPart[] {
    if (run.diameter === undefined) {
        throw new PartsError(`${id} is a cable, so it needs a diameter`);
    }
    const diameter = run.diameter * MM_IN[units];
    const half = diameter / 2;
    const band: Band = { pitch: diameter, inside: half, outside: half };
    const at = frameOfRun(around, ({ part }) => frameOf(part));
    const pulleys = pulleysIn(at, around, frameOf, ({ part: { entry } }) => {
        if (run.radius !== undefined) return run.radius * MM_IN[units];
        const { entry: made } = entry;
        if (!("shape" in made) || made.shape !== "cylinder") return undefined;
        return (made.diameter / 2) * MM_IN[entry.units] + half;
    });
    if (around.length < 2) return [];
    if (pulleys.length < around.length) {
        throw new PartsError(
            `${id} needs a radius: how far its middle is from its pulleys' axes`
        );
    }
    const key = JSON.stringify(["cable", diameter, steady(pulleys)]);
    const made = build(key, { color: "#f2f2ee" }, () =>
        operations.cable(pulleys, diameter)
    );
    const needed = operations.beltLength(pulleys);
    const model: Model = {
        ...made,
        key,
        name:
            run.buy?.name ??
            `Cable, ${length(diameter, units)} across, ${length(needed, units)} long`,
        vendor: run.buy?.vendor,
        partNumber: run.buy?.partNumber,
        url: run.buy?.url,
        isStandIn: false,
        connectors: new Map(),
        taps: [],
        massGrams: Math.PI * half ** 2 * needed * ROPE_DENSITY
    };
    const entry: Entry = {
        id,
        folder,
        entry: run,
        units,
        model,
        connectors: model.connectors
    };
    const frameWith = (frameNow: (part: Part) => Frame) =>
        frameOfRun(around, ({ part }) => frameNow(part));
    return [{ id, entry, model, run, around, band, length: needed, frameWith }];
}

/** The strip of a constant force spring, as long as where its end is makes it. Its coil is a part, and has its weight. */
function springPart(
    {
        id,
        folder,
        run,
        units
    }: Pick<Entry, "id" | "folder" | "units"> & { run: Run },
    around: Around[],
    frameOf: (part: Part) => Frame,
    operations: Operations,
    build: Build
): RunPart[] {
    if (around.length !== 2) {
        throw new PartsError(
            `${id} is a spring, so it's around its coil and what its end is on`
        );
    }
    const [low, high] = around[0].part.model.geometry.bounds;
    const width = high[2] - low[2];
    const { length: drawn } = stripOf(around, frameOf);
    const key = JSON.stringify(["strip", drawn, width]);
    const made = build(key, { color: "#d7a01e" }, () =>
        operations.strip(drawn, width, STRIP_THICKNESS)
    );
    const model: Model = {
        ...made,
        key,
        name: `Strip of ${labelOf(around[0].part.id)}`,
        isStandIn: false,
        connectors: new Map(),
        taps: [],
        massGrams: 0
    };
    const entry: Entry = {
        id,
        folder,
        entry: run,
        units,
        model,
        connectors: model.connectors
    };
    const band: Band = { pitch: 1, inside: 0, outside: 0 };
    // Longer along X the further its end goes, as one shape is drawn in every pose
    const frameWith = (frameNow: (part: Part) => Frame) => {
        const { at, length: now } = stripOf(around, frameNow);
        return { ...at, x: scale(at.x, now / drawn) };
    };
    return [{ id, entry, model, run, around, band, length: drawn, frameWith }];
}

/** How far a belt can be from its pulleys' spacing, along its length, in millimeters: what a press on it takes up. */
const STRETCH = 0.8;
/** How far out of line pulleys can be, in millimeters: 1/16 in. */
const OUT_OF_LINE = 1.6;

/** Belts, chains and cables whose pulleys are out of line, or are spaced for a length nobody makes. */
export function checkRunFit(assembly: Assembly, findings: Finding[]): void {
    const { runs, parts, file } = assembly;
    const frames = assembly.placed("start");
    const say = (value: number) => length(value, file.units);
    for (const { id, around, band, run, length: needed } of runs) {
        const [first, ...others] = around.map((each, i) => {
            const at = frames[parts.indexOf(each.part)];
            return run.type === "spring" && i ? at : middleOfPulley(each, at);
        });
        const off = others.map(({ origin }) =>
            Math.abs(dot(sub(origin, first.origin), first.z))
        );
        const most = Math.max(...off);
        const ids = [id, ...around.map(({ part }) => part.id)];
        if (most > OUT_OF_LINE) {
            findings.push({
                check: "run-fit",
                severity: "error",
                parts: ids,
                message:
                    run.type === "spring"
                        ? `${labelOf(id)} doesn't pull straight.`
                        : `${labelOf(id)}'s ${run.type === "chain" ? "sprockets" : "pulleys"} don't line up.`,
                fix:
                    run.type === "spring"
                        ? `Move ${labelOf(around[1].part.id)} ${say(most)} to line up with the coil.`
                        : `Slide ${labelOf(around[off.indexOf(most) + 1].part.id)} ${say(most)} along its shaft.`
            });
        }
        if (run.tensioner || run.type !== "belt") continue;
        const count = needed / band.pitch;
        const chosen = run.teeth ?? Math.round(count);
        const short = needed - chosen * band.pitch;
        if (Math.abs(short) <= STRETCH) continue;
        findings.push({
            check: "run-fit",
            severity: "warning",
            parts: ids,
            message: `${labelOf(id)} is too ${short > 0 ? "short" : "long"} for where its pulleys are.`,
            fix: `Move them ${say(Math.abs(short) / 2)} ${short > 0 ? "closer together" : "further apart"}, or add a tensioner.`,
            inFile: `It takes ${count.toFixed(2)} teeth, and has ${chosen}`
        });
    }
}
