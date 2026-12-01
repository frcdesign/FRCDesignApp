/** The VS Code extension's feature preview: the dialog `fs ui` renders, and `fs audit`'s other sections. */

import * as fs from "node:fs";
import { ConfigError, loadConfig } from "../cli/config.ts";
import { DIALOG_PAGE_SCRIPT, SECTION_STYLE, auditSections, checkProblems, featureTables } from "../cli/audit.ts";
import { ConfigurationError, type StudioView, configurationPage } from "../cli/configurations.ts";
import { loadPartSetViews } from "../cli/configurations-node.ts";
import { partPage } from "../cli/part-page.ts";
import type { PartBuilder } from "../cli/render.ts";
import { type RenderInfo, UiError, parseFile, renderFeature } from "../cli/ui.ts";
import type { Module, Project } from "./project.ts";
import { param } from "./server.ts";
import { basename, withSuffix } from "../util/path.ts";
import { nodeFiles } from "../util/node-files.ts";

type Found = [Project, Module] | null;

/**
 * The `script` making the dialog's controls work (shared with `fs audit`'s page), the `style` of its sections, and the
 * `partsPage`, the viewer a part set's preview shows its parts in, empty until `buildPart`'s parts are posted to it.
 */
export function previewPage(): Record<string, string> {
    return { script: DIALOG_PAGE_SCRIPT, style: SECTION_STYLE, partsPage: partPage("Parts", [], { status: "Building the part…" }).page };
}

// One builder a project, keeping its evaluator between builds; builds run one at a time
const builders = new Map<string, PartBuilder>();
let building: Promise<unknown> = Promise.resolve();

/**
 * Params: `uri`, `feature` (a part set's Part Studio, by its label, as `renderUi` gives it), and `settings` (its
 * configuration panel's, as [input, option] pairs). Returns the `part` (a viewer page entry) that configuration builds
 * from the FeatureScripts on disk, or an `error`.
 */
export async function buildPart(path: string | null, found: Found, params: unknown): Promise<Record<string, unknown>> {
    if (path === null || found === null) return { error: "Open a part set's Feature Studio in the repo to build its parts." };
    const [project] = found;
    const pairs = (param(params, "settings") as [unknown, unknown][] | undefined) ?? [];
    const settings = Object.fromEntries(pairs.map(([key, value]) => [String(key), String(value)]));
    const feature = param(params, "feature") as string | undefined;
    const run = async (): Promise<Record<string, unknown>> => {
        const { PartBuilder, RenderError } = await import("../cli/render.ts");
        try {
            const config = loadConfig(nodeFiles, project.root);
            const views = await loadPartSetViews(config, nodeFiles, path);
            const view = views.find((each) => each.label === feature) ?? views[0];
            if (view === undefined) return { error: `${basename(path)} isn't a part set's Feature Studio.` };
            let builder = builders.get(project.root);
            if (builder === undefined) builders.set(project.root, (builder = new PartBuilder(config)));
            return { part: await builder.build(view.target, settings) };
        } catch (error) {
            if (error instanceof ConfigError || error instanceof ConfigurationError || error instanceof RenderError) return { error: error.message };
            throw error;
        }
    };
    const result = building.then(run, run);
    building = result.catch(() => undefined);
    return result;
}

/**
 * The HTML of `fs audit`'s sections other than the dialog (`tables`, `writeup`, and `problems`) as `html`, and how
 * many `tables` and `problems` there are; or an `error`. The writeup and tables are read from disk, and the problems
 * are of the unsaved file.
 */
export async function audit(path: string | null, found: Found): Promise<Record<string, unknown>> {
    if (path === null || found === null) return { error: "Open a FeatureScript file in the repo to audit it." };
    const [project, module] = found;
    const writeup = withSuffix(path, ".md");
    try {
        const config = loadConfig(nodeFiles, project.root);
        const problems = checkProblems(project, module);
        const tables = featureTables(config, project, module);
        const text = isFile(writeup) ? fs.readFileSync(writeup, "utf-8") : null;
        return { html: auditSections(text, problems, tables), tables: tables.length, problems: problems.length };
    } catch (error) {
        if (error instanceof ConfigError) return { error: error.message };
        throw error;
    }
}

/**
 * Params: `uri`, `feature` (optional), `settings` (`fs ui --set` settings, as [name, value] pairs), and `theme`.
 * Returns the dialog's `html` (or an `error`), any `warnings`, the `features` the file defines, the `feature` shown,
 * and the `settings` which do something: a parameter set to its default is left out, so setting it back unsets it.
 */
export async function renderUi(path: string | null, found: Found, params: unknown): Promise<Record<string, unknown>> {
    if (path === null || found === null) {
        return { error: "Open a FeatureScript file in the repo to preview it.", features: [] };
    }
    const [project] = found;
    const pairs = (param(params, "settings") as [unknown, unknown][] | undefined) ?? [];
    const settings = new Map(pairs.map(([key, value]) => [String(key), String(value)]));
    const theme = (param(params, "theme") as string | undefined) || "dark";
    const requested = param(params, "feature") as string | undefined;
    const configured = await renderConfiguration(project, path, requested, settings, theme);
    if (configured !== null) return configured;
    const sources = new Map(project.overlays);
    const resolved = nodeFiles.resolve(path);
    const own = parseFile(nodeFiles, resolved, sources.get(resolved));
    const features = own ? [...own.declarations.features.keys()] : [];
    let feature = requested;
    if (feature === undefined || !features.includes(feature)) feature = features[0];
    if (feature === undefined) return { error: `${basename(path)} doesn't define a feature.`, features: [] };
    try {
        const stdDir = loadConfig(nodeFiles, project.root).stdDir;
        const info: Partial<RenderInfo> = {};
        const [page, warnings] = renderFeature(project, stdDir, path, feature, settings, { theme, sources, info });
        const parameters = info.parameters ?? new Map();
        const kept = [...settings].filter(
            ([key, value]) => !parameters.has(key) || value !== parameters.get(key)!.defaultSetting
        );
        return { html: page, warnings, features, feature, settings: kept };
    } catch (error) {
        if (error instanceof UiError || error instanceof ConfigError) {
            return { error: error.message, features, feature };
        }
        throw error;
    }
}

/**
 * A part set's Feature Studio's preview: its Part Studios' configurations, as `renderUi` returns a dialog, each a
 * "feature" to choose by its label, and `partSet` (its parts can be built, by `buildPart`); or null for any other file.
 * They're read from the definitions on disk.
 */
async function renderConfiguration(
    project: Project,
    path: string,
    feature: string | undefined,
    settings: Map<string, string>,
    theme: string
): Promise<Record<string, unknown> | null> {
    let views: StudioView[];
    try {
        views = await loadPartSetViews(loadConfig(nodeFiles, project.root), nodeFiles, path);
    } catch (error) {
        if (error instanceof ConfigError || error instanceof ConfigurationError) return { error: error.message, features: [] };
        throw error;
    }
    if (!views.length) return null;
    const labels = views.map((view) => view.label);
    const view = feature !== undefined && labels.includes(feature) ? views[labels.indexOf(feature)]! : views[0]!;
    const defaults = view.configuration.defaults();
    const page = configurationPage(view.tab, view.configuration, settings, theme);
    const kept = [...settings].filter(([key, value]) => defaults.has(key) && value !== defaults.get(key));
    return { html: page, warnings: [], features: labels, feature: view.label, settings: kept, partSet: true };
}

function isFile(path: string): boolean {
    try {
        return fs.statSync(path).isFile();
    } catch {
        return false;
    }
}
