import { readFileSync, writeFileSync } from "node:fs";
import { PartsError } from "../library.ts";
import { check } from "./checks.ts";
import { changed } from "./fix.ts";
import {
    type Assembly,
    type Loader,
    type Part,
    withoutPieces
} from "./load.ts";
import { nameOf, type Finding } from "./report.ts";
import { behind, type Size } from "./sizes.ts";
import { millimeters } from "./sold-length.ts";
import { length } from "./world.ts";

/** A size, with everything in an assembly that it decides. */
export interface SizeUse {
    size: Size;
    /** Each number a formula gives: the part or list it's in, and where in there. */
    sets: { id: string; field: (string | number)[]; isPart: boolean }[];
}

const keyOf = ({ path, name }: Size) => `${path} ${name}`;

/** Every size an assembly's files use, in the order they're written. */
export function sizesIn({
    sizes,
    assemblies,
    paths
}: Pick<Assembly, "sizes" | "assemblies" | "paths">): SizeUse[] {
    const uses = new Map<string, SizeUse>();
    const entryFor = (size: Size) => {
        const use = uses.get(keyOf(size)) ?? { size, sets: [] };
        uses.set(keyOf(size), use);
        return use;
    };
    for (const path of paths) {
        sizes.get(path)?.sizes.forEach(entryFor);
    }
    const foldersOf = Map.groupBy(assemblies, ({ path }) => path);
    for (const [path, { fields }] of sizes) {
        const inside = foldersOf.get(path)?.map(({ id }) => `${id}/`);
        for (const folder of inside ?? [""]) {
            for (const { at, uses: used } of fields) {
                const [list, name, ...field] = at;
                const isPart = list === "parts";
                const isNamed = isPart || list === "runs";
                const set = {
                    id: folder + String(isNamed ? name : list),
                    field: isNamed ? field : at.slice(1),
                    isPart
                };
                for (const size of new Set(used.flatMap(behind).map(keyOf))) {
                    uses.get(size)!.sets.push(set);
                }
            }
        }
    }
    return [...uses.values()];
}

/** An assembly's sizes as a command answers them. */
export function listSizes(assembly: Assembly) {
    return {
        sizes: sizesIn(assembly).map(({ size, sets }) => ({
            ...told(size),
            sets: namesOf(sets)
        }))
    };
}

/** Each part once for each of its fields, as `Left Upright: length`. */
function namesOf(sets: SizeUse["sets"]): string[] {
    return [...new Set(sets.map(({ id, field }) => `${id}: ${field[0]}`))];
}

function told(size: Size) {
    const { name, path, value, unit, formula, why, step } = size;
    return {
        name,
        file: path,
        is: value,
        unit,
        ...(formula !== undefined && { formula: `=${formula}` }),
        ...(why && { why }),
        ...(step && { step })
    };
}

/** Bought parts that are another length now, as `Mount Screws: 0.75 in -> 1 in`. */
function newLengths(before: Assembly, after: Assembly): string[] {
    const lengthOf = ({ model }: Part) => model.choices?.length;
    const was = new Map(before.parts.map((part) => [part.id, lengthOf(part)]));
    const changes = after.parts.flatMap((part) => {
        const [from, to] = [was.get(part.id), lengthOf(part)];
        if (!from || !to || from === to) return [];
        const inUnits = (option: string) =>
            length(millimeters(option) ?? 0, part.entry.units);
        const id = part.id.replace(/#\d+$/, "");
        return [`${id}: ${inUnits(from)} -> ${inUnits(to)}`];
    });
    return [...new Set(changes)];
}

/** A file's text with one of its sizes changed. */
export function resized(
    text: string,
    name: string,
    to: number | string
): string {
    const { sizes } = JSON.parse(text) as { sizes?: Record<string, unknown> };
    if (!sizes || !Object.hasOwn(sizes, name)) {
        throw new PartsError(`There's no size ${name} in that file`);
    }
    const isPlain = typeof sizes[name] !== "object";
    const at = ["sizes", name, ...(isPlain ? [] : ["is"])];
    return changed(text, [{ at, to }]);
}

/** Changes a size where it's written, given as `height=42`, and says what's wrong since that wasn't before. */
export function setSize(loader: Loader, path: string, asked: string) {
    const [, name, text] = /^\s*(\w+)\s*=\s*(=?[^=]+)$/.exec(asked) ?? [];
    const to = text?.startsWith("=") ? text.trim() : Number(text);
    if (!name || Number.isNaN(to)) {
        throw new PartsError(
            `--set takes a size and what it should be: --set height=42, not ${asked}`
        );
    }
    const assembly = loader.load(path);
    const found = sizesIn(assembly).filter(({ size }) => size.name === name);
    if (found.length !== 1) {
        const names = sizesIn(assembly).map(({ size }) => size.name);
        throw new PartsError(
            found.length
                ? `${name} is a size in ${found.map(({ size }) => size.path).join(" and ")}. Use the file of the one you mean`
                : `There's no size ${name}. There are: ${names.join(", ") || "none"}`
        );
    }
    const [{ size }] = found;
    if (size.formula !== undefined && typeof to === "number") {
        throw new PartsError(
            `${name} is worked out, as =${size.formula}. Set ${size.uses.map((each) => each.name).join(" or ") || "its formula"} instead`
        );
    }
    const problemsIn = (each: Assembly): Finding[] => {
        const { findings, guidance } = check(withoutPieces(each));
        return [...findings, ...guidance];
    };
    const known = new Set(problemsIn(assembly).map(nameOf));
    const original = readFileSync(size.path, "utf8");
    try {
        writeFileSync(size.path, resized(original, name, to));
        const after = loader.load(path);
        const now = sizesIn(after).find(
            (use) => keyOf(use.size) === keyOf(size)
        )!;
        return {
            ...told(now.size),
            was: size.value,
            changes: namesOf(now.sets),
            // Parts to buy or cut again
            newLengths: newLengths(assembly, after),
            // Anything new that's wrong, which a person decides about
            newProblems: problemsIn(after).filter(
                (finding) => !known.has(nameOf(finding))
            )
        };
    } catch (error) {
        writeFileSync(size.path, original);
        throw error;
    }
}
