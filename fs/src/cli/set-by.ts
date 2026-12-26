/**
 * Hidden parameters editing logic sets from a function of the definition, which their annotations name (`"Set By" :
 * "isNoTopHolesFrame"`; see docs/featurescripts/featurescript-style.md's "Hidden parameters set by editing logic"). The
 * dialog tools don't run editing logic, so they work these out the way it would, running the function with the
 * evaluator: `fs ui` for its settings (`apply`), and `fs audit`'s page (and the preview) for every combination of the
 * choices the function reads (`tree`).
 *
 * A tree is found by running the function with nothing chosen: when it reads an enum, boolean, or lookup table
 * parameter which isn't chosen yet, it's run again for each of that parameter's values. So it branches only on what's
 * read, in the order it's read (`isCustomFrame(definition) && ...` reads no frame when the frame isn't custom). A
 * lookup table's path is chosen a level at a time, as the function reads its levels (`path.supplier == "Custom"`
 * branches on the supplier alone), so a table of hundreds of rows costs only the levels read.
 *
 * The evaluator is reached through a `SetByRuntime` (set-by-eval.ts makes one), so this module imports none of it.
 */

import { PyMap, pyStr } from "../util/py-values.ts";
import { type DialogBuilder, EnumValue, type Overrides, type Parameter } from "./ui.ts";

/** How many times a function may run for a tree, before giving up on it */
export const MAX_RUNS = 5000;

/** A parameter the function read which isn't chosen yet. */
export class NeedKey extends Error {
    constructor(public key: string) {
        super(key);
    }
}

/** The function read a level that isn't chosen yet of a lookup table parameter's (`key`) path. */
export class NeedLevel extends Error {
    constructor(public key: string) {
        super(key);
    }
}

/** A lookup table parameter's path, chosen a level at a time. */
class PartialPath {
    constructor(
        /** The levels chosen so far: each one's name and choice. */
        readonly levels: readonly (readonly [string, string])[] = [],
        /** Whether its last choice is a leaf, so a level it doesn't have is undefined. */
        readonly whole = false
    ) {}
}

/** The evaluator, as SetBy uses it, for one feature's file. */
export interface SetByRuntime {
    /** FeatureScript's value of an enum's value (`Type.VALUE`). */
    enumValue(type: string, value: string): unknown;
    /** A lookup table's value (each level's name and choice), as a LookupTablePath. */
    lookupPath(levels: PyMap): unknown;
    /**
     * The path of the lookup table parameter `key`, as a LookupTablePath of `levels`, throwing `NeedLevel` when a level
     * in `open` is read.
     */
    partialPath(key: string, levels: PyMap, open: ReadonlySet<string>): unknown;
    /**
     * `fn(definition)`'s result for a definition with `chosen`'s values (FeatureScript's), throwing `NeedKey` if it
     * reads a parameter in `open` that isn't chosen.
     */
    run(fn: string, chosen: ReadonlyMap<string, unknown>, open: ReadonlySet<string>): unknown;
}

/** Makes the runtime for a feature's file, when a "Set By" parameter first needs it. */
export type SetByLoader = (path: string) => SetByRuntime;

/** A parameter's setting for every combination of what its function reads (see `SetBy.tree`). */
export type SetByTree = Map<string, unknown>;

/**
 * A feature's "Set By" parameters (`parameters`: each one's key and function), worked out for its dialog as `builder`
 * declared it.
 */
export class SetBy {
    parameters = new Map<string, string>();
    private runtime: SetByRuntime | null = null;
    private enums = new Map<string, unknown>();

    constructor(
        public path: string,
        public builder: DialogBuilder,
        private loader?: SetByLoader
    ) {
        for (const [key, parameter] of builder.parameters) {
            const fn = parameter.annotation.get("Set By");
            if (!key.includes(".") && typeof fn === "string") this.parameters.set(key, fn);
        }
    }

    private load(): SetByRuntime {
        if (this.runtime === null) {
            if (this.loader === undefined) throw new Error("no evaluator was given to run it");
            this.runtime = this.loader(this.path);
        }
        return this.runtime;
    }

    private enumValue(type: string, value: string): unknown {
        const key = `${type}.${value}`;
        if (!this.enums.has(key)) this.enums.set(key, this.load().enumValue(type, value));
        return this.enums.get(key);
    }

    /** A dialog value (see `DialogBuilder.declare`) as FeatureScript's, or undefined for one there's none of. */
    private fsValue(value: unknown): unknown {
        if (value instanceof EnumValue) return this.enumValue(value.type, value.value);
        if (typeof value === "boolean" || typeof value === "string") return value;
        if (value instanceof PyMap && value.values().every((item) => typeof item === "string")) {
            return this.load().lookupPath(value);
        }
        return undefined;
    }

    /**
     * The function's result for a definition with `chosen`'s values (FeatureScript's), throwing `NeedKey` if it reads
     * a parameter in `open`.
     */
    run(fn: string, chosen: ReadonlyMap<string, unknown>, open: ReadonlySet<string> = new Set()): unknown {
        const values = new Map([...chosen].map(([key, value]) => [key, value instanceof PartialPath ? this.partialPath(key, value) : value]));
        return this.load().run(fn, values, open);
    }

    private partialPath(key: string, partial: PartialPath): unknown {
        const levels = new PyMap();
        for (const [level, choice] of partial.levels) levels.set(level, choice);
        const open = new Set(partial.whole ? [] : levelNames(this.lookupTable(key)));
        for (const [level] of partial.levels) open.delete(level);
        return this.load().partialPath(key, levels, open);
    }

    private lookupTable(key: string): unknown {
        return this.builder.parameters.get(key)!.annotation.get("Lookup Table");
    }

    /** A function's result as the parameter's setting (as `fs ui --set` takes it), or null if it isn't one. */
    private setting(key: string, result: unknown): string | null {
        const parameter = this.builder.parameters.get(key)!;
        if (parameter.kind === "boolean" && typeof result === "boolean") return result ? "true" : "false";
        if (parameter.kind === "enum" && parameter.enum !== null) {
            const name = typeof result === "object" && result !== null ? (result as { name?: unknown }).name : undefined;
            return typeof name === "string" && parameter.enum.values.has(name) ? name : null;
        }
        return null;
    }

    // fs ui

    /**
     * Sets each parameter (unless it's `--set`) in the builder's definition to its function's result for the values
     * chosen, and returns warnings for those it couldn't work out (which keep their defaults).
     */
    apply(overrides: Overrides): string[] {
        const warnings: string[] = [];
        for (const [key, fn] of this.parameters) {
            if (overrides.has(key)) continue;
            let found: string | null;
            try {
                const chosen = new Map<string, unknown>();
                for (const [name, value] of this.builder.definition.values) chosen.set(name, this.fsValue(value));
                found = this.setting(key, this.run(fn, chosen));
            } catch (error) {
                warnings.push(`Couldn't work out ${key} with ${fn}: ${(error as Error).message}; it's its default.`);
                continue;
            }
            if (found === null) {
                warnings.push(`${fn} didn't return a value of ${key}'s; it's its default.`);
                continue;
            }
            this.builder.definition.values.set(key, this.dialogValue(key, found));
        }
        return warnings;
    }

    private dialogValue(key: string, setting: string): unknown {
        const parameter = this.builder.parameters.get(key)!;
        if (parameter.kind === "enum" && parameter.enum !== null) return new EnumValue(parameter.enum.name, setting);
        return setting === "true";
    }

    // fs audit

    /** Each value of a parameter a tree can branch on: its setting (as the page has it), and its value. */
    private *choices(parameter: Parameter): Generator<[string, unknown]> {
        if (parameter.kind === "enum" && parameter.enum !== null) {
            for (const value of parameter.enum.values.keys()) yield [value, this.enumValue(parameter.enum.name, value)];
        } else if (parameter.kind === "boolean") {
            yield ["true", true];
            yield ["false", false];
        }
    }

    /**
     * The parameter's setting for every combination of what its function reads: a leaf `{v: setting}` (null where it
     * couldn't be worked out), or a branch `{k: key, b: {setting: tree}}` on a parameter it read, by that parameter's
     * settings, or on a level of a lookup table's, `{k: key, l: level, b: {choice: tree}}`. Null if it takes more than
     * MAX_RUNS runs.
     */
    tree(key: string): SetByTree | null {
        this.load();
        const fn = this.parameters.get(key)!;
        const branchable = new Set(
            [...this.builder.parameters]
                .filter(
                    ([name, parameter]) =>
                        !name.includes(".") &&
                        !this.parameters.has(name) &&
                        ["enum", "boolean", "lookup"].includes(parameter.kind)
                )
                .map(([name]) => name)
        );
        let runs = 0;
        const explore = (chosen: Map<string, unknown>): SetByTree | null => {
            runs += 1;
            if (runs > MAX_RUNS) return null;
            try {
                const open = new Set([...branchable].filter((name) => !chosen.has(name)));
                return new Map([["v", this.setting(key, this.run(fn, chosen, open))]]);
            } catch (error) {
                if (error instanceof NeedLevel) return exploreLevel(chosen, error.key);
                if (!(error instanceof NeedKey)) return new Map([["v", null]]);
                if (this.builder.parameters.get(error.key)!.kind === "lookup") {
                    return explore(new Map([...chosen, [error.key, new PartialPath()]]));
                }
                const branches = new Map<string, SetByTree>();
                for (const [setting, value] of this.choices(this.builder.parameters.get(error.key)!)) {
                    const branch = explore(new Map([...chosen, [error.key, value]]));
                    if (branch === null) return null;
                    branches.set(setting, branch);
                }
                return new Map<string, unknown>([
                    ["k", error.key],
                    ["b", branches]
                ]);
            }
        };
        // Branches on the next level of the path which isn't chosen: the one read, or one above it
        const exploreLevel = (chosen: Map<string, unknown>, key: string): SetByTree | null => {
            const partial = chosen.get(key) as PartialPath;
            let node = this.lookupTable(key) as PyMap;
            for (const [, choice] of partial.levels) node = (node.get("entries") as PyMap).get(choice) as PyMap;
            const level = pyStr(node.get("name"));
            const branches = new Map<string, SetByTree>();
            for (const [name, entry] of (node.get("entries") as PyMap).items()) {
                const choice = pyStr(name);
                const path = new PartialPath([...partial.levels, [level, choice]], !hasEntries(entry));
                const branch = explore(new Map([...chosen, [key, path]]));
                if (branch === null) return null;
                branches.set(choice, branch);
            }
            return new Map<string, unknown>([
                ["k", key],
                ["l", level],
                ["b", branches]
            ]);
        };
        return explore(new Map());
    }
}

/** Whether a lookup table's node is a level, rather than a leaf. */
function hasEntries(node: unknown): node is PyMap {
    return node instanceof PyMap && node.get("entries") instanceof PyMap && (node.get("entries") as PyMap).size > 0;
}

/** Every level's name in a lookup table. */
function* levelNames(node: unknown): Generator<string> {
    if (!hasEntries(node)) return;
    yield pyStr(node.get("name"));
    for (const entry of (node.get("entries") as PyMap).values()) yield* levelNames(entry);
}
