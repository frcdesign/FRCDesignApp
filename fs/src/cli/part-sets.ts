// What every part set's definition (`featurescripts/<set>/<set>Tables.ts`) builds its tables, studios and manifest
// from: see docs/featurescripts/parts.md.
import { type ConfiguredStudio, Input, type Location, Option } from "./configured-studios.ts";
import { type Enum, string } from "./tables.ts";

/** A part's choices, one value per column of its set's table. */
export type Key = readonly string[];

export const keyOf = (key: readonly unknown[]): string => key.map(String).join("\u0000");

// FeatureScript

/** A FeatureScript map literal, one entry a line, its closing brace indented `indent` spaces. */
export function fsMap(entries: readonly (readonly [string, string])[], indent = 0): string {
    const pad = " ".repeat(indent);
    return "{\n" + entries.map(([key, value]) => `${pad}    ${key} : ${value}`).join(",\n") + `\n${pad}}`;
}

/** A FeatureScript map literal on one line, keyed by `values`' keys as strings. */
export function fsFields(values: Record<string, string>): string {
    const entries = Object.entries(values);
    if (!entries.length) return "{}";
    return "{ " + entries.map(([key, value]) => `${string(key)} : ${value}`).join(", ") + " }";
}

/** A map of maps, keyed at each level by that level's enum, from a table keyed by tuples of their values. */
export function nested<T>(
    table: readonly (readonly [readonly unknown[], T])[],
    enums: readonly Enum[],
    render: (value: T) => string = String,
    indent = 0
): string {
    const groups = new Map<string, [readonly unknown[], T][]>();
    for (const [key, value] of table) {
        const first = String(key[0]);
        if (!groups.has(first)) groups.set(first, []);
        groups.get(first)!.push([key.slice(1), value]);
    }
    const entries = [...groups].map(([first, rest]): [string, string] => [
        enums[0]!.get(first),
        enums.length === 1 ? render(rest.find(([key]) => key.length === 0)![1]) : nested(rest, enums.slice(1), render, indent + 4)
    ]);
    return fsMap(entries, indent);
}

// Studios

export interface ListInputSpec {
    id: string;
    name: string;
    enumeration: Enum;
    default: string;
    /** The feature's parameter it sets; `id` by default. */
    parameter?: string;
    /** Values offered first, before the rest of `enumeration`'s in its order. */
    order?: readonly string[];
}

/** An input offering every value of its enum, for a `LookupTable` to narrow to what's made (`table.input`). */
export function listInput(spec: ListInputSpec): Input {
    const { enumeration } = spec;
    const first = spec.order ?? [];
    const values = [...first, ...enumeration.values.filter((value) => !first.includes(value))];
    const options = values.map((value) => new Option({ id: value, name: enumeration.names![value]!, value }));
    return new Input({
        id: spec.id,
        name: spec.name,
        parameter: spec.parameter ?? spec.id,
        options,
        enumName: enumeration.name,
        default: spec.default
    });
}

// FRCDesign's manifest

/** What FRCDesign reads of one configuration of a studio. */
export interface PartRecord {
    readonly values: Record<string, string>;
    readonly name: string;
    manifest(): Record<string, unknown>;
}

/** A record's manifest: its choices, then its part's properties, those `undefined` left out. */
export function partManifest(values: Record<string, string>, properties: Record<string, unknown>): Record<string, unknown> {
    return { values, ...Object.fromEntries(Object.entries(properties).filter(([, value]) => value !== undefined)) };
}

/** Each studio's manifest, where it was last released, and its records' manifests. */
export function studiosManifest(
    studios: Readonly<Record<string, ConfiguredStudio>>,
    records: Readonly<Record<string, { values(): readonly PartRecord[] }>>,
    locations: Readonly<Record<string, Location>>
): Record<string, unknown> {
    return Object.fromEntries(
        Object.entries(studios).map(([name, studio]) => [
            name,
            {
                ...studio.manifest(),
                location: locations[name] ?? null,
                records: records[name]!.values().map((record) => record.manifest())
            }
        ])
    );
}

/** `vendor`'s values, or those of `ids`, each with its name. */
export function vendorsManifest(vendor: Enum, ids: readonly string[] = vendor.values): { id: string; name: string }[] {
    return ids.map((id) => ({ id, name: vendor.names![id]! }));
}
