/**
 * Lookup tables and enums for generated Feature Studios (see gen.ts).
 *
 * A lookup table is a tree of Nodes, each a choice shown to the user between Values. Choosing a Value either leads to
 * another Node or ends at a leaf. Each leaf's result is the map of FeatureScript expressions from every Value on the
 * way to it.
 */

import { pyIntOrFloat } from "../util/pyformat.ts";
import { compareStrings } from "../util/text.ts";

// Expressions

/** A FeatureScript string literal. */
export function string(value: string): string {
    return `"${value.replaceAll("\\", "\\\\").replaceAll('"', '\\"')}"`;
}

/** A FeatureScript number, e.g. 2 or 0.3125. */
export function number(value: number): string {
    return pyIntOrFloat(value);
}

export function inch(value: number): string {
    return `${number(value)} * inch`;
}

export function mm(value: number): string {
    return `${number(value)} * millimeter`;
}

// Tables

/** An option in a Node: `values` (FeatureScript expressions, by key) are added to every leaf below it. */
export class Value {
    constructor(
        /** The name shown to the user. */
        public name: string,
        public values: Record<string, string> = {},
        /** The Node to choose from next, or null if this is a leaf. */
        public next: Node | null = null,
        /** A flag naming the parameters choosing this shows, like "customBelt" (see `showsFunctions`). */
        public shows: string | undefined = undefined
    ) {}
}

export interface NodeOptions {
    /** The name shown to the user; defaults to `name` capitalized. */
    displayName?: string | null;
    /** The name of the Value chosen by default; defaults to the first, which is written into the table too. */
    default?: string | null;
}

/** A choice between Values, stored under `name`. */
export class Node {
    displayName: string;
    default: string | null;

    constructor(
        public name: string,
        public entries: Value[],
        options: NodeOptions = {}
    ) {
        this.displayName = options.displayName ?? name.slice(0, 1).toUpperCase() + name.slice(1);
        this.default = options.default ?? null;
        const names = entries.map((entry) => entry.name);
        if (new Set(names).size !== names.length) {
            throw new Error(`Node ${name} has duplicate entries: ${pyList(names)}`);
        }
        if (this.default !== null && !names.includes(this.default)) {
            throw new Error(`Node ${name} has default '${this.default}', which isn't one of ${pyList(names)}`);
        }
    }

    /** A copy whose entries lead to next: one Node for every entry, or a Node per entry name. */
    withNext(next: Node | Record<string, Node>): Node {
        const byName: Record<string, Node> =
            next instanceof Node ? Object.fromEntries(this.entries.map((entry) => [entry.name, next])) : next;
        const known = new Set(this.entries.map((entry) => entry.name));
        const unknown = Object.keys(byName).filter((name) => !known.has(name));
        if (unknown.length) {
            throw new Error(`Node ${this.name} has no entries named ${pyList(unknown.sort(compareStrings))}`);
        }
        const entries = this.entries.map((entry) =>
            entry.name in byName ? new Value(entry.name, entry.values, byName[entry.name]!, entry.shows) : entry
        );
        return new Node(this.name, entries, { displayName: this.displayName, default: this.default });
    }
}

function pyList(items: string[]): string {
    return `[${items.map((item) => `'${item}'`).join(", ")}]`;
}

export const VENDOR = "vendor";

/** A node and every node below it. */
function nodes(node: Node): Node[] {
    const found = [node];
    for (const entry of node.entries) if (entry.next !== null) found.push(...nodes(entry.next));
    return found;
}

/**
 * `node`, with each last level that has one option folded into the option above it, from the leaves up, so a level
 * left with one option is folded too. `node` itself stays, as a table needs a level.
 */
function withoutSingleLeaves(node: Node): Node {
    const entries = node.entries.map((entry) => {
        if (entry.next === null) return entry;
        const below = withoutSingleLeaves(entry.next);
        const only = below.entries[0]!;
        if (below.entries.length === 1 && only.next === null) {
            // Values chosen closer to the root take precedence, as `renderNode` gives them
            return new Value(entry.name, { ...only.values, ...entry.values }, null, entry.shows ?? only.shows);
        }
        return new Value(entry.name, entry.values, below, entry.shows);
    });
    return new Node(node.name, entries, { displayName: node.displayName, default: node.default });
}

/** The path to the first level below `node` with one option, ending `level = option`, or [] for none. */
function singleOption(node: Node, path: string[]): string[] {
    for (const entry of node.entries) {
        const below = entry.next;
        if (below === null) continue;
        if (below.entries.length === 1) return [...path, entry.name, `${below.displayName} = ${below.entries[0]!.name}`];
        const found = singleOption(below, [...path, entry.name]);
        if (found.length) return found;
    }
    return [];
}

/** An exported constant holding a lookup table. */
export class Table {
    constructor(
        public name: string,
        public node: Node
    ) {
        // Vendor is always the first choice, in a table as in a feature's dialog (docs/featurescripts/featurescript-style.md)
        for (const each of nodes(node)) {
            if (each !== node && each.name === VENDOR) {
                throw new Error(`${name}: its vendor is a level below its first; vendor goes first`);
            }
        }
        // A last choice with one option isn't a choice (docs/featurescript-style.md, "One option")
        this.node = withoutSingleLeaves(this.node);
        const single = singleOption(this.node, []);
        if (single.length) throw new Error(`${name}: ${single.join(" > ")} is its level's one option; leave the level out`);
    }

    render(): string {
        const lines = [`export const ${this.name} = {`];
        renderNode(this.node, 8, {}, lines);
        lines.push("    };");
        return lines.join("\n") + "\n";
    }
}

/** An exported enum; `names` optionally gives values a name to show in the UI. */
export class Enum {
    constructor(
        public name: string,
        public values: string[],
        public names: Record<string, string> | null = null
    ) {}

    /** The FeatureScript expression for one of the enum's values. */
    get(value: string): string {
        if (!this.values.includes(value)) throw new Error(`${this.name} has no value ${value}`);
        return `${this.name}.${value}`;
    }

    render(): string {
        const lines: string[] = [];
        this.values.forEach((value, index) => {
            if (this.names && value in this.names) {
                lines.push(`    annotation { ${string("Name")} : ${string(this.names[value]!)} }\n`);
            }
            const comma = this.names === null || index < this.values.length - 1 ? "," : "";
            lines.push(`    ${value}${comma}\n`);
        });
        return `export enum ${this.name}\n{\n${lines.join("")}}\n`;
    }
}

function renderNode(node: Node, indent: number, inherited: Record<string, string>, lines: string[]): void {
    const pad = " ".repeat(indent);
    lines.push(`${pad}${string("name")} : ${string(node.name)},`);
    lines.push(`${pad}${string("displayName")} : ${string(node.displayName)},`);
    // Onshape's default without one is the first in key order, not the first written
    lines.push(`${pad}${string("default")} : ${string(node.default ?? node.entries[0]!.name)},`);
    lines.push(`${pad}${string("entries")} : {`);
    for (const entry of node.entries) {
        // Values chosen closer to the root take precedence
        const values = { ...entry.values, ...inherited };
        const key = `${pad}    ${string(entry.name)} : `;
        if (entry.next === null) {
            const pairs = Object.keys(values)
                .sort(compareStrings)
                .map((name) => `${string(name)} : ${values[name]}`)
                .join(", ");
            lines.push(key + (pairs ? `{ ${pairs} },` : "{},"));
        } else {
            lines.push(key + "{");
            renderNode(entry.next, indent + 8, values, lines);
            lines.push(`${pad}    },`);
        }
    }
    lines.push(`${pad}},`);
}

/**
 * For each flag options of `tables` show (`Value.shows`), a function of a lookup table path, true when it chooses any
 * option flagged so: for a hidden parameter's "Set By" function (docs/featurescripts/featurescript-style.md, "Hidden
 * parameters set by editing logic").
 */
export function showsFunctions(tables: readonly Table[]): string[] {
    const conditions = new Map<string, Set<string>>();
    for (const table of tables) {
        for (const node of nodes(table.node)) {
            for (const entry of node.entries) {
                if (entry.shows === undefined) continue;
                const found = conditions.get(entry.shows) ?? new Set();
                found.add(`path[${string(node.name)}] == ${string(entry.name)}`);
                conditions.set(entry.shows, found);
            }
        }
    }
    return [...conditions].map(([flag, choices]) => {
        const name = "shows" + flag.slice(0, 1).toUpperCase() + flag.slice(1);
        return (
            "/**\n" +
            ` * Whether a lookup table path chooses an option which shows ${flag}'s parameters: one flagged so in its table's\n` +
            ' * definition. For a hidden parameter\'s "Set By" function.\n' +
            " */\n" +
            `export function ${name}(path is LookupTablePath) returns boolean\n` +
            "{\n" +
            `    return ${[...choices].join(" || ")};\n` +
            "}\n"
        );
    });
}
