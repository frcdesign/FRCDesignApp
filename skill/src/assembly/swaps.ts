/** Swaps parts imported from another CAD program for the library's own, and says which could be. */
import { readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import type { JSONPath } from "jsonc-parser";
import { Solids } from "../../../fs/src/eval/solids.ts";
import { choiceArguments } from "../find.ts";
import { type PartLibrary, PartsError, type Row } from "../library.ts";
import {
    type Acts,
    type AssemblyFile,
    type Bought,
    type PartEntry
} from "./file.ts";
import { parseAssembly } from "./parse.ts";
import { changed } from "./fix.ts";
import {
    add,
    type Frame,
    frame,
    inverse,
    scale,
    sub,
    type Vec3,
    within,
    WORLD
} from "./frames.ts";
import { Fitter, OUTLINE, VERSION } from "./fit.ts";
import { type Geometry, geometryOf, together } from "./geometry.ts";
import { type DrawnRun, drawnRuns } from "./drawn-runs.ts";
import { MOST_PIECES, ROUGHLY, SUFFIX, unused } from "./import-step.ts";
import { placeOf } from "./placing.ts";
import { AXIS, type Role, roleFields, roleOf } from "./roles.ts";
import type { Assembly, Loader } from "./load.ts";
import type { Named } from "./matching.ts";
import {
    asOne,
    isTouching,
    type Piece,
    type Whole,
    wholesIn
} from "./device-pieces.ts";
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
    /** Loose pieces of a motor or the like that the library's own already has in it. `--apply` takes them out. */
    inside: (Listed & { of: string })[];
    /** Imported pulleys, sprockets, gears, wheels and shafts, and what each does. They stay as drawn, and `--apply` writes it. */
    roles: { name: string; parts: string[]; acts: Acts }[];
    /** Belts and chains drawn around pulleys they fit, which `--apply` makes runs around them. */
    runs: { part: string; around: string[] }[];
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
        inside: [],
        roles: [],
        runs: [],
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
    const spare = piecesInside(loader, others);
    const roles = new Map<string, Role>();
    for (const { shape, geometry } of others) {
        const { name } = shape;
        const parts = shape.uses.filter((use) => !inPieces.has(use));
        const uses = parts.filter((use) => !spare.has(use));
        const of = parts.map((use) => spare.get(use)).find(Boolean);
        if (of) {
            report.inside.push({
                name,
                parts: parts
                    .filter((use) => spare.has(use))
                    .map((use) => told(use, path)),
                of
            });
        }
        if (!uses.length) continue;
        const role = geometry && roleOf([name, uses[0].name], geometry);
        const silent = uses.filter(({ entry }) => !doesSay(entry));
        if (role && silent.length) {
            silent.forEach((use) => roles.set(idOf(use), role));
            report.roles.push({
                name,
                parts: silent.map((use) => told(use, path)),
                acts: role.acts
            });
        }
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
        writeBuys(onceEach(loader, buys, others));
        writeRoles(shapes, roles);
        report.left.push(...writeWithout([...spare.keys()], path));
    }
    const runs = runsIn(loader, resolve(path), roles);
    report.runs = runs.map(({ part, around }) => ({
        part: part.id,
        around: around.map(({ id }) => id)
    }));
    if (isApplied) {
        report.left.push(...writeRuns(loader.load(path), resolve(path), runs));
        loader.load(path);
    }
    return report;
}

const idOf = ({ path, name }: Pick<Use, "path" | "name">) => `${path}#${name}`;

/** Whether it says what it does, or has a connector where that would go. */
function doesSay(entry: PartEntry): boolean {
    return (
        !("step" in entry) ||
        entry.acts !== undefined ||
        entry.connectors?.[AXIS] !== undefined
    );
}

/** How far out of a device a piece of it can be, in millimeters. */
const PAST_DEVICE = 2;

/** Loose pieces numbered as part of a library device that's in the same place, and what it's called. */
function piecesInside(
    loader: Loader,
    shapes: readonly { shape: Shape; geometry?: Geometry }[]
): Map<Use, string> {
    const found = new Map<Use, string>();
    const devices = new Map<
        string,
        {
            name: string;
            number: string;
            back: Frame;
            bounds: Geometry["bounds"];
        }[]
    >();
    const devicesIn = (path: string) => {
        const known = devices.get(path);
        if (known) return known;
        const { parts, placed } = loader.load(path);
        const frames = placed("start");
        const own = parts.flatMap(({ model, entry }, i) => {
            const { partNumber: number, geometry } = model;
            return number && model.part && !entry.folder
                ? [
                      {
                          name: model.name,
                          number: number.toLowerCase().split(" ")[0],
                          back: inverse(frames[i]),
                          bounds: geometry.bounds
                      }
                  ]
                : [];
        });
        devices.set(path, own);
        return own;
    };
    for (const { shape, geometry } of shapes) {
        const numbers =
            shape.name.toLowerCase().match(/[a-z0-9]+(?:-[a-z0-9]+)+/g) ?? [];
        if (!geometry || !numbers.length) continue;
        for (const use of shape.uses) {
            const device = devicesIn(use.path).find(
                ({ number, back, bounds: [low, high] }) => {
                    if (
                        !numbers.some((each) => each.startsWith(`${number}-`))
                    ) {
                        return false;
                    }
                    const at = within(back, frameOf(loader, use));
                    const [least, most] = together([{ geometry, at }]).bounds;
                    return least.every(
                        (each, i) =>
                            each > low[i] - PAST_DEVICE &&
                            most[i] < high[i] + PAST_DEVICE
                    );
                }
            );
            if (device) {
                found.set(use, device.name);
            }
        }
    }
    return found;
}

function writeRoles(
    shapes: readonly Shape[],
    roles: ReadonlyMap<string, Role>
): void {
    const uses = shapes.flatMap((each) => each.uses);
    for (const path of new Set(uses.map((use) => use.path))) {
        const edits = uses.flatMap((use) => {
            const role = use.path === path && roles.get(idOf(use));
            if (!role) return [];
            const { acts, connectors } = roleFields(role, use.file.units);
            return [
                { at: ["parts", use.name, "acts"], to: acts },
                {
                    at: ["parts", use.name, "connectors"],
                    to: { ...use.entry.connectors, ...connectors }
                }
            ];
        });
        if (!edits.length) continue;
        writeFileSync(path, changed(readFileSync(path, "utf8"), edits));
    }
}

/** Takes parts out, but for those something else in their file names, which it says. */
function writeWithout(uses: readonly Use[], top: string): string[] {
    const left: string[] = [];
    for (const use of uses) {
        if (!takeOut(use.path, use.name)) left.push(told(use, top));
    }
    return left;
}

/** Takes a part out of its file and the folder it's in, unless something else there names it. */
function takeOut(path: string, name: string, isKeptInFolder = false): boolean {
    const text = readFileSync(path, "utf8");
    const file = parseAssembly(text, path);
    if (isNamedIn(file, name)) return false;
    const edits = [
        { at: ["parts", name] },
        ...(isKeptInFolder ? [] : foldersWithout(file, new Set([name])))
    ];
    writeFileSync(path, changed(text, edits));
    return true;
}

/** Whether anything but its own entry and its folder names it. */
function isNamedIn(file: AssemblyFile, name: string): boolean {
    const parts = { ...file.parts, [name]: undefined };
    const text = JSON.stringify({ ...file, parts, folders: undefined });
    const quoted = JSON.stringify(name).slice(0, -1);
    return ['"', ".", "#"].some((end) => text.includes(quoted + end));
}

/** The changes to an assembly's folders once these aren't in it. */
function foldersWithout(
    { folders = {} }: AssemblyFile,
    names: ReadonlySet<string>
): { at: JSONPath; to?: unknown }[] {
    return Object.entries(folders).flatMap(([folder, inside]) => {
        const rest = inside.filter((each) => !names.has(each));
        if (rest.length === inside.length) return [];
        return [
            {
                at: ["folders", folder],
                ...(rest.length && { to: rest })
            }
        ];
    });
}

function runsIn(
    loader: Loader,
    top: string,
    roles: ReadonlyMap<string, Role>
): DrawnRun[] {
    const assembly = loader.load(top);
    const pathOf = pathsIn(assembly, top);
    return drawnRuns(assembly, ({ id, entry }) =>
        roles.get(
            idOf({
                path: pathOf(entry.folder),
                name: id.slice(entry.folder.length)
            })
        )
    );
}

function pathsIn({ assemblies }: Assembly, top: string) {
    const paths = new Map(assemblies.map(({ id, path }) => [`${id}/`, path]));
    return (folder: string) => resolve(paths.get(folder) ?? top);
}

/** Puts each run in place of the part that was drawn for it, and says which it couldn't. */
function writeRuns(
    assembly: Assembly,
    top: string,
    runs: readonly DrawnRun[]
): string[] {
    const pathOf = pathsIn(assembly, top);
    const left: string[] = [];
    const done = new Set<string>();
    for (const { part, folder, run } of runs) {
        const own = part.entry.folder;
        const [from, to] = [pathOf(own), pathOf(folder)];
        const name = part.id.slice(own.length);
        if (done.has(`${from}#${name}`)) continue;
        // One taken out of a file that's used twice would only be put back once
        const isShared =
            from !== to &&
            assembly.assemblies.filter(({ path }) => resolve(path) === from)
                .length > 1;
        // The run keeps its name, so a folder there still lists it
        if (isShared || !takeOut(from, name, from === to)) {
            left.push(part.id);
            continue;
        }
        done.add(`${from}#${name}`);
        const target = readFileSync(to, "utf8");
        const { parts, runs: known } = parseAssembly(target, to);
        const free = unused({ ...parts, ...known }, name);
        writeFileSync(to, changed(target, [{ at: ["runs", free], to: run }]));
    }
    return left;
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
const OWN_FIELDS = [
    "step",
    "assembly",
    "color",
    "material",
    "buy",
    "mockup",
    "category",
    "electrical",
    "acts",
    "connectors"
];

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
        const removed = new Set<string>();
        for (const { use, to, by, pieces } of all) {
            const { name, entry, file } = use;
            if (use.path !== path) continue;
            if (
                isPlacedFrom(file, name) ||
                !isPlain(entry) ||
                // Its name is there once where nothing else says it
                pieces.some(
                    (piece) =>
                        isNamedIn(file, piece.name) ||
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
                removed.add(piece.name);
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
        if (!edits.length) continue;
        edits.push(...foldersWithout(parseAssembly(text, path), removed));
        writeFileSync(path, changed(text, edits));
    }
    return left;
}

/** Leaves out those that are only more of something bought beside them, such as a gas spring's rod by its body. */
function onceEach(
    loader: Loader,
    buys: readonly { use: Use; buy: Bought }[],
    shapes: readonly { shape: Shape; geometry?: Geometry }[]
): { use: Use; buy: Bought }[] {
    const known = new Map(
        shapes.flatMap(({ shape, geometry }) =>
            shape.uses.map((use) => [use, { shape, geometry }] as const)
        )
    );
    const saysBuy = ({ entry }: Use) => "buy" in entry && !!entry.buy;
    const kept: {
        number: string;
        path: string;
        bounds: Geometry["bounds"];
        /** The shapes that are one of it so far. */
        pieces: Set<Shape>;
    }[] = [];
    return buys
        .toSorted((a, b) => Number(saysBuy(b.use)) - Number(saysBuy(a.use)))
        .filter(({ use, buy: { partNumber: number } }) => {
            const { shape, geometry } = known.get(use) ?? {};
            if (!number || !shape || !geometry) return true;
            const at = frameOf(loader, use);
            const { bounds } = together([{ geometry, at }]);
            const whole = kept.find(
                (each) =>
                    each.number === number &&
                    each.path === use.path &&
                    !each.pieces.has(shape) &&
                    isTouching(each.bounds, bounds)
            );
            if (whole) {
                whole.pieces.add(shape);
                return false;
            }
            const { path } = use;
            kept.push({ number, path, bounds, pieces: new Set([shape]) });
            return true;
        });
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
    const isOwn = Object.keys(connectors ?? {}).every((each) => each === AXIS);
    return !by && !turn && !flip && !moves && isOwn;
}

/** Whether another part in the file is mounted on it, and would move with its axes. */
function isPlacedFrom({ parts }: AssemblyFile, name: string): boolean {
    return Object.values(parts).some(({ on }) =>
        [on ?? []]
            .flat()
            .some((each) => each === name || each.startsWith(`${name}.`))
    );
}
