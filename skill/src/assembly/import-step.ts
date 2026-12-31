/** Turns another CAD program's export of an assembly into assembly files. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, resolve } from "node:path";
import { Solids } from "../../../fs/src/eval/solids.ts";
import { format } from "../format.ts";
import { type PartLibrary, PartsError } from "../library.ts";
import {
    type AssemblyFile,
    type Bought,
    type PartEntry,
    type Units
} from "./file.ts";
import {
    type Frame,
    norm,
    scale,
    sub,
    type Vec3,
    within,
    WORLD
} from "./frames.ts";
import { type Geometry, geometryOf, together } from "./geometry.ts";
import type { Loader } from "./load.ts";
import { type Recognized, Recognizer } from "./recognize.ts";
import { MM_IN } from "./shapes.ts";
import {
    readable,
    StepFile,
    type StepPlacement,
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
    /** Those of the library's that are only about the shape in the file, which was an outline or another version. */
    roughly: string[];
    /** Parts whose shape can't be read, or isn't a solid, which are boxes of their size. */
    asBoxes: string[];
    /** Parts with neither a solid nor a surface in the file, which aren't there. */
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
    const importing = new Import(
        loader,
        library,
        file,
        namesIn(top),
        resolve(out),
        units
    );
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
        roughly: importing.roughly,
        asBoxes: importing.asBoxes,
        leftOut: importing.leftOut
    };
}

/** Near enough to find where a part is, and many times quicker. */
export const ROUGHLY = { deflection: 0.1, turn: 0.5 };
export const SUFFIX = ".assembly.json";
/** More than are in any one device. */
export const MOST_PIECES = 80;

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
    if (roots.length === 1 && !hasShape(roots[0])) {
        return { ...roots[0], name: roots[0].name || name };
    }
    return {
        id: 0,
        name,
        solids: [],
        surfaces: [],
        hasOther: false,
        children: roots.map((product) => ({ product, at: WORLD }))
    };
}

class Import {
    /** What to write, by path. */
    readonly files = new Map<string, string>();
    readonly roughly: string[] = [];
    readonly asBoxes: string[] = [];
    readonly leftOut: string[] = [];
    parts = 0;
    fromLibrary = 0;

    private readonly assemblies = new Map<
        number,
        { path: string; parts: number; fromLibrary: number }
    >();
    private readonly made = new Map<number, Made[]>();
    private readonly devices = new Map<number, Made | undefined>();
    private readonly taken = new Set<string>();
    private readonly recognizer: Recognizer;

    constructor(
        loader: Loader,
        library: PartLibrary,
        private readonly step: StepFile,
        names: Iterable<string>,
        private readonly folder: string,
        private readonly units: Units
    ) {
        this.recognizer = new Recognizer(loader, library, names);
    }

    whole(top: StepProduct): string {
        const { path, parts, fromLibrary } = this.assembly(top, true);
        this.parts = parts;
        this.fromLibrary = fromLibrary;
        return path;
    }

    private assembly(product: StepProduct, isTop = false) {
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
            const device = child.children.length && this.device(child);
            if (device) {
                counted.parts++;
                counted.fromLibrary++;
                add(child.name, device.entry, within(at, device.by));
                continue;
            }
            if (child.children.length) {
                const inner = this.assembly(child);
                counted.parts += inner.parts;
                counted.fromLibrary += inner.fromLibrary;
                const file = basename(inner.path);
                if (inner.parts) add(child.name, { assembly: file }, at);
                continue;
            }
            for (const made of this.part(child)) {
                counted.parts++;
                if (made.isLibrary) counted.fromLibrary++;
                add(child.name, made.entry, within(at, made.by));
            }
        }
        const file: Omit<AssemblyFile, "parts"> & { parts: object } = {
            format: 1,
            name: product.name || "Assembly",
            units: this.units,
            ...(isTop && { imported: true }),
            parts
        };
        if (counted.parts) {
            this.files.set(path, `${format(file)}\n`);
        }
        this.assemblies.set(product.id, counted);
        return counted;
    }

    /** A part as it's written, which is several only where it's drawn as surfaces that are apart. */
    private part(product: StepProduct): Made[] {
        const known = this.made.get(product.id);
        if (known) return known;
        const made = this.makeParts(product);
        this.made.set(product.id, made);
        return made;
    }

    private makeParts(product: StepProduct): Made[] {
        const { name, context, surfaces } = product;
        if (!hasShape(product)) {
            if (!this.leftOut.includes(name)) this.leftOut.push(name);
            return [];
        }
        const whole = this.makePart(product);
        if (whole.isLibrary || !surfaces.length) return [whole];
        const mm = this.step.millimeters(context!);
        const groups = this.step.apart(surfaces, mm);
        return groups.length > 1 && groups.length <= MOST_PIECES
            ? groups.map((each) =>
                  this.makePart({ ...product, surfaces: each })
              )
            : [whole];
    }

    private makePart(product: StepProduct): Made {
        const { name, context, color } = product;
        const text = this.fileOf(product);
        const solids = new Solids();
        let buy: Bought | undefined;
        try {
            const handles = solids.fromStep(readable(text));
            if (!handles.every((handle) => isDrawable(solids, handle))) {
                throw new Error(`${name} has no surface`);
            }
            let known: Geometry | undefined;
            const shape = () =>
                (known ??= geometryOf(solids, handles, ROUGHLY));
            const own = this.recognizer.part(name, color, shape);
            if (own) return this.known(name, own);
            if (product.surfaces.length) throw new Error(`${name} isn't solid`);
            buy = this.recognizer.bought(name, shape);
        } catch {
            if (!this.asBoxes.includes(name)) this.asBoxes.push(name);
            const mm = this.step.millimeters(context!);
            const drawn = [...product.solids, ...product.surfaces];
            return this.box(this.step.boxAround(drawn, mm));
        } finally {
            solids.dispose();
        }
        const path = this.pathFor("step", name || "Part", ".step");
        this.files.set(path, text);
        const entry = { step: `step/${basename(path)}`, color, buy };
        return { entry, by: WORLD, isLibrary: false };
    }

    private known(name: string, own: Recognized): Made {
        if (own.isOutline && !this.roughly.includes(name)) {
            this.roughly.push(name);
        }
        return { ...own, isLibrary: true };
    }

    /** An assembly that's one thing to buy, such as a motor with everything in it. */
    private device(product: StepProduct): Made | undefined {
        const { id, name } = product;
        if (!this.devices.has(id)) {
            const own = this.recognizer.device(name, () =>
                this.shapeOf(product)
            );
            this.devices.set(id, own && this.known(name, own));
        }
        return this.devices.get(id);
    }

    /** Everything in an assembly, roughly, unless it's too much to be one thing. */
    private shapeOf(product: StepProduct): Geometry | undefined {
        const solids = new Solids();
        try {
            const shapes = leavesOf(product).map(({ product: leaf, at }) => ({
                at,
                geometry: geometryOf(
                    solids,
                    solids.fromStep(readable(this.fileOf(leaf))),
                    ROUGHLY
                )
            }));
            return shapes.length && shapes.length <= MOST_PIECES
                ? together(shapes)
                : undefined;
        } catch {
            return undefined;
        } finally {
            solids.dispose();
        }
    }

    /** The part by itself, as a file any CAD program can open. */
    private fileOf({ name, solids, surfaces, context }: StepProduct): string {
        const writer = new StepWriter(name);
        const faces = this.step.facesOf(surfaces);
        const now = writer.copy(this.step, [...solids, ...faces, context!]);
        const made = solids.map((solid) => now.get(solid)!);
        if (faces.length) {
            // Not closed, but brepkit only reads solids, and its triangles are enough to recognize it by
            const all = faces.map((face) => `#${now.get(face)}`).join(",");
            const shell = writer.add(`CLOSED_SHELL('',(${all}))`);
            made.push(writer.add(`MANIFOLD_SOLID_BREP('',#${shell})`));
        }
        writer.product(name, made, { context: now.get(context!) });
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

const hasShape = ({ solids, surfaces }: StepProduct) =>
    solids.length > 0 || surfaces.length > 0;

/** Whether brepkit can draw a solid, found roughly since a robot has hundreds. */
function isDrawable(solids: Solids, handle: number): boolean {
    const faces = [...solids.mesh(handle, 1e-3, 1).values()];
    return faces.some(({ indices }) => indices.length > 0);
}

/** What every part in an assembly is called, however deep. */
function namesIn(top: StepProduct): Set<string> {
    const names = new Set<string>();
    const read = new Set<number>();
    const visit = ({ id, name, children }: StepProduct) => {
        if (read.has(id)) return;
        read.add(id);
        if (!children.length) names.add(name);
        for (const { product } of children) visit(product);
    };
    visit(top);
    return names;
}

/** The parts in an assembly, however deep, in its axes. */
function leavesOf(product: StepProduct, at = WORLD): StepPlacement[] {
    return product.children.flatMap((child) => {
        const inner = within(at, child.at);
        return child.product.children.length
            ? leavesOf(child.product, inner)
            : hasShape(child.product)
              ? [{ product: child.product, at: inner }]
              : [];
    });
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

export function placeOf(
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
