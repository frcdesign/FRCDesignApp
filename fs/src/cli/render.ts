/**
 * `fs render`: builds FeatureScript-backed parts (part sets' configurations, see docs/featurescripts/parts.md) offline,
 * with the evaluator's geometry (`fs/src/eval/geometry.ts`, OpenCascade), and writes what they look like and what they
 * are: a PNG of each, its metadata (`.json`: name, vendor, part number, material, mass, size, mate connectors, threads)
 * and, with `--step` or `--all`, a STEP file. `--all` writes every configuration as a catalog, with FRCDesignApp's two
 * thumbnail sizes, its preview mesh, and an `index.json` its loads read (`src/backend/features/generated-parts/part-files.ts`).
 *
 * No Onshape involved: see docs/featurescripts/rendering.md.
 */

import { buildFeature, BuildError } from "../eval/build-part.ts";
import type { GeometryModel } from "../eval/geometry.ts";
import { loadGeometryKernel } from "../eval/geometry-node.ts";
import { Evaluator } from "../eval/index.ts";
import { displayPath, mkdirs, readText, rglob, writeBytes, writeText } from "../util/node-io.ts";
import { nodeFiles } from "../util/node-files.ts";
import { dirname, join } from "../util/path.ts";
import { type Config, type PartSet } from "./config.ts";
import { configuredStudios, inputShows, shows, type Combination, type ConfiguredStudio, type Input } from "./configured-studios.ts";
import { loadDefinition } from "./definitions.ts";
import { meshPart, metadata } from "./part-mesh.ts";
import { stepFile } from "./part-step.ts";
import { previewMeshFile } from "./part-preview.ts";
import { png, render, VIEWS } from "./raster.ts";

export class RenderError extends Error {}

export interface StudioRef {
    partSet: PartSet;
    studio: ConfiguredStudio;
    /** The Feature Studio exporting its feature */
    featureModule: string;
}

function label(ref: StudioRef): string {
    return `${ref.partSet.name}/${ref.studio.name}`;
}

/**
 * The thumbnails a catalog holds of each configuration, as FRCDesignApp stores Onshape's (its `ThumbnailSize`): wide by
 * high, named `WxH` as there.
 */
export const APP_THUMBNAILS: readonly [number, number][] = [
    [300, 300],
    [70, 40]
];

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
 * A configuration of the studio: `choices` (input id to option id), checked against what it offers, the rest at their
 * defaults (or, where a default isn't shown with the choices, the first option that is).
 */
export function configuration(studio: ConfiguredStudio, choices: Readonly<Record<string, string>> = {}): Combination {
    const inputs = studio.configuredInputs();
    for (const id of Object.keys(choices)) {
        if (!inputs.some((input) => input.id === id)) {
            throw new RenderError(`${studio.name} has no input ${JSON.stringify(id)}: it has ${inputs.map((input) => input.id).join(", ")}`);
        }
    }
    const combination: Record<string, string> = {};
    for (const input of inputs) {
        if (!inputShows(input, combination)) continue;
        const options = input.kind === "boolean" ? ["false", "true"] : input.options.filter((option) => shows(option, combination)).map((option) => option.id);
        if (!options.length) continue;
        const chosen = choices[input.id];
        if (chosen !== undefined) {
            if (!options.includes(chosen)) {
                throw new RenderError(`${input.id}=${chosen} isn't offered with ${JSON.stringify(combination)}: choose one of ${options.join(", ")}`);
            }
            combination[input.id] = chosen;
        } else {
            combination[input.id] = options.includes(input.defaultOption) ? input.defaultOption : options[0]!;
        }
    }
    return combination;
}

const UNITS: Record<string, string> = { in: "inch", inch: "inch", mm: "millimeter", cm: "centimeter", m: "meter", ft: "foot", deg: "degree", rad: "radian" };

/** An Onshape quantity expression (`0.5 in`, `3 mm`) as FeatureScript (`0.5 * inch`). */
function quantity(value: string): string {
    const match = /^\s*([-+]?[\d.]+(?:e[-+]?\d+)?)\s*([a-z]+)\s*$/.exec(value);
    if (match === null || UNITS[match[2]!] === undefined) throw new RenderError(`Can't read the quantity ${JSON.stringify(value)}`);
    return `${match[1]} * ${UNITS[match[2]!]}`;
}

function expression(input: Input, chosen: string): string {
    if (input.kind === "boolean" || input.kind === "switch") return chosen === "true" ? "true" : "false";
    const option = input.options.find((item) => item.id === chosen);
    if (option === undefined) throw new RenderError(`${input.id}=${chosen} isn't an offered option`);
    return input.kind === "enum" ? `${input.enumName}.${option.value}` : quantity(option.value);
}

/** The feature's parameters for a configuration, as FeatureScript expressions: a hidden input's default, a fixed input's one option. */
export function featureDefinition(studio: ConfiguredStudio, combination: Combination): Record<string, string> {
    return Object.fromEntries(studio.inputs.map((input) => [input.parameter, expression(input, combination[input.id] ?? input.defaultOption)]));
}

/** Its choices as a file name: `MCMASTER-NO_10_32-BUTTON-BLACK-IN_0_5`. */
export function configurationName(studio: ConfiguredStudio, combination: Combination): string {
    return (
        studio
            .configuredInputs()
            .flatMap((input) => combination[input.id] ?? [])
            .join("-") || "default"
    );
}

/** Every configuration of the studio with `choices` (those it has). */
function everyCombination(ref: StudioRef, choices: Readonly<Record<string, string>>): Combination[] {
    const own = ownChoices(ref, choices);
    if (Object.keys(own).length) configuration(ref.studio, own);
    return ref.studio.combinations().filter((combination) => Object.entries(own).every(([id, option]) => combination[id] === option));
}

function ownChoices(ref: StudioRef, choices: Readonly<Record<string, string>>): Record<string, string> {
    const inputs = new Set(ref.studio.configuredInputs().map((input) => input.id));
    return Object.fromEntries(Object.entries(choices).filter(([id]) => inputs.has(id)));
}

/** Reports an input `--set` names which none of the studios has (each studio uses those it has). */
function checkInputs(refs: readonly StudioRef[], choices: Readonly<Record<string, string>>): void {
    const have = new Set(refs.flatMap((ref) => ref.studio.configuredInputs().map((input) => input.id)));
    const unknown = Object.keys(choices).filter((id) => !have.has(id));
    if (!unknown.length) return;
    const where = refs.length === 1 ? `${label(refs[0]!)} has no input` : `None of ${refs.map(label).join(", ")} has an input`;
    throw new RenderError(`${where} ${unknown.join(", ")}: ${refs.length === 1 ? "it has" : "they have"} ${[...have].sort().join(", ")}`);
}

// Building

/** Builds a configuration, returning its Part Studio's model. */
export function build(evaluator: Evaluator, ref: StudioRef, combination: Combination): GeometryModel {
    try {
        return buildFeature(evaluator, ref.featureModule, ref.studio.feature, featureDefinition(ref.studio, combination));
    } catch (caught) {
        if (caught instanceof BuildError) throw new RenderError(`${label(ref)} ${configurationName(ref.studio, combination)}: ${caught.message}`);
        throw caught;
    }
}

export async function geometryEvaluator(config: Config): Promise<Evaluator> {
    await loadGeometryKernel();
    return new Evaluator(nodeFiles, config.root, { geometry: true });
}

/**
 * Writes a built configuration's files into `output` as `stem` and `.json` (its metadata), the PNGs (with
 * `thumbnails`, each `stem.WxH.png`, of the first view; else one `stem.png`), with `step`, `.step`, and with
 * `preview`, `.mesh`. Returns its files by kind (`WxH`, `png`, `step`, `mesh`, `json`) and its metadata.
 */
export function writeConfiguration(
    model: GeometryModel,
    output: string,
    stem: string,
    options: { view: string; size: number; step: boolean; preview?: boolean; thumbnails?: readonly [number, number][] }
): { files: Record<string, string>; info: Record<string, unknown> } {
    const mesh = meshPart(model);
    const info = metadata(model);
    const files: Record<string, string> = {};
    mkdirs(dirname(join(output, stem)));
    for (const [width, height] of options.thumbnails ?? [[options.size, options.size] as const]) {
        const kind = options.thumbnails ? `${width}x${height}` : "png";
        const file = options.thumbnails ? `${stem}.${kind}.png` : `${stem}.png`;
        writeBytes(join(output, file), png(render(mesh, options.view, width, height)));
        files[kind] = file;
    }
    if (options.step) {
        writeBytes(join(output, `${stem}.step`), stepFile(model));
        files.step = `${stem}.step`;
    }
    if (options.preview) {
        writeBytes(join(output, `${stem}.mesh`), previewMeshFile(mesh));
        files.mesh = `${stem}.mesh`;
    }
    writeText(join(output, `${stem}.json`), JSON.stringify(info, null, 4) + "\n");
    files.json = `${stem}.json`;
    return { files, info };
}

// The command

export interface RenderArgs {
    targets: string[];
    set: string[];
    all: boolean;
    checkAll: boolean;
    step: boolean;
    view: string;
    size: number;
    limit: number;
    output?: string | undefined;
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
    checkInputs(refs, choices);
    const evaluator = await geometryEvaluator(config);
    if (args.checkAll) return checkAll(evaluator, refs);

    const work = refs.flatMap((ref) => {
        const found = args.all ? everyCombination(ref, choices) : [configuration(ref.studio, ownChoices(ref, choices))];
        return found.map((combination) => [ref, combination] as const);
    });
    if (!args.all && work.length > args.limit) {
        throw new RenderError(`That's ${work.length} configurations; render at most ${args.limit} at a time (--limit), or narrow it with --set (or render them all as a catalog, with --all)`);
    }
    const output = args.output ?? join(config.root, ".fs-render", args.targets.map((target) => target.replaceAll("/", "-")).join("-") || "all");
    mkdirs(output);
    const catalog: Record<string, unknown>[] = [];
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
            continue;
        }
        const { files, info } = writeConfiguration(model, output, stem, {
            view: args.view,
            size: args.size,
            step: args.step || args.all,
            ...(args.all ? { thumbnails: APP_THUMBNAILS, preview: true } : {})
        });
        const part = ((info.parts as Record<string, unknown>[])[0] ?? {}) as { name?: string; partNumber?: string; mass?: number };
        if (args.all) {
            catalog.push({ partSet: ref.partSet.name, studio: ref.studio.name, configuration: combination, name: part.name, partNumber: part.partNumber, files });
            if (catalog.length % 100 === 0) console.log(`${catalog.length} of ${work.length} (${seconds(started)})`);
            continue;
        }
        const mass = part.mass ? `, ${(part.mass * 1000).toFixed(2)} g` : "";
        console.log(`${label(ref)} ${name}: ${part.name ?? ""}${mass} (${((Date.now() - began) / 1000).toFixed(1)}s)`);
        catalog.push({ partSet: ref.partSet.name, studio: ref.studio.name, configuration: combination, files });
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

export function renderTargetHelp(): string {
    return "a part set or studio, like fasteners or bearings/bearing";
}
