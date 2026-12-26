/**
 * Running a feature as someone adding it in Onshape would: its dialog's defaults, its editing logic when it's created
 * and after each choice, then the feature. `runFeature` does it all in a Part Studio with the default geometry, or with
 * what a scene builds first. `FeatureRunner` also runs it again as its manipulators are dragged. Runs anywhere the evaluator does: no Node imports.
 */

import { BuildError, failure } from "../eval/build-part.ts";
import { geometryModel, type GeometryModel } from "../eval/geometry.ts";
import { toPlain } from "../eval/geometry-values.ts";
import { type Evaluator, FSError, toDisplay } from "../eval/index.ts";
import { DeclFunction, type Module, Overloads } from "../eval/interpreter.ts";
import { EnumType, FSArray, FSMap, untag, type Value } from "../eval/values.ts";
import type { Project } from "../lsp/project.ts";
import { PyMap } from "../util/py-values.ts";
import type { Manipulator } from "./manipulators.ts";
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
    /** Which parameters were set, rather than left at their defaults */
    specified: Readonly<Record<string, boolean>>;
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
    return new FeatureRunner(project, evaluator, path, options).run();
}

/** Runs a feature, and again as its manipulators are changed. Each run is in a Part Studio of its own. */
export class FeatureRunner {
    readonly name: string;
    private builder: DialogBuilder;
    private values: Definition;
    private logic: { fn: Value; optional: string[] } | undefined;
    private changeFunction: Value;

    constructor(
        project: Project,
        private evaluator: Evaluator,
        path: string,
        private options: RunOptions = {}
    ) {
        const [declarations, feature, name] = loadFeature(project, evaluator.config.stdDir, path, options.feature ?? null);
        this.name = name;
        this.builder = new DialogBuilder(declarations, options.choices ?? new Map<string, string>());
        this.builder.build(feature);
        this.values = new Definition(evaluator, evaluator.module(project.files.resolve(path)), this.builder);
        this.logic = editingLogic(this.builder, feature, this.values.module);
        this.changeFunction = annotated(this.builder, feature, this.values.module, "Manipulator Change Function");
    }

    /** As someone adding it would: its defaults, then each choice. */
    run(): FeatureRun {
        return this.inPartStudio((context, selected) => {
            const edits: [string, Value][] = selected.map(([key, value]) => {
                if (!this.builder.parameters.has(key)) throw new UiError(`The scene selects ${key}, which isn't a parameter.`);
                return [key, value];
            });
            for (const [key, choice] of this.options.choices ?? []) edits.push([key, this.values.chosen(key, choice)]);
            let definition = this.values.defaults();
            const specified = Object.fromEntries([...definition.sortedItems()].map(([key]) => [String(key), false]));
            const logicErrors: string[] = [];
            definition = this.edited(context, new FSMap(), definition, specified, logicErrors);
            for (const [key, value] of edits) {
                specified[key.split(".")[0]!] = true;
                definition = this.edited(context, definition, withValue(definition, key.split("."), value), specified, logicErrors);
            }
            return { definition, specified, logicErrors };
        });
    }

    /** As Onshape does when a manipulator `run` showed is dragged or clicked: its change function, its editing logic, then the feature. */
    change(run: FeatureRun, changed: Manipulator): FeatureRun {
        const shown = manipulatorsOf(run.model, this.name).get(changed.key);
        if (shown === undefined) throw new UiError(`${this.name} has no manipulator ${changed.key}.`);
        if (this.changeFunction === undefined) return run;
        return this.inPartStudio((context) => {
            const manipulators = FSMap.of([[changed.key, this.withChange(shown, changed)]]);
            const result = untag(this.evaluator.call(this.changeFunction, context, run.definition, manipulators));
            if (!(result instanceof FSMap)) throw new BuildError("The manipulator change function returned no definition");
            const logicErrors: string[] = [];
            const definition = this.edited(context, run.definition, result, run.specified, logicErrors);
            return { definition, specified: run.specified, logicErrors };
        });
    }

    /** A manipulator as its feature added it, but for what changed. */
    private withChange(shown: FSMap, changed: Manipulator): FSMap {
        const measure = (value: number, unit: string) => this.evaluator.eval(`value * ${unit}`, undefined, { value });
        switch (changed.type) {
            case "LINEAR_1D":
                return shown.withEntry("offset", measure(changed.offset, "meter"));
            case "ANGULAR":
                return shown.withEntry("angle", measure(changed.angle, "radian"));
            case "FLIP":
                return shown.withEntry("flipped", changed.flipped);
            case "POINTS":
                return shown.withEntry("index", changed.index);
            case "TOGGLE_POINTS":
                return shown.withEntry("selectedIndices", new FSArray(changed.selectedIndices));
        }
    }

    /** The definition `prepare` makes, given a new Part Studio and what its scene selects, and what the feature makes with it. */
    private inPartStudio(prepare: (context: Value, selected: [string, Value][]) => Omit<FeatureRun, "feature" | "model" | "status">): FeatureRun {
        const { evaluator, name } = this;
        const context = evaluator.eval("newContextWithDefaults()");
        const model = geometryModel(context)!;
        try {
            let selected: [string, Value][] = [];
            if (this.options.scene !== undefined) {
                const found = untag(evaluator.eval(`${this.options.sceneName ?? "scene"}(context, makeId("scene"))`, this.options.scene, { context }));
                if (!(found instanceof FSMap)) throw new UiError("The scene must return a map of the parameters it's selected for.");
                selected = found.sortedItems().map(([key, value]) => [String(key), value]);
            }
            const prepared = prepare(context, selected);
            evaluator.eval(`${name}(context, makeId("${name}"), definition)`, this.values.module, { context, definition: prepared.definition });
            const failed = failure(evaluator, model, name);
            if (failed !== undefined) throw new BuildError(failed);
            const status = model.statuses.get(JSON.stringify([name]));
            const said = toDisplay(status?.getStr("statusMsg") ?? status?.getStr("statusEnum") ?? "NO_ERROR");
            return { feature: name, model, ...prepared, logicErrors: [...new Set(prepared.logicErrors)], ...(said === "NO_ERROR" ? {} : { status: said }) };
        } catch (caught) {
            model.solids.dispose();
            if (caught instanceof FSError) throw new BuildError(caught.message);
            throw caught;
        }
    }

    /** What its editing logic makes of a definition that was `before`. */
    private edited(context: Value, before: FSMap, after: FSMap, specified: Readonly<Record<string, boolean>>, logicErrors: string[]): FSMap {
        if (this.logic === undefined) return after;
        // After the definition, it takes what it declares of these, which their types tell apart
        const optional: Record<string, unknown> = { boolean: true, map: { ...specified }, Query: this.evaluator.eval(EMPTY_QUERY), string: "" };
        const args = [context, this.evaluator.eval(`makeId("${this.name}")`), before, after, ...this.logic.optional.map((type) => optional[type])];
        try {
            const result = untag(this.evaluator.call(this.logic.fn, ...args));
            return result instanceof FSMap ? result : after;
        } catch (caught) {
            // Onshape leaves the definition alone when editing logic throws
            if (!(caught instanceof FSError)) throw caught;
            logicErrors.push([caught.message, ...caught.calls.slice(0, 4)].join(", in "));
            return after;
        }
    }
}

const MANIPULATOR_TYPES: readonly string[] = ["LINEAR_1D", "ANGULAR", "FLIP", "POINTS", "TOGGLE_POINTS"] satisfies Manipulator["type"][];

/** The manipulators a feature added, by name. */
export function manipulatorsOf(model: GeometryModel, feature: string): ReadonlyMap<string, FSMap> {
    return model.manipulators.get(JSON.stringify([feature])) ?? new Map<string, FSMap>();
}

/** The manipulators Onshape shows while the feature's open, but for triads, whose names are in `undrawn`. */
export function shownManipulators(model: GeometryModel, feature: string): { manipulators: Manipulator[]; undrawn: string[] } {
    const manipulators: Manipulator[] = [];
    const undrawn: string[] = [];
    for (const [key, value] of manipulatorsOf(model, feature)) {
        const { manipulatorType: type, ...fields } = toPlain(value) as Record<string, unknown> & { manipulatorType: string };
        if (!MANIPULATOR_TYPES.includes(type)) {
            undrawn.push(key);
            continue;
        }
        const limits = type === "ANGULAR" ? { minValue: -Math.PI, maxValue: Math.PI } : {};
        // Its sources are a query, which nothing here draws
        const { sources: _, ...drawn } = fields;
        manipulators.push({ style: "DEFAULT", ...limits, ...drawn, type, key } as unknown as Manipulator);
    }
    return { manipulators, undrawn };
}

/** The function a feature's annotation names. */
function annotated(builder: DialogBuilder, feature: Feature, module: Module, key: string): Value {
    const annotation = feature.annotation ? builder.evaluator.value(feature.annotation, new Map()) : undefined;
    const name = annotation instanceof PyMap ? annotation.get(key) : undefined;
    if (typeof name !== "string") return undefined;
    const found = module.resolve(name) as Value;
    if (!(found instanceof Overloads || found instanceof DeclFunction)) throw new BuildError(`There's no ${key.toLowerCase()} ${name}`);
    return found;
}

/** A feature's editing logic, and the types of the arguments it takes after the definition. */
function editingLogic(builder: DialogBuilder, feature: Feature, module: Module): { fn: Value; optional: string[] } | undefined {
    const found = annotated(builder, feature, module, "Editing Logic Function");
    const fn = found instanceof Overloads ? found.functions[0] : found;
    if (!(fn instanceof DeclFunction)) return undefined;
    return { fn: found, optional: fn.decl.params.slice(4).map((param) => param.type?.name ?? "") };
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
