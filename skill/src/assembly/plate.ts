import { readFileSync, writeFileSync } from "node:fs";
import { parse } from "jsonc-parser";
import { PartsError } from "../library.ts";
import { check } from "./checks.ts";
import type { PartEntry } from "./file.ts";
import { changed, nameOf } from "./fix.ts";
import type { Loader } from "./load.ts";
import {
    areaOf,
    discsOf,
    edgeOf,
    outlineOf,
    pocketedAs,
    ribbedOf,
    trussOf
} from "./outline.ts";
import type { Finding } from "./report.ts";
import { tubesUnder } from "./plate-tubes.ts";
import { MM_IN } from "./shapes.ts";
import { type EdgeArc, edgesAround } from "./tight.ts";

type Plate = Extract<PartEntry, { shape: "plate" }>;

/** What's left around each hole unless it says, in millimeters: 1/4 in. */
const WALL = 6.35;
/** An arc that saves less than this much of a plate isn't worth offering. */
const WORTH_ARC = 0.03;

export interface PlateOptions {
    wall?: number;
    /** Straight parts of the edge to bend, once it's drawn. */
    arcs?: EdgeArc[];
    /** Whether to pocket it too. */
    lighten?: boolean;
    /** Box tubes to go around too. */
    tubes?: TubeToWrap[];
}

/** A tube by its name, and how far along it to go, if not only past the plate's holes. */
export interface TubeToWrap {
    tube: string;
    length?: number;
}

export interface PlateReport {
    part: string;
    /** Whether the file has it now. It doesn't where that would cause a new error. */
    saved: boolean;
    /** Each size of hole, and the size of the circle around it. */
    circles: { holes: string[]; diameter: number; across: number }[];
    /** The straight parts of its edge, which each just touch the circles around two holes. */
    boundary: { between: [string, string]; length: number }[];
    /** Holes its edge doesn't touch. */
    inside: string[];
    area: number;
    areaBefore?: number;
    /** Edges that could bend in, for looks and a little weight. */
    couldBend: { between: [string, string]; by: number; saves: string }[];
    /** Each tube its edge has a rectangle around, and how long and wide that is. */
    tubes?: { name: string; length: number; across: number }[];
    /** Tubes it's screwed to whose sides its edge doesn't follow. */
    couldFollow?: string[];
    /** How much pockets take out. */
    pocketed?: string;
    /** What's wrong with it now that wasn't, or would be. */
    problems?: Finding[];
}

/**
 * Draws a plate as a person does: its holes, then a larger circle around each and a rectangle around each tube, then lines
 * that touch those. Then, if asked, arcs in place of some lines, and pockets.
 */
export function drawPlate(
    loader: Loader,
    path: string,
    name: string,
    { wall, arcs, lighten, tubes = [] }: PlateOptions
): PlateReport {
    const text = readFileSync(path, "utf8");
    const file = parse(text) as {
        units?: "in" | "mm";
        parts?: Record<string, Partial<Plate>>;
    };
    const own = file.parts?.[name];
    if (own?.shape !== "plate") {
        throw new PartsError(
            `${name} isn't a plate in this file. To draw one inside another assembly, name that one's file`
        );
    }
    if (!own.holes && !own.motors && !tubes.length) {
        throw new PartsError(
            `${name} has no holes. Place those first: its outline goes around them`
        );
    }
    const mm = MM_IN[file.units ?? "in"];
    const before = own.outline;
    const known = before && !Array.isArray(before) ? before : undefined;
    const round = (size: number) => Number(size.toFixed(mm === 1 ? 2 : 3));
    const outline = {
        wall: wall ?? known?.wall ?? round(WALL / mm),
        ...(arcs?.length && { arcs })
    };
    const at = ["parts", name];
    const edits = [
        { at: [...at, "outline"], to: outline },
        ...tubes.map(({ tube, length }) => {
            const key = wordFor(tube);
            const { inset, corner } = own.tubes?.[key] ?? {};
            return {
                at: [...at, "tubes", key],
                to: { match: tube, length, inset, corner }
            };
        }),
        ...(lighten
            ? [{ at: [...at, "lighten"], to: own.lighten ?? pocketedAs(mm) }]
            : [])
    ];
    const plateIn = () =>
        loader.load(path).parts.find(({ entry }) => entry.id === name)!.entry
            .entry as Plate;
    const old = before ? check(loader.load(path)) : undefined;
    const areaBefore = before ? areaIn(plateIn()) : undefined;
    const isKnown = new Set(old?.findings.map(nameOf));
    try {
        writeFileSync(path, changed(text, edits));
        const assembly = loader.load(path);
        const i = assembly.parts.findIndex(({ entry }) => entry.id === name);
        const plate = assembly.parts[i].entry.entry as Plate;
        const left = tubesUnder(
            { part: assembly.parts[i], at: assembly.placed("start")[i] },
            assembly
        ).map(({ part }) => part.id);
        const problems = check(assembly).findings.filter(
            (finding) =>
                !isKnown.has(nameOf(finding)) &&
                // Only that something accepted is settled now
                finding.check !== "accept" &&
                (before || finding.parts.includes(name))
        );
        // One that's only just drawn has nothing holding it yet
        const isBroken = problems.some(({ severity }) => severity === "error");
        if (isBroken) writeFileSync(path, text);
        return {
            part: name,
            saved: !isBroken,
            ...drawnAs(plate, round),
            ...(left.length && { couldFollow: left }),
            areaBefore: areaBefore && round(areaBefore),
            ...(problems.length && { problems })
        };
    } catch (error) {
        writeFileSync(path, text);
        throw error;
    }
}

function areaIn(plate: Plate): number {
    return Math.abs(areaOf(outlineOf(plate).outline));
}

function drawnAs(
    plate: Plate,
    round: (size: number) => number
): Pick<
    PlateReport,
    | "circles"
    | "boundary"
    | "inside"
    | "tubes"
    | "area"
    | "couldBend"
    | "pocketed"
> {
    const discs = discsOf(plate);
    const { wall, arcs = [] } = plate.outline as {
        wall: number;
        arcs?: EdgeArc[];
    };
    const sizes = new Map<string, PlateReport["circles"][number]>();
    for (const { name, hole, radius, tube } of discs) {
        if (tube) continue;
        const [diameter, across] = [round(2 * hole), round(2 * radius)];
        const key = `${diameter} ${across}`;
        const same = sizes.get(key) ?? { holes: [], diameter, across };
        sizes.set(key, { ...same, holes: [...same.holes, name] });
    }
    const edges = edgesAround(discs, wall);
    const onEdge = new Set(edges.flatMap(({ between }) => between));
    const area = areaIn(plate);
    const couldBend = edges.flatMap(({ between, deepest }) => {
        const isBent = arcs.some(({ between: ends }) =>
            ends.every((end) => between.includes(end))
        );
        if (!deepest || isBent) return [];
        const by = Math.floor(deepest * 1000) / 1000;
        const next = [...arcs, { between, by }];
        const bent = areaIn({ ...plate, outline: { wall, arcs: next } });
        const saved = 1 - bent / area;
        if (saved < WORTH_ARC) return [];
        return [{ between, by, saves: `${Math.round(saved * 100)}%` }];
    });
    const cut = plate.lighten?.pattern === "truss" ? cutFrom(plate) : undefined;
    return {
        circles: [...sizes.values()],
        boundary: edges.map(({ between, length }) => ({
            between,
            length: round(length)
        })),
        inside: discs
            .filter(({ name, tube }) => !tube && !onEdge.has(name))
            .map(({ name }) => name),
        tubes: plate.tubes && tubesIn(plate, round),
        area: round(area),
        couldBend,
        pocketed: cut ? `${Math.round((100 * cut) / area)}%` : undefined
    };
}

function tubesIn(
    { tubes = {} }: Plate,
    round: (size: number) => number
): PlateReport["tubes"] {
    return Object.entries(tubes).flatMap(([name, tube]) => {
        if (!("from" in tube)) return [];
        const { from, to, across } = tube;
        const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
        return [{ name, length: round(length), across: round(across) }];
    });
}

/** A tube's name as one word, as a plate's own are: `leftRail`. */
function wordFor(tube: string): string {
    const words = tube.replace(/^.*\//, "").split(/\W+/).filter(Boolean);
    const joined = words
        .map((word) => word[0].toUpperCase() + word.slice(1))
        .join("");
    return joined[0].toLowerCase() + joined.slice(1);
}

function cutFrom(plate: Plate): number {
    const { cutouts } = edgeOf(plate);
    const { corner = 0, ...lighten } = plate.lighten!;
    return trussOf(ribbedOf(plate, { ...lighten, corner }, cutouts))
        .pockets.map((pocket) => Math.abs(areaOf(pocket)))
        .reduce((sum, each) => sum + each, 0);
}

/** A tube as a command gives it: `Left Rail`, or `Left Rail,4` for how far along it. */
export function tubeFrom(text: string): TubeToWrap {
    const [tube, long, ...rest] = text.split(",").map((each) => each.trim());
    const length = long === undefined ? undefined : Number(long);
    if (!tube || rest.length || (length !== undefined && !(length > 0))) {
        throw new PartsError(
            `A tube is its name, and maybe how far along it the plate goes: --tube "Left Rail,4", not ${text}`
        );
    }
    return { tube, length };
}

/** An arc as a command gives it: `motor,pivot` for as deep as fits, or `motor,pivot,0.5`. */
export function arcFrom(text: string): EdgeArc {
    const [from, to, by, ...rest] = text.split(",").map((each) => each.trim());
    const size = by === undefined ? undefined : Number(by);
    if (!from || !to || rest.length || Number.isNaN(size)) {
        throw new PartsError(
            `An arc is the two holes it's between, and maybe how far in: --arc motor,pivot,0.5, not ${text}`
        );
    }
    return { between: [from, to], ...(size !== undefined && { by: size }) };
}
