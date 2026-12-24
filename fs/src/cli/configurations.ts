/**
 * Part Studio configurations, as Onshape stores them, for previews: a part set's feature is used through its Part
 * Studios' configurations (see configured-studios.ts), so its preview shows those, not the feature's own dialog.
 *
 * `parseConfiguration` reads Onshape's JSON, the body `ConfiguredStudio.configurationBody` writes or the configuration
 * `fs configuration` reads back, into a `Configuration`: its inputs, each List's options and the rules showing them,
 * and each input's own condition. `Configuration.state` works out what shows for some settings, as Onshape's
 * configuration panel would, and `configurationPage` renders it in Onshape's dialog styles, as `fs ui` renders a
 * feature, for VS Code's preview; `configurationScript` gives `fs audit`'s page the same, drawn by its script
 * (`RUNTIME`, which mirrors `state`).
 *
 * Runs anywhere: part sets' definitions are given loaded (configurations-node.ts loads them in Node).
 */

import type { Files } from "../util/files.ts";
import { isInside, join } from "../util/path.ts";
import { pyFloat, pyJson, pyRepr } from "../util/py-values.ts";
import { compareStrings, htmlEscape } from "../util/text.ts";
import { CONFIGURATIONS_RUNTIME } from "./assets.ts";
import type { Config, PartSet } from "./config.ts";
import { configuredStudios, defines, UNITS } from "./configured-studios.ts";
import type { Definition } from "./definitions.ts";
import { Renderer, setting } from "./ui.ts";

/** Where a dialog's parameters are, in a page ui.ts's `Renderer` renders */
export const LIST_START = "<os-parameter-list-view>";
export const LIST_END = "</os-parameter-list-view>";

export class ConfigurationError extends Error {}

/** A condition: `["and" | "or", conditions]`, `["equal", input id, value]`, or `["always"]`. */
export type Condition = ["and" | "or", Condition[]] | ["equal", string, string] | ["always"];

/** An option: its id and name. */
export type ConfigurationOption = readonly [id: string, name: string];

/** Each a condition and the options it shows: an option shows while a rule controlling it holds. */
export type Rule = readonly [condition: Condition, controlled: ReadonlySet<string>];

/** A configuration input: a List (`options`, each its id and name, shown by `rules`), a checkbox, or a variable typed in (a number or text). */
export class ConfigurationInput {
    constructor(
        public readonly id: string,
        public readonly name: string,
        public readonly kind: "list" | "boolean" | "variable",
        public readonly default_: string,
        public readonly options: readonly ConfigurationOption[] = [],
        /** With no rules, every option shows. */
        public readonly rules: readonly Rule[] = [],
        /** The input's own condition; always shown when null. */
        public readonly visibility: Condition | null = null
    ) {}

    get default(): string {
        return this.default_;
    }
}

/** An input as the panel shows it: the options it offers, and the one chosen. */
export class ShownInput {
    constructor(
        public readonly input: ConfigurationInput,
        public readonly options: readonly ConfigurationOption[],
        public readonly value: string
    ) {}
}

/** Inputs' values, by input id. */
export type Settings = ReadonlyMap<string, string>;

export class Configuration {
    constructor(public readonly inputs: readonly ConfigurationInput[]) {}

    /** Every input's value for `settings` (by input id): what's set, else its default, as shown (see `state`). */
    values(settings: Settings): Map<string, string> {
        const values = new Map<string, string>();
        for (const input of this.inputs) {
            let value = settings.get(input.id) ?? input.default;
            if (input.kind === "list") {
                const shown = this.shownOptions(input, values);
                // Onshape doesn't say what a panel shows when its choice is hidden: the preview takes the first shown
                if (shown.length && !shown.some(([id]) => id === value)) value = shown[0]![0];
            }
            values.set(input.id, value);
        }
        return values;
    }

    shownOptions(input: ConfigurationInput, values: Settings): readonly ConfigurationOption[] {
        if (!input.rules.length) return input.options;
        const shown = new Set<string>();
        for (const [condition, controlled] of input.rules) {
            if (holds(condition, values)) for (const id of controlled) shown.add(id);
        }
        return input.options.filter(([id]) => shown.has(id));
    }

    /**
     * The inputs the panel shows for `settings`, in order: a List with none of its options shown is hidden, as is an
     * input whose condition doesn't hold. A hidden input keeps its value, which later conditions read.
     */
    state(settings: Settings): ShownInput[] {
        const values = this.values(settings);
        const shown: ShownInput[] = [];
        for (const input of this.inputs) {
            if (input.visibility !== null && !holds(input.visibility, values)) continue;
            const options = input.kind === "list" ? this.shownOptions(input, values) : [];
            if (input.kind === "list" && !options.length) continue;
            shown.push(new ShownInput(input, options, values.get(input.id)!));
        }
        return shown;
    }

    defaults(): Map<string, string> {
        return new Map(this.inputs.map((input) => [input.id, input.default]));
    }

    /** The configuration as JSON for `RUNTIME`: each input's id, name, kind, default, options, rules, and visibility. */
    data(): unknown {
        return {
            inputs: this.inputs.map((input) => ({
                id: input.id,
                name: input.name,
                kind: input.kind,
                default: input.default,
                options: input.options.map((option) => [...option]),
                rules: input.rules.map(([condition, controlled]) => [
                    conditionData(condition),
                    [...controlled].sort(compareStrings)
                ]),
                visibility: input.visibility === null ? null : conditionData(input.visibility)
            }))
        };
    }
}

export function holds(condition: Condition, values: Settings): boolean {
    if (condition[0] === "always") return true;
    if (condition[0] === "equal") return values.get(condition[1]) === condition[2];
    const children = condition[1].map((child) => holds(child, values));
    return condition[0] === "and" ? children.every(Boolean) : children.some(Boolean);
}

function conditionData(condition: Condition): unknown[] {
    if (condition[0] === "and" || condition[0] === "or") return [condition[0], condition[1].map(conditionData)];
    return [...condition];
}

// Parsing Onshape's JSON

type Json = Record<string, unknown>;

/** Python's `str` of a JSON value. */
function str(value: unknown): string {
    if (typeof value === "string") return value;
    if (typeof value === "number") return Number.isInteger(value) && Math.abs(value) < 1e16 ? String(value) : pyFloat(value);
    if (typeof value === "boolean") return value ? "True" : "False";
    if (value === null || value === undefined) return "None";
    return JSON.stringify(value);
}

function get(data: Json, key: string, fallback?: unknown): unknown {
    return Object.hasOwn(data, key) ? data[key] : fallback;
}

function required(data: Json, key: string): unknown {
    if (!Object.hasOwn(data, key)) throw new ConfigurationError(`A configuration's JSON has no ${pyRepr(key)}.`);
    return data[key];
}

/** A visibility condition, as Onshape stores it: logical ANDs and ORs, equals, and always shown. */
export function parseCondition(data: Json): Condition {
    const kind = str(get(data, "btType", "")).split("-")[0];
    if (kind === "BTParameterVisibilityLogical") {
        const operation = str(get(data, "operation", "")).toLowerCase();
        if (operation !== "and" && operation !== "or") {
            throw new ConfigurationError(`A condition's operation is ${pyRepr(get(data, "operation") ?? undefined)}, not AND or OR.`);
        }
        return [operation, (get(data, "children", []) as Json[]).map(parseCondition)];
    }
    if (kind === "BTParameterVisibilityOnEqual") {
        return ["equal", str(required(data, "parameterId")), text(required(data, "value"))];
    }
    if (kind === "BTParameterVisibilityAlwaysShown") return ["always"];
    throw new ConfigurationError(`A condition is a ${str(get(data, "btType"))}, which the preview can't read.`);
}

/**
 * A configuration from Onshape's JSON: an object with `configurationParameters`, as Onshape answers for an element's
 * configuration and takes to set one.
 */
export function parseConfiguration(data: Json): Configuration {
    const inputs: ConfigurationInput[] = [];
    for (const parameter of get(data, "configurationParameters", []) as Json[]) {
        const kind = str(get(parameter, "btType", "")).split("-")[0];
        const visibilityData = get(parameter, "visibilityCondition");
        const id = str(required(parameter, "parameterId"));
        const name = str(get(parameter, "parameterName", parameter.parameterId));
        const visibility =
            !visibilityData || (typeof visibilityData === "object" && !Object.keys(visibilityData).length)
                ? null
                : parseCondition(visibilityData as Json);
        if (kind === "BTMConfigurationParameterEnum") {
            const options = (get(parameter, "options", []) as Json[]).map(
                (option): ConfigurationOption => [str(required(option, "option")), str(get(option, "optionName", option.option))]
            );
            const conditions = (get(parameter, "enumOptionVisibilityConditions") || {}) as Json;
            const rules = (get(conditions, "visibilityConditions", []) as Json[]).map(
                (rule): Rule => [
                    parseCondition(required(rule, "condition") as Json),
                    new Set((get(rule, "controlledOptions", []) as unknown[]).map(str))
                ]
            );
            const fallback = str(get(parameter, "defaultValue", options.length ? options[0]![0] : ""));
            inputs.push(new ConfigurationInput(id, name, "list", fallback, options, rules, visibility));
        } else if (kind === "BTMConfigurationParameterBoolean") {
            inputs.push(new ConfigurationInput(id, name, "boolean", text(get(parameter, "defaultValue", false)), [], [], visibility));
        } else if (kind === "BTMConfigurationParameterString") {
            inputs.push(new ConfigurationInput(id, name, "variable", str(get(parameter, "defaultValue", "")), [], [], visibility));
        } else if (kind === "BTMConfigurationParameterQuantity") {
            const range = (get(parameter, "rangeAndDefault") || {}) as Json;
            const units = unitTyped(str(get(range, "units", "")));
            const value = text(get(range, "defaultValue", 0)) + (units ? ` ${units}` : "");
            inputs.push(new ConfigurationInput(id, name, "variable", value, [], [], visibility));
        } else {
            throw new ConfigurationError(`${name} is a ${str(get(parameter, "btType"))} input, which the preview can't show.`);
        }
    }
    return new Configuration(inputs);
}

/** Onshape's name for a unit (`inch`) as it's typed (`in`). */
function unitTyped(name: string): string {
    return Object.keys(UNITS).find((unit) => UNITS[unit]!.name === name) ?? name;
}

/** A value as the panel's settings hold it: booleans as `true` and `false`. */
function text(value: unknown): string {
    return typeof value === "boolean" ? (value ? "true" : "false") : str(value);
}

// Rendering, in Onshape's dialog styles

/**
 * The panel's inputs, a row each, as the dialog's parameter list: a List's dropdown of its shown options, a checkbox,
 * or a variable's field, each setting its input (`data-set`) when clicked or typed in.
 */
export function inputsHtml(shown: readonly ShownInput[], theme = "dark"): string {
    const renderer = new Renderer(theme);
    const rows: string[] = [];
    for (const item of shown) {
        const input = item.input;
        let control: string;
        if (input.kind === "boolean") {
            control = checkbox(input.id, item.value === "true");
        } else if (input.kind === "variable") {
            control = typed(input.id, item.value);
        } else {
            const names = new Map(item.options);
            control = renderer.select(
                input.name,
                names.get(item.value) ?? item.value,
                item.options.map(([id, name]) => [name, setting(input.id, id)])
            );
        }
        rows.push(row(htmlEscape(input.name), control));
    }
    return table(rows.join(""));
}

function row(name: string, control: string): string {
    return (
        "<tr class='os-param-lookup-table-selector-container'>" +
        `<td class='os-param-table-label'><span>${name}</span></td>` +
        `<td class='os-param-table-value'><div class='os-param-lookup-table-selector'>${control}</div></td></tr>`
    );
}

function checkbox(id: string, on: boolean): string {
    return (
        `<label class='os-param-checkbox'${setting(id, on ? "false" : "true")}>` +
        `<input type='checkbox' class='os-param-checkbox-input'${on ? " checked" : ""}>` +
        "<span class='os-checkbox-indicator'></span></label>"
    );
}

// The dialog's number style needs a flex holder; in the panel it sits level with a dropdown's text
function typed(id: string, value: string): string {
    return (
        "<div class='quantity-autocomplete-holder'>" +
        "<input class='os-param-number os-param-form-item' type='text' style='height: 21px; padding: 0 0 0 5px; text-align: left'" +
        ` value='${htmlEscape(value)}' data-set='${htmlEscape(id)}'></div>`
    );
}

function table(rows: string): string {
    return (
        "<os-parameter-group><div class='os-parameter-list-item os-param-fill-both-columns' data-parameter-id='configuration'>" +
        "<os-lookup-table-parameter data-parameter-type='os-lookup-table-parameter'>" +
        `<table class='os-param-lookup-table'><tbody>${rows}</tbody></table>` +
        "</os-lookup-table-parameter></div></os-parameter-group>"
    );
}

/** The panel for `settings`, as a page in Onshape's dialog styles, as `fs ui` renders a feature's dialog. */
export function configurationPage(title: string, configuration: Configuration, settings: Settings, theme = "dark"): string {
    const page = new Renderer(theme).page(title, []);
    const start = page.indexOf(LIST_START) + LIST_START.length;
    return page.slice(0, start) + inputsHtml(configuration.state(settings), theme) + page.slice(page.indexOf(LIST_END, start));
}

/**
 * The script drawing the panel on `fs audit`'s page: `DIALOG` (each input's default, by id, for the page's glue),
 * `CONFIGURATION`, a dropdown's, a checkbox's and a variable's field's HTML to fill in, and `RUNTIME`, safe in a page's script element.
 */
export function configurationScript(configuration: Configuration, theme = "dark"): string {
    const renderer = new Renderer(theme);
    const templates = {
        table: table("%ROWS%"),
        row: row("%NAME%", "%CONTROL%"),
        select: renderer.select("%NAME%", "%CHOICE%", [["%OPTION%", setting("%ID%", "%VALUE%")]]),
        checkbox: { true: checkbox("%ID%", true), false: checkbox("%ID%", false) },
        typed: typed("%ID%", "%VALUE%")
    };
    const dialog = {
        parameters: new Map(configuration.inputs.map((input) => [input.id, { default: input.default }]))
    };
    return (
        `const DIALOG = ${pyJson(dialog)};\n` +
        `const CONFIGURATION = ${pyJson(configuration.data(), { compact: true })};\n` +
        `const TEMPLATES = ${pyJson(templates)};\n${RUNTIME}`
    ).replaceAll("</", "<\\/");
}

/**
 * The panel, drawn by `fs audit`'s page (configurations-runtime.js): `CONFIGURATION` (see `Configuration.data`) and
 * `TEMPLATES` come before it. `renderList(settings)` is the HTML of the panel's inputs for some settings, as
 * `inputsHtml` writes it for `Configuration.state`.
 */
export const RUNTIME = CONFIGURATIONS_RUNTIME;

// A part set's studios, for its feature's preview

/** A Part Studio of a part set, as a preview shows it: its label (its part set's name and tab), and its configuration. */
export class StudioView {
    constructor(
        public readonly label: string,
        public readonly tab: string,
        public readonly feature: string,
        public readonly configuration: Configuration,
        /** The studio as `fs render` takes it: `SET/STUDIO` */
        public readonly target: string
    ) {}
}

/**
 * The definitions of the part sets whose Feature Studio `path` is (each its part set and its path), which
 * `partSetViews` needs loaded.
 */
export function partSetDefinitions(config: Config, files: Files, path: string): [PartSet, string][] {
    const resolved = files.resolve(path);
    const found: [PartSet, string][] = [];
    for (const partSet of config.parts) {
        const folder = files.resolve(join(config.codeDir, partSet.folder));
        if (!isInside(folder, resolved)) continue;
        const definitions = partSet.definition ? [join(folder, partSet.definition)] : files.walk(folder, ".ts");
        for (const definition of definitions) found.push([partSet, definition]);
    }
    return found;
}

/**
 * The Part Studios of the part sets whose Feature Studio `path` is, which use a feature it defines, each with its
 * configuration as its definition writes it: what Onshape has once `fs build` (or a release) builds it. Empty for any
 * other file. `definitions` gives each definition (see `partSetDefinitions`), loaded.
 */
export function partSetViews(
    config: Config,
    files: Files,
    path: string,
    definitions: (path: string) => Definition
): StudioView[] {
    const code = files.readText(files.resolve(path));
    const views: StudioView[] = [];
    for (const [partSet, definition] of partSetDefinitions(config, files, path)) {
        for (const studio of configuredStudios(definitions(definition))) {
            if (defines(code, studio.feature)) {
                const configuration = parseConfiguration(studio.configurationBody());
                views.push(new StudioView(`${partSet.title}: ${studio.tabName}`, studio.tabName, studio.feature, configuration, `${partSet.name}/${studio.name}`));
            }
        }
    }
    return views;
}
