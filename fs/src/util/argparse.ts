/**
 * The parts of Python's `argparse` the fs command uses, printing the same help, usage and errors (as Python 3.14
 * does without a terminal's colors).
 */

import { wrap } from "./textwrap.ts";

export type Nargs = undefined | "?" | "*" | "+" | "PARSER";
export type Namespace = Record<string, any>;

export interface ArgumentOptions {
    action?: "store" | "store_true" | "store_const" | "append" | "help";
    nargs?: Nargs;
    metavar?: string;
    default?: unknown;
    type?: "int" | "float";
    choices?: string[];
    dest?: string;
    help?: string;
    const?: unknown;
}

export class Action {
    optionStrings: string[];
    dest: string;
    action: NonNullable<ArgumentOptions["action"]>;
    nargs: Nargs | 0;
    metavar?: string;
    default: unknown;
    type?: "int" | "float";
    choices?: string[];
    help?: string;
    const?: unknown;
    group?: MutuallyExclusiveGroup;
    subparsers?: Map<string, ArgumentParser>;
    subhelps?: [string, string][];

    constructor(names: string[], options: ArgumentOptions) {
        this.optionStrings = names[0]!.startsWith("-") ? names : [];
        this.action = options.action ?? "store";
        if (this.optionStrings.length) {
            const long = names.find((name) => name.startsWith("--")) ?? names[0]!;
            this.dest = options.dest ?? long.replace(/^-+/, "").replace(/-/g, "_");
        } else this.dest = options.dest ?? names[0]!;
        this.nargs = ["store_true", "store_const", "help"].includes(this.action) ? 0 : options.nargs;
        this.metavar = options.metavar;
        this.default =
            "default" in options ? options.default : this.action === "store_true" ? false : this.nargs === "*" && !this.optionStrings.length ? undefined : null;
        this.type = options.type;
        this.choices = options.choices;
        this.help = options.help;
        this.const = options.const;
    }

    get required(): boolean {
        if (this.optionStrings.length) return false;
        return this.nargs !== "?" && this.nargs !== "*";
    }

    displayName(): string {
        if (this.optionStrings.length) return this.optionStrings.join("/");
        if (this.metavar !== undefined) return this.metavar;
        return this.dest;
    }

    defaultMetavar(): string {
        return this.optionStrings.length ? this.dest.toUpperCase() : this.dest;
    }

    metavarText(): string {
        if (this.metavar !== undefined) return this.metavar;
        if (this.choices) return `{${this.choices.join(",")}}`;
        return this.defaultMetavar();
    }

    argsString(): string {
        const metavar = this.metavarText();
        switch (this.nargs) {
            case undefined:
                return metavar;
            case "?":
                return `[${metavar}]`;
            case "*":
                return `[${metavar} ...]`;
            case "+":
                return `${metavar} [${metavar} ...]`;
            case "PARSER":
                return `${metavar} ...`;
            default:
                return "";
        }
    }
}

export class MutuallyExclusiveGroup {
    actions: Action[] = [];
    constructor(private parser: ArgumentParser) {}

    addArgument(...args: [...string[], ArgumentOptions] | string[]): Action {
        const action = this.parser.addArgument(...args);
        action.group = this;
        this.actions.push(action);
        return action;
    }
}

export class ArgumentError extends Error {
    constructor(
        public parser: ArgumentParser,
        message: string
    ) {
        super(message);
    }
}

/** Thrown to stop parsing: after printing help (status 0) or an error (status 2). */
export class ParserExit extends Error {
    constructor(
        public status: number,
        public output: string,
        public stream: "stdout" | "stderr"
    ) {
        super(output);
    }
}

export function pyRepr(text: string): string {
    const quote = text.includes("'") && !text.includes('"') ? '"' : "'";
    const escaped = text
        .replace(/\\/g, "\\\\")
        .replace(/\n/g, "\\n")
        .replace(/\r/g, "\\r")
        .replace(/\t/g, "\\t");
    return quote + (quote === "'" ? escaped.replace(/'/g, "\\'") : escaped) + quote;
}

export class ArgumentParser {
    actions: Action[] = [];
    groups: MutuallyExclusiveGroup[] = [];

    constructor(
        public prog: string,
        public description?: string,
        public width = defaultWidth()
    ) {
        this.addArgument("-h", "--help", { action: "help", help: "show this help message and exit" });
    }

    addArgument(...args: [...string[], ArgumentOptions] | string[]): Action {
        const last = args[args.length - 1];
        const options = typeof last === "object" ? (last as ArgumentOptions) : {};
        const names = (typeof last === "object" ? args.slice(0, -1) : args) as string[];
        const action = new Action(names, options);
        this.actions.push(action);
        return action;
    }

    addMutuallyExclusiveGroup(): MutuallyExclusiveGroup {
        const group = new MutuallyExclusiveGroup(this);
        this.groups.push(group);
        return group;
    }

    /** A required subcommand positional, `dest`, shown as `metavar`. */
    addSubparsers(dest: string, metavar: string): Subparsers {
        const action = this.addArgument(dest, { nargs: "PARSER", metavar });
        action.subparsers = new Map();
        action.subhelps = [];
        return new Subparsers(this, action);
    }

    // Help

    formatUsage(): string {
        const textWidth = this.width;
        const optionals = this.actions.filter((action) => action.optionStrings.length);
        const positionals = this.actions.filter((action) => !action.optionStrings.length);
        const optParts = this.usageParts(optionals);
        const posParts = this.usageParts(positionals);
        const usage = [this.prog, ...optParts, ...posParts].join(" ");
        const prefix = "usage: ";
        if (prefix.length + usage.length <= textWidth) return prefix + usage + "\n";
        const getLines = (parts: string[], indent: string, pre?: string): string[] => {
            const lines: string[] = [];
            let line: string[] = [];
            let lineLength = pre !== undefined ? pre.length - 1 : indent.length - 1;
            for (const part of parts) {
                if (lineLength + 1 + part.length > textWidth && line.length) {
                    lines.push(indent + line.join(" "));
                    line = [];
                    lineLength = indent.length - 1;
                }
                line.push(part);
                lineLength += part.length + 1;
            }
            if (line.length) lines.push(indent + line.join(" "));
            if (pre !== undefined) lines[0] = lines[0]!.slice(indent.length);
            return lines;
        };
        let lines: string[];
        if (prefix.length + this.prog.length <= 0.75 * textWidth) {
            const indent = " ".repeat(prefix.length + this.prog.length + 1);
            if (optParts.length) {
                lines = getLines([this.prog, ...optParts], indent, prefix);
                lines.push(...getLines(posParts, indent));
            } else if (posParts.length) lines = getLines([this.prog, ...posParts], indent, prefix);
            else lines = [this.prog];
        } else {
            const indent = " ".repeat(prefix.length);
            const parts = [...optParts, ...posParts];
            lines = getLines(parts, indent);
            if (lines.length > 1) {
                lines = [...getLines(optParts, indent), ...getLines(posParts, indent)];
            }
            lines = [this.prog, ...lines];
        }
        return prefix + lines.join("\n") + "\n";
    }

    private usageParts(actions: Action[]): string[] {
        const parts: string[] = [];
        const seen = new Set<MutuallyExclusiveGroup>();
        for (const action of actions) {
            if (action.group) {
                if (seen.has(action.group)) continue;
                seen.add(action.group);
                const members = action.group.actions.filter((each) => actions.includes(each));
                parts.push(`[${members.map((each) => this.actionUsage(each, true)).join(" | ")}]`);
                continue;
            }
            parts.push(this.actionUsage(action, false));
        }
        return parts;
    }

    private actionUsage(action: Action, inGroup: boolean): string {
        if (!action.optionStrings.length) return action.argsString();
        const option = action.optionStrings[0]!;
        const text = action.nargs === 0 ? option : `${option} ${action.argsString()}`;
        return inGroup ? text : `[${text}]`;
    }

    private invocation(action: Action): string {
        if (!action.optionStrings.length) return action.metavarText();
        if (action.nargs === 0) return action.optionStrings.join(", ");
        return `${action.optionStrings.join(", ")} ${action.argsString()}`;
    }

    formatHelp(): string {
        const width = this.width;
        let help = this.formatUsage() + "\n";
        if (this.description) help += wrap(this.description.replace(/\s+/g, " ").trim(), width).join("\n") + "\n\n";
        const sections: [string, Action[]][] = [
            ["positional arguments", this.actions.filter((action) => !action.optionStrings.length)],
            ["options", this.actions.filter((action) => action.optionStrings.length)]
        ];
        let maxLength = 0;
        for (const [, actions] of sections) {
            for (const action of actions) {
                maxLength = Math.max(maxLength, this.invocation(action).length + 2);
                for (const [name] of action.subhelps ?? []) maxLength = Math.max(maxLength, name.length + 4);
            }
        }
        const helpPosition = Math.min(maxLength + 2, 24);
        const helpWidth = Math.max(width - helpPosition, 11);
        const formatAction = (header: string, text: string | undefined, indent: number): string => {
            const actionWidth = helpPosition - indent - 2;
            let out: string;
            let indentFirst = 0;
            if (!text) return " ".repeat(indent) + header + "\n";
            if (header.length <= actionWidth) out = " ".repeat(indent) + header.padEnd(actionWidth) + "  ";
            else {
                out = " ".repeat(indent) + header + "\n";
                indentFirst = helpPosition;
            }
            const lines = wrap(text.replace(/\s+/g, " ").trim(), helpWidth);
            out += " ".repeat(indentFirst) + lines[0] + "\n";
            for (const line of lines.slice(1)) out += " ".repeat(helpPosition) + line + "\n";
            return out;
        };
        for (const [title, actions] of sections) {
            if (!actions.length) continue;
            help += `${title}:\n`;
            for (const action of actions) {
                help += formatAction(this.invocation(action), action.help, 2);
                for (const [name, text] of action.subhelps ?? []) help += formatAction(name, text, 4);
            }
            help += "\n";
        }
        return help.replace(/\n\n\n+/g, "\n\n").replace(/^\n+|\n+$/g, "") + "\n";
    }

    error(message: string): never {
        throw new ParserExit(2, `${this.formatUsage()}${this.prog}: error: ${message}\n`, "stderr");
    }

    // Parsing

    parseArgs(args: string[]): Namespace {
        const [namespace, extras] = this.parseKnownArgs(args, {});
        if (extras.length) this.error(`unrecognized arguments: ${extras.join(" ")}`);
        return namespace;
    }

    parseKnownArgs(args: string[], namespace: Namespace): [Namespace, string[]] {
        for (const action of this.actions) {
            if (action.action === "help" || action.dest in namespace) continue;
            if (action.default !== undefined) namespace[action.dest] = cloneDefault(action.default);
        }
        try {
            return this.parse(args, namespace);
        } catch (error) {
            if (error instanceof ArgumentError) error.parser.error(error.message);
            throw error;
        }
    }

    private findOption(arg: string): [Action, string | null, string] | null | "positional" {
        if (!arg.startsWith("-") || arg === "-") return "positional";
        if (/^-\d+$|^-\d*\.\d+$/.test(arg)) return "positional";
        const optionals = this.actions.filter((action) => action.optionStrings.length);
        const exact = optionals.find((action) => action.optionStrings.includes(arg));
        if (exact) return [exact, null, arg];
        if (arg.includes("=")) {
            const [name, value] = [arg.slice(0, arg.indexOf("=")), arg.slice(arg.indexOf("=") + 1)];
            const found = optionals.find((action) => action.optionStrings.includes(name));
            if (found) return [found, value, name];
        }
        if (arg.startsWith("--")) {
            const [name, value] = arg.includes("=") ? [arg.slice(0, arg.indexOf("=")), arg.slice(arg.indexOf("=") + 1)] : [arg, null];
            const matches: [Action, string][] = [];
            for (const action of optionals) {
                for (const option of action.optionStrings) if (option.startsWith(name)) matches.push([action, option]);
            }
            if (matches.length > 1) {
                this.error(`ambiguous option: ${name} could match ${matches.map(([, option]) => option).join(", ")}`);
            }
            if (matches.length === 1) return [matches[0]![0], value, matches[0]![1]];
            return null;
        }
        // A short option with its value or other short options attached: -dText, -yn
        const short = arg.slice(0, 2);
        const found = optionals.find((action) => action.optionStrings.includes(short));
        if (found) return [found, arg.slice(2), short];
        return null;
    }

    private parse(args: string[], namespace: Namespace): [Namespace, string[]] {
        const extras: string[] = [];
        const seen = new Set<Action>();
        const positionals = this.actions.filter((action) => !action.optionStrings.length);
        let positionalIndex = 0;
        // Each argument: an option (O), or a positional (A)
        const kinds: ("O" | "A")[] = [];
        let afterDashes = false;
        for (const arg of args) {
            if (afterDashes) kinds.push("A");
            else if (arg === "--") {
                kinds.push("-" as "A");
                afterDashes = true;
            } else kinds.push(this.findOption(arg) === "positional" ? "A" : "O");
        }

        const take = (action: Action, values: string[], optionString: string | null): void => {
            if (action.group) {
                for (const other of action.group.actions) {
                    if (other !== action && seen.has(other)) {
                        throw new ArgumentError(this, `argument ${action.displayName()}: not allowed with argument ${other.displayName()}`);
                    }
                }
            }
            seen.add(action);
            const convert = (value: string): unknown => {
                let converted: unknown = value;
                if (action.type === "int") {
                    if (!/^\s*[-+]?\d+(_\d+)*\s*$/.test(value)) {
                        throw new ArgumentError(this, `argument ${action.displayName()}: invalid int value: ${pyRepr(value)}`);
                    }
                    converted = parseInt(value.replace(/_/g, ""), 10);
                } else if (action.type === "float") {
                    const number = Number(value.trim());
                    if (value.trim() === "" || Number.isNaN(number)) {
                        throw new ArgumentError(this, `argument ${action.displayName()}: invalid float value: ${pyRepr(value)}`);
                    }
                    converted = number;
                }
                if (action.choices && !action.choices.includes(value)) {
                    throw new ArgumentError(
                        this,
                        `argument ${action.displayName()}: invalid choice: ${pyRepr(value)} (choose from ${action.choices.join(", ")})`
                    );
                }
                return converted;
            };
            void optionString;
            switch (action.action) {
                case "help":
                    throw new ParserExit(0, this.formatHelp(), "stdout");
                case "store_true":
                    namespace[action.dest] = true;
                    return;
                case "store_const":
                    namespace[action.dest] = action.const;
                    return;
                case "append":
                    namespace[action.dest] = [...((namespace[action.dest] as unknown[] | null) ?? []), convert(values[0]!)];
                    return;
                default:
                    if (action.nargs === "PARSER") {
                        const name = values[0]!;
                        const parser = action.subparsers!.get(name);
                        if (parser === undefined) {
                            throw new ArgumentError(
                                this,
                                `argument ${action.displayName()}: invalid choice: ${pyRepr(name)} (choose from ${[...action.subparsers!.keys()].join(", ")})`
                            );
                        }
                        namespace[action.dest] = name;
                        const [, subExtras] = parser.parseKnownArgs(values.slice(1), namespace);
                        extras.push(...subExtras);
                        return;
                    }
                    if (action.nargs === "*" || action.nargs === "+") namespace[action.dest] = values.map(convert);
                    else if (action.nargs === "?" && !values.length) namespace[action.dest] = action.default ?? null;
                    else namespace[action.dest] = convert(values[0]!);
            }
        };

        const consumePositionals = (start: number): number => {
            let end = start;
            while (end < args.length && kinds[end] !== "O") end++;
            let index = start;
            while (positionalIndex < positionals.length) {
                const action = positionals[positionalIndex]!;
                const available = args.slice(index, end).filter((_, i) => kinds[index + i] === "A");
                const dashes = args.slice(index, end).length - available.length;
                let count: number;
                if (action.nargs === "PARSER") {
                    if (!available.length) break;
                    // Everything after the command is the subcommand's
                    const rest = args.slice(index).filter((_, i) => !(kinds[index + i] === ("-" as "A") && i === 0));
                    positionalIndex++;
                    take(action, rest, null);
                    return args.length;
                }
                if (action.nargs === undefined) {
                    if (!available.length) break;
                    count = 1;
                } else if (action.nargs === "?") count = Math.min(1, available.length);
                else if (action.nargs === "+") {
                    if (!available.length) break;
                    count = available.length;
                } else count = available.length;
                const values = available.slice(0, count);
                positionalIndex++;
                take(action, values, null);
                let consumed = 0;
                while (index < end && consumed < count) {
                    if (kinds[index] === "A") consumed++;
                    index++;
                }
                void dashes;
                if (index >= end && positionalIndex < positionals.length && positionals[positionalIndex]!.nargs !== "*" && positionals[positionalIndex]!.nargs !== "?") {
                    break;
                }
            }
            while (index < end && kinds[index] === ("-" as "A")) index++;
            return index;
        };

        let index = 0;
        while (index < args.length) {
            if (kinds[index] === "O") {
                const arg = args[index]!;
                const found = this.findOption(arg);
                if (found === null || found === "positional") {
                    extras.push(arg);
                    index++;
                    continue;
                }
                let [action, attached, optionString] = found;
                index++;
                if (action.nargs === 0) {
                    take(action, [], optionString);
                    // Short flags clustered: -yn
                    while (attached !== null && attached !== "" && !optionString.startsWith("--")) {
                        const next = this.findOption("-" + attached);
                        if (next === null || next === "positional") {
                            throw new ArgumentError(this, `argument ${action.displayName()}: ignored explicit argument ${pyRepr(attached)}`);
                        }
                        [action, attached, optionString] = next;
                        if (action.nargs === 0) take(action, [], optionString);
                        else {
                            if (attached === "") {
                                if (index < args.length && kinds[index] === "A") take(action, [args[index++]!], optionString);
                                else throw new ArgumentError(this, `argument ${action.displayName()}: expected one argument`);
                            } else take(action, [attached!], optionString);
                            attached = null;
                        }
                    }
                    if (attached !== null && attached !== "" && optionString.startsWith("--")) {
                        throw new ArgumentError(this, `argument ${action.displayName()}: ignored explicit argument ${pyRepr(attached)}`);
                    }
                    continue;
                }
                if (attached !== null && attached !== "") {
                    take(action, [attached], optionString);
                    continue;
                }
                if (index < args.length && kinds[index] === "A") take(action, [args[index++]!], optionString);
                else throw new ArgumentError(this, `argument ${action.displayName()}: expected one argument`);
                continue;
            }
            const before = index;
            index = consumePositionals(index);
            if (index === before) {
                while (index < args.length && kinds[index] !== "O") {
                    if (kinds[index] === "A") extras.push(args[index]!);
                    index++;
                }
            }
        }
        // Positionals which can be empty, never reached
        while (positionalIndex < positionals.length) {
            const action = positionals[positionalIndex]!;
            if (action.nargs === "*") {
                if (!(action.dest in namespace) || namespace[action.dest] === undefined) namespace[action.dest] = [];
            } else if (action.nargs === "?") namespace[action.dest] ??= action.default ?? null;
            else break;
            positionalIndex++;
        }
        const missing = positionals.slice(positionalIndex).filter((action) => action.required);
        if (missing.length) {
            throw new ArgumentError(this, `the following arguments are required: ${missing.map((action) => action.displayName()).join(", ")}`);
        }
        return [namespace, extras];
    }
}

export class Subparsers {
    constructor(
        private parent: ArgumentParser,
        private action: Action
    ) {}

    addParser(name: string, help: string, description: string): ArgumentParser {
        const parser = new ArgumentParser(`${this.parent.prog} ${name}`, description, this.parent.width);
        this.action.subparsers!.set(name, parser);
        this.action.subhelps!.push([name, help]);
        return parser;
    }
}

function cloneDefault(value: unknown): unknown {
    return Array.isArray(value) ? [...value] : value;
}

/** argparse's width: the terminal's (or `COLUMNS`), less 2; 80 without one. */
export function defaultWidth(): number {
    const columns = Number(process.env.COLUMNS);
    if (Number.isInteger(columns) && columns > 0) return columns - 2;
    return (process.stdout.isTTY && process.stdout.columns ? process.stdout.columns : 80) - 2;
}
