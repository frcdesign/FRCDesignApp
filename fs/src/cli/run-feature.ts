/**
 * Running a feature as someone adding it in Onshape would: its dialog's defaults, its editing logic when it's created
 * and after each choice, then the feature. `runFeature` does it all in a Part Studio with the default geometry, or with
 * what a scene builds first. Runs anywhere the evaluator does: no Node imports.
 */

import { BuildError, failure } from "../eval/build-part.ts";
import { geometryModel, type GeometryModel } from "../eval/geometry.ts";
import { type Evaluator, FSError, toDisplay } from "../eval/index.ts";
import { DeclFunction, type Module, Overloads } from "../eval/interpreter.ts";
import { EnumType, FSArray, FSMap, untag, type Value } from "../eval/values.ts";
import type { Project } from "../lsp/project.ts";
import { PyMap } from "../util/py-values.ts";
import { DialogBuilder, type Feature, loadFeature, lookupLevels, lookupValue, type Overrides, type Parameter, UiError } from "./ui.ts";

const SUFFIXES: Record<string, string> = {
    in: "inch",
    ft: "foot",
    mm: "millimeter",
    cm: "centimeter",
    m: "meter",
    deg: "degree",
    rad: "radian"
};
const UNITS: Record<string, readonly string[]> = {
    length: ["inch", "millimeter", "centimeter", "meter", "foot"],
    angle: ["degree", "radian"],
    integer: ["unitless"],
    real: ["unitless"]
};
const EMPTY_QUERY = "qNothing()";

export interface FeatureRun {
    /** The feature run: its exported constant, which `highlightsOf` takes */
    feature: string;
    model: GeometryModel;
    /** The definition the feature ran with, after its editing logic */
    definition: FSMap;
    /** What its editing logic threw, which Onshape doesn't show */
    logicErrors: readonly string[];
    /** What it said when it didn't fail: its warning or info */
    status?: string;
}

export interface RunOptions {
    /** The feature, for a file with several */
    feature?: string;
    /** Choices by parameter, in the order they're made: as `fs ui --set` takes them, or a query or array's expression */
    choices?: Overrides;
    /**
     * A module exporting `scene(context is Context, id is Id)`, which builds what the feature goes with, and returns a map
     * of the parameters it's selected for
     */
    scene?: Module;
    /** The scene's function, for a module with several */
    sceneName?: string;
}

/** Runs the feature a Feature Studio exports, throwing `BuildError` with why if it fails. */
export function runFeature(project: Project, evaluator: Evaluator, path: string, options: RunOptions = {}): FeatureRun {
    const choices = options.choices ?? new Map<string, string>();
    const [declarations, feature, name] = loadFeature(project, evaluator.config.stdDir, path, options.feature ?? null);
    const builder = new DialogBuilder(declarations, choices);
    builder.build(feature);
    const values = new Definition(evaluator, evaluator.module(project.files.resolve(path)), builder);

    const context = evaluator.eval("newContextWithDefaults()");
    const model = geometryModel(context)!;
    try {
        const edits: [string, Value][] = [];
        if (options.scene !== undefined) {
            const selected = untag(evaluator.eval(`${options.sceneName ?? "scene"}(context, makeId("scene"))`, options.scene, { context }));
            if (!(selected instanceof FSMap)) throw new UiError("The scene must return a map of the parameters it's selected for.");
            for (const [key, value] of selected.sortedItems()) {
                if (!builder.parameters.has(String(key))) throw new UiError(`The scene selects ${toDisplay(key)}, which isn't a parameter.`);
                edits.push([String(key), value]);
            }
        }
        for (const [key, choice] of choices) edits.push([key, values.chosen(key, choice)]);

        let definition = values.defaults();
        const logic = editingLogic(builder, feature, values.module);
        const logicErrors: string[] = [];
        const specified: Record<string, boolean> = Object.fromEntries([...definition.sortedItems()].map(([key]) => [String(key), false]));
        const edited = (before: FSMap, after: FSMap): FSMap => {
            if (logic === undefined) return after;
            // After the definition, it takes what it declares of these, which their types tell apart
            const optional: Record<string, unknown> = { boolean: true, map: { ...specified }, Query: evaluator.eval(EMPTY_QUERY), string: "" };
            const args = [context, evaluator.eval(`makeId("${name}")`), before, after, ...logic.optional.map((type) => optional[type])];
            try {
                const result = untag(evaluator.call(logic.fn, ...args));
                return result instanceof FSMap ? result : after;
            } catch (caught) {
                // Onshape leaves the definition alone when editing logic throws
                if (!(caught instanceof FSError)) throw caught;
                logicErrors.push([caught.message, ...caught.calls.slice(0, 4)].join(", in "));
                return after;
            }
        };
        definition = edited(new FSMap(), definition);
        for (const [key, value] of edits) {
            specified[key.split(".")[0]!] = true;
            definition = edited(definition, withValue(definition, key.split("."), value));
        }
        evaluator.eval(`${name}(context, makeId("${name}"), definition)`, values.module, { context, definition });
        const failed = failure(evaluator, model, name);
        if (failed !== undefined) throw new BuildError(failed);
        const status = model.statuses.get(JSON.stringify([name]));
        const said = toDisplay(status?.getStr("statusMsg") ?? status?.getStr("statusEnum") ?? "NO_ERROR");
        return { feature: name, model, definition, logicErrors: [...new Set(logicErrors)], ...(said === "NO_ERROR" ? {} : { status: said }) };
    } catch (caught) {
        if (caught instanceof FSError) throw new BuildError(caught.message);
        throw caught;
    }
}

/** A feature's editing logic, and the types of the arguments it takes after the definition. */
function editingLogic(builder: DialogBuilder, feature: Feature, module: Module): { fn: Value; optional: string[] } | undefined {
    const annotation = feature.annotation ? builder.evaluator.value(feature.annotation, new Map()) : undefined;
    const name = annotation instanceof PyMap ? annotation.get("Editing Logic Function") : undefined;
    if (typeof name !== "string") return undefined;
    const found = module.resolve(name);
    const fn = found instanceof Overloads ? found.functions[0] : found;
    if (!(fn instanceof DeclFunction)) throw new BuildError(`There's no editing logic function ${name}`);
    return { fn: found as Value, optional: fn.decl.params.slice(4).map((param) => param.type?.name ?? "") };
}

/** A copy of a definition with a parameter set, which may be in an array's item (`["items", "0", "length"]`). */
function withValue(definition: FSMap, [key, ...rest]: readonly string[], value: Value): FSMap {
    const inner = definition.getStr(key!);
    let set = value;
    if (rest.length) {
        const list = untag(inner);
        if (!(list instanceof FSArray)) throw new UiError(`${key} isn't an array.`);
        const index = Number(rest[0]);
        set = new FSArray(list.items.map((item, i) => (i === index ? withValue(untag(item) as FSMap, rest.slice(1), value) : item)));
    }
    return FSMap.of([...definition.sortedItems().filter(([each]) => each !== key), [key!, set]], definition.tag);
}

/** A dialog's parameters as FeatureScript values. */
class Definition {
    constructor(
        private evaluator: Evaluator,
        public module: Module,
        private builder: DialogBuilder
    ) {}

    /** Every parameter's default, shown or not, as Onshape has a value for each. */
    defaults(prefix = ""): FSMap {
        const own = [...this.builder.parameters.values()].filter(({ key, name }) => key === prefix + name);
        return FSMap.of(own.flatMap((parameter): [string, Value][] => {
            const value = this.default(parameter);
            return value === undefined ? [] : [[parameter.name, value]];
        }));
    }

    private default(parameter: Parameter): Value {
        switch (parameter.kind) {
            case "enum":
                return this.enumValue(parameter, parameter.defaultSetting);
            case "boolean":
                return parameter.default === "true";
            case "string":
                return parameter.default;
            case "query":
                return this.expression(EMPTY_QUERY);
            case "lookup":
                return this.lookup(parameter, []);
            case "array":
                return new FSArray(Array.from({ length: parameter.count }, (_, i) => this.defaults(`${parameter.key}.${i}.`)));
            case "length":
            case "angle":
            case "integer":
            case "real":
                return this.bounded(parameter);
            case "other": {
                const given = parameter.annotation.get("Default");
                return typeof given === "string" ? this.expression(given) : undefined;
            }
            default:
                return undefined;
        }
    }

    /** A number's default from its bounds: the first unit with one, in inches and degrees when it can be. */
    private bounded(parameter: Parameter): Value {
        const bounds = parameter.bounds instanceof PyMap ? parameter.bounds : undefined;
        const byUnit = new Map((bounds?.items() ?? []).map(([unit, value]) => [String((unit as { name?: string }).name), value]));
        for (const unit of UNITS[parameter.kind]!) {
            const given = byUnit.get(unit);
            const value: unknown = Array.isArray(given) ? given[1] : given;
            if (typeof value === "number") return unit === "unitless" ? value : this.expression(`${value} * ${unit}`);
        }
        throw new UiError(`${parameter.key} has no default: its bounds couldn't be read.`);
    }

    /** What a choice (`--set KEY=CHOICE`) sets its parameter to. */
    chosen(key: string, choice: string): Value {
        const parameter = this.builder.parameters.get(key);
        if (parameter === undefined) throw new UiError(`${key} isn't a parameter.`);
        switch (parameter.kind) {
            case "enum":
                return this.enumValue(parameter, choice);
            case "boolean":
                return ["true", "1", "yes"].includes(choice.toLowerCase());
            case "string":
                return choice;
            case "lookup":
                return this.lookup(parameter, choice.split(">").map((part) => part.trim()));
            case "array":
                return this.default(parameter);
            default: {
                const [, value, suffix] = /^(.*[\d.)])\s*([a-z]+)$/.exec(choice.trim()) ?? [];
                const unit = suffix === undefined ? undefined : SUFFIXES[suffix];
                return this.expression(unit === undefined ? choice : `(${value}) * ${unit}`);
            }
        }
    }

    private expression(text: string): Value {
        return this.evaluator.eval(text, this.module);
    }

    /** A value of an enum, which a feature's file may not import itself when a predicate declares the parameter. */
    private enumValue(parameter: Parameter, name: string): Value {
        const type = parameter.enum!.name;
        const modules = [this.module, ...this.evaluator.interpreter.modules.values()];
        for (const module of modules) {
            const found = module === this.module ? module.resolve(type) : module.symbols.get(type);
            const value = found instanceof EnumType ? found.members.get(name) : undefined;
            if (value !== undefined) return value;
        }
        throw new UiError(`${parameter.key} is a ${type}, which has no value ${name}.`);
    }

    private lookup(parameter: Parameter, choices: string[]): Value {
        const table = parameter.annotation.get("Lookup Table");
        if (!(table instanceof PyMap)) throw new UiError(`${parameter.key}'s lookup table couldn't be read.`);
        lookupLevels(table, choices);
        return this.evaluator.eval("path as LookupTablePath", this.module, { path: new Map(lookupValue(table, choices).items()) });
    }
}
