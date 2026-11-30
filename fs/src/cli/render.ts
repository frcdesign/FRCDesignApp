/** Offline FeatureScript part rendering, ported to the TypeScript evaluator. */

import { Evaluator } from "../eval/index.ts";
import { symbolValue } from "../eval/interpreter.ts";
import { geometryModel, type GeometryModel, type MeshShape } from "../eval/geometry.ts";
import { readText, rglob, writeText, mkdirs } from "../util/node-io.ts";
import { nodeFiles } from "../util/node-files.ts";
import { join } from "../util/path.ts";
import { type Config, type PartSet } from "./config.ts";
import { configuredStudios, type Combination, type ConfiguredStudio, type Input } from "./configured-studios.ts";
import { loadDefinition } from "./definitions.ts";

export class RenderError extends Error {}

export interface StudioRef {
    partSet: PartSet;
    studio: ConfiguredStudio;
    featureModule: string;
}

function definitionPath(config: Config, partSet: PartSet): string {
    if (partSet.definition === null) throw new RenderError(`${partSet.name} has no TypeScript definition`);
    return join(config.codeDir, partSet.folder, partSet.definition);
}

function featureModule(config: Config, partSet: PartSet, feature: string): string {
    const folder = join(config.codeDir, partSet.folder);
    const found = rglob(folder, (name) => name.endsWith(".fs")).find((path) =>
        new RegExp(`\\bexport\\s+const\\s+${feature.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&")}\\s*=`).test(readText(path))
    );
    if (found === undefined) throw new RenderError(`No FeatureScript in ${partSet.folder} exports ${feature}`);
    return found;
}

export async function partSetStudios(config: Config, partSetName?: string): Promise<StudioRef[]> {
    const sets = partSetName === undefined ? config.parts : config.parts.filter((part) => part.name === partSetName);
    if (!sets.length) throw new RenderError(`No part set ${JSON.stringify(partSetName)}: ${config.parts.map((part) => part.name).join(", ")}`);
    const refs: StudioRef[] = [];
    for (const partSet of sets) {
        const path = definitionPath(config, partSet);
        const stat = nodeFiles.stat(path);
        const definition = await loadDefinition(path, stat?.key);
        for (const studio of configuredStudios(definition)) {
            refs.push({ partSet, studio, featureModule: featureModule(config, partSet, studio.feature) });
        }
    }
    return refs;
}

function quantity(value: string): string {
    const match = /^\s*([-+]?\d*\.?\d+(?:e[-+]?\d+)?)\s*(in|inch|mm|cm|m|ft|deg|rad)\s*$/i.exec(value);
    if (match === null) throw new RenderError(`Can't read the quantity ${JSON.stringify(value)}`);
    const units: Record<string, string> = { in: "inch", inch: "inch", mm: "millimeter", cm: "centimeter", m: "meter", ft: "foot", deg: "degree", rad: "radian" };
    return `${match[1]} * ${units[match[2]!.toLowerCase()]}`;
}

function expression(input: Input, chosen: string): string {
    if (input.kind === "boolean" || input.kind === "switch") return chosen === "true" ? "true" : "false";
    const option = input.options.find((item) => item.id === chosen);
    if (option === undefined) throw new RenderError(`${input.id}=${chosen} isn't an offered option`);
    return input.kind === "enum" ? `${input.enumName}.${option.value}` : quantity(option.value);
}

export function parseChoices(values: readonly string[]): Record<string, string> {
    const choices: Record<string, string> = {};
    for (const value of values) {
        const separator = value.indexOf("=");
        if (separator <= 0 || separator === value.length - 1) throw new RenderError(`--set takes INPUT=OPTION, not ${JSON.stringify(value)}`);
        choices[value.slice(0, separator).trim()] = value.slice(separator + 1).trim();
    }
    return choices;
}

export function configuration(studio: ConfiguredStudio, choices: Readonly<Record<string, string>> = {}): Combination {
    const offered = new Set(studio.configuredInputs().map((input) => input.id));
    for (const id of Object.keys(choices)) if (!offered.has(id)) throw new RenderError(`${studio.name} has no input ${JSON.stringify(id)}`);
    const result: Record<string, string> = {};
    for (const input of studio.configuredInputs()) {
        const selected = choices[input.id] ?? input.defaultOption;
        const allowed = input.kind === "boolean" ? ["false", "true"] : input.options.map((option) => option.id);
        if (!allowed.includes(selected)) throw new RenderError(`${input.id}=${selected} isn't offered`);
        result[input.id] = selected;
    }
    return result;
}

function name(studio: ConfiguredStudio, combination: Combination): string {
    const ids = studio.configuredInputs().map((input) => combination[input.id]).filter((value): value is string => value !== undefined);
    return ids.join("-") || "default";
}

function featureDefinition(studio: ConfiguredStudio, combination: Combination): string {
    const fields = studio.inputs.map((input) => {
        const selected = combination[input.id] ?? input.defaultOption;
        return `${JSON.stringify(input.parameter)} : ${expression(input, selected)}`;
    });
    return `{ ${fields.join(", ")} }`;
}

function bounds(shape: MeshShape | null): { min: [number, number, number]; max: [number, number, number] } {
    if (shape === null || !shape.vertices.length) return { min: [0, 0, 0], max: [0, 0, 0] };
    const min: [number, number, number] = [...shape.vertices[0]!] as [number, number, number];
    const max: [number, number, number] = [...shape.vertices[0]!] as [number, number, number];
    for (const point of shape.vertices) for (let i = 0; i < 3; i++) {
        min[i] = Math.min(min[i]!, point[i]!);
        max[i] = Math.max(max[i]!, point[i]!);
    }
    return { min, max };
}

function mesh(model: GeometryModel): MeshShape {
    const solids = [...model.bodies.values()].filter((body) => body.bodyType === "SOLID" && body.shape !== null);
    const vertices: [number, number, number][] = [];
    const triangles: [number, number, number][] = [];
    for (const body of solids) {
        const shape = body.shape!;
        const offset = vertices.length;
        vertices.push(...shape.vertices);
        triangles.push(...shape.triangles.map(([a, b, c]) => [a + offset, b + offset, c + offset] as [number, number, number]));
    }
    return { vertices, triangles, faces: [] };
}

async function build(ref: StudioRef, combination: Combination, evaluator: Evaluator): Promise<{ model: GeometryModel; mesh: MeshShape }> {
    const module = evaluator.module(ref.featureModule);
    const symbol = module.exportedSymbol(ref.studio.feature);
    if (symbol === undefined) throw new RenderError(`${ref.featureModule} doesn't export ${ref.studio.feature}`);
    const feature = symbolValue(symbol);
    const context = evaluator.eval("newContext()", module);
    const definition = evaluator.eval(featureDefinition(ref.studio, combination), module);
    evaluator.call(feature, context, evaluator.eval("newId()", module), definition);
    const model = geometryModel(context as Parameters<typeof geometryModel>[0]);
    if (model === undefined) throw new RenderError(`${ref.partSet.name}/${ref.studio.name} created no geometry`);
    return { model, mesh: mesh(model) };
}

export async function renderCommand(config: Config, args: {
    targets: string[];
    set: string[];
    all: boolean;
    limit: number;
    output?: string;
}): Promise<number> {
    const target = args.targets[0];
    if (args.targets.length > 1) throw new RenderError("render accepts one part set or studio target at a time");
    const [partSetName, studioName] = (target ?? "").split("/", 2);
    const refs = (await partSetStudios(config, partSetName || undefined)).filter((ref) => !studioName || ref.studio.name === studioName);
    if (!refs.length) throw new RenderError(`No studio ${JSON.stringify(target)}`);
    const choices = parseChoices(args.set);
    const work = refs.flatMap((ref) => {
        const combinations = args.all ? ref.studio.combinations() : [configuration(ref.studio, choices)];
        return combinations.map((combination) => [ref, combination] as const);
    });
    if (!args.all && work.length > args.limit) throw new RenderError(`${work.length} configurations exceeds --limit ${args.limit}`);
    const output = args.output ?? join(config.root, ".fs-render", (target || "all").replaceAll("/", "-"));
    mkdirs(output);
    const evaluator = new Evaluator(nodeFiles, config.root, { geometry: true });
    const entries: Record<string, unknown>[] = [];
    for (const [ref, combination] of work) {
        const label = name(ref.studio, combination);
        const built = await build(ref, combination, evaluator);
        const file = `${ref.partSet.name}-${ref.studio.name}-${label}.json`;
        const item = { partSet: ref.partSet.name, studio: ref.studio.name, configuration: combination, bounds: bounds(built.mesh), mesh: built.mesh };
        writeText(join(output, file), JSON.stringify(item, null, 2) + "\n");
        entries.push({ ...item, file });
    }
    writeText(join(output, "index.json"), JSON.stringify({ configurations: entries }, null, 2) + "\n");
    return 0;
}

export function renderTargetHelp(): string {
    return "a part set or studio, like fasteners or bearings/bearing";
}
