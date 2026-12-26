/**
 * FRCDesignLib's parts, for the tables of features declaring them for FRCDesignApp's Auto Assembly.
 *
 * A definition keeps a snapshot of the library parts it declares (`vendor/frcdesign-*.json`, written by `fetch` from
 * FRCDesign's public API, never by `fs gen`), and turns each into a `Product` (`core/autoAssembly.fs`) with `product`:
 * its Part Studio by document and tab, with no version, and its configuration by parameter and option ids. Options are
 * named as the library names them, so a table reads as the library does.
 */

import type { Files } from "../util/files.ts";
import { dirname } from "../util/path.ts";
import { dumpJson, parseJson } from "../util/py-json.ts";

export const LIBRARY_API = "https://app.frcdesign.org/api";
export const LIBRARY = "frc-design-lib";

export class LibraryError extends Error {}

export interface LibraryOption {
    id: string;
    name: string;
}

export interface LibraryParameter {
    id: string;
    name: string;
    type: string;
    default: string | null;
    options: LibraryOption[];
}

export interface LibraryRecord {
    values?: Record<string, string>;
    name: string;
    partNumber?: string;
}

export interface LibraryPart {
    name: string;
    documentId: string;
    elementId: string;
    elementType: string;
    /** Who sells it, for a part fetched with its group. */
    vendors?: string[];
    parameters: LibraryParameter[];
    records?: LibraryRecord[];
}

export interface Snapshot {
    source: string;
    parts: LibraryPart[];
}

async function getJson(url: string): Promise<any> {
    const response = await fetch(url, { headers: { "User-Agent": "robot-code fs_cli.library" }, signal: AbortSignal.timeout(60_000) });
    if (!response.ok) throw new LibraryError(`${url}: ${response.status} ${await response.text()}`);
    return response.json();
}

async function fetchLibrary(): Promise<[version: string, library: any]> {
    const version = (await getJson(`${LIBRARY_API}/library-version/library/${LIBRARY}`)).version;
    return [version, await getJson(`${LIBRARY_API}/library-data/library/${LIBRARY}?v=${version}`)];
}

/** An insertable's document, tab, configuration parameters and records. */
async function fetchPart(insertableId: string, insertable: any, version: string): Promise<LibraryPart> {
    const configuration = await getJson(`${LIBRARY_API}/configuration/insertable/${insertableId}?v=${version}`);
    return {
        name: insertable.name,
        documentId: insertable.documentId,
        elementId: insertable.elementId,
        elementType: insertable.elementType,
        parameters: (configuration.parameters || []).map((parameter: any) => ({
            id: parameter.id,
            name: parameter.name,
            type: parameter.type,
            default: parameter.default ?? null,
            options: (parameter.options ?? []).map((option: any) => ({ id: option.id, name: option.name }))
        })),
        // Each configuration the library indexed, by the options it sets apart from the defaults
        records: (configuration.records || []).map((record: any) =>
            Object.fromEntries(
                ["values", "name", "partNumber"]
                    .filter((key) => record[key] !== undefined && record[key] !== null)
                    .map((key) => [key, record[key]])
            )
        )
    };
}

function snapshotSource(version: string): string {
    return `${LIBRARY_API}/configuration/insertable/{id}?v=${version} (${LIBRARY})`;
}

/**
 * The library parts named (exactly, as FRCDesign lists them), as a snapshot: each one's document, tab and
 * configuration parameters. Fails on a name the library doesn't have.
 */
export async function fetchSnapshot(names: readonly string[]): Promise<Snapshot> {
    const [version, library] = await fetchLibrary();
    const byName = new Map<string, [string, any]>();
    for (const [insertableId, insertable] of Object.entries<any>(library.insertables)) {
        byName.set(insertable.name, [insertableId, insertable]);
    }
    const missing = names.filter((name) => !byName.has(name));
    if (missing.length) throw new LibraryError(`FRCDesignLib has no ${missing.join(", ")}.`);
    const parts: LibraryPart[] = [];
    for (const name of names) {
        parts.push(await fetchPart(...byName.get(name)!, version));
    }
    return { source: snapshotSource(version), parts };
}

/** The configurable parts of the library's group named, whose names `keep` takes, in its order, with their vendors. */
export async function fetchGroupSnapshot(group: string, keep: (name: string) => boolean): Promise<Snapshot> {
    const [version, library] = await fetchLibrary();
    const found = Object.values<any>(library.groups).find((each) => each.name === group);
    if (found === undefined) throw new LibraryError(`FRCDesignLib has no group ${group}.`);
    const parts: LibraryPart[] = [];
    for (const insertableId of found.insertableOrder) {
        const insertable = library.insertables[insertableId];
        if (!insertable.isConfigurable || !keep(insertable.name)) continue;
        parts.push({ ...(await fetchPart(insertableId, insertable, version)), vendors: insertable.vendors });
    }
    return { source: snapshotSource(version), parts };
}

/** A snapshot as it's written to its file. */
export function snapshotText(snapshot: Snapshot): string {
    return dumpJson(snapshot, 1) + "\n";
}

async function writeSnapshot(path: string, snapshot: Snapshot): Promise<void> {
    const fs = await import("node:fs");
    fs.mkdirSync(dirname(path), { recursive: true });
    fs.writeFileSync(path, snapshotText(snapshot));
    console.log(`Wrote ${snapshot.parts.length} parts to ${path}.`);
}

/** Writes the library parts named to a snapshot at `path` (see `fetchSnapshot`). */
export async function fetchTo(path: string, names: readonly string[]): Promise<void> {
    await writeSnapshot(path, await fetchSnapshot(names));
}

/** Writes a group's parts to a snapshot at `path` (see `fetchGroupSnapshot`). */
export async function fetchGroupTo(path: string, group: string, keep: (name: string) => boolean): Promise<void> {
    await writeSnapshot(path, await fetchGroupSnapshot(group, keep));
}

export { fetchTo as fetch };

/** A snapshot's parts, by name. */
export function load(files: Files, path: string): Record<string, LibraryPart> {
    const snapshot = parseJson(files.readText(path)) as Snapshot;
    return Object.fromEntries(snapshot.parts.map((part) => [part.name, part]));
}

export interface NamedRecord {
    name: string;
    partNumber: string | undefined;
    options: Record<string, string>;
}

/** A part's indexed configurations, each with every parameter's option named (as `product` takes them). */
export function records(part: LibraryPart): NamedRecord[] {
    return (part.records ?? []).map((record) => {
        const options: Record<string, string> = {};
        for (const parameter of part.parameters) {
            if (parameter.type !== "enum") continue;
            const optionId = record.values?.[parameter.id] ?? parameter.default;
            const option = parameter.options.find((each) => each.id === optionId);
            if (option !== undefined) options[parameter.name] = option.name;
        }
        return { name: record.name, partNumber: record.partNumber, options };
    });
}

function fsString(value: string): string {
    return dumpJson(value);
}

/**
 * A `Product`'s FeatureScript value: the library part `name`, with each of `options` (a parameter's name to an option's
 * name, both as the library names them) set, and the rest at their defaults.
 *
 * @param label Its name for Auto Assembly bodies and messages; the part's own name by default.
 */
export function product(
    parts: Readonly<Record<string, LibraryPart>>,
    name: string,
    options: Readonly<Record<string, string>> = {},
    { label }: { label?: string } = {}
): string {
    const part = parts[name];
    if (part === undefined) {
        throw new LibraryError(`The snapshot has no ${name}; add it to the definition's fetch, and fetch again.`);
    }
    const configuration: [string, string][] = [];
    for (const [parameterName, optionName] of Object.entries(options)) {
        const parameter = part.parameters.find((each) => each.name === parameterName);
        if (parameter === undefined) throw new LibraryError(`${name} has no parameter ${parameterName}.`);
        const option = parameter.options.find((each) => each.name === optionName);
        if (option === undefined) {
            const offered = parameter.options.map((each) => each.name).join(", ");
            throw new LibraryError(`${name}'s ${parameterName} has no option ${optionName} (it offers ${offered}).`);
        }
        const existing = configuration.findIndex(([id]) => id === parameter.id);
        if (existing >= 0) configuration[existing] = [parameter.id, option.id];
        else configuration.push([parameter.id, option.id]);
    }
    const entries = configuration.map(([key, value]) => `${fsString(key)} : ${fsString(value)}`).join(", ");
    return (
        `{ "documentId" : ${fsString(part.documentId)}, "elementId" : ${fsString(part.elementId)}, ` +
        `"configuration" : {${entries ? " " + entries + " " : ""}}, "name" : ${fsString(label || name)} }`
    );
}
