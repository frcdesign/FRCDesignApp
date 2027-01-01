import { actsAs, ownAxisOf } from "./acts.ts";
import type { Run } from "./file.ts";
import {
    add,
    dot,
    type Frame,
    inverse,
    norm,
    pointFrom,
    scale,
    sub,
    within
} from "./frames.ts";
import type { Assembly, Entry, Model, Part } from "./load.ts";
import { framesOf, runFrame, stripAlong, type StripPath } from "./motion.ts";
import {
    layRope,
    lengthsBetween,
    piecesOf,
    type RopePath,
    ropePath
} from "./rope-path.ts";
import {
    type Around,
    aroundNamed,
    eachFile,
    layersOf,
    partsNamed
} from "./names.ts";
import type { Point } from "./footprint.ts";
import type {
    Band,
    BeltSize,
    ChainJoint,
    Made,
    Operations,
    Pulley
} from "./operations.ts";
import { PartsError } from "../library.ts";
import { type Finding, labelOf } from "./report.ts";
import { MM_IN } from "./shapes.ts";
import { length, type World } from "./world.ts";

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

/** A cable or belt with two ends, as it's drawn. */
interface Strand {
    /** Its diameter, or a belt's thickness. */
    diameter: number;
    /** A belt's. */
    width?: number;
    band: Band;
    looks: Parameters<Build>[1];
    name: (needed: number) => string;
    /** All of it, or for a belt, a shape's own weight by default. */
    grams?: (needed: number) => number;
}

/** How big a chain's pins are and how thick a tab fits on one, as shares of its pitch. */
const PIN = 0.18;
const TAB = 0.5;
/** What a cable's rope weighs in grams per cubic millimeter: Dyneema, its strands filling about 3/4 of it. */
const ROPE_DENSITY = 0.00073;
/** Latex tubing's, with a hole half as wide as it is. */
const ELASTIC_DENSITY = 0.0007;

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
    /** Only a belt's or chain's: each of `around`, in the run's own plane. */
    pulleys?: Pulley[];
    /** Only a chain's with an inline tensioner. */
    joint?: ChainJoint;
    /** The rest of where a chain stops and starts again. */
    breaks?: ChainJoint[];
    /** Of its pitch line, in millimeters. */
    length: number;
    /** Only a constant force spring's. */
    strip?: StripPath;
    /** Only a cable's with ends. */
    rope?: Rope;
}

/** A cable that goes from one end to the other, so its straight parts grow and shrink as its pulleys move. */
export interface Rope {
    path: RopePath;
    /** Where it goes around each of what it's around, in that part's own axes. */
    inParts: Frame[];
    /** All of it, exactly, for frames of its wheels. In the axes they're in. */
    shapeAt: (wheels: readonly Frame[]) => Model;
}

/** Where a pulley's belt goes, in the assembly's axes. */
export function middleOfPulley({ part, layer }: Around, at: Frame): Frame {
    const { model } = part;
    const axis = ownAxisOf(part);
    if (axis && !layer) return within(at, axis);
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
export function sizeOf(around: Around): BeltSize | undefined {
    const printed = printedPulley(around);
    if (printed) return printed.belt;
    const { part } = around;
    const own = actsAs(part, "pulley")?.belt ?? actsAs(part, "sprocket")?.chain;
    if (own) return own;
    const { choices = {}, name, part: id } = around.part.model;
    const { belt, beltType, chain } = choices;
    // A vendor that only sells one has no choice of it, only its name
    const isHtd = id?.startsWith("pulleys/") && /\bR?HTD 5mm\b/.test(name);
    return (
        SIZES[belt ?? beltType ?? chain ?? ""] ??
        (isHtd ? "5mm HTD" : undefined)
    );
}

/** The widest belt a pulley takes, in millimeters. */
function beltWidthOf(around: Around): number {
    const { model, entry } = around.part;
    const printed = printedPulley(around);
    if (printed) {
        return (printed.beltWidth ?? 0) * MM_IN[entry.units] || RT25_WIDTH;
    }
    const acts = actsAs(around.part, "pulley");
    if (acts?.beltWidth) return acts.beltWidth * MM_IN[entry.units];
    const wide = model.choices?.beltWidth ?? model.choices?.width;
    return BELT_WIDTHS[wide ?? ""] ?? 15;
}

/** How many teeth a pulley or sprocket has. None for an idler. */
export function teethOf(around: Around): number | undefined {
    const { part } = around;
    const own = actsAs(part, "pulley") ?? actsAs(part, "sprocket");
    if (own) return own.teeth;
    const { choices, name } = part.model;
    const teeth = printedPulley(around)?.teeth ?? choices?.teeth;
    // One sold with a single count has no choice of it, only its name
    const said = teeth ?? (choices?.chain && /^\d+t /.exec(name)?.[0]);
    const [, count] = /^T?(\d+)/.exec(`${said ?? ""}`) ?? [];
    return count ? Number(count) : undefined;
}

function radiusOf(
    around: Around,
    band: Band,
    size: BeltSize
): number | undefined {
    const count = teethOf(around);
    if (count) {
        return size.startsWith("#")
            ? band.pitch / 2 / Math.sin(Math.PI / count)
            : (count * band.pitch) / (2 * Math.PI);
    }
    const { entry: made, units } = around.part.entry;
    if (!("shape" in made) || made.shape !== "cylinder") return undefined;
    return (made.diameter / 2) * MM_IN[units] + band.inside;
}

/** Where a run's shape is: in the middle of its first pulley, with X toward its second. */
export function frameOfRun(
    around: readonly Around[],
    frameOf: (around: Around) => Frame
): Frame {
    return runFrame(around.map((each) => middleOfPulley(each, frameOf(each))));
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
            if (run.type === "belt" && run.ends) {
                return openBeltPart(
                    { id, folder, run, units },
                    around,
                    frameOf,
                    operations,
                    build
                );
            }
            if (run.type === "cable" || run.type === "elastic") {
                // An elastic has two ends, as a rope can
                const rope: Run =
                    run.type === "elastic" ? { ...run, ends: true } : run;
                return cablePart(
                    { id, folder, run: rope, units },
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
            const joint = isChain
                ? jointOf(
                      assembly,
                      folder,
                      run,
                      { at, pulleys, half: band.inside },
                      frameOf
                  )
                : undefined;
            const breaks = breaksOf(
                assembly,
                { id, folder, run },
                { at, pulleys, band },
                frameOf
            );
            const joints = [...(joint ? [joint] : []), ...breaks];
            const key = JSON.stringify([
                size,
                width,
                steady(pulleys),
                ...joints.map(steadyJoint)
            ]);
            const made = build(
                key,
                isChain
                    ? { color: "#8c9199" }
                    : { material: "rubber", color: "#212124" },
                () => operations.belt(pulleys, band, width, joints)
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
            return [
                {
                    id,
                    entry,
                    model,
                    run,
                    around,
                    band,
                    pulleys,
                    joint,
                    breaks,
                    length: needed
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
    radiusOf: (around: Around, index: number) => number | undefined
): Pulley[] {
    return around.flatMap((each, i): Pulley[] => {
        const radius = radiusOf(each, i);
        if (radius === undefined) return [];
        const { origin } = middleOfPulley(each, frameOf(each.part));
        const away = sub(origin, at.origin);
        return [
            {
                center: [dot(away, at.x), dot(away, at.y)],
                radius,
                // Without a point named on it, a cable's end winds on wherever it lines up
                ...(each.layer && { height: dot(away, at.z) })
            }
        ];
    });
}

/** Where a chain ends at each pin of the tensioner in line with it, in the run's own plane. */
function jointOf(
    assembly: Pick<Assembly, "parts">,
    folder: string,
    { tensioner }: Run,
    { at, pulleys, half }: { at: Frame; pulleys: Pulley[]; half: number },
    frameOf: (part: Part) => Frame
): ChainJoint | undefined {
    if (!tensioner) return undefined;
    const part = partsNamed(assembly, folder + tensioner).at(0);
    if (!part?.model.part?.startsWith("tensioners/")) return undefined;
    const place = frameOf(part);
    const pins = part.model.geometry.holes.map(({ start, end, radius }) => {
        const [from, to] = [start, end].map((point) => {
            const away = sub(pointFrom(place, point), at.origin);
            return [dot(away, at.x), dot(away, at.y), dot(away, at.z)];
        });
        const isAlong = Math.hypot(from[0] - to[0], from[1] - to[1]) < 0.01;
        const center: Point = [from[0], from[1]];
        return { center, radius, tab: Math.abs(to[2] - from[2]), isAlong };
    });
    if (pins.length !== 2 || !pins.every(({ isAlong }) => isAlong)) {
        return undefined;
    }
    const [{ radius, tab }] = pins;
    const on = pins.map(({ center }) => onStrand(pulleys, center, half));
    const [from, to] = on;
    return from && to && { from, to, pin: radius, tab };
}

/** Where a chain stops at each pair of connectors its file names. */
function breaksOf(
    assembly: Pick<Assembly, "parts">,
    { id, folder, run }: { id: string; folder: string; run: Run },
    { at, pulleys, band }: { at: Frame; pulleys: Pulley[]; band: Band },
    frameOf: (part: Part) => Frame
): ChainJoint[] {
    return (run.breaks ?? []).map((pair) => {
        const [from, to] = pair.map((name) => {
            const [each] = aroundNamed(assembly, folder + name);
            const { origin } = middleOfPulley(each, frameOf(each.part));
            const away = sub(origin, at.origin);
            const on = onStrand(
                pulleys,
                [dot(away, at.x), dot(away, at.y)],
                2 * band.inside
            );
            if (on) return on;
            throw new PartsError(
                `${id} doesn't go past ${folder}${name}, where it breaks`
            );
        });
        return { from, to, pin: PIN * band.pitch, tab: TAB * band.pitch };
    });
}

/** The nearest point on a chain's pitch line between two sprockets, if one is within `most`. */
function onStrand(
    pulleys: readonly Pulley[],
    [x, y]: Point,
    most: number
): Point | undefined {
    const sides = pulleys.flatMap((one) =>
        pulleys
            .filter((other) => other !== one)
            .map((other) => {
                const away = other.center.map((v, i) => v - one.center[i]);
                const size = Math.hypot(...away);
                const angle =
                    Math.atan2(away[1], away[0]) -
                    Math.acos((one.radius - other.radius) / size);
                const [outX, outY] = [Math.cos(angle), Math.sin(angle)];
                const [fromX, fromY] = one.center;
                const past =
                    (x - fromX) * outX + (y - fromY) * outY - one.radius;
                return {
                    past,
                    at: [x - past * outX, y - past * outY] as Point
                };
            })
    );
    const near = sides.filter(({ past }) => Math.abs(past) < most);
    if (!near.length) return undefined;
    return near.reduce((a, b) => (Math.abs(b.past) < Math.abs(a.past) ? b : a))
        .at;
}

const steadyJoint = ({ from, to, pin, tab }: ChainJoint): number[] =>
    [...from, ...to, pin, tab].map((value) => Number(value.toFixed(4)));

const steady = (pulleys: readonly Pulley[]): number[][] =>
    pulleys.map(({ center, radius, height }) =>
        [...center, radius, ...(height === undefined ? [] : [height])].map(
            (value) => Number(value.toFixed(4))
        )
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
    const isElastic = run.type === "elastic";
    if (run.diameter === undefined) {
        throw new PartsError(
            `${id} is ${isElastic ? "an elastic" : "a cable"}, so it needs a diameter`
        );
    }
    const diameter = run.diameter * MM_IN[units];
    const half = diameter / 2;
    const rest = (run.restLength ?? 0) * MM_IN[units];
    return strandPart(
        { id, folder, run, units },
        around,
        frameOf,
        operations,
        build,
        {
            diameter,
            band: { pitch: diameter, inside: half, outside: half },
            looks: {
                color: run.color ?? (isElastic ? "#c98f4e" : "#f2f2ee")
            },
            name: (needed) =>
                isElastic
                    ? `Elastic, ${length(diameter, units)} across, ${length(rest, units)} long at rest`
                    : `Cable, ${length(diameter, units)} across, ${length(needed, units)} long`,
            grams: (needed) =>
                Math.PI *
                half ** 2 *
                (isElastic ? rest * ELASTIC_DENSITY : needed * ROPE_DENSITY)
        }
    );
}

/** A belt cut to length, whose ends are clamped to what it moves. */
function openBeltPart(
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
    const size = run.size ?? around.map(sizeOf).find(Boolean);
    if (size === undefined || size.startsWith("#")) {
        throw new PartsError(
            `${id} needs a size, such as 5mm HTD, since its pulleys don't say`
        );
    }
    const band = operations.band(size);
    const thick = band.inside + band.outside;
    const width = run.width
        ? run.width * MM_IN[units]
        : Math.min(...around.map(beltWidthOf));
    return strandPart(
        { id, folder, run, units },
        around,
        frameOf,
        operations,
        build,
        {
            diameter: thick,
            width,
            band,
            looks: { material: "rubber", color: "#212124" },
            name: (needed) =>
                `${size} belt, ${Number(width.toFixed(2))} mm wide, ${length(needed, units)} long`
        }
    );
}

function strandPart(
    {
        id,
        folder,
        run,
        units
    }: Pick<Entry, "id" | "folder" | "units"> & { run: Run },
    around: Around[],
    frameOf: (part: Part) => Frame,
    operations: Operations,
    build: Build,
    { diameter, width, band, looks, name, grams }: Strand
): RunPart[] {
    const isElastic = run.type === "elastic";
    const at = frameOfRun(around, ({ part }) => frameOf(part));
    const { radius } = run;
    if (Array.isArray(radius) && radius.length !== around.length) {
        throw new PartsError(
            `${id} goes around ${around.length} parts, but has ${radius.length} radiuses`
        );
    }
    const pulleys = pulleysIn(at, around, frameOf, (each, i) => {
        const { entry } = each.part;
        const given = Array.isArray(radius) ? radius[i] : radius;
        if (given !== undefined) return given * MM_IN[units];
        if (width !== undefined)
            return radiusOf(each, band, run.size ?? sizeOf(each) ?? "5mm HTD");
        // It's hooked on at each end, not wound around
        const isEnd = i === 0 || i === around.length - 1;
        if (isElastic && (isEnd || around[i].layer)) return 0;
        const { entry: made } = entry;
        if (!("shape" in made) || made.shape !== "cylinder") return undefined;
        return (made.diameter / 2) * MM_IN[entry.units] + band.inside;
    });
    if (around.length < 2) return [];
    if (pulleys.length < around.length) {
        throw new PartsError(
            `${id} needs a radius: how far its middle is from its pulleys' axes`
        );
    }
    const wheels = around.map((each) =>
        middleOfPulley(each, frameOf(each.part))
    );
    if (run.ends) lineUp(around, wheels);
    const radii = pulleys.map((pulley) => pulley.radius);
    if (run.ways && run.ways.length !== around.length) {
        throw new PartsError(
            `${id} goes around ${around.length} parts, but has ${run.ways.length} ways`
        );
    }
    const path =
        run.ends &&
        ropePath(
            wheels,
            radii,
            diameter,
            run.ways?.map((way) =>
                way === "shortest" ? undefined : way === "clockwise" ? -1 : 1
            )
        );
    const key = JSON.stringify(
        path
            ? ["rope", diameter, width, looks.color]
            : ["cable", diameter, steady(pulleys)]
    );
    const made = build(key, looks, () =>
        path
            ? width === undefined
                ? operations.ropePiece(diameter)
                : operations.strip(1, width, diameter)
            : operations.cable(pulleys, diameter)
    );
    const needed = path
        ? layRope(wheels, path.wheels).length
        : operations.beltLength(pulleys);
    // A piece is 1 mm long
    const whole = grams ? grams(needed) : (made.massGrams ?? 0) * needed;
    const model: Model = {
        ...(path ? withoutEdges(made) : made),
        key,
        name: run.buy?.name ?? name(needed),
        vendor: run.buy?.vendor,
        partNumber: run.buy?.partNumber,
        url: run.buy?.url,
        isStandIn: false,
        connectors: new Map(),
        taps: [],
        massGrams: path ? whole / piecesOf(path) : whole
    };
    const entry: Entry = {
        id,
        folder,
        entry: run,
        units,
        model,
        connectors: model.connectors
    };
    const rope: Rope | undefined = path && {
        path,
        inParts: wheels.map((at, i) =>
            within(inverse(frameOf(around[i].part)), at)
        ),
        shapeAt: (frames) => {
            const lay = layRope(frames, path.wheels);
            const laid = JSON.stringify([
                "rope",
                diameter,
                width,
                looks.color,
                lay
            ]);
            return {
                ...model,
                ...build(laid, looks, () =>
                    operations.rope(lay, diameter, width)
                ),
                key: laid,
                massGrams: whole
            };
        }
    };
    return [{ id, entry, model, run, around, band, length: needed, rope }];
}
/** Moves each end's wheel with no point named on it along its axis, as a rope winds onto a spool wherever it comes to it. */
function lineUp(around: readonly Around[], wheels: Frame[]): void {
    around.forEach(({ part: { entry }, layer }, i) => {
        if (layer || !isCylinder(entry)) return;
        const at = wheels[i];
        const beside = wheels[i ? i - 1 : 1];
        const along = dot(sub(beside.origin, at.origin), at.z);
        wheels[i] = { ...at, origin: add(at.origin, scale(at.z, along)) };
    });
}

/** Its ends' edges would mark every piece of a rope. */
function withoutEdges(made: Pick<Model, "geometry" | "drawn" | "massGrams">) {
    const { geometry, drawn } = made;
    return {
        ...made,
        geometry: { ...geometry, holes: [], shanks: [] },
        drawn: drawn && {
            mesh: { ...drawn.mesh, edges: [] },
            page: { ...drawn.page, edges: "" }
        }
    };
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
    const radius = high[0] - STRIP_THICKNESS / 3;
    const { distance, length: needed } = stripAlong(
        frameOf(around[0].part),
        frameOf(around[1].part),
        radius
    );
    if (distance <= radius) {
        throw new PartsError(
            `${around[1].part.id} is inside ${around[0].part.id}, so its strip can't reach it`
        );
    }
    const drawn = needed + STRIP_END;
    const strip = { radius, drawn, past: STRIP_END };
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
    return [{ id, entry, model, run, around, band, length: drawn, strip }];
}

/** Between sprockets nearer than this, in millimeters, a chain has no end to be near: 1 ft. Assumed. */
const LONG_CHAIN = 305;
/** How much of the way from one sprocket to the other an inline tensioner can be and still be near an end. */
const NEAR_END = 0.25;

/** Tensioners in the middle of a long chain, which a sprocket stops halfway through its travel. */
export function checkTensioners(
    { runs }: Assembly,
    worlds: readonly World[],
    findings: Finding[]
): void {
    for (const { id, entry, run, around } of runs) {
        const { tensioner } = run;
        if (run.type !== "chain" || !tensioner || around.length !== 2) continue;
        const inline = worlds.find(
            ({ part }) =>
                part.id === entry.folder + tensioner &&
                part.model.part?.startsWith("tensioners/")
        );
        if (!inline) continue;
        const [from, to] = around.map((each) => {
            const { at } = worlds.find(({ part }) => part === each.part)!;
            return middleOfPulley(each, at).origin;
        });
        const span = sub(to, from);
        const size = norm(span);
        const share = dot(sub(inline.at.origin, from), span) / size ** 2;
        if (size < LONG_CHAIN || Math.abs(share - 0.5) > 0.5 - NEAR_END) {
            continue;
        }
        findings.push({
            check: "tensioner-place",
            severity: "consideration",
            parts: [inline.part.id, id],
            message: `${labelOf(inline.part.id)} is near the middle of ${labelOf(id)}.`,
            fix: "Consider putting it near one end, on the side where it moves away from that sprocket. It goes along with the chain, and can't go around a sprocket."
        });
    }
}

/**
 * How many teeth of a loaded pulley a belt should be on. Gates asks for 6, and takes a fifth off what it carries for each
 * fewer, but a 12 tooth one on a motor never has more than 5.
 */
export const LEAST_TEETH = 5;
/** The least of its small sprocket a chain has to go around, in degrees, as Tsubaki asks. */
export const LEAST_WRAP = 120;

/** How far a belt goes around the smaller of two pulleys, in degrees. */
export function wrapOn(least: number, most: number, apart: number): number {
    const lean = Math.asin(Math.min(1, (most - least) / apart));
    return 180 - (2 * lean * 180) / Math.PI;
}

/** Two pulleys or sprockets, the smaller first, by where the middle of their belt or chain is, in millimeters. */
export interface Loop {
    radii: [number, number];
    /** How much of a belt or chain a whole turn takes: a chain's links go straight between its pins, so it's less. */
    turns: [number, number];
}

export function loopOf(
    teeth: [number, number],
    pitch: number,
    isChain: boolean
): Loop {
    const [a, b] = teeth;
    const radius = (count: number) =>
        isChain
            ? pitch / 2 / Math.sin(Math.PI / count)
            : (count * pitch) / (2 * Math.PI);
    return { radii: [radius(a), radius(b)], turns: [a * pitch, b * pitch] };
}

/** How long a belt or chain is, tight around two this far apart. */
export function loopLength({ radii, turns }: Loop, apart: number): number {
    const [least, most] = radii;
    const share = wrapOn(least, most, apart) / 360;
    const straight = Math.sqrt(apart ** 2 - (most - least) ** 2);
    return 2 * straight + turns[0] * share + turns[1] * (1 - share);
}

/** How many teeth or links a run's spacing suits, which isn't whole where nothing takes up the rest. */
export function pitchesIn({ run, around, pulleys, band, length }: RunPart) {
    const teeth = around.map(teethOf);
    const [one, other] = teeth;
    if (run.type !== "chain" || teeth.length !== 2 || !one || !other) {
        return length / band.pitch;
    }
    const [{ center: a }, { center: b }] = pulleys!;
    const pair: [number, number] = [Math.min(one, other), Math.max(one, other)];
    const apart = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return loopLength(loopOf(pair, band.pitch, true), apart) / band.pitch;
}

/** Belts and chains that are on too few of a small pulley's teeth, so they skip under load. */
export function checkWrap(assembly: Assembly, findings: Finding[]): void {
    for (const { id, entry, run, around, pulleys } of assembly.runs) {
        // Around more, which way it bends at each isn't known
        if (pulleys?.length !== 2 || !around.every(teethOf)) continue;
        // One that presses on it puts it further around
        const isPressed =
            run.tensioner !== undefined &&
            !partsNamed(assembly, entry.folder + run.tensioner).some((part) =>
                part.model.part?.startsWith("tensioners/")
            );
        if (isPressed) continue;
        const [small, big] =
            pulleys[0].radius <= pulleys[1].radius ? [0, 1] : [1, 0];
        const [from, to] = [pulleys[small], pulleys[big]];
        const apart = Math.hypot(
            to.center[0] - from.center[0],
            to.center[1] - from.center[1]
        );
        const wrap = wrapOn(from.radius, to.radius, apart);
        const teeth = Math.floor((teethOf(around[small])! * wrap) / 360);
        const isChain = run.type === "chain";
        if (isChain ? wrap >= LEAST_WRAP - 0.5 : teeth >= LEAST_TEETH) continue;
        const own = around[small].part.id;
        findings.push({
            check: "run-wrap",
            severity: "consideration",
            parts: [id, own],
            message: `${labelOf(id)} is on only ${teeth} ${teeth === 1 ? "tooth" : "teeth"} of ${labelOf(own)}.`,
            fix: isChain
                ? `Consider moving them further apart, a smaller reduction, or an idler that pushes the chain further around. It goes ${Math.round(wrap)}° around, and ${LEAST_WRAP}° or more keeps it from skipping.`
                : `Consider a larger pulley there, or moving them further apart. A belt on fewer than ${LEAST_TEETH} teeth skips more easily.`
        });
    }
}

/** How far a belt can be from its pulleys' spacing, along its length, in millimeters: what a press on it takes up. */
const STRETCH = 0.8;
/** How far out of line pulleys can be, in millimeters: 1/16 in. */
const OUT_OF_LINE = 1.6;

/** How far a cable is past either end of a plain spool, which it can wind onto anywhere along. */
function pastSpool(
    { part: { model, entry }, layer }: Around,
    { origin }: Pick<Frame, "origin">,
    at: Frame
): number {
    if (layer || !isCylinder(entry)) return 0;
    const along = dot(sub(origin, at.origin), at.z);
    const [low, high] = model.geometry.bounds.map(([, , z]) => z);
    return Math.max(0, low - along, along - high);
}

function isCylinder({ entry }: Entry): boolean {
    return "shape" in entry && entry.shape === "cylinder";
}

/** How much a rope's length can change as its robot moves, in millimeters: what it stretches. Assumed. */
const ROPE_STRETCH = 6;

/** Ropes that would have to get longer or shorter for what they're on to move, as they aren't wound on a spool that turns. */
export function checkRopes(assembly: Assembly, findings: Finding[]): void {
    const { runs, parts, places, poses, positionIn, motion, file } = assembly;
    const say = (value: number) => length(value, file.units);
    for (const { id, entry, run, around, rope } of runs) {
        const place =
            places[
                parts.findIndex((part) => part.id === id && "around" in part)
            ];
        if (!rope || !("rope" in place) || run.type === "elastic") continue;
        const held = place.rope;
        const isWound = [held[0], held.at(-1)!].some(
            ({ joint }) =>
                joint !== undefined &&
                motion.movers[motion.joints[joint].mover].type === "turn"
        );
        if (isWound) continue;
        const clamps = around.flatMap(({ part }, i) =>
            run.fixedTo?.some((each) => part.id === entry.folder + each)
                ? [i]
                : []
        );
        const lengthsIn = (pose: string) => {
            const position = positionIn(pose);
            const frames = held.map((each) => framesOf(each, position)[0]);
            return lengthsBetween(layRope(frames, rope.path.wheels), clamps);
        };
        const atStart = lengthsIn("start");
        const changes = poses.flatMap((pose) =>
            lengthsIn(pose).map((now, i) => ({ pose, by: now - atStart[i] }))
        );
        const { pose, by } = changes.reduce((a, b) =>
            Math.abs(b.by) > Math.abs(a.by) ? b : a
        );
        if (Math.abs(by) <= ROPE_STRETCH) continue;
        const what = clamps.length
            ? `Part of ${labelOf(id)}, between its clamps,`
            : labelOf(id);
        findings.push({
            check: "rope-length",
            severity: "consideration",
            parts: [id, ...new Set(around.map(({ part }) => part.id))],
            message: `${what} would have to get ${say(Math.abs(by))} ${by > 0 ? "longer" : "shorter"} in ${pose}.`,
            fix: "A rope keeps its length, so what it's on can't move that way. If it winds onto a spool, give the spool a turn in its moves.",
            pose
        });
    }
}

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
        const off = others.map(({ origin }, i) =>
            run.ends
                ? pastSpool(
                      around[i + 1],
                      first,
                      frames[parts.indexOf(around[i + 1].part)]
                  )
                : Math.abs(dot(sub(origin, first.origin), first.z))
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
        if (run.tensioner || run.ends || run.type !== "belt") continue;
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
