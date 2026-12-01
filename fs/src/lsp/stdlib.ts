/**
 * Access to the generated Onshape standard library indexes in `./data`.
 *
 * Regenerate them with `npm run fs -- update-stdlib`.
 */

import rawMetadata from "./data/stdlib_metadata.json" with { type: "json" };
import rawSymbols from "./data/stdlib_symbols.json" with { type: "json" };
import { compareTuples } from "../util/text.ts";

export type StdlibKind =
    | "function"
    | "predicate"
    | "type"
    | "enum"
    | "enumMember"
    | "constant"
    | "unit"
    | "unknown";

const BUILT_IN_TYPES = new Set([
    "undefined",
    "boolean",
    "number",
    "string",
    "array",
    "map",
    "box",
    "builtin",
    "function"
]);

export interface StdlibSymbol {
    name: string;
    kind: StdlibKind;
    module?: string | null;
    signature?: string | null;
    parent?: string | null;
    /** Its doc comment (see fsdoc) */
    doc?: string | null;
}

export interface EnumMember {
    name: string;
    module?: string | null;
    doc?: string | null;
}

/** A key of a feature's definition map. */
export interface FeatureField {
    name: string;
    source: "docblock" | "precondition" | "predicate";
    type?: string | null;
    label?: string | null;
    description?: string | null;
    required?: boolean | null;
    predicate?: string | null;
    nestedPath?: string[] | null;
    enumType?: string | null;
    defaultValue?: string | null;
    condition?: string | null;
}

export interface FeatureMetadata {
    name: string;
    fields: FeatureField[];
    module?: string | null;
    signature?: string | null;
    description?: string | null;
}

export class StdlibIndex {
    symbols: StdlibSymbol[];
    byName = new Map<string, StdlibSymbol[]>();
    enumNames = new Set<string>();
    enums: Map<string, EnumMember[]>;
    features: Map<string, FeatureMetadata>;
    /** The std modules each module re-exports */
    exports: Record<string, string[]>;

    constructor(
        symbols: StdlibSymbol[],
        enums: Map<string, EnumMember[]>,
        features: Map<string, FeatureMetadata>,
        exports: Record<string, string[]> | null = null
    ) {
        this.symbols = symbols;
        for (const symbol of symbols) {
            const list = this.byName.get(symbol.name);
            if (list) list.push(symbol);
            else this.byName.set(symbol.name, [symbol]);
            if (symbol.kind === "enum") this.enumNames.add(symbol.name);
        }
        this.enums = enums;
        this.features = features;
        this.exports = exports ?? {};
    }

    /** The std modules whose exports importing module (e.g. "common.fs") makes visible. */
    visibleModules(module: string): Set<string> {
        const visible = new Set<string>();
        const pending = [module];
        while (pending.length) {
            const current = pending.pop()!;
            if (!visible.has(current)) {
                visible.add(current);
                pending.push(...(this.exports[current] ?? []));
            }
        }
        return visible;
    }

    lookup(name: string): StdlibSymbol[] {
        return this.byName.get(name) ?? [];
    }

    /** Picks the most plausible symbol named name, preferring callables before a "(". */
    choose(name: string, nextValue: string | null): StdlibSymbol | null {
        return chooseSymbol(this.lookup(name), nextValue);
    }
}

export function chooseSymbol(
    candidates: StdlibSymbol[],
    nextValue: string | null
): StdlibSymbol | null {
    if (!candidates.length) return null;
    const isCallable = (c: StdlibSymbol) => c.kind === "function" || c.kind === "predicate";
    const preferred = candidates.find((c) => (nextValue === "(" ? isCallable(c) : !isCallable(c)));
    return preferred ?? candidates[0]!;
}

export function builtInType(name: string): StdlibSymbol | null {
    return BUILT_IN_TYPES.has(name) ? { name, kind: "type" } : null;
}

let cached: StdlibIndex | undefined;

export function stdlib(): StdlibIndex {
    if (cached) return cached;
    const metadata = rawMetadata as unknown as {
        enums: { name: string; members: EnumMember[] }[];
        features: FeatureMetadata[];
        exports?: Record<string, string[]>;
    };
    const enums = new Map(metadata.enums.map((entry) => [entry.name, entry.members]));
    const features = new Map(
        metadata.features.map((entry) => [
            entry.name,
            {
                name: entry.name,
                fields: entry.fields,
                module: entry.module ?? null,
                signature: entry.signature ?? null,
                description: entry.description ?? null
            }
        ])
    );
    cached = new StdlibIndex(
        rawSymbols as unknown as StdlibSymbol[],
        enums,
        features,
        metadata.exports ?? null
    );
    return cached;
}

export function topLevelFields(feature: FeatureMetadata): FeatureField[] {
    return feature.fields.filter((field) => !field.nestedPath?.length);
}

/** Merges fields with the same name and path, keeping the first known value of each attribute. */
export function dedupeFields(fields: FeatureField[]): FeatureField[] {
    const merged = new Map<string, { key: [string, string]; field: FeatureField }>();
    for (const field of fields) {
        const key: [string, string] = [(field.nestedPath ?? []).join("."), field.name];
        const id = key.join("\u0000");
        const existing = merged.get(id)?.field;
        if (existing === undefined) {
            merged.set(id, { key, field });
            continue;
        }
        merged.set(id, {
            key,
            field: {
                ...field,
                type: existing.type ?? field.type,
                label: existing.label ?? field.label,
                description: existing.description ?? field.description,
                required: existing.required ?? field.required
            }
        });
    }
    return [...merged.values()]
        .sort((a, b) => compareTuples(a.key, b.key))
        .map(({ field }) => field);
}
