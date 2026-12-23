/**
 * `fs render`: builds FeatureScript-backed parts (part sets' configurations, see docs/featurescripts/parts.md) offline,
 * with the evaluator's geometry (`fs/src/eval/geometry.ts`, brepkit), and writes what they look like and what they
 * are: a PNG of each, its metadata (`.json`: name, vendor, part number, material, mass, size, mate connectors, threads)
 * and, with `--step` or `--all`, a STEP file, and a page showing them in 3D (part-page.ts). `--all` writes every
 * configuration as a catalog, with FRCDesignApp's two thumbnail sizes and an `index.json` of them.
 *
 * No Onshape involved: see docs/featurescripts/rendering.md.
 */

import type { FeatureStatus } from "../eval/build-part.ts";
import type { GeometryModel } from "../eval/geometry.ts";
import { loadGeometryKernel } from "../eval/geometry-node.ts";
import { Evaluator } from "../eval/index.ts";
import { displayPath, mkdirs, readText, rglob, writeBytes, writeText } from "../util/node-io.ts";
import { nodeFiles } from "../util/node-files.ts";
import { dirname, join } from "../util/path.ts";
import { PICTURE_VIEWS, type AuditPart, type OpenSettings } from "./audit.ts";
import { type Config, type PartSet } from "./config.ts";
import { configuredStudios, type Combination, type ConfiguredStudio } from "./configured-studios.ts";
import { loadDefinition } from "./definitions.ts";
import { highlightsOf, meshPart, metadata, type PartMesh } from "./part-mesh.ts";
import { pageMesh } from "./page-mesh.ts";
import { type PageEntry, partPage } from "./part-page.ts";
import { stepFile } from "./part-step.ts";
import { png, render, VIEWS } from "./raster.ts";
import { APP_THUMBNAILS, buildStudio, builtStatus, configuration, configurationName, FeatureError, RenderError } from "./render-part.ts";

export { APP_THUMBNAILS, configuration, configurationName, featureDefinition, RenderError } from "./render-part.ts";

export interface StudioRef {
    partSet: PartSet;
    studio: ConfiguredStudio;
    /** The Feature Studio exporting its feature */
    featureModule: string;
}

function label(ref: StudioRef): string {
    return `${ref.partSet.name}/${ref.studio.name}`;
}

function definitionPath(config: Config, partSet: PartSet): string {
    if (partSet.definition === null) throw new RenderError(`${partSet.name} has no TypeScript definition`);
    return join(config.codeDir, partSet.folder, partSet.definition);
}

function featureModule(config: Config, partSet: PartSet, feature: string): string {
    const pattern = new RegExp(`\\bexport\\s+const\\s+${feature.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*=`);
    const found = rglob(join(config.codeDir, partSet.folder), (name) => name.endsWith(".fs"))
        .sort()
        .find((path) => pattern.test(readText(path)));
    if (found === undefined) throw new RenderError(`No Feature Studio in ${partSet.folder}/ exports ${feature}`);
    return found;
}

/** Every part set's studios (or one set's), with the Feature Studio each one's feature is in. */
export async function partSetStudios(config: Config, partSetName?: string): Promise<StudioRef[]> {
    const sets = partSetName === undefined ? config.parts : config.parts.filter((part) => part.name === partSetName);
    if (!sets.length) throw new RenderError(`No part set ${JSON.stringify(partSetName)}: there are ${config.parts.map((part) => part.name).join(", ")}`);
    const refs: StudioRef[] = [];
    for (const partSet of sets) {
        const path = definitionPath(config, partSet);
        const definition = await loadDefinition(path, nodeFiles.stat(path)?.key);
        for (const studio of configuredStudios(definition)) {
            refs.push({ partSet, studio, featureModule: featureModule(config, partSet, studio.feature) });
        }
    }
    return refs;
}

/** `SET` (each of its studios) or `SET/STUDIO`. */
async function selected(config: Config, target: string): Promise<StudioRef[]> {
    const [partSet, studio] = target.split("/", 2) as [string, string | undefined];
    const refs = await partSetStudios(config, partSet);
    if (!studio) return refs;
    const found = refs.filter((ref) => ref.studio.name === studio);
    if (!found.length) throw new RenderError(`${partSet} has no studio ${JSON.stringify(studio)}: it has ${refs.map((ref) => ref.studio.name).join(", ")}`);
    return found;
}

// Configurations

export function parseChoices(values: readonly string[]): Record<string, string> {
    const choices: Record<string, string> = {};
    for (const value of values) {
        const separator = value.indexOf("=");
        if (separator <= 0 || separator === value.length - 1) {
            throw new RenderError(`--set takes INPUT=OPTION, like size=NO_10_32, not ${JSON.stringify(value)}`);
        }
        choices[value.slice(0, separator).trim()] = value.slice(separator + 1).trim();
    }
    return choices;
}

/**
 * The configurations to render: `choices` (where the studio has those inputs) with the rest at defaults, or, for each
 * `each` input, every option of it offered with them.
 */
function combinationsFor(ref: StudioRef, choices: Readonly<Record<string, string>>, each: readonly string[]): Combination[] {
    const own = ownChoices(ref, choices);
    const base = configuration(ref.studio, own);
    const order = ref.studio.configuredInputs().map((input) => input.id);
    // Of several studios, each varies the inputs it has
    const varied = each.filter((id) => order.includes(id));
    if (!varied.length) return [base];
    const last = Math.max(...varied.map((id) => order.indexOf(id)));
    const found: Combination[] = [];
    const seen = new Set<string>();
    for (const combination of ref.studio.combinations()) {
        if (Object.entries(own).some(([id, option]) => combination[id] !== option)) continue;
        let fixed: Combination;
        try {
            fixed = configuration(ref.studio, { ...own, ...Object.fromEntries(varied.flatMap((id) => (id in combination ? [[id, combination[id]!]] : []))) });
        } catch (caught) {
            if (caught instanceof RenderError) continue;
            throw caught;
        }
        // The inputs before those varied stay at their defaults
        const kept = Object.keys(fixed).every((id) => varied.includes(id) || id in own || order.indexOf(id) > last || fixed[id] === base[id]);
        const key = JSON.stringify(fixed);
        if (kept && !seen.has(key)) {
            seen.add(key);
            found.push(fixed);
        }
    }
    return found.length ? found : [base];
}

/** Every configuration of the studio with `choices` (those it has), each with the variables typed in. */
function everyCombination(ref: StudioRef, choices: Readonly<Record<string, string>>): Combination[] {
    const own = ownChoices(ref, choices);
    if (Object.keys(own).length) configuration(ref.studio, own);
    const variables = new Set(ref.studio.configuredInputs().filter((input) => input.typed).map((input) => input.id));
    const typed = Object.fromEntries(Object.entries(own).filter(([id]) => variables.has(id)));
    return ref.studio
        .combinations()
        .filter((combination) => Object.entries(own).every(([id, option]) => variables.has(id) || combination[id] === option))
        .map((combination) => ({ ...combination, ...typed }));
}

function ownChoices(ref: StudioRef, choices: Readonly<Record<string, string>>): Record<string, string> {
    const inputs = new Set(ref.studio.configuredInputs().map((input) => input.id));
    return Object.fromEntries(Object.entries(choices).filter(([id]) => inputs.has(id)));
}

/**
 * Reports an input `--set` or `--each` names which none of the studios has (each studio uses those it has), a variable
 * `--each` names, and a variable's value out of its range.
 */
function checkInputs(refs: readonly StudioRef[], choices: Readonly<Record<string, string>>, each: readonly string[] = []): void {
    for (const input of refs.flatMap((ref) => ref.studio.configuredInputs())) {
        if (!input.typed) continue;
        if (each.includes(input.id)) throw new RenderError(`${input.id} is typed in, so it has no options for --each: --set it`);
        const value = choices[input.id];
        if (value !== undefined && !input.takes(value)) {
            throw new RenderError(`${input.id}=${value} isn't ${input.takesWhat()}`);
        }
    }
    const have = new Set(refs.flatMap((ref) => ref.studio.configuredInputs().map((input) => input.id)));
    const unknown = [...new Set([...Object.keys(choices), ...each])].filter((id) => !have.has(id));
    if (!unknown.length) return;
    const where = refs.length === 1 ? `${label(refs[0]!)} has no input` : `None of ${refs.map(label).join(", ")} has an input`;
    throw new RenderError(`${where} ${unknown.join(", ")}: ${refs.length === 1 ? "it has" : "they have"} ${[...have].sort().join(", ")}`);
}

// Building

/** Builds a configuration, returning its Part Studio's model. */
export function build(evaluator: Evaluator, ref: StudioRef, combination: Combination): GeometryModel {
    return buildStudio(evaluator, ref.featureModule, ref.studio, combination);
}

export async function geometryEvaluator(config: Config): Promise<Evaluator> {
    await loadGeometryKernel();
    return new Evaluator(nodeFiles, config.root, { geometry: true });
}

/** A part's mesh, with what its feature's warning or info highlights. */
function highlightedMesh(model: GeometryModel, ref: StudioRef, status: FeatureStatus | undefined): PartMesh {
    return { ...meshPart(model), highlights: status && highlightsOf(model, ref.studio.feature) };
}

/**
 * Writes a built configuration's files into `output` as `stem` and `.json` (its metadata), the PNGs (with
 * `thumbnails`, each `stem.WxH.png`, of the first view; else one `stem.png`, with its mate connectors), and with
 * `step`, `.step`. Returns its
 * files by kind (`WxH`, `png`, `step`, `json`) and its metadata.
 */
export function writeConfiguration(
    model: GeometryModel,
    output: string,
    stem: string,
    options: { view: string; size: number; step: boolean; thumbnails?: readonly [number, number][] },
    mesh: PartMesh = meshPart(model)
): { files: Record<string, string>; info: Record<string, unknown>; mesh: PartMesh } {
    const info = metadata(model);
    const files: Record<string, string> = {};
    mkdirs(dirname(join(output, stem)));
    for (const [width, height] of options.thumbnails ?? [[options.size, options.size] as const]) {
        const kind = options.thumbnails ? `${width}x${height}` : "png";
        const file = options.thumbnails ? `${stem}.${kind}.png` : `${stem}.png`;
        writeBytes(join(output, file), png(render(mesh, options.view, width, height, undefined, options.thumbnails ? 0 : options.size / 640)));
        files[kind] = file;
    }
    if (options.step) {
        writeBytes(join(output, `${stem}.step`), stepFile(model));
        files.step = `${stem}.step`;
    }
    writeText(join(output, `${stem}.json`), JSON.stringify(info, null, 4) + "\n");
    files.json = `${stem}.json`;
    return { files, info, mesh };
}

/** Its choices by name: each input's and its option's. */
function choiceNames(ref: StudioRef, combination: Combination): [string, string][] {
    return ref.studio.configuredInputs().flatMap((input): [string, string][] => {
        const option = combination[input.id];
        if (option === undefined) return [];
        if (input.kind === "boolean") return [[input.name, option === "true" ? "Yes" : "No"]];
        return [[input.name, input.options.find((each) => each.id === option)?.name ?? option]];
    });
}

/** A configuration as the viewer page shows it, but what was made of it. */
function pageHeading(ref: StudioRef, combination: Combination): Omit<PageEntry, "metadata" | "mesh"> {
    const name = configurationName(ref.studio, combination);
    return {
        key: `${label(ref)}:${name}`,
        label: name,
        studio: `${ref.partSet.title} · ${ref.studio.tabName}`,
        target: label(ref),
        configuration: combination,
        choices: choiceNames(ref, combination)
    };
}

/** A built configuration as the viewer page shows it. */
export function pageEntry(model: GeometryModel, ref: StudioRef, combination: Combination, status?: FeatureStatus, mesh?: PartMesh): PageEntry {
    return {
        ...pageHeading(ref, combination),
        metadata: { ...metadata(model), partSet: ref.partSet.name, studio: ref.studio.name, configuration: combination },
        mesh: pageMesh(mesh ?? highlightedMesh(model, ref, status), status)
    };
}

/** A configuration its feature refused, as the viewer page shows it: the error, and the bodies it shows. */
function errorEntry(error: FeatureError, ref: StudioRef, combination: Combination): PageEntry {
    const mesh = error.pageMesh;
    const [lo, hi] = mesh.bounds;
    return {
        ...pageHeading(ref, combination),
        metadata: { parts: [], mateConnectors: [], bounds: { size: hi.map((end, axis) => end - lo[axis]!) } },
        mesh
    };
}

/** Builds a configuration for the viewer page: its part, or the error its feature reports of it. */
function buildEntry(evaluator: Evaluator, ref: StudioRef, combination: Combination): PageEntry {
    try {
        const model = build(evaluator, ref, combination);
        return pageEntry(model, ref, combination, builtStatus(evaluator, model, ref.studio, combination));
    } catch (caught) {
        if (caught instanceof FeatureError) return errorEntry(caught, ref, combination);
        throw caught;
    }
}

/** The viewer page's title: its part sets', and its studio's when there's one. */
function pageTitle(refs: readonly StudioRef[]): string {
    const sets = [...new Set(refs.map((ref) => ref.partSet.title))].join(" & ");
    const studios = [...new Set(refs.map((ref) => ref.studio.tabName))];
    return studios.length === 1 && !sets.includes(studios[0]!) ? `${sets} ${studios[0]}` : sets;
}

// The command

export interface RenderArgs {
    targets: string[];
    set: string[];
    each?: string[];
    all: boolean;
    checkAll: boolean;
    step: boolean;
    view: string;
    size: number;
    limit: number;
    output?: string | undefined;
    /** Write the page as an Artifact's, its data in parts.json */
    artifact?: boolean;
    noPage?: boolean;
    title?: string | undefined;
}

export async function renderCommand(config: Config, args: RenderArgs): Promise<number> {
    let targets = args.targets;
    if (!targets.length) {
        if (!(args.all || args.checkAll)) {
            throw new RenderError(`Name a part set (or a studio, like fasteners/screw) to render: there are ${config.parts.map((part) => part.name).join(", ")}`);
        }
        targets = config.parts.map((part) => part.name);
    }
    if (VIEWS[args.view] === undefined) throw new RenderError(`No view ${JSON.stringify(args.view)}: there are ${Object.keys(VIEWS).join(", ")}`);
    const refs: StudioRef[] = [];
    for (const target of targets) refs.push(...(await selected(config, target)));
    const choices = parseChoices(args.set);
    const each = args.each ?? [];
    checkInputs(refs, choices, each);
    const evaluator = await geometryEvaluator(config);
    if (args.checkAll) return checkAll(evaluator, refs);

    const work = refs.flatMap((ref) => {
        const found = args.all ? everyCombination(ref, choices) : combinationsFor(ref, choices, each);
        return found.map((combination) => [ref, combination] as const);
    });
    if (!args.all && work.length > args.limit) {
        throw new RenderError(`That's ${work.length} configurations; render at most ${args.limit} at a time (--limit), or narrow it with --set (or render them all as a catalog, with --all)`);
    }
    const output = args.output ?? join(config.root, ".fs-render", args.targets.map((target) => target.replaceAll("/", "-")).join("-") || "all");
    mkdirs(output);
    const catalog: Record<string, unknown>[] = [];
    const entries: PageEntry[] = [];
    let failed = 0;
    const started = Date.now();
    for (const [ref, combination] of work) {
        const name = configurationName(ref.studio, combination);
        // A catalog's files are in SET/STUDIO/; a single render's beside each other
        const stem = args.all ? `${ref.partSet.name}/${ref.studio.name}/${name}` : `${ref.partSet.name}-${ref.studio.name}-${name}`;
        const began = Date.now();
        let model: GeometryModel;
        try {
            model = build(evaluator, ref, combination);
        } catch (caught) {
            if (!(caught instanceof RenderError)) throw caught;
            console.log(`FAILED ${caught.message}`);
            failed++;
            if (args.all || !(caught instanceof FeatureError) || caught.mesh === undefined) continue;
            mkdirs(output);
            writeBytes(join(output, `${stem}.png`), png(render(caught.mesh, args.view, args.size)));
            if (!args.noPage) entries.push(errorEntry(caught, ref, combination));
            continue;
        }
        const status = builtStatus(evaluator, model, ref.studio, combination);
        if (status) console.log(`${status.type} ${ref.studio.name} ${name}: ${status.message}`);
        // A catalog's thumbnails are of the part alone
        const mesh = highlightedMesh(model, ref, args.all ? undefined : status);
        const { files, info } = writeConfiguration(
            model,
            output,
            stem,
            {
                view: args.view,
                size: args.size,
                step: args.step || args.all,
                ...(args.all ? { thumbnails: APP_THUMBNAILS } : {})
            },
            mesh
        );
        const part = ((info.parts as Record<string, unknown>[])[0] ?? {}) as { name?: string; partNumber?: string; mass?: number };
        if (args.all) {
            catalog.push({ partSet: ref.partSet.name, studio: ref.studio.name, configuration: combination, name: part.name, partNumber: part.partNumber, files });
            if (catalog.length % 100 === 0) console.log(`${catalog.length} of ${work.length} (${seconds(started)})`);
            continue;
        }
        const mass = part.mass ? `, ${(part.mass * 1000).toFixed(2)} g` : "";
        console.log(`${label(ref)} ${name}: ${part.name ?? ""}${mass} (${((Date.now() - began) / 1000).toFixed(1)}s)`);
        catalog.push({ partSet: ref.partSet.name, studio: ref.studio.name, configuration: combination, files });
        if (!args.noPage) entries.push(pageEntry(model, ref, combination, status, mesh));
    }
    if (args.all) {
        const index = {
            inputs: Object.fromEntries(refs.map((ref) => [label(ref), ref.studio.configuredInputs().map((input) => input.id)])),
            configurations: catalog
        };
        writeText(join(output, "index.json"), JSON.stringify(index, null, 4) + "\n");
        console.log(`Wrote ${catalog.length} configuration${catalog.length === 1 ? "" : "s"} and their index.json to ${displayPath(output)}/ (${seconds(started)})`);
    } else {
        console.log(`Wrote ${catalog.length} configuration${catalog.length === 1 ? "" : "s"} to ${displayPath(output)}/`);
        if (entries.length) {
            const { page, data } = partPage(args.title ?? pageTitle(refs), entries, { artifact: args.artifact ?? false });
            writeText(join(output, "index.html"), page);
            if (data !== undefined) {
                writeText(join(output, "parts.json"), data);
                console.log(`Wrote ${displayPath(join(output, "index.html"))}, an Artifact's page: publish it with parts.json beside it`);
            } else {
                console.log(`Wrote ${displayPath(join(output, "index.html"))}`);
            }
        }
    }
    return failed ? 1 : 0;
}

function seconds(since: number): string {
    return `${Math.round((Date.now() - since) / 1000)}s`;
}

/** Builds every configuration, reporting those that fail and why. */
function checkAll(evaluator: Evaluator, refs: readonly StudioRef[]): number {
    let failedTotal = 0;
    for (const ref of refs) {
        const started = Date.now();
        const failures: [string, string][] = [];
        const combinations = ref.studio.combinations();
        for (const combination of combinations) {
            const name = configurationName(ref.studio, combination);
            try {
                const parts = build(evaluator, ref, combination).parts().length;
                if (parts !== 1) failures.push([name, `made ${parts} parts, not 1`]);
            } catch (caught) {
                if (!(caught instanceof RenderError)) throw caught;
                failures.push([name, caught.message.split(": ").slice(1).join(": ")]);
            }
        }
        failedTotal += failures.length;
        console.log(`${label(ref)}: ${combinations.length} configurations, ${failures.length} failed (${seconds(started)})`);
        const counts = new Map<string, string[]>();
        for (const [name, message] of failures) counts.set(message, [...(counts.get(message) ?? []), name]);
        for (const [message, names] of [...counts].sort((a, b) => b[1].length - a[1].length)) {
            console.log(`  ${names.length}x ${message.split("\n")[0]}  e.g. ${names.slice(0, 3).join(", ")}`);
        }
    }
    return failedTotal ? 1 : 0;
}

// The parts `fs audit` and VS Code's preview show

/** The studios of the part sets using a feature the Feature Studio at `path` defines (or `feature`). */
export async function featureStudios(config: Config, path: string, feature?: string | null): Promise<StudioRef[]> {
    const resolved = nodeFiles.resolve(path);
    const sets = config.parts.filter(
        (partSet) => partSet.definition !== null && resolved.startsWith(nodeFiles.resolve(join(config.codeDir, partSet.folder)) + "/")
    );
    const refs: StudioRef[] = [];
    for (const partSet of sets) refs.push(...(await partSetStudios(config, partSet.name)));
    return refs.filter((ref) => nodeFiles.resolve(ref.featureModule) === resolved && (feature == null || ref.studio.feature === feature));
}

/** The size of the audit page's pictures, in pixels: twice what a phone shows them at, so their mate connectors are too. */
const PICTURE_SIZE = 720;

const millimeters = (meters: number): string => String(Number((meters * 1000).toPrecision(4)));

/** What a built part is, as the audit page lists it. */
function partFacts(info: Record<string, unknown>): AuditPart["facts"] {
    const part = ((info.parts as Record<string, unknown>[])[0] ?? {}) as {
        vendor?: string;
        partNumber?: string;
        description?: string;
        material?: string;
        mass?: number;
        threads?: { size: string; external: boolean }[];
    };
    const link = /^https?:/.test(part.description ?? "") ? part.description : undefined;
    const size = (info.bounds as { size: number[] }).size;
    const mates = info.mateConnectors as { id: string }[];
    const facts: AuditPart["facts"] = [];
    if (part.vendor) facts.push(["Vendor", part.vendor]);
    if (part.partNumber) facts.push(link ? ["Part number", part.partNumber, link] : ["Part number", part.partNumber]);
    else if (link) facts.push(["Link", link.replace(/^https?:\/\/(www\.)?/, ""), link]);
    if (part.material) facts.push(["Material", part.material]);
    if (part.mass) facts.push(["Mass", `${(part.mass * 1000).toFixed(2)} g`]);
    facts.push(["Size", `${size.map(millimeters).join(" × ")} mm`]);
    if (part.threads?.length) facts.push(["Threads", part.threads.map((thread) => `${thread.size} ${thread.external ? "external" : "internal"}`).join(", ")]);
    if (mates.length) facts.push(["Mate connectors", mates.map((mate) => mate.id).join(", ")]);
    return facts;
}

function auditPart(evaluator: Evaluator, ref: StudioRef, combination: Combination): AuditPart {
    const part: AuditPart = { target: label(ref), configuration: combination, name: configurationName(ref.studio, combination), facts: [], pictures: {} };
    let model: GeometryModel;
    try {
        model = build(evaluator, ref, combination);
    } catch (caught) {
        if (!(caught instanceof RenderError)) throw caught;
        if (!(caught instanceof FeatureError)) return { ...part, status: { type: "ERROR", message: caught.message } };
        return { ...part, status: caught.status, pictures: caught.mesh ? pictures(caught.mesh) : {} };
    }
    const status = builtStatus(evaluator, model, ref.studio, combination);
    const info = metadata(model);
    return {
        ...part,
        ...(status ? { status } : {}),
        name: (info.parts as { name?: string }[])[0]?.name ?? part.name,
        facts: partFacts(info),
        pictures: pictures(highlightedMesh(model, ref, status))
    };
}

/** Each of `PICTURE_VIEWS` of a part, as a PNG's data URI. */
function pictures(mesh: PartMesh): AuditPart["pictures"] {
    return Object.fromEntries(
        PICTURE_VIEWS.map(([view]) => {
            const bytes = png(render(mesh, view, PICTURE_SIZE, PICTURE_SIZE, 2, 2));
            return [view, `data:image/png;base64,${Buffer.from(bytes).toString("base64")}`];
        })
    );
}

/**
 * For `fs audit` of a part set's Feature Studio: what each of its studios builds with `choices`, and by default, and
 * what their panels open at. A studio which doesn't offer the choices has its default alone; if none does, that's an
 * error. Undefined for any other file.
 */
export async function featureParts(
    config: Config,
    path: string,
    feature?: string | null,
    choices: Readonly<Record<string, string>> = {}
): Promise<{ parts: AuditPart[]; open: OpenSettings } | undefined> {
    const refs = await featureStudios(config, path, feature);
    if (!refs.length) return undefined;
    checkInputs(refs, choices);
    const chosen = new Map<StudioRef, Combination>();
    let refusal: RenderError | undefined;
    if (Object.keys(choices).length) {
        for (const ref of refs) {
            try {
                chosen.set(ref, configuration(ref.studio, choices));
            } catch (caught) {
                if (!(caught instanceof RenderError)) throw caught;
                refusal ??= caught;
            }
        }
        if (!chosen.size) throw refusal!;
    }
    const evaluator = await geometryEvaluator(config);
    const parts = refs.flatMap((ref) => {
        const standard = configuration(ref.studio);
        const own = chosen.get(ref);
        const combinations = own !== undefined && JSON.stringify(own) !== JSON.stringify(standard) ? [own, standard] : [standard];
        return combinations.map((combination) => auditPart(evaluator, ref, combination));
    });
    return { parts, open: Object.fromEntries([...chosen].map(([ref, combination]) => [label(ref), combination])) };
}

/** The configuration a configuration panel shows: its settings the studio offers, the rest as `configuration` picks them. */
function panelConfiguration(ref: StudioRef, settings: Readonly<Record<string, string>>): Combination {
    const chosen: Record<string, string> = {};
    for (const input of ref.studio.configuredInputs()) {
        const option = settings[input.id];
        if (option === undefined) continue;
        try {
            configuration(ref.studio, { ...chosen, [input.id]: option });
            chosen[input.id] = option;
        } catch (caught) {
            if (!(caught instanceof RenderError)) throw caught;
        }
    }
    return configuration(ref.studio, chosen);
}

/**
 * Builds the configurations VS Code's preview chooses, through the language server. It keeps its evaluator while the
 * FeatureScripts it reads are unchanged on disk, so each build after the first takes a moment.
 */
export class PartBuilder {
    private evaluator: Evaluator | undefined;
    private stamp = "";

    constructor(private readonly config: Config) {}

    private async freshEvaluator(): Promise<Evaluator> {
        const stamp = [this.config.codeDir, this.config.stdDir]
            .flatMap((root) => rglob(root, (name) => name.endsWith(".fs")))
            .map((path) => `${path}:${nodeFiles.stat(path)?.key ?? ""}`)
            .join("|");
        if (this.evaluator === undefined || stamp !== this.stamp) {
            this.evaluator = await geometryEvaluator(this.config);
            this.stamp = stamp;
        }
        return this.evaluator;
    }

    /** `target`'s (`SET/STUDIO`) configuration with a panel's `settings` (input id to option id), built, or its feature's error. */
    async build(target: string, settings: Readonly<Record<string, string>>): Promise<PageEntry> {
        const [ref] = await selected(this.config, target);
        const combination = panelConfiguration(ref!, settings);
        return buildEntry(await this.freshEvaluator(), ref!, combination);
    }
}

export function renderTargetHelp(): string {
    return "a part set or studio, like fasteners or bearings/bearing";
}
