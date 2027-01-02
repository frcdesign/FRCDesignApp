/** An assembly file's named sizes, and the formulas that use them. */
import { z } from "zod";
import { PartsError } from "../library.ts";
import { calculate, namesIn } from "./formula.ts";

const sizeName = z
    .string()
    .regex(
        /^[a-z][A-Za-z0-9]*$/,
        "a size's name is one word that starts with a small letter, like carriageHeight"
    );
const amount = z.union([
    z.number(),
    z.string().startsWith("=", "a formula starts with =, like =height - 4")
]);

export const sizesSchema = z.record(
    sizeName,
    z.union([
        amount,
        z.strictObject({
            is: amount,
            /** What decides it, for whoever changes it next. */
            why: z.string().optional(),
            /** It only goes up by this much at a time, such as from hole to hole along a tube. */
            step: z.number().positive().optional(),
            /** A length in the file's `units` without. */
            unit: z.enum(["deg", "count"]).optional()
        }),
        /** Another assembly file's size of the same name, so that it's only ever written once. */
        z.strictObject({ from: z.string() })
    ])
);

export type Sizes = z.infer<typeof sizesSchema>;

export type SizeUnit = "in" | "mm" | "deg" | "count";

/** A size where it's written, which every file that takes it from there shares. */
export interface Size {
    /** The file it's written in. */
    path: string;
    name: string;
    value: number;
    /** Only one that's worked out from others: `height - 4`. */
    formula?: string;
    why?: string;
    step?: number;
    unit: SizeUnit;
    /** Those its formula uses. */
    uses: Size[];
}

/** One number in a file that a formula gives. */
export interface SizedField {
    /** Where it is, as `["parts", "Left Upright", "length"]`. */
    at: (string | number)[];
    formula: string;
    value: number;
    /** The sizes it uses itself. */
    uses: Size[];
}

export interface FileSizes {
    /** Those the file can use, by name. */
    sizes: Map<string, Size>;
    fields: SizedField[];
    /** The other files it took sizes from, at any depth. */
    sources: string[];
}

/** Reads a file by its path from another's folder. */
export type ReadBeside = (
    path: string,
    file: string
) => { path: string; text: string };

const isFormula = (value: unknown): value is string =>
    typeof value === "string" && value.startsWith("=");

/** To a millionth, so that adding up decimals gives the number a person would write. */
const tidied = (value: number) => Math.round(value * 1e6) / 1e6 + 0;

/** A file's JSON with each formula worked out, and what gave each. `sizes` itself stays as it's written. */
export function withSizes(
    json: unknown,
    path: string,
    read: ReadBeside
): { json: unknown } & FileSizes {
    const { sizes, sources } = sizesIn(json, path, read, []);
    const fields: SizedField[] = [];
    const worked = (value: unknown, at: (string | number)[]): unknown => {
        if (isFormula(value)) {
            const where = `${path}: ${at.join(".")}`;
            const formula = value.slice(1).trim();
            const field = {
                at,
                formula,
                value: workedOut(
                    formula,
                    where,
                    (name) =>
                        sizes.get(name) ?? unknown(where, name, sizes.keys())
                ),
                uses: namesIn(formula).map((name) => sizes.get(name)!)
            };
            fields.push(field);
            return field.value;
        }
        if (Array.isArray(value)) {
            return value.map((each, i) => worked(each, [...at, i]));
        }
        if (typeof value !== "object" || value === null) return value;
        return Object.fromEntries(
            Object.entries(value).map(([key, each]) => [
                key,
                at.length === 0 && key === "sizes"
                    ? each
                    : worked(each, [...at, key])
            ])
        );
    };
    return { json: worked(json, []), sizes, fields, sources };
}

function sizesIn(
    json: unknown,
    path: string,
    read: ReadBeside,
    asking: readonly string[]
): Pick<FileSizes, "sizes" | "sources"> {
    const { sizes: written, units } = (json ?? {}) as {
        sizes?: unknown;
        units?: unknown;
    };
    const sizes = new Map<string, Size>();
    const sources = new Set<string>();
    if (written === undefined) return { sizes, sources: [] };
    const parsed = sizesSchema.safeParse(written);
    if (!parsed.success) {
        const issues = parsed.error.issues.map((issue) => {
            const { message } =
                issue.code === "invalid_key" ? issue.issues[0] : issue;
            return `  sizes.${issue.path.join(".")}: ${message}`;
        });
        throw new PartsError(
            `${path} isn't a valid assembly:\n${issues.join("\n")}`
        );
    }
    const sourceOf = (file: string) => {
        let from: string;
        let other: unknown;
        try {
            const beside = read(path, file);
            from = beside.path;
            other = JSON.parse(beside.text);
        } catch (error) {
            throw new PartsError(
                `${path} takes sizes from ${file}, which can't be read: ${(error as Error).message}`
            );
        }
        if ([...asking, path].includes(from)) {
            throw new PartsError(
                `Sizes come from each other in a circle: ${[...asking, path, from].join(" > ")}`
            );
        }
        const { units: theirs } = (other ?? {}) as { units?: unknown };
        if (theirs !== units) {
            throw new PartsError(
                `${path} is in ${String(units)} and takes sizes from ${from}, which is in ${String(theirs)}. Both have to be in the same`
            );
        }
        const found = sizesIn(other, from, read, [...asking, path]);
        for (const each of [from, ...found.sources]) sources.add(each);
        return found.sizes;
    };
    const others = new Map<string, ReadonlyMap<string, Size>>();
    const finding: string[] = [];
    const sizeOf = (name: string): Size => {
        const known = sizes.get(name);
        if (known) return known;
        if (finding.includes(name)) {
            throw new PartsError(
                `${path}: sizes use each other in a circle: ${[...finding, name].join(" > ")}`
            );
        }
        finding.push(name);
        const size = newSize(name, parsed.data[name]);
        finding.pop();
        sizes.set(name, size);
        return size;
    };
    const newSize = (name: string, entry: Sizes[string]): Size => {
        const where = `${path}: sizes.${name}`;
        if (typeof entry === "object" && "from" in entry) {
            const other = others.get(entry.from) ?? sourceOf(entry.from);
            others.set(entry.from, other);
            return other.get(name) ?? unknown(where, name, other.keys());
        }
        const { is, ...rest } =
            typeof entry === "object" ? entry : { is: entry };
        const own = { path, name, unit: units as SizeUnit, ...rest };
        if (!isFormula(is))
            return { ...own, value: stepped(is, where, rest), uses: [] };
        const formula = is.slice(1).trim();
        const named = (each: string) =>
            Object.hasOwn(parsed.data, each)
                ? sizeOf(each)
                : unknown(where, each, Object.keys(parsed.data));
        const value = workedOut(formula, where, named);
        const uses = namesIn(formula).map(named);
        return { ...own, value: stepped(value, where, rest), formula, uses };
    };
    for (const name of Object.keys(parsed.data)) sizeOf(name);
    return { sizes, sources: [...sources] };
}

function stepped(
    value: number | string,
    where: string,
    { step }: Pick<Size, "step">
): number {
    const size = Number(value);
    if (!step || Math.abs(size / step - Math.round(size / step)) < 1e-6) {
        return size;
    }
    const below = tidied(Math.floor(size / step) * step);
    throw new PartsError(
        `${where} is ${size}, and it goes up by ${step}: use ${below} or ${tidied(below + step)}`
    );
}

function unknown(where: string, name: string, known: Iterable<string>): never {
    throw new PartsError(
        `${where} needs a size named ${name}, and there isn't one. There are: ${[...known].join(", ") || "none"}`
    );
}

function workedOut(
    formula: string,
    where: string,
    sizeOf: (name: string) => Size
): number {
    try {
        return tidied(calculate(formula, (name) => sizeOf(name).value));
    } catch (error) {
        const { message } = error as Error;
        if (message.startsWith(where)) throw error;
        throw new PartsError(`${where}: ${message}`);
    }
}

/** A size, then each one it's worked out from, at any depth. */
export function behind(size: Size): Size[] {
    return [...new Set([size, ...size.uses.flatMap(behind)])];
}

/** The formulas in a value as it's written in a file. */
export function formulasIn(value: unknown): string[] {
    if (isFormula(value)) return [value];
    if (typeof value !== "object" || value === null) return [];
    return Object.values(value).flatMap(formulasIn);
}
