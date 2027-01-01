/**
 * Part Studios which expose a feature through their configuration, for definitions in featurescripts/ (see
 * fasteners/fastenerTables.ts).
 *
 * A configured studio holds one instance of a feature, and a configuration input for each of its parameters: each
 * input configures its parameter (`BTMParameterConfigured`), with one value per option, or per state of a checkbox. A
 * List input's options can each be shown only for some combinations of earlier inputs, which is how a lookup table is
 * laid out as a configuration (`LookupTable`). A whole input can be shown only for some, too; hidden, it takes its
 * default. An input of one option is fixed: it's left out of the configuration, and its parameter set to that option
 * when the feature's inserted.
 *
 * The definition is the source of both sides: the feature's enums and data (`fs gen`), and the configuration
 * (`fs build` and `fs release`, see docs/featurescripts/parts.md). Option ids are FeatureScript identifiers, since
 * Onshape makes each List input an enum (`<input id>_conf`) whose values are its option ids.
 *
 * Runs anywhere: no Node imports (file writes are in configured-studios-node.ts).
 */

import { ApiError, type Api } from "../onshape-api/api.ts";
import {
    addFeature,
    createPartStudio,
    deleteFeature,
    getDocumentElements,
    getFeatures,
    updateConfiguration,
    updateFeature
} from "../onshape-api/endpoints.ts";
import { ElementPath, type InstancePath } from "../onshape-api/paths.ts";
import { ElementType } from "../onshape-api/types.ts";
import type { Files } from "../util/files.ts";
import { basename, dirname, join, stem } from "../util/path.ts";
import { deepEqual, dumpJson, repr } from "../util/py-json.ts";
import { capitalize, escapeRegExp } from "../util/text.ts";

const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;

export type Combination = Readonly<Record<string, string>>;
/** Each, the options of earlier inputs it shows with: shown when any one matches. */
export type Combinations = readonly Combination[];

type Json = Record<string, any>;

export interface OptionFields {
    /** A FeatureScript identifier, like `NO_10_32`. */
    id: string;
    /** The name shown, like `#10-32`. */
    name: string;
    /** The configured parameter's value for it: an enum value's name, or an expression for a quantity (`0.5 in`). */
    value: string;
    /** The combinations of earlier inputs' options which show it; every combination shows it when undefined. */
    shownWhen?: Combinations | undefined;
}

/** An option of a List input. */
export class Option implements OptionFields {
    readonly id: string;
    readonly name: string;
    readonly value: string;
    readonly shownWhen?: Combinations | undefined;

    constructor(fields: OptionFields) {
        this.id = fields.id;
        this.name = fields.name;
        this.value = fields.value;
        this.shownWhen = fields.shownWhen ?? undefined;
    }

    replace(changes: Partial<OptionFields>): Option {
        return new Option({ ...this, ...changes });
    }
}

export type InputKind = "enum" | "length" | "switch" | "boolean" | "variable" | "quantity" | "text";

/** A unit a quantity's typed in, by the name typed: Onshape's name for it, what it measures, and its size in base units. */
export const UNITS: Readonly<Record<string, { name: string; type: "LENGTH" | "ANGLE"; size: number }>> = {
    in: { name: "inch", type: "LENGTH", size: 0.0254 },
    mm: { name: "millimeter", type: "LENGTH", size: 0.001 },
    cm: { name: "centimeter", type: "LENGTH", size: 0.01 },
    m: { name: "meter", type: "LENGTH", size: 1 },
    ft: { name: "foot", type: "LENGTH", size: 0.3048 },
    yd: { name: "yard", type: "LENGTH", size: 0.9144 },
    deg: { name: "degree", type: "ANGLE", size: Math.PI / 180 },
    rad: { name: "radian", type: "ANGLE", size: 1 }
};

/** A quantity as Onshape takes one (`0.5 in`, `25 deg`); undefined for anything else. */
export function parseQuantity(text: string): { value: number; unit: string } | undefined {
    const match = /^\s*([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)\s*([a-z]+)\s*$/.exec(text);
    if (match === null) return undefined;
    const unit = Object.keys(UNITS).find((id) => id === match[2] || UNITS[id]!.name === match[2]);
    return unit === undefined ? undefined : { value: Number(match[1]), unit };
}

export interface InputFields {
    /** The input's id, which configurations are encoded with (`size=NO_10_32;washer=true`). */
    id: string;
    name: string;
    /** The feature parameter it configures. */
    parameter: string;
    options?: readonly Option[] | undefined;
    /**
     * A List of `options` configuring an enum (`enumName` its type), a length, or a boolean (`switch`: options `false`
     * and `true`, which unlike a checkbox's can show by any number of conditions), a checkbox configuring a boolean, or
     * a variable typed in, which the feature's parameter reads (`#<id>`): an integer from `min` to `max` (`variable`),
     * a length or angle from `min` to `max` in `unit` (`quantity`), or any text (`text`), which an `isAnything`
     * parameter reads.
     */
    kind?: InputKind | undefined;
    /** A variable's or quantity's range. */
    min?: number | undefined;
    max?: number | undefined;
    /** What a quantity's range is in, and what it's shown in where a document's units aren't known: one of `UNITS`. */
    unit?: string | undefined;
    enumName?: string | undefined;
    default?: string | undefined;
    /**
     * The combinations of earlier inputs' options which show it, as an option's are; always shown when undefined. A
     * combination names an input only where that input and its option show.
     */
    shownWhen?: Combinations | undefined;
    /** Whether it may show one option, the rest there having been dropped (see `LookupTable`). */
    showsOne?: boolean | undefined;
}

/** A configuration input, configuring one of the feature's parameters. */
export class Input {
    readonly id: string;
    readonly name: string;
    readonly parameter: string;
    readonly options: readonly Option[];
    readonly kind: InputKind;
    readonly enumName?: string | undefined;
    readonly default?: string | undefined;
    readonly shownWhen?: Combinations | undefined;
    readonly showsOne?: boolean | undefined;
    readonly min?: number | undefined;
    readonly max?: number | undefined;
    readonly unit?: string | undefined;

    constructor(fields: InputFields) {
        this.id = fields.id;
        this.name = fields.name;
        this.parameter = fields.parameter;
        this.options = fields.options ?? [];
        this.kind = fields.kind ?? "enum";
        this.enumName = fields.enumName ?? undefined;
        this.default = fields.default ?? undefined;
        this.shownWhen = fields.shownWhen ?? undefined;
        this.showsOne = fields.showsOne ?? undefined;
        this.min = fields.min ?? undefined;
        this.max = fields.max ?? undefined;
        this.unit = fields.unit ?? undefined;
        this.check();
    }

    private check(): void {
        if (!IDENTIFIER.test(this.id)) throw new Error(`Input ${repr(this.id)} isn't a FeatureScript identifier`);
        if (this.kind === "boolean") {
            if (this.options.length || ![undefined, "true", "false"].includes(this.default)) {
                throw new Error(`Input ${this.id} is a checkbox: it has no options, and defaults to true or false`);
            }
            return;
        }
        if (this.kind === "text") {
            if (this.options.length) throw new Error(`Input ${this.id} is text: it has no options`);
            if (this.default === undefined) throw new Error(`Input ${this.id} is text, so it needs a default`);
            return;
        }
        if (this.kind === "variable") {
            const [min, max] = [this.min, this.max];
            if (this.options.length) throw new Error(`Input ${this.id} is a variable: it has no options`);
            if (min === undefined || max === undefined || !Number.isInteger(min) || !Number.isInteger(max) || min > max) {
                throw new Error(`Input ${this.id} is a variable, so it needs an integer min and max`);
            }
            if (!isIntegerIn(this.default, min, max)) {
                throw new Error(`Input ${this.id} has default ${repr(this.default)}, which isn't an integer from ${min} to ${max}`);
            }
            return;
        }
        if (this.kind === "quantity") {
            if (this.options.length) throw new Error(`Input ${this.id} is a quantity: it has no options`);
            if (this.min === undefined || this.max === undefined || this.min > this.max || UNITS[this.unit ?? ""] === undefined) {
                throw new Error(`Input ${this.id} is a quantity, so it needs a min, a max and their unit`);
            }
            if (this.default === undefined || this.quantityIn(this.default) === undefined) {
                throw new Error(`Input ${this.id} has default ${repr(this.default)}, which isn't ${this.takesWhat()}`);
            }
            return;
        }
        const ids = this.options.map((option) => option.id);
        if (!ids.length) throw new Error(`Input ${this.id} has no options`);
        if (new Set(ids).size !== ids.length) throw new Error(`Input ${this.id} has duplicate options: ${repr(ids)}`);
        for (const id of ids) {
            if (!IDENTIFIER.test(id)) throw new Error(`Input ${this.id}: ${repr(id)} isn't a FeatureScript identifier`);
        }
        if (this.kind === "switch" && !ids.every((id) => id === "false" || id === "true")) {
            throw new Error(`Input ${this.id} is a switch, so its options are false and true`);
        }
        if (this.kind === "enum" && this.enumName === undefined) {
            throw new Error(`Input ${this.id} configures an enum, so it needs its enum_name`);
        }
        if (this.default !== undefined && !ids.includes(this.default)) {
            throw new Error(`Input ${this.id} has default ${repr(this.default)}, which isn't one of ${repr(ids)}`);
        }
        if (this.fixed && (this.shownWhen !== undefined || this.options[0]!.shownWhen !== undefined)) {
            throw new Error(`Input ${this.id} has one option, so it's fixed, and shown nowhere`);
        }
    }

    get defaultOption(): string {
        if (this.kind === "boolean") return this.default || "false";
        if (this.typed) return this.default!;
        return this.default || this.options[0]!.id;
    }

    optionIds(): Set<string> {
        return new Set(this.options.map((option) => option.id));
    }

    /** Whether it's typed in, so has no options. */
    get typed(): boolean {
        return this.kind === "variable" || this.kind === "quantity" || this.kind === "text";
    }

    /** A quantity's value in its own unit, if it's one the input takes. */
    private quantityIn(value: string): number | undefined {
        const parsed = parseQuantity(value);
        const [unit, own] = [UNITS[parsed?.unit ?? ""], UNITS[this.unit!]!];
        if (parsed === undefined || unit?.type !== own.type) return undefined;
        // Rounded past what converting it loses, so a range's ends are in it in any unit
        const converted = parsed.unit === this.unit ? parsed.value : Number(((parsed.value * unit.size) / own.size).toPrecision(12));
        return converted >= this.min! && converted <= this.max! ? converted : undefined;
    }

    /** A value it takes, as a configuration holds it: a number or quantity spelled one way, its quantity in its own unit. */
    spelled(value: string): string {
        if (this.kind === "variable") return String(Number(value));
        return this.kind === "quantity" ? `${this.quantityIn(value)} ${this.unit}` : value;
    }

    /** What a typed input takes, for errors: `an integer from 10 to 500`. */
    takesWhat(): string {
        if (this.kind === "text") return "text";
        const unit = this.unit === undefined ? "" : ` ${this.unit}`;
        return `${this.kind === "variable" ? "an integer" : UNITS[this.unit!]!.type === "ANGLE" ? "an angle" : "a length"} from ${this.min}${unit} to ${this.max}${unit}`;
    }

    /** Whether it's a List of one option, which the configuration leaves out. */
    get fixed(): boolean {
        return this.kind !== "boolean" && !this.typed && this.options.length === 1;
    }

    /** Whether `value` is one the input takes: a variable's integer or a quantity in range, any text, or one of a List's options. */
    takes(value: string): boolean {
        if (this.kind === "text") return true;
        if (this.kind === "variable") return isIntegerIn(value, this.min!, this.max!);
        if (this.kind === "quantity") return this.quantityIn(value) !== undefined;
        if (this.kind === "boolean") return value === "true" || value === "false";
        return this.optionIds().has(value);
    }

    replace(changes: Partial<InputFields>): Input {
        return new Input({ ...this, ...changes });
    }
}

/** The vendor option for a part nobody's in particular: it offers everything any vendor makes. */
export const GENERIC = "GENERIC";

/**
 * Everything a studio makes, each a row of its inputs' options in `ids`' order: its definition's own table, since the
 * configuration leaves out an input with one choice, which would hide what Generic is missing.
 */
export interface Made {
    readonly ids: readonly string[];
    readonly rows: readonly (readonly string[])[];
    /** An input whose options are ranges, which vendors split differently: Generic's need only cover each of theirs. */
    readonly range?: OptionRange | undefined;
}

export interface OptionRange {
    readonly id: string;
    readonly ends: (option: string) => readonly [number, number];
    /** How far apart two ranges' ends may be and still meet. */
    readonly tolerance: number;
}

/** Inputs FRCDesignApp shows under one heading, as an Onshape feature dialog's group is. Onshape's configuration panel has none. */
export interface InputGroup {
    name: string;
    /** A checkbox shown as the heading, which the others show with. */
    driver?: string | undefined;
    /** Next to each other in the studio's order, the driver first. */
    inputs: readonly string[];
}

export interface ConfiguredStudioFields {
    /** Its key in the definition, like `screw`. */
    name: string;
    /** The constant `defineFeature` is exported as. */
    feature: string;
    inputs: readonly Input[];
    groups?: readonly InputGroup[] | undefined;
    /** Its tab's name, which `build` finds it by; `name` capitalized when undefined. */
    tab?: string | undefined;
    /** Inputs to factor visibility conditions by before the rest, which are in order. */
    factorFirst?: readonly string[] | undefined;
    /** The id its feature gives the mate connector it makes, under the feature's own (`<featureId>.<id>`). */
    mateConnector?: string | undefined;
    /** The id its feature gives a mate connector on its top, where another part sits on it. */
    topMateConnector?: string | undefined;
    /** The id its feature gives a mate connector on its bottom, where it sits on another part. */
    bottomMateConnector?: string | undefined;
    /** What it makes, which a studio with a Generic vendor needs (see `genericProblems`). */
    made?: Made | undefined;
}

/** A Part Studio exposing `feature` through `inputs`. */
export class ConfiguredStudio {
    readonly name: string;
    readonly feature: string;
    readonly inputs: readonly Input[];
    readonly groups: readonly InputGroup[];
    readonly tab?: string | undefined;
    readonly factorFirst: readonly string[];
    readonly mateConnector?: string | undefined;
    readonly topMateConnector?: string | undefined;
    readonly bottomMateConnector?: string | undefined;
    // Private, so a studio written as JSON leaves its table out
    readonly #made?: Made | undefined;

    constructor(fields: ConfiguredStudioFields) {
        this.name = fields.name;
        this.feature = fields.feature;
        this.inputs = fields.inputs;
        this.groups = fields.groups ?? [];
        this.tab = fields.tab ?? undefined;
        this.factorFirst = fields.factorFirst ?? [];
        this.mateConnector = fields.mateConnector ?? undefined;
        this.topMateConnector = fields.topMateConnector ?? undefined;
        this.bottomMateConnector = fields.bottomMateConnector ?? undefined;
        this.#made = fields.made;
        this.check();
    }

    get tabName(): string {
        return this.tab || capitalize(this.name);
    }

    replace(changes: Partial<ConfiguredStudioFields>): ConfiguredStudio {
        return new ConfiguredStudio({ ...this, made: this.#made, ...changes });
    }

    private check(): void {
        const ids = this.inputs.map((input) => input.id);
        // Vendor is always the first choice (docs/featurescripts/featurescript-style.md)
        if (ids.includes("vendor") && ids[0] !== "vendor") {
            throw new Error(`${this.name}: its vendor input is after ${ids[0]}; vendor goes first`);
        }
        const defaults: Record<string, string> = {};
        const earlier = new Map<string, Input>();
        for (const input of this.inputs) {
            const shownBy: [string, Combinations | undefined][] = [
                [input.id, input.shownWhen],
                ...input.options.map((option): [string, Combinations | undefined] => [
                    `${input.id}'s ${option.id}`,
                    option.shownWhen
                ])
            ];
            for (const [what, shownWhen] of shownBy) {
                for (const combination of shownWhen ?? []) {
                    for (const [id, value] of Object.entries(combination)) {
                        const parent = earlier.get(id);
                        if (parent === undefined) throw new Error(`${this.name}: ${what} shows by ${id}, which isn't before it`);
                        if (parent.typed || !parent.takes(value)) {
                            throw new Error(`${this.name}: ${what} shows with unknown ${id}=${value}`);
                        }
                        if (parent.fixed) throw new Error(`${this.name}: ${what} shows by ${id}, which is fixed`);
                        if (!inputShows(parent, combination) || (parent.kind !== "boolean" && !shows(optionOf(parent, value), combination))) {
                            throw new Error(`${this.name}: ${what} shows by ${id}=${value}, which isn't shown there`);
                        }
                    }
                }
            }
            if ((input.kind === "boolean" || input.typed) && input.shownWhen !== undefined) {
                const count = products(input.shownWhen, this.factorOrder()).length;
                if (count > 1) {
                    throw new Error(
                        `${this.name}: ${input.typed ? "typed input" : "checkbox"} ${input.id} needs ${count} conditions to show where it does, and Onshape ` +
                            "gives an input one (an AND of inputs); a List's options take any number"
                    );
                }
            }
            // With none of its options shown, a List is hidden
            const shown = input.kind !== "boolean" && !input.typed && input.options.some((option) => shows(option, defaults));
            if (shown && inputShows(input, defaults)) {
                const fallback = optionOf(input, input.defaultOption);
                if (!shows(fallback, defaults)) {
                    throw new Error(`${this.name}: ${input.id}'s default isn't shown with the other inputs' defaults`);
                }
            }
            defaults[input.id] = input.defaultOption;
            earlier.set(input.id, input);
        }
        this.checkGroups();
    }

    private checkGroups(): void {
        const order = this.configuredInputs().map((input) => input.id);
        const grouped = new Set<string>();
        for (const { name, driver, inputs } of this.groups) {
            const start = order.indexOf(inputs[0] ?? "");
            if (start < 0 || !deepEqual(order.slice(start, start + inputs.length), [...inputs])) {
                throw new Error(`${this.name}: group ${name} isn't inputs next to each other, in order: ${repr([...inputs])}`);
            }
            for (const id of inputs) {
                if (grouped.has(id)) throw new Error(`${this.name}: ${id} is in two groups`);
                grouped.add(id);
            }
            if (driver === undefined) continue;
            const [first, ...rest] = inputs.map((id) => this.inputs.find((input) => input.id === id)!);
            if (first!.id !== driver || first!.kind !== "boolean") {
                throw new Error(`${this.name}: group ${name}'s driver ${driver} isn't a checkbox, first in it`);
            }
            const always = rest.find((input) => !input.shownWhen?.every((combination) => combination[driver] === "true"));
            if (always) throw new Error(`${this.name}: ${always.id} shows without ${driver}, its group's driver`);
        }
        if (!grouped.size) return;
        const late = order.slice(order.findIndex((id) => grouped.has(id))).find((id) => !grouped.has(id));
        if (late) throw new Error(`${this.name}: ${late} is in no group, so it goes before the groups`);
    }

    /** What a vendor makes that Generic doesn't, where Generic is one of its vendors. `fs gen` refuses any. */
    genericProblems(): string[] {
        const vendors = this.inputs.find((input) => input.id === "vendor")?.options ?? [];
        if (!vendors.some((vendor) => vendor.id === GENERIC)) return [];
        const made = this.#made;
        if (made === undefined) return [`${this.name}: it has a Generic vendor, so it needs \`made\`, everything it makes`];
        const unlisted = this.inputs.filter((input) => !input.fixed && !input.typed && !made.ids.includes(input.id));
        if (unlisted.length) {
            return [`${this.name}: \`made\` leaves out ${unlisted.map((input) => input.id).join(", ")}`];
        }

        const { ids, rows, range } = made;
        const vendorAt = ids.indexOf("vendor");
        const rangeAt = range === undefined ? -1 : ids.indexOf(range.id);
        const part = (row: readonly string[]) => keyOf(row.filter((_, index) => index !== vendorAt && index !== rangeAt));
        const ends = (row: readonly string[]) => range!.ends(row[rangeAt]!);
        const generic = new Map<string, (readonly string[])[]>();
        for (const row of rows) {
            if (row[vendorAt] === GENERIC) generic.set(part(row), [...(generic.get(part(row)) ?? []), row]);
        }
        const offers = (row: readonly string[]): boolean => {
            const same = generic.get(part(row));
            if (same === undefined || rangeAt < 0) return same !== undefined;
            return covers(same.map(ends), ends(row), range!.tolerance);
        };
        return rows
            .filter((row) => row[vendorAt] !== GENERIC && !offers(row))
            .map((row) => {
                const vendor = vendors.find((option) => option.id === row[vendorAt])?.name ?? row[vendorAt];
                const combination = Object.fromEntries(ids.flatMap((id, index) => (index === vendorAt ? [] : [[id, row[index]!]])));
                return `${this.name}: ${vendor} makes ${repr(combination)}, and Generic doesn't`;
            });
    }

    /**
     * What breaks a rule of docs/featurescripts/fs-cli.md's "Configured Part Studios" in the configuration as it's
     * written, beyond what constructing the studio checks.
     */
    problems(): string[] {
        const found = this.genericProblems();
        const parameters: Json[] = this.configurationBody().configurationParameters;
        const options: Record<string, string[]> = {};
        for (const parameter of parameters) {
            options[parameter.parameterId] = (parameter.options ?? []).map((option: Json) => option.option);
        }
        const checkboxes = this.checkboxes();
        const earlier = new Set<string>();
        for (const parameter of parameters) {
            const id: string = parameter.parameterId;
            const rules: Json[] = parameter.enumOptionVisibilityConditions?.visibilityConditions ?? [];
            const conditions: Json[] = rules.map((rule) => rule.condition);
            if ("visibilityCondition" in parameter) conditions.push(parameter.visibilityCondition);
            for (const condition of conditions) {
                for (const problem of conditionProblems(condition, earlier, options, checkboxes)) {
                    found.push(`${this.name}: ${id}: ${problem}`);
                }
            }
            const controlled = new Set(rules.flatMap((rule) => rule.controlledOptions as string[]));
            const own = new Set(options[id]);
            if (rules.length && (controlled.size !== own.size || [...own].some((option) => !controlled.has(option)))) {
                const missing = [...own].filter((option) => !controlled.has(option)).sort();
                found.push(`${this.name}: ${id}: options no rule controls, which Onshape hides: ${repr(missing)}`);
            }
            earlier.add(id);
        }
        const single = new Set<string>();
        const configured = this.configuredInputs();
        for (const combination of this.combinations()) {
            configured.forEach((input, index) => {
                if (input.kind === "boolean" || input.typed || input.showsOne || !inputShows(input, combination)) return;
                const shown = input.options.filter((option) => shows(option, combination)).map((option) => option.id);
                const ids = configured.slice(0, index).map((each) => each.id);
                const before = Object.fromEntries(Object.entries(combination).filter(([id]) => ids.includes(id)));
                const problem = `${this.name}: ${input.id} shows one option, ${shown[0] ?? ""}, with ${repr(before)}`;
                if (shown.length === 1 && !single.has(problem)) {
                    single.add(problem);
                    found.push(problem);
                }
            });
        }
        return found;
    }

    /**
     * Every combination of its inputs' options the configuration shows, earliest input first. A hidden input is left
     * out, as FRCDesign enumerates it, and so is one typed in, which has no options to enumerate.
     */
    combinations(): Record<string, string>[] {
        let combinations: Record<string, string>[] = [{}];
        for (const input of this.configuredInputs()) {
            if (input.typed) continue;
            const choices = input.kind === "boolean" ? ["false", "true"] : input.options.map((option) => option.id);
            const next: Record<string, string>[] = [];
            for (const combination of combinations) {
                const shown = choices.filter(
                    (choice) => input.kind === "boolean" || shows(optionOf(input, choice), combination)
                );
                // Hidden, or with no option shown, it's left at its default
                if (!inputShows(input, combination) || !shown.length) {
                    next.push(combination);
                    continue;
                }
                for (const choice of shown) next.push({ ...combination, [input.id]: choice });
            }
            combinations = next;
        }
        return combinations;
    }

    /** Its inputs but the fixed ones, which the configuration leaves out. */
    configuredInputs(): Input[] {
        return this.inputs.filter((input) => !input.fixed);
    }

    defaults(): Record<string, string> {
        return Object.fromEntries(this.configuredInputs().map((input) => [input.id, input.defaultOption]));
    }

    /** The studio as FRCDesign reads it: the name it shows, its feature, and the ids of its mate connectors. */
    manifest(): Json {
        return {
            name: this.tabName,
            feature: this.feature,
            ...(this.mateConnector ? { mateConnector: this.mateConnector } : {}),
            ...(this.topMateConnector ? { topMateConnector: this.topMateConnector } : {}),
            ...(this.bottomMateConnector ? { bottomMateConnector: this.bottomMateConnector } : {}),
            ...(this.groups.length ? { groups: this.groups } : {})
        };
    }

    private checkboxes(): Set<string> {
        return new Set(this.inputs.filter((input) => input.kind === "boolean").map((input) => input.id));
    }

    factorOrder(): string[] {
        return [...this.factorFirst, ...this.inputs.map((input) => input.id).filter((id) => !this.factorFirst.includes(id))];
    }

    /** The body of `POST /elements/.../configuration` setting the studio's inputs. */
    configurationBody(): Json {
        const visibility = { order: this.factorOrder(), checkboxes: this.checkboxes() };
        return {
            btType: "BTConfigurationUpdateCall-2933",
            configurationParameters: this.configuredInputs().map((input) => configurationParameter(input, visibility))
        };
    }

    /** The feature's parameters, each set to its input's default, a fixed input's its one option. */
    defaultParameters(namespace = ""): Json[] {
        return this.inputs.map((input) => defaultParameter(input, namespace));
    }

    /**
     * The feature's parameters, each configured by its input. `namespace` is the feature's (see `featureNamespace`),
     * which its enums' values are named in too.
     */
    configuredParameters(namespace = ""): Json[] {
        return this.configuredInputs().map((input) => configuredParameter(input, namespace));
    }
}

/** Whether `ranges` together hold everything from `min` to `max`. */
function covers(ranges: (readonly [number, number])[], [min, max]: readonly [number, number], tolerance: number): boolean {
    let reached = min;
    for (const [from, to] of [...ranges].sort(([a], [b]) => a - b)) {
        if (from <= reached + tolerance) reached = Math.max(reached, to);
    }
    return reached + tolerance >= max;
}

/** A studio's fields as JSON gave them back, as a `ConfiguredStudio`. */
export function reviveStudio(fields: ConfiguredStudioFields): ConfiguredStudio {
    return new ConfiguredStudio({
        ...fields,
        inputs: fields.inputs.map(
            (input: InputFields) => new Input({ ...input, options: (input.options ?? []).map((option) => new Option(option)) })
        )
    });
}

const keyOf = (value: unknown): string => JSON.stringify(value);

/**
 * What's made, as a configuration offers it: each thing made a combination of its inputs' options (`made`), the
 * inputs `ids` in order.
 *
 * An input shows where more than one of its options is made with the choices shown before it, and is hidden where only
 * one is. An input never shown is fixed. A configuration of the table is the choices it shows (`shown`).
 */
export class LookupTable implements Made {
    readonly ids: string[];
    readonly rows: readonly (readonly string[])[];
    // For each input, the options made in each context: the choices shown before it
    private madeIn: Map<string, { context: [string, string][]; values: string[]; dropped: boolean }>[] = [];
    private shownBy: Map<string, [string, string][]>;

    /**
     * @param dropped What was offered once and isn't now. An input that chose it still shows, if with one option: hidden,
     * it would stand for that option, and a document holding what was dropped would build another part.
     */
    constructor(ids: readonly string[], made: readonly (readonly string[])[], dropped: readonly (readonly string[])[] = []) {
        this.ids = [...ids];
        const isMade = new Set(made.map(keyOf));
        this.rows = made;
        let contexts = new Map<string, { key: readonly string[]; context: [string, string][] }>();
        for (const key of [...made, ...dropped]) {
            const id = keyOf(key);
            if (!contexts.has(id)) contexts.set(id, { key, context: [] });
        }
        this.ids.forEach((id, index) => {
            const madeIn = new Map<string, { context: [string, string][]; values: string[]; dropped: boolean }>();
            const chosen = new Map<string, Set<string>>();
            for (const [keyId, { key, context }] of contexts) {
                const contextKey = keyOf(context);
                if (!chosen.has(contextKey)) chosen.set(contextKey, new Set());
                chosen.get(contextKey)!.add(key[index]!);
                if (!isMade.has(keyId)) continue;
                let entry = madeIn.get(contextKey);
                if (entry === undefined) madeIn.set(contextKey, (entry = { context, values: [], dropped: false }));
                if (!entry.values.includes(key[index]!)) entry.values.push(key[index]!);
            }
            for (const [contextKey, entry] of madeIn) entry.dropped = chosen.get(contextKey)!.size > entry.values.length;
            this.madeIn.push(madeIn);
            const next = new Map<string, { key: readonly string[]; context: [string, string][] }>();
            for (const [keyId, { key, context }] of contexts) {
                const many = chosen.get(keyOf(context))!.size > 1;
                next.set(keyId, { key, context: many ? [...context, [id, key[index]!]] : context });
            }
            contexts = next;
        });
        this.shownBy = new Map([...contexts].map(([id, { context }]) => [id, context]));
    }

    /** The choices a configuration shows to make `key`. */
    shown(key: readonly string[]): Record<string, string> {
        const context = this.shownBy.get(keyOf([...key]));
        if (context === undefined) throw new Error(`${repr([...key])} isn't made`);
        return Object.fromEntries(context);
    }

    /** The choices making `key` that its configuration hides, each the one option made there. */
    locked(key: readonly string[]): Record<string, string> {
        const shown = this.shown(key);
        return Object.fromEntries(this.ids.flatMap((id, index) => (id in shown ? [] : [[id, key[index]!]])));
    }

    /**
     * `spec`, one of the table's inputs with every option it could offer, as the configuration offers what's made:
     * each option shown where it's made beside another, the rest dropped. Never shown, it's fixed to its default, or
     * the first option made where that isn't.
     */
    input(spec: Input): Input {
        const madeIn = this.madeIn[this.ids.indexOf(spec.id)]!;
        const made = new Set([...madeIn.values()].flatMap((entry) => entry.values));
        const offered = spec.optionIds();
        const unknown = [...made].filter((value) => !offered.has(value));
        if (unknown.length) throw new Error(`Input ${spec.id} has no option for ${repr(unknown.sort())}`);
        const shownIn = new Map<string, Record<string, string>[]>();
        for (const { context, values, dropped } of madeIn.values()) {
            if (values.length > 1 || dropped) {
                for (const value of values) {
                    if (!shownIn.has(value)) shownIn.set(value, []);
                    shownIn.get(value)!.push(Object.fromEntries(context));
                }
            }
        }
        const options = spec.options
            .filter((option) => shownIn.has(option.id))
            .map((option) => {
                const shownWhen = shownIn.get(option.id)!;
                return option.replace({ shownWhen: shownWhen.length === madeIn.size ? undefined : shownWhen });
            });
        const showsOne = [...madeIn.values()].some(({ values, dropped }) => dropped && values.length === 1);
        if (options.length) return spec.replace({ options, ...(showsOne ? { showsOne } : {}) });
        const fixed =
            spec.default !== undefined && made.has(spec.default)
                ? spec.default
                : spec.options.find((option) => made.has(option.id))!.id;
        return spec.replace({ options: [optionOf(spec, fixed)], default: undefined });
    }
}

function isIntegerIn(value: string | undefined, min: number, max: number): boolean {
    if (value === undefined || !/^\s*-?\d+\s*$/.test(value)) return false;
    const number = Number(value);
    return number >= min && number <= max;
}

function optionOf(input: Input, id: string): Option {
    const found = input.options.find((option) => option.id === id);
    if (found === undefined) throw new Error(`Input ${input.id} has no option ${id}`);
    return found;
}

/** Whether an option is shown while earlier inputs are set to `selection`. */
export function shows(option: Option, selection: Readonly<Record<string, string>>): boolean {
    return matches(option.shownWhen, selection);
}

/** Whether an input is shown while earlier inputs are set to `selection`. */
export function inputShows(input: Input, selection: Readonly<Record<string, string>>): boolean {
    return matches(input.shownWhen, selection);
}

function matches(shownWhen: Combinations | undefined, selection: Readonly<Record<string, string>>): boolean {
    if (shownWhen === undefined) return true;
    return shownWhen.some((combination) => Object.entries(combination).every(([id, value]) => selection[id] === value));
}

/** What conditions are written with: the order to factor by, and the inputs that are checkboxes. */
interface Visibility {
    order: readonly string[];
    checkboxes: ReadonlySet<string>;
}

/** The one condition a checkbox or typed input shows by. */
function ownCondition(input: Input, { order, checkboxes }: Visibility): Json {
    if (input.shownWhen === undefined) return {};
    const found = products(input.shownWhen, order);
    if (found.length !== 1) throw new Error(`Input ${input.id} needs ${found.length} conditions`);
    return { visibilityCondition: productCondition(found[0]!, checkboxes) };
}

function configurationParameter(input: Input, visibility: Visibility): Json {
    if (input.kind === "text") {
        return {
            btType: "BTMConfigurationParameterString-872",
            parameterId: input.id,
            parameterName: input.name,
            defaultValue: input.defaultOption,
            ...ownCondition(input, visibility)
        };
    }
    if (input.kind === "variable" || input.kind === "quantity") {
        const unit = UNITS[input.unit ?? ""];
        return {
            btType: "BTMConfigurationParameterQuantity-1826",
            parameterId: input.id,
            parameterName: input.name,
            quantityType: unit?.type ?? "INTEGER",
            rangeAndDefault: {
                btType: "BTQuantityRange-181",
                units: unit?.name ?? "",
                minValue: input.min,
                maxValue: input.max,
                defaultValue: Number.parseFloat(input.spelled(input.defaultOption))
            },
            ...ownCondition(input, visibility)
        };
    }
    if (input.kind === "boolean") {
        return {
            btType: "BTMConfigurationParameterBoolean-2550",
            parameterId: input.id,
            parameterName: input.name,
            defaultValue: input.defaultOption === "true",
            ...ownCondition(input, visibility)
        };
    }
    const parameter: Json = {
        btType: "BTMConfigurationParameterEnum-105",
        parameterId: input.id,
        parameterName: input.name,
        enumName: `${input.id}_conf`,
        namespace: "",
        defaultValue: input.defaultOption,
        options: input.options.map((option) => ({
            btType: "BTMEnumOption-592",
            option: option.id,
            optionName: option.name
        }))
    };
    const conditions = optionVisibility(input, visibility);
    if (conditions.length) {
        parameter.enumOptionVisibilityConditions = {
            btType: "BTEnumOptionVisibilityConditionList-2936",
            visibilityConditions: conditions
        };
    }
    return parameter;
}

/** Onshape takes a condition only as its UI makes one: an AND of inputs, each one of some values. */
export type Product = Record<string, string[]>;

/**
 * A rule per product, controlling the options it shows, and one showing the rest always, as Onshape's UI ends its
 * rules. A List with none of its options shown is hidden, so a List's own visibility is folded into its options'.
 */
function optionVisibility(input: Input, { order, checkboxes }: Visibility): Json[] {
    const shown: Product[] = input.shownWhen === undefined ? [{}] : products(input.shownWhen, order);
    const rules = new Map<string, [Product, string[]]>();
    const always: string[] = [];
    for (const option of input.options) {
        const own: Product[] = option.shownWhen === undefined ? [{}] : products(option.shownWhen, order);
        const found: Product[] = [];
        for (const a of own) {
            for (const b of shown) {
                const product = intersect(a, b);
                if (product !== undefined) found.push(product);
            }
        }
        if (!found.length) throw new Error(`Input ${input.id}'s ${option.id} is never shown`);
        if (found.some((product) => Object.keys(product).length === 0)) {
            always.push(option.id);
            continue;
        }
        for (const product of found) {
            const key = keyOf(product);
            if (!rules.has(key)) rules.set(key, [product, []]);
            rules.get(key)![1].push(option.id);
        }
    }
    if (!rules.size) return [];
    return [
        ...[...rules.values()].map(([product, options]) => optionRule(options, productCondition(product, checkboxes))),
        ...(always.length ? [optionRule(always, ALWAYS_SHOWN)] : [])
    ];
}

/**
 * Why Onshape would refuse a condition: it takes only an AND of inputs before the one it's on, each an OR of some of
 * their options, or a checkbox's one state, or the rule showing the rest always.
 */
export function conditionProblems(
    condition: Json,
    earlier: ReadonlySet<string>,
    options: Readonly<Record<string, readonly string[]>>,
    checkboxes: ReadonlySet<string> = new Set()
): string[] {
    if (deepEqual(condition, ALWAYS_SHOWN)) return [];
    if (condition.btType !== "BTParameterVisibilityLogical-178" || condition.operation !== "AND") {
        return ["a condition isn't an AND"];
    }
    const found: string[] = [];
    const named: string[] = [];
    for (const child of (condition.children ?? []) as Json[]) {
        if (child.btType === "BTParameterVisibilityOnEqual-180" && checkboxes.has(child.parameterId)) {
            const id = child.parameterId as string;
            named.push(id);
            if (!earlier.has(id)) found.push(`a condition names ${id}, which isn't a configured input before it`);
            if (child.value !== "true" && child.value !== "false") found.push(`a condition names ${id}'s state ${repr(child.value)}, not true or false`);
            continue;
        }
        if (child.btType !== "BTParameterVisibilityLogical-178" || child.operation !== "OR") {
            found.push("an AND holds something other than an OR");
            continue;
        }
        const equals: Json[] = child.children ?? [];
        const ids = new Set(equals.map((equal) => equal.parameterId));
        if (
            !equals.length ||
            ids.size !== 1 ||
            equals.some((equal) => equal.btType !== "BTParameterVisibilityOnEqual-180")
        ) {
            found.push("an OR isn't of one input's options");
            continue;
        }
        const [id] = ids as Set<string>;
        named.push(id!);
        if (!earlier.has(id!)) {
            found.push(`a condition names ${id}, which isn't a configured input before it`);
            continue;
        }
        const values = equals.map((equal) => equal.value);
        const unknown = values.filter((value) => !options[id!]!.includes(value));
        if (unknown.length || new Set(values).size !== values.length) {
            found.push(`a condition names ${id}'s options ${repr(values)}, not each one of its options once`);
        }
    }
    if (!named.length) found.push("a condition names no input");
    if (new Set(named).size !== named.length) found.push(`a condition names an input twice: ${repr(named)}`);
    return found;
}

export const ALWAYS_SHOWN: Json = {
    btType: "BTParameterVisibilityLogical-178",
    operation: "AND",
    children: [{ btType: "BTParameterVisibilityAlwaysShown-5487" }]
};

function optionRule(options: string[], condition: Json): Json {
    return { btType: "BTEnumOptionVisibilityForList-1613", controlledOptions: options, condition };
}

/**
 * Products matching exactly the combinations, factored by input in `order`: grouped by their first input's value, and
 * values whose rest is the same share their products. `[{}]` when every combination is.
 */
export function products(combinations: Combinations, order: readonly string[]): Product[] {
    const ids = order.filter((id) => combinations.some((combination) => id in combination));
    return factor(combinations, ids);
}

function factor(combinations: Combinations, ids: readonly string[]): Product[] {
    if (!ids.length || combinations.some((combination) => Object.keys(combination).length === 0)) return [{}];
    const first = ids[0]!;
    const rest = ids.slice(1);
    const byValue = new Map<string, Record<string, string>[]>();
    // Those not naming it match any of its values
    const unnamed: Combination[] = [];
    for (const combination of combinations) {
        if (!(first in combination)) {
            unnamed.push(combination);
            continue;
        }
        const remainder = Object.fromEntries(Object.entries(combination).filter(([id]) => id !== first));
        const value = combination[first]!;
        if (!byValue.has(value)) byValue.set(value, []);
        byValue.get(value)!.push(remainder);
    }
    const branches = new Map<string, [string[], Product[]]>();
    for (const [value, remainders] of byValue) {
        const sub = factor(remainders, rest);
        const key = keyOf(sub);
        if (!branches.has(key)) branches.set(key, [[], sub]);
        branches.get(key)![0].push(value);
    }
    const named: Product[] = [];
    for (const [values, sub] of branches.values()) {
        for (const product of sub) named.push({ [first]: values, ...product });
    }
    return [...named, ...(unnamed.length ? factor(unnamed, rest) : [])];
}

/** What both products match; undefined when nothing does. */
function intersect(a: Product, b: Product): Product | undefined {
    const both: Product = { ...a };
    for (let [id, values] of Object.entries(b)) {
        if (id in both) {
            values = both[id]!.filter((value) => values.includes(value));
            if (!values.length) return undefined;
        }
        both[id] = values;
    }
    return both;
}

function productCondition(product: Product, checkboxes: ReadonlySet<string>): Json {
    const equal = (id: string, value: string): Json => ({ btType: "BTParameterVisibilityOnEqual-180", parameterId: id, value, inArray: false });
    return {
        btType: "BTParameterVisibilityLogical-178",
        operation: "AND",
        children: Object.entries(product).map(([id, values]) =>
            // Onshape's UI writes a checkbox's one state alone, not as an OR
            checkboxes.has(id) && values.length === 1
                ? equal(id, values[0]!)
                : { btType: "BTParameterVisibilityLogical-178", operation: "OR", children: values.map((value) => equal(id, value)) }
        )
    };
}

/**
 * Configured by its input. Onshape refuses a configured value naming the parameter, which only the whole names. A
 * variable isn't a configured parameter: the parameter's expression reads it.
 */
function configuredParameter(input: Input, namespace = ""): Json {
    if (input.typed) {
        return { btType: "BTMParameterQuantity-147", parameterId: input.parameter, expression: `#${input.id}` };
    }
    const values =
        input.kind === "boolean"
            ? [false, true].map((state) => ({
                  btType: "BTMConfiguredValueByBoolean-1501",
                  booleanValue: state,
                  value: { btType: "BTMParameterBoolean-144", parameterId: "", value: state }
              }))
            : input.options.map((option) => ({
                  btType: "BTMConfiguredValueByEnum-1923",
                  enumName: `${input.id}_conf`,
                  namespace: "",
                  enumValue: option.id,
                  value: { ...value(input, option, namespace), parameterId: "" }
              }));
    return {
        btType: "BTMParameterConfigured-2222",
        parameterId: input.parameter,
        configurationParameterId: input.id,
        values
    };
}

function defaultParameter(input: Input, namespace: string): Json {
    if (input.typed) {
        const expression = input.kind === "text" ? JSON.stringify(input.defaultOption) : input.defaultOption;
        return { btType: "BTMParameterQuantity-147", parameterId: input.parameter, expression };
    }
    if (input.kind === "boolean") {
        return { btType: "BTMParameterBoolean-144", parameterId: input.parameter, value: input.defaultOption === "true" };
    }
    return value(input, optionOf(input, input.defaultOption), namespace);
}

function value(input: Input, option: Option, namespace = ""): Json {
    if (input.kind === "enum") {
        return {
            btType: "BTMParameterEnum-145",
            parameterId: input.parameter,
            namespace,
            enumName: input.enumName ?? null,
            value: option.value
        };
    }
    if (input.kind === "switch") {
        return { btType: "BTMParameterBoolean-144", parameterId: input.parameter, value: option.id === "true" };
    }
    return { btType: "BTMParameterQuantity-147", parameterId: input.parameter, expression: option.value };
}

export class ConfigureError extends Error {}

/** A definition's ConfiguredStudios, from its STUDIOS (nested in maps as deep as it likes). */
export function configuredStudios(definition: Readonly<Record<string, unknown>>): ConfiguredStudio[] {
    const found: ConfiguredStudio[] = [];
    const search = (value: unknown): void => {
        if (value instanceof ConfiguredStudio) found.push(value);
        else if (value instanceof Map) for (const item of value.values()) search(item);
        else if (value !== null && typeof value === "object" && !Array.isArray(value)) {
            if (Object.getPrototypeOf(value) === Object.prototype) for (const item of Object.values(value)) search(item);
        }
    };
    search(definition.STUDIOS ?? {});
    return found;
}

/** Whether a Feature Studio's code defines a feature, by the constant it's exported as. */
export function defines(code: string, feature: string): boolean {
    return new RegExp(`\\bexport\\s+const\\s+${escapeRegExp(feature)}\\s*=\\s*defineFeature\\b`).test(code);
}

/** Where a definition's studios were last released, beside it: written by `fs release`, read by the definition. */
export const LOCATIONS_SUFFIX = ".studios.json";

export function locationsPath(definition: string): string {
    return join(dirname(definition), stem(basename(definition)) + LOCATIONS_SUFFIX);
}

export interface Location {
    documentId: string;
    elementId: string;
}

/** A document, and each studio's tab in it by name. */
export interface Locations {
    documentId: string;
    elements: Record<string, string>;
}

interface LocationsFile extends Locations {
    /** Where a release built them in the backend, which staging inserts from. */
    backend?: Locations;
    /** The set's edition they were released at, and the tabs of its earlier ones in the frontend, by name. */
    edition?: number;
    former?: Record<string, string[]>;
}

/** A definition's released edition, and each studio's tabs of its earlier ones. */
export interface Editions {
    edition: number;
    former: Record<string, string[]>;
}

function readLocationsFile(files: Files, definition: string): LocationsFile | undefined {
    const path = locationsPath(definition);
    if (!files.stat(path)?.isFile) return undefined;
    return JSON.parse(files.readText(path)) as LocationsFile;
}

function byName(locations: Locations | undefined): Record<string, Location> {
    if (locations === undefined) return {};
    return Object.fromEntries(
        Object.entries(locations.elements).map(([name, elementId]) => [name, { documentId: locations.documentId, elementId }])
    );
}

/** Each of a definition's released studios in its frontend, by name; none before its first release. */
export function readLocations(files: Files, definition: string): Record<string, Location> {
    return byName(readLocationsFile(files, definition));
}

/** Each of a definition's released studios in the backend, by name. */
export function readBackendLocations(files: Files, definition: string): Record<string, Location> {
    return byName(readLocationsFile(files, definition)?.backend);
}

export function readEditions(files: Files, definition: string): Editions {
    const file = readLocationsFile(files, definition);
    return { edition: file?.edition ?? 1, former: file?.former ?? {} };
}

/** The text of a definition's locations file: the frontend's document and each studio's tab, then the backend's. */
export function locationsText(frontend: Locations, backend?: Locations, editions?: Editions): string {
    const file: LocationsFile = { documentId: frontend.documentId, elements: { ...frontend.elements } };
    if (backend !== undefined) file.backend = { documentId: backend.documentId, elements: { ...backend.elements } };
    if (editions !== undefined && editions.edition > 1) file.edition = editions.edition;
    if (editions !== undefined && Object.keys(editions.former).length) file.former = editions.former;
    return dumpJson(file, 2) + "\n";
}

/** How a feature names the Feature Studio defining it, when the Part Studio is in the same workspace. */
export function featureNamespace(elementId: string, microversionId: string): string {
    return `e${elementId}::m${microversionId}`;
}

/** A Part Studio `build` made or updated. */
export interface Built {
    /** Its tab, which keeps its id from build to build. */
    elementId: string;
    /** Whether `build` made the tab. */
    created: boolean;
    /** Its feature's state in the default configuration, as Onshape reports it: OK, INFO, WARNING or ERROR. */
    status: string;
    /** The tab's name in Onshape, which a build leaves as it finds it. */
    tabName: string;
}

/** Fails unless Onshape kept the inputs' ids and enum names. */
function checkConfiguration(studio: ConfiguredStudio, written: Json): void {
    const sent = (studio.configurationBody().configurationParameters as Json[]).map((parameter) => [
        parameter.parameterId,
        parameter.enumName ?? null
    ]);
    const kept = ((written.configurationParameters ?? []) as Json[]).map((parameter) => [
        parameter.parameterId ?? null,
        parameter.enumName ?? null
    ]);
    if (!deepEqual(kept, sent)) {
        const pairs = (pairs: unknown[][]) => `[${pairs.map((pair) => `(${pair.map(repr).join(", ")})`).join(", ")}]`;
        throw new ConfigureError(
            `Onshape stored ${studio.tabName}'s configuration inputs as ${pairs(kept)}, not as sent: ${pairs(sent)}.`
        );
    }
}

/**
 * Makes a Part Studio exactly `studio`: finds its tab in a workspace, or creates it; deletes the feature a build
 * inserted before (Onshape refuses a configuration which leaves it naming inputs and options it no longer has);
 * writes its configuration; then inserts its feature, from the Feature Studio in the same workspace, and configures
 * it, keeping the namespaces Onshape stored on insert.
 *
 * @param elementId The tab it was built in before, found first, whatever it's named now.
 * @param byName Whether a tab named `studio.tabName` is it, where `elementId` names none.
 * @param except Tabs that aren't it, whatever Onshape's listing names them.
 */
export async function build(
    api: Api,
    workspace: InstancePath,
    studio: ConfiguredStudio,
    featureStudioId: string,
    featureStudioMicroversion: string,
    elementId?: string | null,
    byName = true,
    except: ReadonlySet<string> = new Set()
): Promise<Built> {
    const step = async <T>(doing: string, run: () => Promise<T>): Promise<T> => {
        try {
            return await run();
        } catch (error) {
            if (error instanceof ApiError) {
                throw new ConfigureError(`Onshape refused to ${doing} in ${studio.tabName}: ${error.message}`);
            }
            throw error;
        }
    };

    const tabs = await getDocumentElements(api, workspace, ElementType.PART_STUDIO);
    const named = tabs.filter((element) => element.name === studio.tabName && !except.has(element.id));
    if (named.length > 1) {
        throw new ConfigureError(`The document has ${named.length} Part Studios named ${studio.tabName}; keep one.`);
    }
    let found = tabs.find((element) => element.id === elementId);
    if (found === undefined && byName && named.length) found = named[0];
    let tabId: string;
    if (found === undefined) {
        tabId = (await step("create the tab", () => createPartStudio(api, workspace, studio.tabName))).id;
    } else {
        tabId = found.id;
    }
    const partStudio = ElementPath.fromInstance(workspace, tabId);

    await step(`delete the ${studio.feature} a build inserted before`, () => deleteInserted(api, partStudio, studio));
    // Configured parameters name the configuration's inputs, so it comes before the feature
    const written = await step("write the configuration", () =>
        updateConfiguration(api, partStudio, studio.configurationBody())
    );
    checkConfiguration(studio, written);
    const namespace = featureNamespace(featureStudioId, featureStudioMicroversion);
    // Inserted plain and configured after, so a refusal names which of the two Onshape objects to
    const inserted = await step(`insert ${studio.feature}`, () =>
        addFeature(api, partStudio, {
            btType: "BTMFeature-134",
            featureType: studio.feature,
            name: studio.tabName,
            namespace,
            parameters: studio.defaultParameters(namespace)
        })
    );
    // Its configuration, or its insert, changed its microversion
    const [featureList, feature] = await readInserted(api, partStudio, inserted.feature.featureId);
    if (feature === undefined) {
        throw new ConfigureError(
            `Onshape's feature list for ${studio.tabName} still doesn't show the ${studio.feature} just inserted; ` +
                "run it again."
        );
    }
    const stored: Json[] = feature.parameters ?? [];
    const configured = new Map<string, Json>(
        storedNamespaces(studio.configuredParameters(feature.namespace ?? ""), stored).map((parameter) => [
            parameter.parameterId,
            parameter
        ])
    );
    const parameters = stored.map((parameter) => {
        const replacement = configured.get(parameter.parameterId);
        configured.delete(parameter.parameterId);
        return replacement ?? parameter;
    });
    const response = await step(`configure ${studio.feature}`, () =>
        updateFeature(
            api,
            partStudio,
            { ...feature, parameters: [...parameters, ...configured.values()] },
            featureList.sourceMicroversion
        )
    );
    const status: string = response?.featureState?.featureStatus ?? "OK";
    return { elementId: tabId, created: found === undefined, status, tabName: found === undefined ? studio.tabName : found.name };
}

// Read again while a feature just inserted isn't listed yet (unverified Onshape behavior, inferred from a 404 naming
// the feature deleted before it), a second apart
export const FEATURE_LIST_READS = 5;
export const featureListWait = { ms: 1000 };

/** Deletes the feature a build inserted before, if there is one, reading the list again while it names one that's gone. */
async function deleteInserted(api: Api, partStudio: ElementPath, studio: ConfiguredStudio): Promise<void> {
    for (let attempt = 1; ; attempt++) {
        const featureList = await getFeatures(api, partStudio);
        const matching = (featureList.features as Json[]).filter((feature) => feature.featureType === studio.feature);
        if (matching.length > 1) {
            throw new ConfigureError(`${studio.tabName} has ${matching.length} ${studio.feature} features; keep one.`);
        }
        if (!matching.length) return;
        try {
            return await deleteFeature(api, partStudio, matching[0]!.featureId);
        } catch (error) {
            const gone = error instanceof ApiError && error.statusCode === 404;
            if (!gone || attempt === FEATURE_LIST_READS) throw error;
        }
        await new Promise((resolve) => setTimeout(resolve, featureListWait.ms));
    }
}

/** A Part Studio's feature list, and in it the feature just inserted, by its id; undefined when it never shows. */
async function readInserted(api: Api, partStudio: ElementPath, featureId: string): Promise<[Json, Json | undefined]> {
    let featureList: Json = {};
    for (let attempt = 0; attempt < FEATURE_LIST_READS; attempt++) {
        if (attempt) await new Promise((resolve) => setTimeout(resolve, featureListWait.ms));
        featureList = await getFeatures(api, partStudio);
        const feature = (featureList.features as Json[]).find((each) => each.featureId === featureId);
        if (feature !== undefined) return [featureList, feature];
    }
    return [featureList, undefined];
}

/** Configured parameters with each enum value in the namespace Onshape stored its parameter's enum under. */
export function storedNamespaces(configured: Json[], stored: Json[]): Json[] {
    const namespaces = new Map<string, string>(
        stored
            .filter((parameter) => parameter.btType === "BTMParameterEnum-145")
            .map((parameter) => [parameter.parameterId, parameter.namespace ?? ""])
    );
    return configured.map((parameter) => {
        const namespace = namespaces.get(parameter.parameterId);
        if (namespace === undefined) return parameter;
        const values = (parameter.values as Json[]).map((value) =>
            value.value?.btType === "BTMParameterEnum-145" ? { ...value, value: { ...value.value, namespace } } : value
        );
        return { ...parameter, values };
    });
}

/**
 * Ever larger configurations, ending with the studio's own: none, its inputs with no conditions, then each input's
 * conditions added in turn, each with what it adds. An input's rules go in together: alone, one could hide its
 * default, which Onshape refuses.
 */
export function configurationStages(studio: ConfiguredStudio): [string, Json][] {
    const full: Json[] = studio.configurationBody().configurationParameters;
    const conditions = ["visibilityCondition", "enumOptionVisibilityConditions"];
    const bare = full.map((parameter) =>
        Object.fromEntries(Object.entries(parameter).filter(([key]) => !conditions.includes(key)))
    );
    const stages: [string, Json[]][] = [
        ["an empty configuration", []],
        ["the inputs, with no conditions", bare]
    ];
    full.forEach((parameter, index) => {
        const rules: Json[] = parameter.enumOptionVisibilityConditions?.visibilityConditions ?? [];
        if (!deepEqual(parameter, bare[index])) {
            const described =
                rules.length > 1 ? `${rules.length} option rules` : rules.length ? "option rule" : "visibility condition";
            stages.push([`${parameter.parameterId}'s ${described}`, [...full.slice(0, index + 1), ...bare.slice(index + 1)]]);
        }
    });
    return stages.map(([what, parameters]) => [
        what,
        { btType: "BTConfigurationUpdateCall-2933", configurationParameters: parameters }
    ]);
}

/** What `diagnose` found. */
export interface Diagnosis {
    /** The scratch tab it wrote to. */
    elementId: string;
    /** The stages Onshape accepted, in order. */
    accepted: string[];
    /** The first stage Onshape refused, and its error; undefined when it accepted them all. */
    refused: [string, string] | undefined;
    /** The feature types in the tab the studio is built in, if there is one. */
    features: string[] | undefined;
}

export const DIAGNOSE_SUFFIX = " (DIAGNOSE)";

/**
 * Writes `configurationStages` in turn to a scratch Part Studio, `<tab> (DIAGNOSE)`, found or created in a workspace,
 * until Onshape refuses one. Also lists the features in `builtTab`, the tab the studio is built in.
 */
export async function diagnose(api: Api, workspace: InstancePath, studio: ConfiguredStudio, builtTab: string): Promise<Diagnosis> {
    const tabs = await getDocumentElements(api, workspace, ElementType.PART_STUDIO);
    const built = tabs.find((element) => element.name === builtTab);
    let features: string[] | undefined;
    if (built !== undefined) {
        const listed: Json[] = (await getFeatures(api, ElementPath.fromInstance(workspace, built.id))).features;
        features = listed.map((feature) => feature.featureType ?? feature.btType ?? "?");
    }
    const name = studio.tabName + DIAGNOSE_SUFFIX;
    const scratch = tabs.find((element) => element.name === name);
    const elementId: string = scratch ? scratch.id : (await createPartStudio(api, workspace, name)).id;
    const partStudio = ElementPath.fromInstance(workspace, elementId);
    const accepted: string[] = [];
    for (const [what, body] of configurationStages(studio)) {
        try {
            await updateConfiguration(api, partStudio, body);
        } catch (error) {
            if (error instanceof ApiError) return { elementId, accepted, refused: [what, error.message], features };
            throw error;
        }
        accepted.push(what);
    }
    return { elementId, accepted, refused: undefined, features };
}
