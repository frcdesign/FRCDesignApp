/** Turns another CAD program's export of an assembly into assembly files. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, resolve } from "node:path";
import { Solids } from "../../../fs/src/eval/solids.ts";
import { format } from "../format.ts";
import { type PartLibrary, type PartRecord, PartsError } from "../library.ts";
import { type AssemblyFile, type PartEntry, type Units } from "./file.ts";
import {
    type Frame,
    norm,
    scale,
    sub,
    type Vec3,
    within,
    WORLD
} from "./frames.ts";
import { Fitter } from "./fit.ts";
import { type Geometry, geometryOf } from "./geometry.ts";
import type { Loader } from "./load.ts";
import { RENUMBERED } from "./renumbered.ts";
import { MM_IN } from "./shapes.ts";
import {
    readable,
    StepFile,
    type StepProduct,
    StepWriter
} from "./step-file.ts";

interface Imported {
    /** The top assembly's. */
    file: string;
    /** Each assembly inside it, too. */
    assemblies: string[];
    /** How many parts there are, every copy counted. */
    parts: number;
    /** How many of those are the library's own now. */
    fromLibrary: number;
    /** Parts whose shape can't be read, which are boxes of their size. */
    asBoxes: string[];
    /** Parts with no solid in the file, which aren't there. */
    leftOut: string[];
}

/** How a part is written in every file it's in. */
interface Made {
    entry: object;
    /** From the part's own axes to those it's placed by. */
    by: Frame;
    isLibrary: boolean;
}

export function importStep(
    loader: Loader,
    library: PartLibrary,
    path: string,
    { out, units, isForced }: { out: string; units: Units; isForced: boolean }
): Imported {
    const title = basename(path, extname(path));
    const { file, roots } = readFile(path);
    const top = topOf(title, roots);
    const importing = new Import(loader, library, file, resolve(out), units);
    const written = importing.whole(top);
    if (!importing.parts) {
        throw new PartsError(`${title} has no solid parts in it`);
    }
    const existing = [...importing.files.keys()].filter(existsSync);
    if (existing.length && !isForced) {
        throw new PartsError(
            `${existing[0]} is already there. Import into another folder with --out, or replace what's there with --force`
        );
    }
    for (const [each, content] of importing.files) {
        mkdirSync(dirname(each), { recursive: true });
        writeFileSync(each, content);
    }
    return {
        file: written,
        assemblies: [...importing.files.keys()].filter(
            (each) => each.endsWith(SUFFIX) && each !== written
        ),
        parts: importing.parts,
        fromLibrary: importing.fromLibrary,
        asBoxes: importing.asBoxes,
        leftOut: importing.leftOut
    };
}

/** Near enough to find where a part is, and many times quicker. */
const ROUGHLY = { deflection: 0.1, turn: 0.5 };
const SUFFIX = ".assembly.json";

function readFile(path: string): { file: StepFile; roots: StepProduct[] } {
    let text: string;
    try {
        text = readFileSync(path, "utf-8");
    } catch (error) {
        throw new PartsError(`Can't read ${path}: ${(error as Error).message}`);
    }
    try {
        const file = new StepFile(text);
        return { file, roots: file.roots() };
    } catch (error) {
        if (!(error instanceof PartsError)) throw error;
        throw new PartsError(`${path} ${error.message}`);
    }
}

/** The one assembly everything is in. A file of loose parts, or of only one, is given one. */
function topOf(name: string, roots: readonly StepProduct[]): StepProduct {
    if (!roots.length) throw new PartsError(`${name} has no parts in it`);
    if (roots.length === 1 && !roots[0].solids.length) {
        return { ...roots[0], name: roots[0].name || name };
    }
    return {
        id: 0,
        name,
        solids: [],
        hasOther: false,
        children: roots.map((product) => ({ product, at: WORLD }))
    };
}

class Import {
    /** What to write, by path. */
    readonly files = new Map<string, string>();
    readonly asBoxes: string[] = [];
    readonly leftOut: string[] = [];
    parts = 0;
    fromLibrary = 0;

    private readonly assemblies = new Map<
        number,
        { path: string; parts: number; fromLibrary: number }
    >();
    private readonly made = new Map<number, Made | undefined>();
    private readonly taken = new Set<string>();
    private numbered?: Numbered;

    constructor(
        private readonly loader: Loader,
        private readonly library: PartLibrary,
        private readonly step: StepFile,
        private readonly folder: string,
        private readonly units: Units
    ) {}

    whole(top: StepProduct): string {
        const { path, parts, fromLibrary } = this.assembly(top);
        this.parts = parts;
        this.fromLibrary = fromLibrary;
        return path;
    }

    private assembly(product: StepProduct) {
        const known = this.assemblies.get(product.id);
        if (known) return known;
        // Named before what's in it, so that a robot's own file has the plainest name
        const path = this.pathFor("", product.name || "Assembly", SUFFIX);
        const parts: Record<string, object> = {};
        const counted = { path, parts: 0, fromLibrary: 0 };
        const add = (name: string, entry: object, at: Frame) => {
            parts[unused(parts, entryName(name))] = {
                ...entry,
                ...placeOf(at, this.units)
            };
        };
        for (const { product: child, at } of product.children) {
            if (child.children.length) {
                const inner = this.assembly(child);
                counted.parts += inner.parts;
                counted.fromLibrary += inner.fromLibrary;
                const file = basename(inner.path);
                if (inner.parts) add(child.name, { assembly: file }, at);
                continue;
            }
            const made = this.part(child);
            if (!made) continue;
            counted.parts++;
            if (made.isLibrary) counted.fromLibrary++;
            add(child.name, made.entry, within(at, made.by));
        }
        const file: Omit<AssemblyFile, "parts"> & { parts: object } = {
            format: 1,
            name: product.name || "Assembly",
            units: this.units,
            parts
        };
        if (counted.parts) {
            this.files.set(path, `${format(file)}\n`);
        }
        this.assemblies.set(product.id, counted);
        return counted;
    }

    private part(product: StepProduct): Made | undefined {
        const { id } = product;
        if (!this.made.has(id)) this.made.set(id, this.makePart(product));
        return this.made.get(id);
    }

    private makePart(product: StepProduct): Made | undefined {
        const { name, context, color } = product;
        if (!product.solids.length) {
            if (!this.leftOut.includes(name)) this.leftOut.push(name);
            return undefined;
        }
        const text = this.fileOf(product);
        const named = this.named(name);
        const solids = new Solids();
        try {
            const handles = solids.fromStep(readable(text));
            if (!handles.every((handle) => isDrawable(solids, handle))) {
                throw new Error(`${name} has no surface`);
            }
            const own =
                named.length > 0 &&
                libraryPart(this.loader, named, product, () =>
                    geometryOf(solids, handles, ROUGHLY)
                );
            if (own) return own;
        } catch {
            this.asBoxes.push(name);
            const mm = this.step.millimeters(context!);
            return this.box(this.step.boxAround(product.solids, mm));
        } finally {
            solids.dispose();
        }
        const path = this.pathFor("step", name || "Part", ".step");
        this.files.set(path, text);
        const entry = { step: `step/${basename(path)}`, color };
        return { entry, by: WORLD, isLibrary: false };
    }

    /** The part by itself, as a file any CAD program can open. */
    private fileOf({ name, solids, context }: StepProduct): string {
        const writer = new StepWriter(name);
        const now = writer.copy(this.step, [...solids, context!]);
        writer.product(
            name,
            solids.map((solid) => now.get(solid)!),
            { context: now.get(context!) }
        );
        return writer.toString();
    }

    private box([low, high]: [Vec3, Vec3]): Made {
        const mm = MM_IN[this.units];
        const size = sub(high, low).map((each) =>
            Math.max(0.001, rounded(each / mm, 4))
        );
        const middle = scale([low[0] + high[0], low[1] + high[1], 0], 0.5);
        return {
            entry: { shape: "box", size },
            by: { ...WORLD, origin: [middle[0], middle[1], low[2]] },
            isLibrary: false
        };
    }

    /** The library's parts of this name, or of a part number in it. */
    private named(name: string): Named[] {
        const found = (this.numbered ??= numbersIn(this.library));
        const words = name.toLowerCase().split(/[^a-z0-9-]+/);
        const now = words.flatMap((word) => RENUMBERED[word] ?? []);
        const all = [plain(name), ...words, ...now].flatMap(
            (each) => found.get(each.toLowerCase()) ?? []
        );
        return [...new Set(all)];
    }

    private pathFor(folder: string, name: string, end: string): string {
        const safe =
            name
                // eslint-disable-next-line no-control-regex
                .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-")
                .replace(/^[. ]+|[. ]+$/g, "")
                .slice(0, 80)
                .trim() || "Part";
        for (let copy = 1; ; copy++) {
            const file = `${safe}${copy > 1 ? ` ${copy}` : ""}${end}`;
            // Some computers take two names that differ in capitals for one
            const key = join(folder, file).toLowerCase();
            if (this.taken.has(key)) continue;
            this.taken.add(key);
            return join(this.folder, folder, file);
        }
    }
}

/** Whether brepkit can draw a solid, found roughly since a robot has hundreds. */
function isDrawable(solids: Solids, handle: number): boolean {
    const faces = [...solids.mesh(handle, 1e-3, 1).values()];
    return faces.some(({ indices }) => indices.length > 0);
}

/** Whichever of the library's parts is the shape in the file, turned to be where it is. */
function libraryPart(
    loader: Loader,
    named: readonly Named[],
    { name, color }: StepProduct,
    shape: () => Geometry
): Made | undefined {
    const fitter = new Fitter(shape());
    let best: { made: Made; score: number } | undefined;
    for (const { part, record } of named) {
        const entry = { part, choices: record.values };
        const model = loader.modelOf(entry);
        const fit = model && fitter.fit(model.geometry);
        if (!fit) continue;
        const score = fit.volume + durometerOff(name, color, record);
        if (best && best.score <= score) continue;
        const [by] = model.connectors.get("main") ?? [WORLD];
        best = {
            made: { entry, by: within(fit.at, by), isLibrary: true },
            score
        };
    }
    return best?.made;
}

interface Named {
    part: string;
    record: PartRecord;
}

type Numbered = Map<string, Named[]>;

/** The library's parts by name and by part number, in lower case. */
function numbersIn(library: PartLibrary): Numbered {
    const found: Numbered = new Map();
    for (const [part, { records }] of Object.entries(library.parts)) {
        for (const record of records) {
            // AndyMark's end in a color their CAD leaves out, and some in a note
            const number = record.partNumber
                ?.toLowerCase()
                .replace(/(_[a-z]+| \(.*\))$/, "");
            for (const key of [plain(record.name), number]) {
                if (!key) continue;
                const known = found.get(key);
                if (known) known.push({ part, record });
                else found.set(key, [{ part, record }]);
            }
        }
    }
    return found;
}

/** AndyMark's durometers, by how their part numbers end. */
const DUROMETERS: Record<string, Vec3> = {
    green: [40, 160, 70],
    orange: [240, 130, 40],
    blue: [30, 90, 190],
    black: [30, 30, 30],
    gray: [140, 140, 140]
};

/** How unlikely a record's durometer is a part's, going by its name and then by its color. */
function durometerOff(
    name: string,
    color: string | undefined,
    { partNumber, name: recordName }: PartRecord
): number {
    const wanted = DUROMETERS[partNumber?.split("_").at(-1) ?? ""];
    if (!wanted) return 0;
    const [said] = /\b\d\dA\b/i.exec(name) ?? [];
    if (said) return recordName.includes(said.toUpperCase()) ? 0 : 1;
    if (!color) return 0;
    const own = [1, 3, 5].map((at) =>
        parseInt(color.slice(at, at + 2), 16)
    ) as Vec3;
    return norm(sub(own, wanted)) / 1000;
}

function plain(name: string): string {
    return name.toLowerCase().replace(/\s+/g, " ").trim();
}

/** A name as an assembly file takes it: capitalized words, with nothing between them but spaces. */
export function entryName(name: string): string {
    const words = name
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .split(/[^A-Za-z0-9]+/)
        .filter((word) => word)
        .map((word) => word[0].toUpperCase() + word.slice(1));
    return words.join(" ") || "Part";
}

function unused(taken: object, name: string): string {
    if (!(name in taken)) return name;
    for (let copy = 2; ; copy++) {
        if (!(`${name} ${copy}` in taken)) return `${name} ${copy}`;
    }
}

function rounded(value: number, places: number): number {
    return Number(value.toFixed(places)) + 0;
}

function placeOf(
    { origin, x, z }: Frame,
    units: Units
): Pick<PartEntry, "at" | "zAxis" | "xAxis"> {
    const at = origin.map((each) => rounded(each / MM_IN[units], 6)) as Vec3;
    const axis = (values: Vec3) =>
        values.map((each) => rounded(each, 9)) as Vec3;
    const [zAxis, xAxis] = [axis(z), axis(x)];
    const isTurned = zAxis[2] !== 1 || xAxis[0] !== 1;
    return {
        ...(norm(at) > 0 && { at }),
        ...(isTurned && { zAxis, xAxis })
    };
}
