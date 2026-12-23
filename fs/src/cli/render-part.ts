/**
 * Rendering one configuration of a released part set from its render source alone: the half of `fs render` that runs
 * anywhere, so FRCDesignApp's browser Web Worker and its renderer Container draw exactly what the command draws. Load
 * brepkit first (`setGeometryKernel`). See docs/featurescripts/rendering.md.
 */

import { BuildError, buildFeature, type FeatureStatus, featureStatus } from "../eval/build-part.ts";
import type { GeometryModel } from "../eval/geometry.ts";
import { Evaluator } from "../eval/index.ts";
import { MemoryFiles } from "../util/files.ts";
import {
    type Combination,
    ConfiguredStudio,
    type ConfiguredStudioFields,
    type Input,
    inputShows,
    reviveStudio,
    shows
} from "./configured-studios.ts";
import { type PageMesh, pageMesh } from "./page-mesh.ts";
import { highlightMesh, highlightsOf, meshPart, metadata, type PartMesh } from "./part-mesh.ts";
import { stepFile } from "./part-step.ts";
import { png, render } from "./raster.ts";
import type { PartFileKind } from "./renderer-version.ts";

export { PART_FILE_KINDS, type PartFileKind, RENDERER_VERSION } from "./renderer-version.ts";

export class RenderError extends Error {}

/** The feature's own error for a configuration, for its user: what Onshape would show. */
export class FeatureError extends RenderError {
    constructor(
        message: string,
        /** Its parameters are the inputs shown that set them. */
        readonly status: FeatureStatus,
        /** What it shows of what's wrong. */
        readonly mesh: PartMesh | undefined
    ) {
        super(message);
    }

    get pageMesh(): PageMesh | undefined {
        return this.mesh && pageMesh(this.mesh);
    }
}

/**
 * The thumbnails a catalog holds of each configuration, as FRCDesignApp stores Onshape's (its `ThumbnailSize`): wide by
 * high, named `WxH` as there.
 */
export const APP_THUMBNAILS: readonly [number, number][] = [
    [300, 300],
    [70, 40]
];

/** The view thumbnails are drawn from. */
export const THUMBNAIL_VIEW = "iso";

/** What a release's part set needs to be rendered anywhere, as `fs release` writes it beside its manifest. */
export interface RenderSource {
    /** The release's folder in the parts cache: `<set>/<version>`. */
    release: string;
    /** The code folder and std's copy, from the repo root (fs.toml's `path` and `std`). */
    codeDir: string;
    stdDir: string;
    /** Every file loading the set's features reads, by path from the repo root: its FeatureScripts and std's. */
    files: Record<string, string>;
    /** Each studio, by its key in the manifest: its fields, and the Feature Studio exporting its feature. */
    studios: Record<string, { featureModule: string; studio: ConfiguredStudioFields }>;
}


export interface RenderedPart {
    files: Record<PartFileKind, Uint8Array>;
    info: Record<string, unknown>;
}

// Configurations

/**
 * A configuration of the studio: `choices` (input id to option id, or what's typed in a variable), checked against what it
 * offers, the rest at their defaults (or, where a default isn't shown with the choices, the first option that is).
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
        if (input.kind === "text") {
            combination[input.id] = choices[input.id] ?? input.defaultOption;
            continue;
        }
        if (input.kind === "variable") {
            const typed = choices[input.id] ?? input.defaultOption;
            if (!input.takes(typed)) throw new RenderError(`${input.id}=${typed} isn't an integer from ${input.min} to ${input.max}`);
            combination[input.id] = String(Number(typed));
            continue;
        }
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
    if (input.kind === "variable") return String(Number(chosen));
    if (input.kind === "text") return JSON.stringify(chosen);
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
            // What's typed in can hold any character
            .map((value) => value.replace(/[^\w.]+/g, "_"))
            .join("-") || "default"
    );
}

// Building and drawing

/** Builds a configuration of the feature in `featureModule`, returning its Part Studio's model. */
export function buildStudio(evaluator: Evaluator, featureModule: string, studio: ConfiguredStudio, combination: Combination): GeometryModel {
    try {
        return buildFeature(evaluator, featureModule, studio.feature, featureDefinition(studio, combination));
    } catch (caught) {
        if (!(caught instanceof BuildError)) throw caught;
        const message = `${studio.name} ${configurationName(studio, combination)}: ${caught.message}`;
        if (caught.reported === undefined) throw new RenderError(message);
        const { status, model } = caught.reported;
        try {
            const highlights = highlightsOf(model, studio.feature);
            throw new FeatureError(message, inputStatus(studio, combination, status), highlights && highlightMesh(highlights));
        } finally {
            model.solids.dispose();
        }
    }
}

/** A status whose parameters are the configuration's inputs, those it shows: another is set where nobody can see it. */
function inputStatus(studio: ConfiguredStudio, combination: Combination, status: FeatureStatus): FeatureStatus {
    const inputs = studio.configuredInputs().filter((input) => input.id in combination && status.parameters.includes(input.parameter));
    return { ...status, parameters: inputs.map((input) => input.id) };
}

/** The warning or info a configuration built with; none where the feature reported nothing. */
export function builtStatus(evaluator: Evaluator, model: GeometryModel, studio: ConfiguredStudio, combination: Combination): FeatureStatus | undefined {
    const status = featureStatus(evaluator, model, studio.feature);
    return status && inputStatus(studio, combination, status);
}

/**
 * A built configuration's files: its thumbnails from `THUMBNAIL_VIEW`, its STEP file, its metadata, and its mesh, with
 * what its feature says of it.
 */
export function partFiles(model: GeometryModel, feature?: string, status?: FeatureStatus): RenderedPart {
    const mesh = meshPart(model);
    const highlights = status === undefined || feature === undefined ? undefined : highlightsOf(model, feature);
    const info = metadata(model);
    const thumbnail = ([width, height]: readonly [number, number]) => png(render(mesh, THUMBNAIL_VIEW, width, height));
    return {
        files: {
            "300x300": thumbnail(APP_THUMBNAILS[0]!),
            "70x40": thumbnail(APP_THUMBNAILS[1]!),
            step: stepFile(model),
            json: new TextEncoder().encode(JSON.stringify(info, null, 4) + "\n"),
            mesh: new TextEncoder().encode(JSON.stringify(pageMesh({ ...mesh, highlights }, status)))
        },
        info
    };
}

// From a render source

export { reviveStudio };

// fs.toml has to name a backend document; rendering reads none
const PLACEHOLDER_DOCUMENT = `https://cad.onshape.com/documents/${"0".repeat(24)}/w/${"0".repeat(24)}`;

/** An evaluator reading only the source's files, with brepkit's geometry. */
export function sourceEvaluator(source: RenderSource): Evaluator {
    const toml =
        `path = ${JSON.stringify(source.codeDir)}\nstd = ${JSON.stringify(source.stdDir)}\nbackend = "source"\n` +
        `[documents.source]\nrole = "backend"\nurl = "${PLACEHOLDER_DOCUMENT}"\n`;
    return new Evaluator(new MemoryFiles({ ...source.files, "fs.toml": toml }, "/"), "/", { geometry: true });
}

/** Renders one configuration of the source's studio `key`: `choices` by input id, the rest at their defaults. */
export function renderPart(
    evaluator: Evaluator,
    source: RenderSource,
    key: string,
    choices: Readonly<Record<string, string>>
): RenderedPart {
    const entry = source.studios[key];
    if (entry === undefined) throw new RenderError(`${source.release} has no studio ${JSON.stringify(key)}`);
    const studio = reviveStudio(entry.studio);
    const combination = configuration(studio, choices);
    const model = buildStudio(evaluator, `/${entry.featureModule}`, studio, combination);
    try {
        if (model.parts().length !== 1) throw new RenderError(`${studio.name} made ${model.parts().length} parts, not 1`);
        return partFiles(model, studio.feature, builtStatus(evaluator, model, studio, combination));
    } finally {
        // Its WebAssembly memory, which isn't collected promptly
        model.solids.dispose();
    }
}
