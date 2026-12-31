/** Swaps parts imported from another CAD program for the library's own, and says which could be. */
import { readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import type { JSONPath } from "jsonc-parser";
import { Solids } from "../../../fs/src/eval/solids.ts";
import { choiceArguments } from "../find.ts";
import { type PartLibrary, PartsError, type Row } from "../library.ts";
import {
    type AssemblyFile,
    type Bought,
    parseAssembly,
    type PartEntry
} from "./file.ts";
import { changed } from "./fix.ts";
import {
    add,
    type Frame,
    frame,
    scale,
    sub,
    type Vec3,
    within,
    WORLD
} from "./frames.ts";
import { Fitter, OUTLINE, VERSION } from "./fit.ts";
import { type Geometry, geometryOf, together } from "./geometry.ts";
import { MOST_PIECES, placeOf, ROUGHLY, SUFFIX } from "./import-step.ts";
import type { Loader } from "./load.ts";
import type { Named } from "./matching.ts";
import { asOne, type Piece, type Whole, wholesIn } from "./device-pieces.ts";
import { boughtBelt } from "./made-to-size.ts";
import { type Recognized, Recognizer } from "./recognize.ts";
import { MM_IN } from "./shapes.ts";
import { readable } from "./step-file.ts";

/** A place an imported shape is used. */
interface Use {
    /** The assembly file it's in. */
    path: string;
    name: string;
    entry: PartEntry;
    file: AssemblyFile;
}

/** A place, with the shape that's there. */
interface PlacedUse extends Piece {
    use: Use;
}

/** One imported shape, everywhere it is. */
interface Shape {
    /** What the other program called it. */
    name: string;
    /** Its STEP file, or the assembly it's all of. */
    source: string;
    uses: Use[];
}

/** One of the library's, as `parts get` takes it. */
interface Offer {
    part: string;
    choices?: string;
    name?: string;
    partNumber?: string;
}

interface Listed {
    name: string;
    /** Each as `<file>: <part>`. */
    parts: string[];
    sizeIn?: number[];
}

interface Swap extends Listed {
    to: Offer;
    /** Whether the shape was only an outline of it, or another version, so that it's worth a look. */
    isOutline: boolean;
    /** Whether `parts` are loose pieces of one, which go in its place. */
    isInPieces?: boolean;
}

export interface SwapReport {
    /** Those whose name and shape are a library part's, which `--apply` swaps. */
    fits: Swap[];
    /** Belts, which stay as drawn but say what to buy, and `--apply` writes. */
    belts: (Listed & { buy: Bought })[];
    /** Others that are bought, and that the library doesn't have. They stay as drawn too, and `--apply` writes what to buy. */
    bought: (Listed & { buy: Bought; couldBe?: Offer[] })[];
    /** Those the team numbered as its own, by their numbers, which it makes. */
    own: string[];
    /** Those whose name could be one's, but whose shape isn't, for a person to choose. */
    maybe: (Listed & { couldBe: Offer[] })[];
    /** Those nothing in the library is called, to look for with `parts find` or leave. */
    unknown: Listed[];
    /** Those that fit but were left, since other parts are placed from them. */
    left: string[];
    isApplied: boolean;
}

/** How many library parts to offer for one shape. */
const MOST_OFFERED = 5;

/** Which imported parts in an assembly, and in those inside it, the library has. */
export function swaps(
    loader: Loader,
    library: PartLibrary,
    path: string,
    { isApplied }: { isApplied: boolean }
): SwapReport {
    const shapes = shapesIn(resolve(path));
    const recognizer = new Recognizer(
        loader,
        library,
        shapes.map(({ name }) => name)
    );
    const report: SwapReport = {
        fits: [],
        belts: [],
        bought: [],
        own: [],
        maybe: [],
        unknown: [],
        left: [],
        isApplied
    };
    const found: { shape: Shape; own: Recognized }[] = [];
    const bought: { shape: Shape; buy: Bought }[] = [];
    const others: { shape: Shape; geometry?: Geometry }[] = [];
    const inside = new Set<string>();
    for (const shape of shapes) {
        const { name, source, uses } = shape;
        if (inside.has(uses[0].path)) {
            if (source.endsWith(SUFFIX)) inside.add(source);
            continue;
        }
        const listed = { name, parts: uses.map((use) => told(use, path)) };
        if (source.endsWith(SUFFIX)) {
            const own = recognizer.device(name, () => wholeOf(loader, source));
            if (!own) continue;
            inside.add(source);
            found.push({ shape, own });
            report.fits.push({ ...listed, ...swapOf(own) });
            continue;
        }
        const geometry = shapeOf(source);
        const [{ entry }] = uses;
        const color = "color" in entry ? entry.color : undefined;
        const own = geometry && recognizer.part(name, color, () => geometry);
        if (own) {
            found.push({ shape, own });
            report.fits.push({ ...listed, ...swapOf(own) });
            continue;
        }
        const buy = geometry && boughtBelt(name, geometry);
        if (buy) {
            bought.push({ shape, buy });
            report.belts.push({ ...listed, buy });
        } else {
            others.push({ shape, geometry });
        }
    }
    const wholes = wholesAmong(loader, recognizer, others);
    const inPieces = new Set<Use>();
    const buys = bought.flatMap(({ shape, buy }) =>
        shape.uses.map((use) => ({ use, buy }))
    );
    for (const { named, others: rest, own } of wholes) {
        const uses = [named, ...rest].map(({ use }) => use);
        uses.forEach((use) => inPieces.add(use));
        report.fits.push({
            name: named.name,
            parts: uses.map((use) => told(use, path)),
            ...swapOf(own),
            isInPieces: true
        });
    }
    for (const { shape, geometry } of others) {
        const { name } = shape;
        const uses = shape.uses.filter((use) => !inPieces.has(use));
        if (!uses.length) continue;
        const sized = {
            name,
            parts: uses.map((use) => told(use, path)),
            sizeIn: geometry && sizeOf(geometry)
        };
        if (recognizer.isOwn(name)) {
            report.own.push(name);
            continue;
        }
        const buy = geometry && recognizer.bought(name, () => geometry);
        if (buy) uses.forEach((use) => buys.push({ use, buy }));
        const couldBe = offersFor(recognizer, name);
        // Its own number says it's another part, however alike
        const isOther =
            buy?.partNumber && !recognizer.matcher.named(name).length;
        if (buy && (isOther || !couldBe.length)) {
            report.bought.push({
                ...sized,
                buy,
                ...(couldBe.length && { couldBe })
            });
        } else if (couldBe.length) report.maybe.push({ ...sized, couldBe });
        else report.unknown.push(sized);
    }
    if (isApplied) {
        report.left = write(
            path,
            [
                ...found.flatMap(({ shape, own }) =>
                    shape.uses.map((use) => ({ use, own, pieces: [] }))
                ),
                ...wholes.map(({ named, others: rest, own }) => ({
                    use: named.use,
                    own,
                    pieces: rest.map(({ use }) => use)
                }))
            ].map(({ use, own, pieces }) => ({
                use,
                to: own.entry,
                by: own.by,
                pieces
            }))
        );
        writeBuys(buys);
        loader.load(path);
    }
    return report;
}

/**
 * Swaps one imported part, and every other of its shape, for the library part someone chose. With the rest of its pieces,
 * it swaps only those, for one.
 */
export function swapFor(
    loader: Loader,
    path: string,
    name: string,
    to: { part: string; choices: Row },
    rest: readonly string[] = []
): { swapped: string[]; left: string[]; isPlacedByShape: boolean } {
    const shapes = shapesIn(resolve(path));
    const [named, ...pieces] = [name, ...rest].map((each) => {
        for (const { source, uses } of shapes) {
            const use = uses.find(
                (use) => use.name === each || told(use, path) === each
            );
            if (use) return { source, uses, use };
        }
        throw new PartsError(
            `No imported part ${JSON.stringify(each)}. "assembly swaps" lists them`
        );
    });
    if (pieces.some(({ use }) => use.path !== named.use.path)) {
        throw new PartsError("Its pieces have to be in one assembly file");
    }
    const { source } = named;
    const uses = pieces.length ? [named.use] : named.uses;
    const target = pieces.length
        ? piecesAsOne(loader, [named, ...pieces])
        : source.endsWith(SUFFIX)
          ? wholeOf(loader, source)
          : shapeOf(source);
    if (!target) throw new PartsError(`${name} has no shape to go by`);
    const entry = { part: to.part, choices: { ...to.choices } };
    const model = loader.modelOf(entry);
    if (!model) {
        throw new PartsError(
            `${to.part} can't be made with those choices. "parts options" lists them`
        );
    }
    const fit =
        new Fitter(target).fit(model.geometry) ??
        new Fitter(target, OUTLINE).fit(model.geometry) ??
        new Fitter(target, VERSION).fit(model.geometry);
    const at = fit?.at ?? {
        ...WORLD,
        origin: sub(middleOf(target), middleOf(model.geometry))
    };
    const [main] = model.connectors.get("main") ?? [WORLD];
    const left = write(
        path,
        uses.map((use) => ({
            use,
            to: entry,
            by: within(at, main),
            pieces: pieces.map((each) => each.use)
        }))
    );
    loader.load(path);
    return {
        swapped: uses
            .map((use) => told(use, path))
            .filter((each) => !left.includes(each)),
        left,
        isPlacedByShape: fit !== undefined
    };
}

/** The devices that shapes nothing else was found for are pieces of. */
function wholesAmong(
    loader: Loader,
    recognizer: Recognizer,
    shapes: readonly { shape: Shape; geometry?: Geometry }[]
): Whole<PlacedUse>[] {
    const byFile = new Map<string, PlacedUse[]>();
    for (const { shape, geometry } of shapes) {
        if (!geometry) continue;
        for (const use of shape.uses) {
            const at = frameOf(loader, use);
            const known = byFile.get(use.path) ?? [];
            known.push({ name: shape.name, geometry, at, use });
            byFile.set(use.path, known);
        }
    }
    return [...byFile.values()].flatMap((pieces) =>
        wholesIn(loader, recognizer, pieces)
    );
}

function piecesAsOne(
    loader: Loader,
    pieces: readonly { source: string; use: Use }[]
): Geometry | undefined {
    const placed = pieces.flatMap(({ source, use }) => {
        const geometry = shapeOf(source);
        const at = frameOf(loader, use);
        return geometry ? [{ name: use.name, geometry, at }] : [];
    });
    const [first, ...rest] = placed;
    return placed.length === pieces.length ? asOne(first, rest) : undefined;
}

/** Where a part is in its own file. */
function frameOf(loader: Loader, { path, name }: Use): Frame {
    const { parts, placed } = loader.load(path);
    return placed("start")[parts.findIndex(({ id }) => id === name)];
}

function middleOf({ bounds: [low, high] }: Geometry): Vec3 {
    return scale(add(low, high), 0.5);
}

/** Every imported shape in an assembly file and those inside it, and each assembly that could be one part. */
function shapesIn(top: string): Shape[] {
    const shapes = new Map<string, Shape>();
    const read = new Set<string>();
    const visit = (path: string) => {
        if (read.has(path)) return;
        read.add(path);
        const file: AssemblyFile = parseAssembly(
            readFileSync(path, "utf8"),
            path
        );
        const inner: string[] = [];
        for (const [name, entry] of Object.entries(file.parts)) {
            const from =
                "step" in entry
                    ? entry.step
                    : "assembly" in entry
                      ? entry.assembly
                      : undefined;
            if (from === undefined) continue;
            const source = join(dirname(path), from);
            const shape = shapes.get(source) ?? {
                name: nameIn(source),
                source,
                uses: []
            };
            shape.uses.push({ path, name, entry, file });
            shapes.set(source, shape);
            if ("assembly" in entry) inner.push(source);
        }
        inner.forEach(visit);
    };
    visit(top);
    return [...shapes.values()];
}

/** What the other program called it: a file's name has some of its characters changed. */
function nameIn(source: string): string {
    const own = source.endsWith(SUFFIX)
        ? undefined
        : /\bPRODUCT\s*\(\s*'((?:[^']|'')*)'/.exec(
              readFileSync(source, "utf8")
          )?.[1];
    return (
        own?.replaceAll("''", "'") ||
        basename(source).replace(/(\.assembly\.json|\.step|\.stp)$/i, "")
    );
}

function told({ path, name }: Use, top: string): string {
    return path === resolve(top) ? name : `${basename(path, SUFFIX)}: ${name}`;
}

function swapOf({ entry, record, isOutline }: Recognized) {
    return { to: offerOf(entry.part, record), isOutline };
}

function offerOf(part: string, record: Named["record"]): Offer {
    const { name, partNumber, values } = record;
    return { part, choices: choiceArguments(values), name, partNumber };
}

/** The library's parts with a name like this one, whatever their shape. */
function offersFor({ matcher }: Recognizer, name: string): Offer[] {
    const named = [
        ...matcher.named(name),
        ...matcher.devicesCalled(name),
        ...matcher.described(name).named
    ];
    // One of each name, since some differ only in their finish
    const byName = new Map(
        named.toReversed().map((each) => [each.record.name, each])
    );
    const offers = [...byName.values()]
        .toReversed()
        .map(({ part, record }) => offerOf(part, record));
    return [...matcher.chosen(name).map((part) => ({ part })), ...offers].slice(
        0,
        MOST_OFFERED
    );
}

function shapeOf(source: string): Geometry | undefined {
    const solids = new Solids();
    try {
        const text = readable(readFileSync(source, "utf8"));
        return geometryOf(solids, solids.fromStep(text), ROUGHLY);
    } catch {
        return undefined;
    } finally {
        solids.dispose();
    }
}

/** Everything in an assembly file as one shape, unless it's too much to be one thing or it moves. */
function wholeOf(loader: Loader, source: string): Geometry | undefined {
    const { parts, placed, poses } = loader.load(source);
    if (!parts.length || parts.length > MOST_PIECES || poses.length > 1) {
        return undefined;
    }
    const frames = placed("start");
    return together(
        parts.map(({ model: { geometry } }, i) => ({ geometry, at: frames[i] }))
    );
}

function sizeOf({ bounds: [low, high] }: Geometry): number[] {
    return high.map((each, i) =>
        Number(((each - low[i]) / MM_IN.in).toFixed(3))
    );
}

/** What an imported part's entry says that a library part's can't. */
const OWN_FIELDS = ["step", "assembly", "color", "material", "buy", "mockup"];

/** Writes each swap in the file it's in, and says which it couldn't. */
function write(
    top: string,
    all: readonly {
        use: Use;
        to: Recognized["entry"];
        by: Frame;
        /** The rest of it, which it takes the place of. */
        pieces: readonly Use[];
    }[]
): string[] {
    const left: string[] = [];
    for (const path of new Set(all.map(({ use }) => use.path))) {
        const text = readFileSync(path, "utf8");
        const edits: { at: JSONPath; to?: unknown }[] = [];
        for (const { use, to, by, pieces } of all) {
            const { name, entry, file } = use;
            if (use.path !== path) continue;
            if (
                isPlacedFrom(file, name) ||
                !isPlain(entry) ||
                // Its name is there once where nothing else says it
                pieces.some(
                    (piece) =>
                        text.split(JSON.stringify(piece.name)).length > 2 ||
                        isPlacedFrom(file, piece.name)
                )
            ) {
                left.push(told(use, top));
                continue;
            }
            const mm = MM_IN[file.units];
            const at = frame(
                scale(entry.at ?? [0, 0, 0], mm),
                entry.zAxis ?? [0, 0, 1],
                entry.xAxis
            );
            const kept = Object.entries(entry).filter(
                ([field]) =>
                    !OWN_FIELDS.includes(field) &&
                    !["at", "zAxis", "xAxis"].includes(field)
            );
            for (const piece of pieces) {
                edits.push({ at: ["parts", piece.name] });
            }
            edits.push({
                at: ["parts", name],
                to: {
                    ...to,
                    ...Object.fromEntries(kept),
                    ...placeOf(within(at, by), file.units)
                }
            });
        }
        if (edits.length) writeFileSync(path, changed(text, edits));
    }
    return left;
}

/** Says what to buy for each, unless it says already. */
function writeBuys(all: readonly { use: Use; buy: Bought }[]): void {
    for (const path of new Set(all.map(({ use }) => use.path))) {
        const edits = all
            .filter(
                ({ use: { path: own, entry } }) =>
                    own === path &&
                    "step" in entry &&
                    !entry.buy &&
                    !entry.category
            )
            .map(({ use, buy }) => ({
                at: ["parts", use.name, "buy"],
                to: buy
            }));
        if (!edits.length) continue;
        writeFileSync(path, changed(readFileSync(path, "utf8"), edits));
    }
}

/** Whether it's only somewhere, with nothing that its axes changing would move. */
function isPlain(entry: PartEntry): boolean {
    const { by, turn, flip, moves, connectors } = entry;
    return !by && !turn && !flip && !moves && !connectors;
}

/** Whether another part in the file is mounted on it, and would move with its axes. */
function isPlacedFrom({ parts }: AssemblyFile, name: string): boolean {
    return Object.values(parts).some(({ on }) =>
        [on ?? []]
            .flat()
            .some((each) => each === name || each.startsWith(`${name}.`))
    );
}
