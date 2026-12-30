/**
 * A feature's dialog as data, for a page to draw in a style of its own: its structure, its parameters, and conditions
 * which aren't code, so one from anywhere is safe to read. `featureDialog` (live-dialog.ts) makes one from a feature,
 * and `shownItems` says what it shows for some settings, as `fs ui --set` would. A leaf, so the browser imports it.
 */

export type ParameterKind =
    | "query"
    | "enum"
    | "boolean"
    | "length"
    | "angle"
    | "integer"
    | "real"
    | "lookup"
    | "string"
    | "reference"
    | "button"
    | "array"
    | "other";

/** A condition, or a part of one, by its operator. What can't be known is `["?"]`. */
export type Expression =
    | ["?"]
    /** A value: an enum's is `Enum.VALUE`, and none is `undefined`'s */
    | ["is", unknown?]
    /** A parameter's value, by its key */
    | ["v", string]
    /** A predicate's argument, by the name `call` gives it */
    | ["arg", string]
    | ["get", Expression, Expression]
    | ["!", Expression]
    | ["neg", Expression]
    | ["&&" | "||", Expression, Expression]
    | ["op", string, Expression, Expression]
    | ["if", Expression, Expression, Expression]
    /** An if statement: it holds where its branch does */
    | ["held", Expression, Expression, Expression]
    | ["all", Expression[]]
    | ["call", string[], Expression[], Expression];

/** A lookup table's levels: each one's name, which conditions read, its label, and its entries in order. */
export interface LookupTree {
    name: string;
    label: string;
    default: string | null;
    entries: [string, LookupTree | null][];
}

/** What editing logic sets a parameter to, by the settings it reads (see set-by.ts's `SetBy.tree`). */
export interface SetByNode {
    k?: string;
    l?: string;
    b?: Record<string, SetByNode>;
    v?: string | null;
}

export interface DialogOption {
    value: string;
    label: string;
    /** Always shown without */
    when?: Expression;
}

export interface DialogParameter {
    name: string;
    label: string;
    kind: ParameterKind;
    hints?: string[];
    description?: string;
    /** As a setting: an enum's value, `true`, `1 in`, or a lookup table's levels, `WCP > 1/2 in.` */
    default: string;
    /** An enum's type, which conditions compare it by; without, they compare its option */
    enum?: string;
    options?: DialogOption[];
    tree?: LookupTree;
    /** A number's, in inches or degrees */
    min?: number;
    max?: number;
    /** What a query takes, as its feature says it */
    filter?: string;
    maxPicks?: number;
    /** An array's: its items' label, like `#size bolt`, and what one without a label is called */
    template?: string;
    itemName?: string;
    /** Its items can be removed, but not added or opened */
    labelsOnly?: boolean;
    setBy?: SetByNode;
}

export type DialogNode =
    | { t: "p"; k: string }
    /** An array's items: the keys inside have `#` for an item's position */
    | { t: "a"; k: string; c: DialogNode[] }
    | DialogGroup
    /** `dg` is the groups whose headers still show where it doesn't hold */
    | { t: "if"; c: Expression; a: DialogNode[]; b: DialogNode[]; dg: DialogGroup[] };

export interface DialogGroup {
    t: "g";
    name: string;
    /** The checkbox which turns it on, by its name */
    drive: string | null;
    collapsed: boolean;
    c: DialogNode[];
}

export interface Dialog {
    title: string;
    tree: DialogNode[];
    /** By key: an array's items' are `items.#.length` */
    parameters: Record<string, DialogParameter>;
}

/** What's been set, by key, as `fs ui --set` takes it: an array's is how many items it has. */
export type DialogSettings = Readonly<Record<string, string>>;

export type ShownItem = ShownParameter | { t: "g"; name: string; drive: string | null; collapsed: boolean; items: ShownItem[] };

export interface ShownParameter {
    t: "p";
    key: string;
    parameter: DialogParameter;
    /** An array's: what each item shows */
    items?: ShownItem[][];
}

/** Stands for an item's position in its parameters' keys */
export const ANY_ITEM = "#";

export function parameterOf(dialog: Dialog, key: string): DialogParameter | undefined {
    const generic = key.replace(/\.\d+\./, `.${ANY_ITEM}.`);
    return Object.hasOwn(dialog.parameters, generic) ? dialog.parameters[generic] : undefined;
}

/** Each level of a lookup table a setting goes through, and what's chosen there, following its choices, then defaults. */
export function lookupLevels(tree: LookupTree, path: string): { level: LookupTree; choice: string }[] {
    const choices = path ? path.split(" > ") : [];
    const levels: { level: LookupTree; choice: string }[] = [];
    let node: LookupTree | null = tree;
    while (node) {
        const names: string[] = node.entries.map(([name]) => name);
        let choice: string | null = choices[levels.length] ?? node.default;
        if (choice === null || !names.includes(choice)) {
            // Onshape's default without one: the first in key order, as FeatureScript maps are sorted
            choice = node.default !== null && names.includes(node.default) ? node.default : [...names].sort()[0]!;
        }
        levels.push({ level: node, choice });
        node = node.entries[names.indexOf(choice)]![1];
    }
    return levels;
}

/** What a parameter is set to: what's been set, or editing logic would, or its default, if that's still an option. */
export function settingOf(dialog: Dialog, settings: DialogSettings, key: string): string {
    const parameter = parameterOf(dialog, key);
    if (parameter === undefined) return "";
    let found = Object.hasOwn(settings, key) ? settings[key]! : undefined;
    if (found === undefined && parameter.setBy) found = setByValue(dialog, settings, parameter.setBy);
    found ??= parameter.default;
    if (parameter.options?.some(({ when }) => when)) {
        const options = shownOptions(dialog, settings, key);
        if (options.length && !options.some(({ value }) => value === found)) {
            return (options.find(({ value }) => value === parameter.default) ?? options[0]!).value;
        }
    }
    return found;
}

export function shownOptions(dialog: Dialog, settings: DialogSettings, key: string): DialogOption[] {
    const options = parameterOf(dialog, key)?.options ?? [];
    return options.filter(({ when }) => !when || holds(dialog, settings, when, (name) => name));
}

function setByValue(dialog: Dialog, settings: DialogSettings, tree: SetByNode): string | undefined {
    let node: SetByNode | undefined = tree;
    while (node?.k !== undefined) {
        const parameter = parameterOf(dialog, node.k);
        let value: string | undefined = parameter && settingOf(dialog, settings, node.k);
        if (parameter?.tree) {
            const l: string | undefined = node.l;
            value = lookupLevels(parameter.tree, value ?? "").find(({ level }) => level.name === l)?.choice;
        }
        node = value === undefined ? undefined : node.b?.[value];
    }
    return node?.v ?? undefined;
}

/** The parameters and groups shown, in order. */
export function shownItems(dialog: Dialog, settings: DialogSettings): ShownItem[] {
    const shown = new Map<string, ShownParameter>();
    const walk = (nodes: readonly DialogNode[], at: (key: string) => string): ShownItem[] =>
        nodes.flatMap((node): ShownItem[] => {
            switch (node.t) {
                case "p": {
                    const key = at(node.k);
                    const parameter = parameterOf(dialog, key);
                    if (!parameter || shown.has(key)) return [];
                    const item: ShownParameter = { t: "p", key, parameter };
                    shown.set(key, item);
                    return [item];
                }
                case "a": {
                    const array = shown.get(node.k);
                    if (array) {
                        array.items = Array.from({ length: Number(settingOf(dialog, settings, node.k)) }, (_, index) =>
                            walk(node.c, (key) => key.replace(`.${ANY_ITEM}.`, `.${index}.`))
                        );
                    }
                    return [];
                }
                case "g":
                    return [groupOf(node, walk(node.c, at))];
                case "if": {
                    if (holds(dialog, settings, node.c, at)) return walk(node.a, at);
                    // A group whose checkbox is off, but shown, still shows its header
                    const headers = node.dg.filter(({ drive }) => drive !== null && shown.has(at(drive)));
                    return [...headers.map((group) => groupOf(group, [])), ...walk(node.b, at)];
                }
            }
        });
    return walk(dialog.tree, (key) => key);
}

function groupOf({ name, drive, collapsed }: DialogGroup, items: ShownItem[]): ShownItem {
    return { t: "g", name, drive, collapsed, items };
}

// Conditions, as ui.ts's `Evaluator` evaluates them

const UNKNOWN = Symbol("unknown");

/** Whether a condition holds, or can't be known. */
function holds(dialog: Dialog, settings: DialogSettings, condition: Expression, at: (key: string) => string): boolean {
    const value = evaluate(condition, (key) => valueOf(dialog, settings, at(key)), {});
    return value === UNKNOWN || truthy(value);
}

/** A parameter's value, as conditions read it. */
function valueOf(dialog: Dialog, settings: DialogSettings, key: string): unknown {
    const parameter = parameterOf(dialog, key);
    if (parameter === undefined) return undefined;
    const value = settingOf(dialog, settings, key);
    if (parameter.kind === "enum") return parameter.enum === undefined ? value : `${parameter.enum}.${value}`;
    if (parameter.kind === "boolean") return value === "true";
    if (parameter.tree) {
        return Object.fromEntries(lookupLevels(parameter.tree, value).map(({ level, choice }) => [level.name, choice]));
    }
    return undefined;
}

function evaluate(expression: Expression, read: (key: string) => unknown, scope: Readonly<Record<string, unknown>>): unknown {
    const value = (each: Expression): unknown => evaluate(each, read, scope);
    switch (expression[0]) {
        case "?":
            return UNKNOWN;
        case "is":
            return expression[1];
        case "v":
            return read(expression[1]);
        case "arg":
            return scope[expression[1]];
        case "get":
            return member(value(expression[1]), value(expression[2]));
        case "!": {
            const found = value(expression[1]);
            return found === UNKNOWN ? UNKNOWN : !truthy(found);
        }
        case "neg": {
            const found = value(expression[1]);
            return typeof found === "number" ? -found : UNKNOWN;
        }
        case "&&":
        case "||": {
            const first = value(expression[1]);
            if (first === UNKNOWN) return UNKNOWN;
            const isOr = expression[0] === "||";
            return truthy(first) === isOr ? isOr : value(expression[2]);
        }
        case "op":
            return operate(expression[1], value(expression[2]), value(expression[3]));
        case "if":
        case "held": {
            const condition = value(expression[1]);
            if (condition === UNKNOWN) return UNKNOWN;
            return value(truthy(condition) ? expression[2] : expression[3]);
        }
        case "all": {
            let result: unknown = true;
            for (const statement of expression[1]) {
                const found = value(statement);
                if (found === false) return false;
                if (found === UNKNOWN) result = UNKNOWN;
            }
            return result;
        }
        case "call": {
            const [, names, values, body] = expression;
            const inner = Object.fromEntries(names.map((name, index) => [name, value(values[index]!)]));
            return evaluate(body, read, { ...scope, ...inner });
        }
    }
}

function truthy(value: unknown): boolean {
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "object" && value !== null) return Object.keys(value).length > 0;
    return Boolean(value);
}

function equal(a: unknown, b: unknown): boolean {
    if (a === b) return true;
    if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
    const [left, right] = [a as Record<string, unknown>, b as Record<string, unknown>];
    const keys = Object.keys(left);
    return keys.length === Object.keys(right).length && keys.every((key) => Object.hasOwn(right, key) && equal(left[key], right[key]));
}

function member(target: unknown, key: unknown): unknown {
    if (target === UNKNOWN || key === UNKNOWN || typeof target !== "object" || target === null) return UNKNOWN;
    if (Array.isArray(target)) {
        return typeof key === "number" && key >= 0 && key < target.length ? (target[Math.floor(key)] as unknown) : UNKNOWN;
    }
    const name = String(key);
    return Object.hasOwn(target, name) ? (target as Record<string, unknown>)[name] : undefined;
}

function operate(operator: string, a: unknown, b: unknown): unknown {
    if (a === UNKNOWN || b === UNKNOWN) return UNKNOWN;
    if (operator === "==") return equal(a, b);
    if (operator === "!=") return !equal(a, b);
    if (operator === "~") return text(a) + text(b);
    if (typeof a !== "number" || typeof b !== "number") return UNKNOWN;
    switch (operator) {
        case "+":
            return a + b;
        case "-":
            return a - b;
        case "*":
            return a * b;
        case "/":
            return b ? a / b : UNKNOWN;
        case "%":
            return b ? a % b : UNKNOWN;
        case "^":
            return a ** b;
        case "<":
            return a < b;
        case ">":
            return a > b;
        case "<=":
            return a <= b;
        case ">=":
            return a >= b;
    }
    return UNKNOWN;
}

function text(value: unknown): string {
    return typeof value === "number" ? String(Number(value.toPrecision(6))) : String(value);
}
