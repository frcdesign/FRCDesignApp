/**
 * A feature's dialog, for a page to draw as it's used (`fs audit`): its precondition, compiled to a tree of its groups,
 * parameters, and ifs, whose conditions are JavaScript, and each parameter's HTML for each of its values. The page's
 * script (`RUNTIME`) walks the tree with the current settings and lays the dialog out as ui.ts's `Renderer` does, so
 * any combination of choices works, with nothing rendered ahead of time but the parameters themselves.
 *
 * Conditions are compiled as ui.ts's `Evaluator` evaluates them: what doesn't depend on the definition is evaluated
 * here, and what does becomes JavaScript, with the same rules for what's unknown (like a function other than a
 * predicate), so the page shows what `fs ui --set` would. A test checks the two agree, state by state.
 */

import type { Project } from "../lsp/project.ts";
import { PyMap, pyJson, pyStr, truthy } from "../util/py-values.ts";
import { htmlEscape, jsonDumps } from "../util/text.ts";
import { LIVE_DIALOG_RUNTIME } from "./assets.ts";
import {
    ANY_ITEM,
    type Dialog,
    type DialogGroup,
    type DialogNode,
    type DialogParameter,
    type Expression,
    type LookupTree,
    type SetByNode
} from "./dialog.ts";
import { SetBy, type SetByLoader, type SetByTree } from "./set-by.ts";
import { evaluatorSetBy } from "./set-by-eval.ts";
import {
    attribute,
    BUTTONS,
    type Declarations,
    Definition,
    DialogBuilder,
    EnumValue,
    type Evaluator,
    type Feature,
    featureTitle,
    FILTER_TEXT,
    isButton,
    itemName,
    loadFeature,
    Node,
    type Parameter,
    Renderer,
    type Scope,
    tooltip,
    Unit,
    UNKNOWN,
    VALUE_CHECKS
} from "./ui.ts";

/** Where a typed value goes in its parameter's HTML */
export const VALUE_TOKEN = "@@fs-value@@";
/** Where an array item's position, label and parameters go in its HTML, and in its array's, its items and next length */
const ITEM_TOKENS = { index: "@@fs-index@@", label: "@@fs-label@@", contents: "@@fs-contents@@", next: "@@fs-next@@" };

/** A predicate's parameter whose argument depends on the definition: a JavaScript variable. */
export class JsVar {
    constructor(public name: string) {}
}

/** A node of the dialog's tree, for `RUNTIME`. */
export type TreeNode =
    | { t: "p"; k: string }
    /** An array's items: each item's parameters, whose keys have `ANY_ITEM` for its position */
    | { t: "a"; k: string; c: TreeNode[] }
    | { t: "g"; name: string; label: string; attr: string; drive: string | null; collapsed: boolean; c: TreeNode[] }
    | { t: "if"; c: number; a: TreeNode[]; b: TreeNode[]; dg: TreeNode[] };

export class DialogCompiler {
    evaluator: Evaluator;
    conditions: Expression[] = [];
    variables = 0;
    /** The prefix of the keys of the parameters being declared, inside an array's item */
    prefix = "";

    constructor(
        public declarations: Declarations,
        public builder: DialogBuilder
    ) {
        this.evaluator = builder.evaluator;
    }

    // The dialog's structure

    /** As `DialogBuilder.walk` walks a precondition, but down both branches of each if, keeping its condition. */
    walk(node: Node, scope: Scope, out: TreeNode[], annotation: PyMap): void {
        const kind = node.kind;
        if (kind === "block") {
            for (const statement of node.args as Node[]) this.walk(statement, scope, out, new PyMap());
        } else if (kind === "annotated") {
            const value = this.evaluator.value(node.args[0], scope);
            annotation = value instanceof PyMap ? value : new PyMap();
            const inner = node.args[1] as Node;
            if (annotation.has("Group Name") && inner.kind === "block") {
                const group = this.group(annotation);
                out.push(group);
                this.walk(inner, scope, group.c, new PyMap());
            } else {
                this.walk(inner, scope, out, annotation);
            }
        } else if (kind === "if") {
            const index = this.conditions.length;
            this.conditions.push(this.compile(node.args[0], scope));
            const then: TreeNode[] = [];
            const otherwise: TreeNode[] = [];
            this.walk(node.args[1], scope, then, new PyMap());
            if (node.args[2] !== null) this.walk(node.args[2], scope, otherwise, new PyMap());
            out.push({ t: "if", c: index, a: then, b: otherwise, dg: this.drivingGroups(node.args[1], scope) });
        } else if (kind === "declare") {
            const [name, value] = node.args as [string, Node | null];
            scope.set(name, value === null ? undefined : this.static(value, scope));
        } else if (kind === "expression") {
            this.expression(node.args[0], scope, out);
        } else if (kind === "loop") {
            const [body, variable, iterable] = node.args as [Node, string | null, Node | null];
            const name = iterable !== null ? this.builder.parameterName(iterable, scope) : null;
            if (name === null || variable === null || !this.builder.arrays.has(name)) return;
            const outer = this.prefix;
            this.prefix = `${name}.${ANY_ITEM}.`;
            const children: TreeNode[] = [];
            this.walk(body, new Map([...scope, [variable, new Definition(new Map(), this.prefix)]]), children, new PyMap());
            this.prefix = outer;
            out.push({ t: "a", k: name, c: children });
        }
    }

    group(annotation: PyMap): TreeNode & { t: "g" } {
        const name = pyStr(annotation.get("Group Name"));
        const driving = annotation.get("Driving Parameter");
        return {
            t: "g",
            name: htmlEscape(name),
            label: name,
            attr: attribute(name),
            drive: driving === undefined || driving === null ? null : pyStr(driving),
            collapsed: annotation.get("Collapsed By Default") === true,
            c: []
        };
    }

    /**
     * The groups with driving parameters directly in a branch, empty: Onshape shows their headers when the branch
     * isn't taken, if their driving parameters are shown (see `DialogBuilder.drivingGroups`).
     */
    drivingGroups(node: Node, scope: Scope): TreeNode[] {
        const statements = node.kind === "block" ? (node.args as Node[]) : [node];
        const groups: TreeNode[] = [];
        for (const statement of statements) {
            if (statement.kind === "annotated" && statement.args[1].kind === "block") {
                const annotation = this.evaluator.value(statement.args[0], scope);
                if (
                    annotation instanceof PyMap &&
                    annotation.has("Group Name") &&
                    truthy(annotation.get("Driving Parameter"))
                ) {
                    groups.push(this.group(annotation));
                }
            }
        }
        return groups;
    }

    expression(node: Node, scope: Scope, out: TreeNode[]): void {
        if (node.kind === "is") {
            const name = this.builder.parameterName(node.args[0], scope);
            if (name !== null) out.push({ t: "p", k: this.prefix + name });
            return;
        }
        if (node.kind !== "call" || node.args[0].kind !== "name") return;
        const fn = node.args[0].args[0] as string;
        const args = node.args[1] as Node[];
        if (Object.hasOwn(VALUE_CHECKS, fn) && args.length) {
            const name = this.builder.parameterName(args[0]!, scope);
            if (name !== null) out.push({ t: "p", k: this.prefix + name });
            return;
        }
        const predicate = this.declarations.predicates.get(fn);
        if (predicate !== undefined) {
            const inner: Scope = new Map();
            const count = Math.min(predicate.parameters.length, args.length);
            for (let index = 0; index < count; index++) inner.set(predicate.parameters[index]!, this.static(args[index]!, scope));
            this.walk(predicate.body, inner, out, new PyMap());
        }
    }

    /**
     * An expression's value, if it doesn't depend on the definition's values (the definition itself doesn't), or
     * unknown.
     */
    static(node: Node, scope: Scope): unknown {
        const value = this.evaluator.value(node, scope);
        if (value instanceof Definition) return value;
        return this.dynamic(node, scope) ? UNKNOWN : value;
    }

    // Conditions

    /** Whether an expression depends on the definition (or a predicate's argument which does). */
    dynamic(node: unknown, scope: Scope): boolean {
        if (Array.isArray(node)) return node.some((item) => this.dynamic(item, scope));
        if (!(node instanceof Node)) return false;
        if (node.kind === "name") {
            const value = scope.get(node.args[0]);
            return value instanceof JsVar || value instanceof Definition;
        }
        if ((node.kind === "member" || node.kind === "index") && this.evaluator.value(node.args[0], scope) instanceof Definition) {
            return true;
        }
        return node.args.some((arg) => this.dynamic(arg, scope));
    }

    /** An expression, with what doesn't depend on the definition evaluated. */
    compile(node: Node, scope: Scope, seen: ReadonlySet<string> = new Set()): Expression {
        if (!this.dynamic(node, scope)) {
            const value = convert(this.evaluator.value(node, scope));
            if (value === UNKNOWN) return ["?"];
            return value === undefined || value === null ? ["is"] : ["is", value];
        }
        const args = node.args;
        switch (node.kind) {
            case "name": {
                const value = scope.get(args[0]);
                return value instanceof JsVar ? ["arg", value.name] : ["?"];
            }
            case "member":
            case "index": {
                const target = this.evaluator.value(args[0], scope);
                if (target instanceof Definition) {
                    let key: unknown;
                    if (node.kind === "member") key = args[1];
                    else if (this.dynamic(args[1], scope)) return ["?"];
                    else key = this.evaluator.value(args[1], scope);
                    return typeof key === "string" ? ["v", target.prefix + key] : ["?"];
                }
                const key: Expression = node.kind === "member" ? ["is", args[1]] : this.compile(args[1], scope, seen);
                return ["get", this.compile(args[0], scope, seen), key];
            }
            case "unary": {
                const [operator, operand] = args as [string, Node];
                const inner = this.compile(operand, scope, seen);
                if (operator === "!") return ["!", inner];
                if (operator === "-") return ["neg", inner];
                return operator === "+" ? inner : ["?"];
            }
            case "binary": {
                const [operator, left, right] = args as [string, Node, Node];
                const a = this.compile(left, scope, seen);
                const b = this.compile(right, scope, seen);
                return operator === "&&" || operator === "||" ? [operator, a, b] : ["op", operator, a, b];
            }
            case "ternary": {
                const [condition, then, otherwise] = (args as Node[]).map((arg) => this.compile(arg, scope, seen));
                return ["if", condition!, then!, otherwise!];
            }
            case "as":
                return this.compile(args[0], scope, seen);
            case "call": {
                const [callee, callArgs] = args as [Node, Node[]];
                const name = callee.kind === "name" ? (callee.args[0] as string) : null;
                const predicate = name !== null ? this.declarations.predicates.get(name) : undefined;
                if (predicate === undefined || seen.has(name!)) return ["?"];
                const inner: Scope = new Map();
                const names: string[] = [];
                const values: Expression[] = [];
                const count = Math.min(predicate.parameters.length, callArgs.length);
                for (let index = 0; index < count; index++) {
                    const parameter = predicate.parameters[index]!;
                    const argument = callArgs[index]!;
                    const value = this.evaluator.value(argument, scope);
                    if (value instanceof Definition) {
                        inner.set(parameter, value);
                    } else if (this.dynamic(argument, scope)) {
                        this.variables += 1;
                        const variable = new JsVar(`a${this.variables}`);
                        inner.set(parameter, variable);
                        names.push(variable.name);
                        values.push(this.compile(argument, scope, seen));
                    } else {
                        inner.set(parameter, value);
                    }
                }
                return ["call", names, values, this.statements(predicate.body, inner, new Set([...seen, name!]))];
            }
        }
        // `is`, maps and arrays of the definition's values, and anything else: unknown, as the evaluator has them
        return ["?"];
    }

    /** Whether a predicate's statements hold, as `Evaluator.statementsHold` decides: true, false, or unknown. */
    statements(node: Node, scope: Scope, seen: ReadonlySet<string>): Expression {
        if (node.kind === "block") {
            return ["all", (node.args as Node[]).map((statement) => this.statements(statement, scope, seen))];
        }
        if (node.kind === "expression") return this.compile(node.args[0], scope, seen);
        if (node.kind === "annotated") return this.statements(node.args[1], scope, seen);
        if (node.kind === "if") {
            const condition = this.compile(node.args[0], scope, seen);
            const then: Expression = node.args[1] === null ? ["is", true] : this.statements(node.args[1], scope, seen);
            const otherwise: Expression = node.args[2] === null ? ["is", true] : this.statements(node.args[2], scope, seen);
            return ["held", condition, then, otherwise];
        }
        return ["is", true];
    }
}

/** A condition, as JavaScript (see `RUNTIME`'s helpers). */
export function script(expression: Expression): string {
    switch (expression[0]) {
        case "?":
            return "U";
        case "is":
            return expression[1] === undefined ? "undefined" : pyJson(expression[1], { floats: true });
        case "v":
            return `v(${jsonDumps(expression[1])})`;
        case "arg":
            return expression[1];
        case "get":
            return `get(${script(expression[1])}, ${script(expression[2])})`;
        case "!":
            return `not(${script(expression[1])})`;
        case "neg":
            return `neg(${script(expression[1])})`;
        case "&&":
            return `and(${script(expression[1])}, () => ${script(expression[2])})`;
        case "||":
            return `or(${script(expression[1])}, () => ${script(expression[2])})`;
        case "op":
            return `op(${jsonDumps(expression[1])}, ${script(expression[2])}, ${script(expression[3])})`;
        case "if":
            return `tern(${script(expression[1])}, () => ${script(expression[2])}, () => ${script(expression[3])})`;
        case "held":
            return `held(${script(expression[1])}, () => ${script(expression[2])}, () => ${script(expression[3])})`;
        case "all":
            return `all([${expression[1].map((part) => `() => ${script(part)}`).join(", ")}])`;
        case "call":
            return `((${expression[1].join(", ")}) => ${script(expression[3])})(${expression[2].map(script).join(", ")})`;
    }
}

/** A value the evaluator found, as JSON: enums as `Enum.VALUE`, and anything it can't be as unknown. */
function convert(value: unknown): unknown {
    if (value === undefined || value === null || ["boolean", "number", "string"].includes(typeof value)) return value;
    if (value instanceof EnumValue) return `${value.type}.${value.value}`;
    if (value instanceof PyMap) {
        const converted = new Map<string, unknown>();
        for (const [key, item] of value.items()) {
            if (typeof key !== "string") return UNKNOWN;
            const convertedItem = convert(item);
            if (convertedItem === UNKNOWN) return UNKNOWN;
            if (convertedItem !== undefined && convertedItem !== null) converted.set(key, convertedItem);
        }
        return converted;
    }
    if (Array.isArray(value)) {
        const items = value.map(convert);
        return items.some((item) => item === UNKNOWN || item === undefined || item === null) ? UNKNOWN : items;
    }
    return UNKNOWN;
}

/**
 * A lookup table's levels, without its values, for the page's script: each level's name (which conditions read),
 * label, default, and entries, in order (each its name and the next level, or null at the last; a list, as JavaScript
 * puts number-like keys of an object first).
 */
export function lookupTree(table: unknown): LookupTree | null {
    const entries = table instanceof PyMap ? table.get("entries") : undefined;
    if (!(entries instanceof PyMap) || !entries.size) return null;
    const map = table as PyMap;
    const fallback = map.get("default");
    return {
        name: pyStr(map.get("name", "")),
        label: pyStr(map.get("displayName", map.get("name", ""))),
        default: fallback === undefined || fallback === null ? null : pyStr(fallback),
        entries: entries.items().map(([name, entry]) => [pyStr(name), lookupTree(entry)])
    };
}

/** A parameter's value, as `fs ui --set` takes it. */
function settingText(parameter: Parameter): string {
    if (parameter.kind === "boolean") return truthy(parameter.value) ? "true" : "false";
    if (parameter.kind === "lookup") return parameter.default;
    if (parameter.kind === "array") return parameter.defaultSetting;
    return parameter.value === undefined || parameter.value === null ? "" : pyStr(parameter.value);
}

/** What the page needs to draw a parameter (see `parameterData`). */
export interface ParameterData {
    name: string;
    attr: string;
    kind: string;
    hints: string[];
    tip: string;
    button: boolean;
    default: string;
    enum?: string;
    /** Each value's name, for an enum an array item's label can show */
    names?: Map<string, string>;
    /** An array's: its items' label template, if it has one, and what an item with no label is called */
    template?: string;
    itemName?: string;
    tree?: LookupTree | null;
    html?: Map<string, string>;
    setBy?: SetByTree;
}

/**
 * What the page needs to draw a parameter: how it's laid out, its tooltip, its default (as a setting), and its HTML:
 * for each value of an enum or boolean, with a token where a typed value goes, or for a query, focused (the first in
 * the dialog) and not.
 */
export function parameterData(parameter: Parameter, theme: string): ParameterData {
    const data: ParameterData = {
        name: parameter.name,
        attr: attribute(parameter.name),
        kind: parameter.kind,
        hints: parameter.hintNames,
        tip: tooltip(parameter),
        button: isButton(parameter),
        default: settingText(parameter)
    };
    const render = (value: unknown, focused = true): string => {
        const item = parameter.copy();
        item.value = value;
        const renderer = new Renderer(theme);
        renderer.focused = focused;
        return renderer.parameter(item);
    };
    if (parameter.kind === "enum" && parameter.enum !== null) {
        data.enum = parameter.enum.name;
        if (parameter.key.includes(".")) data.names = new Map(parameter.enum.values);
        data.html = new Map([...parameter.enum.values.keys()].map((value) => [value, render(value)]));
    } else if (parameter.kind === "boolean") {
        data.html = new Map([
            ["true", render(true)],
            ["false", render(false)]
        ]);
    } else if (parameter.kind === "query" || parameter.kind === "reference") {
        data.html = new Map([
            ["focus", render(undefined, false)],
            ["plain", render(undefined)]
        ]);
    } else if (["length", "angle", "integer", "real", "string"].includes(parameter.kind)) {
        data.html = new Map([["typed", render(VALUE_TOKEN)]]);
    } else if (parameter.kind === "lookup") {
        const tree = lookupTree(parameter.annotation.get("Lookup Table"));
        data.tree = tree;
        if (tree === null) data.html = new Map([["plain", render(undefined)]]);
    } else if (parameter.kind === "array") {
        const renderer = new Renderer(theme);
        const template = parameter.annotation.get("Item label template");
        if (typeof template === "string") data.template = template;
        data.itemName = itemName(parameter);
        data.html = new Map([
            ["list", renderer.arrayList(parameter, ITEM_TOKENS.contents, ITEM_TOKENS.next)],
            ["item", renderer.arrayItem(parameter, ITEM_TOKENS.index, ITEM_TOKENS.label, ITEM_TOKENS.contents)]
        ]);
    } else {
        data.html = new Map([["plain", render(parameter.value)]]);
    }
    return data;
}

/** A feature's dialog, for `RUNTIME`. */
export interface DialogData {
    title: string;
    tree: TreeNode[];
    parameters: Map<string, ParameterData>;
}

function compileDialog(project: Project, stdDir: string, path: string, featureName: string | null, setBy?: SetByLoader) {
    const [declarations, feature, name] = loadFeature(project, stdDir, path, featureName);
    const builder = new DialogBuilder(declarations, new Map());
    builder.build(feature);
    const compiler = new DialogCompiler(declarations, builder);
    const tree: TreeNode[] = [];
    compiler.walk(feature.precondition, new Map([["definition", new Definition()]]), tree, new PyMap());
    const parameters = new Map(builder.parameters);
    for (const parameter of itemParameters(declarations, feature, builder)) parameters.set(parameter.key, parameter);
    return {
        title: featureTitle(builder.evaluator, feature, name),
        tree,
        compiler,
        parameters,
        setBy: setByTrees(path, builder, setBy ?? evaluatorSetBy(project.files))
    };
}

/** A feature's dialog as data, for a page to draw in its own style (see dialog.ts). */
export function featureDialog(project: Project, stdDir: string, path: string, featureName: string | null): Dialog {
    const { title, tree, compiler, parameters, setBy } = compileDialog(project, stdDir, path, featureName);
    const group = ({ label, drive, collapsed, c }: TreeNode & { t: "g" }): DialogGroup => ({
        t: "g",
        name: label,
        drive,
        collapsed,
        c: nodes(c)
    });
    const nodes = (each: readonly TreeNode[]): DialogNode[] =>
        each.map((node): DialogNode => {
            if (node.t === "g") return group(node);
            if (node.t === "a") return { ...node, c: nodes(node.c) };
            if (node.t === "p") return node;
            const { c, a, b, dg } = node;
            return {
                t: "if",
                c: compiler.conditions[c]!,
                a: nodes(a),
                b: nodes(b),
                dg: dg.flatMap((header) => (header.t === "g" ? [group(header)] : []))
            };
        });
    const dialog = {
        // Without the number of its place in a feature list
        title: title.replace(/ 1$/, ""),
        tree: nodes(tree),
        parameters: new Map([...parameters].map(([key, parameter]) => [key, dialogParameter(parameter, setBy.get(key))]))
    };
    return JSON.parse(pyJson(dialog)) as Dialog;
}

function dialogParameter(parameter: Parameter, setBy: SetByTree | undefined): DialogParameter {
    const { annotation, kind, hintNames } = parameter;
    const textOf = (key: string): string | undefined => {
        const value = annotation.get(key);
        return typeof value === "string" && value !== "" ? value : undefined;
    };
    const tree = kind === "lookup" ? lookupTree(annotation.get("Lookup Table")) : null;
    const template = textOf("Item label template");
    const description = textOf("Description");
    const filter = textOf(FILTER_TEXT);
    const maxPicks = annotation.get("MaxNumberOfPicks");
    return {
        name: parameter.name,
        label: parameter.label,
        kind,
        ...(hintNames.length > 0 && { hints: hintNames }),
        ...(description !== undefined && { description }),
        default: settingText(parameter),
        ...(parameter.enum !== null && {
            enum: parameter.enum.name,
            options: [...parameter.enum.values].map(([value, label]) => ({ value, label }))
        }),
        ...(tree !== null && { tree }),
        ...numberRange(kind, parameter.bounds),
        ...(filter !== undefined && { filter }),
        ...(typeof maxPicks === "number" && { maxPicks }),
        ...(kind === "array" && { itemName: itemName(parameter) }),
        ...(template !== undefined && { template }),
        ...(annotation.get("Show labels only") === true && { labelsOnly: true }),
        ...(setBy !== undefined && { setBy: setBy as unknown as SetByNode })
    };
}

/** How many inches, degrees, or ones each unit a parameter's bounds can be in is */
const RANGE_UNITS: Record<string, Record<string, number>> = {
    length: { inch: 1, meter: 1 / 0.0254, centimeter: 1 / 2.54, millimeter: 1 / 25.4, foot: 12, yard: 36 },
    angle: { degree: 1, radian: 180 / Math.PI },
    integer: { unitless: 1 },
    real: { unitless: 1 }
};

function numberRange(kind: string, bounds: unknown): { min?: number; max?: number } {
    if (!(bounds instanceof PyMap)) return {};
    for (const [unit, size] of Object.entries(RANGE_UNITS[kind] ?? {})) {
        const range = bounds.get(new Unit(unit));
        if (!Array.isArray(range) || range.length !== 3) continue;
        const [min, , max] = range as unknown[];
        if (typeof min === "number" && typeof max === "number") return { min: min * size, max: max * size };
    }
    return {};
}

/**
 * A feature's dialog, for `RUNTIME`: its title, structure (the tree), parameters (by key), and the JavaScript of its
 * conditions (`const CONDITIONS = [...]`).
 */
export function dialogData(
    project: Project,
    stdDir: string,
    path: string,
    featureName: string | null,
    theme = "dark",
    setBy?: SetByLoader
): [DialogData, string] {
    const compiled = compileDialog(project, stdDir, path, featureName, setBy);
    const { title, tree, compiler } = compiled;
    const parameters = new Map<string, ParameterData>();
    for (const [key, parameter] of compiled.parameters) {
        const data = parameterData(parameter, theme);
        const found = compiled.setBy.get(key);
        if (found !== undefined) data.setBy = found;
        parameters.set(key, data);
    }
    const data: DialogData = { title, tree, parameters };
    const conditions =
        "const CONDITIONS = [\n" + compiler.conditions.map((condition) => `  (v) => ${script(condition)},\n`).join("") + "];\n";
    return [data, conditions];
}

/** Every parameter of the feature's arrays' items, as every item's: its key has `ANY_ITEM` for the item's position. */
function itemParameters(declarations: Declarations, feature: Feature, builder: DialogBuilder): Parameter[] {
    const arrays = [...builder.parameters.values()].filter((parameter) => parameter.kind === "array");
    if (!arrays.length) return [];
    // An array declares its items' parameters once it has an item
    const filled = new DialogBuilder(declarations, new Map(arrays.map((array) => [array.key, "1"])));
    filled.build(feature);
    return arrays.flatMap((array) => {
        const first = `${array.key}.0.`;
        return [...filled.parameters.values()]
            .filter((parameter) => parameter.key.startsWith(first))
            .map((parameter) => Object.assign(parameter.copy(), { key: `${array.key}.${ANY_ITEM}.${parameter.name}` }));
    });
}

/**
 * The settings of the parameters editing logic sets from a function of the definition, by what it reads (see
 * `SetBy.tree`), for the page's `setting`. Those it can't work out are left out (keeping their defaults).
 */
export function setByTrees(path: string, builder: DialogBuilder, loader?: SetByLoader): Map<string, SetByTree> {
    const trees = new Map<string, SetByTree>();
    if (![...builder.parameters.values()].some((parameter) => parameter.annotation.has("Set By"))) return trees;
    const setBy = new SetBy(path, builder, loader);
    for (const key of setBy.parameters.keys()) {
        let found: SetByTree | null;
        try {
            found = setBy.tree(key);
        } catch {
            // The feature's file doesn't load in the evaluator
            continue;
        }
        if (found !== null) trees.set(key, found);
    }
    return trees;
}

export function buttonsJson(): string {
    return jsonDumps(Object.keys(BUTTONS).sort());
}

/**
 * The page's dialog (live-dialog-runtime.js): helpers for conditions (mirroring ui.ts's Evaluator), the walk of the
 * tree, and the layout (mirroring ui.ts's Renderer). `DIALOG` (see `dialogData`) and `CONDITIONS` come before it.
 * `renderList(settings)` is the HTML of the dialog's parameters for some settings (as `fs ui --set` takes them).
 */
export const RUNTIME = LIVE_DIALOG_RUNTIME.replaceAll("%BUTTONS%", buttonsJson())
    .replaceAll("%TOKEN%", VALUE_TOKEN)
    .replaceAll("%ITEM_TOKENS%", jsonDumps(ITEM_TOKENS))
    .replaceAll("%ANY_ITEM%", ANY_ITEM);

/** The script defining a dialog's `DIALOG`, `CONDITIONS`, and `RUNTIME`, safe in a page's script element. */
export function pageScript(data: DialogData, conditions: string): string {
    return `const DIALOG = ${pyJson(data, { compact: true })};\n${conditions}${RUNTIME}`.replaceAll("</", "<\\/");
}
