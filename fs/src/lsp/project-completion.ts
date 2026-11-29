/**
 * Completions which need the project (what a file's imports declare), or know FeatureScript's annotations:
 *
 * - Annotation keys (`annotation { "Na|`), and UIHint names in a "UIHint" value (`"UIHint" : ["SHOW_|`).
 * - Members of enums declared in the project (`LightenEndType.|`): `completion.ts` knows the file's own and std's.
 * - The parameters a feature's precondition declares, after `definition.`: those of the features whose definition
 *   reaches the code (`Project.featuresUsing`), with their types and names.
 * - Names: what's in scope at the cursor, what the file's imports declare, and what std declares (its visible
 *   modules', including what it marks `@internal`), with keywords. Std's documentation is filled in when an item is
 *   chosen (`resolveItem`).
 */

import type { CompletionItem, Position, Range } from "vscode-languageserver-types";
import { CompletionItemKind, MarkupKind } from "./protocol.ts";
import { parseDoc, renderMarkdown } from "./fsdoc.ts";
import { ANNOTATION_KEYS, type FeatureParameter, type Module, type Project } from "./project.ts";
import { KEYWORDS } from "./scanner.ts";
import { stdlib } from "./stdlib.ts";
import { removePrefix, rstrip, sorted } from "../util/text.ts";

const STD_PREFIX = "onshape/std/";

const KINDS: Record<string, CompletionItemKind> = {
    function: CompletionItemKind.Function,
    predicate: CompletionItemKind.Function,
    feature: CompletionItemKind.Function,
    operator: CompletionItemKind.Operator,
    enum: CompletionItemKind.Enum,
    enumMember: CompletionItemKind.EnumMember,
    type: CompletionItemKind.Class,
    constant: CompletionItemKind.Constant,
    unit: CompletionItemKind.Unit,
    variable: CompletionItemKind.Variable,
    parameter: CompletionItemKind.Variable,
    property: CompletionItemKind.Field
};

const IDENTIFIER_BEFORE = /[A-Za-z_][A-Za-z0-9_]*$/;

/** Completions at offset in source (module's unsaved text), or null if none of these apply there. */
export function projectCompletions(
    project: Project,
    module: Module,
    source: string,
    offset: number
): CompletionItem[] | null {
    if (inCommentOrString(source, offset)) return null;
    const prefix = IDENTIFIER_BEFORE.exec(source.slice(0, offset));
    const start = prefix ? prefix.index : offset;
    const before = rstrip(source.slice(0, start));
    if (before.endsWith(".")) {
        const target = IDENTIFIER_BEFORE.exec(rstrip(before.slice(0, -1)));
        return memberCompletions(project, module, target ? target[0] : null, start, offset);
    }
    return nameCompletions(project, module, start, offset);
}

// Annotations

/** Keys at a key's position in an annotation's map, or UIHint names in its "UIHint" value. */
export function annotationCompletions(source: string, offset: number): CompletionItem[] | null {
    let stack = openBrackets(source, offset);
    // The annotation's map, or a list in it
    if (stack.length && stack[stack.length - 1]![0] === "[") stack = stack.slice(0, -1);
    const top = stack[stack.length - 1];
    if (!top || top[0] !== "{" || !/\bannotation\s*$/.test(source.slice(0, top[1]))) return null;
    const openBrace = top[1];
    const inside = source.slice(openBrace + 1, offset);
    const entry = lastTopLevelEntry(inside);
    const key = /^\s*("?)([A-Za-z ]*)$/.exec(entry);
    if (key !== null) {
        const start = offset - key[2]!.length - key[1]!.length;
        const end = offset + (source.slice(offset, offset + 1) === '"' ? 1 : 0);
        return sorted(ANNOTATION_KEYS).map((name) => ({
            label: name,
            kind: CompletionItemKind.Property,
            detail: "annotation key",
            filterText: `"${name}`,
            textEdit: { range: range(source, start, end), newText: `"${name}" : ` }
        }));
    }
    const hint = /^\s*"UIHint"\s*:\s*(?:\[[^\]]*?(?:,\s*)?)?(?:UIHint\.)?("?)([A-Z_]*)$/.exec(entry);
    if (hint !== null) {
        const start = offset - hint[2]!.length;
        const quoted = Boolean(hint[1]);
        return (stdlib().enums.get("UIHint") ?? []).map((member) => ({
            label: member.name,
            kind: CompletionItemKind.EnumMember,
            detail: "UIHint",
            textEdit: {
                range: range(source, start, offset),
                newText: member.name + (quoted && source.slice(offset, offset + 1) !== '"' ? '"' : "")
            }
        }));
    }
    return null;
}

/** The brackets open at offset, innermost last, with their offsets (strings and comments skipped). */
function openBrackets(source: string, offset: number): [string, number][] {
    const stack: [string, number][] = [];
    let index = 0;
    while (index < offset) {
        const char = source[index]!;
        if (char === '"' || char === "'") {
            let end = source.indexOf(char, index + 1);
            while (end !== -1 && source[end - 1] === "\\") end = source.indexOf(char, end + 1);
            if (end === -1 || end >= offset) break;
            index = end + 1;
            continue;
        }
        if (source.startsWith("//", index)) {
            const end = source.indexOf("\n", index);
            index = end === -1 ? offset : end;
            continue;
        }
        if (source.startsWith("/*", index)) {
            const end = source.indexOf("*/", index + 2);
            index = end === -1 ? offset : end + 2;
            continue;
        }
        if ("([{".includes(char)) stack.push([char, index]);
        else if (")]}".includes(char) && stack.length) stack.pop();
        index++;
    }
    return stack;
}

/** What follows a map's last top-level comma (or its start). */
function lastTopLevelEntry(text: string): string {
    let depth = 0;
    let start = 0;
    let quote: string | null = null;
    for (let index = 0; index < text.length; index++) {
        const char = text[index]!;
        if (quote) {
            if (char === quote) quote = null;
        } else if (char === '"' || char === "'") quote = char;
        else if ("([{".includes(char)) depth++;
        else if (")]}".includes(char)) depth--;
        else if (char === "," && depth === 0) start = index + 1;
    }
    return text.slice(start);
}

function inCommentOrString(source: string, offset: number): boolean {
    const lineStart = source.lastIndexOf("\n", offset - 1) + 1;
    const line = offset > 0 ? source.slice(lineStart, offset) : "";
    if (line.replace(/"[^"]*"/g, "").includes("//")) return true;
    return (line.replace(/"[^"\n]*"/g, "").split('"').length - 1) % 2 === 1;
}

// Members

function memberCompletions(
    project: Project,
    module: Module,
    target: string | null,
    start: number,
    offset: number
): CompletionItem[] | null {
    if (target === null) return null;
    const source = module.parsed.source;
    if (target === "definition") {
        const parameters = definitionParameters(project, module, offset);
        if (parameters.length) {
            return parameters.map(([parameter, features], index) => ({
                label: parameter.name,
                kind: CompletionItemKind.Field,
                detail: [parameter.type, parameter.label].filter((part) => part).join(" - ") || "feature parameter",
                documentation: { kind: MarkupKind.Markdown, value: parameterMarkdown(parameter, features) },
                sortText: String(index).padStart(4, "0"),
                textEdit: { range: range(source, start, offset), newText: parameter.name }
            }));
        }
        const names = fileDefinitionParameters(project, module);
        const items = names.map((name, index) => ({
            label: name,
            kind: CompletionItemKind.Field,
            detail: "feature parameter",
            sortText: String(index).padStart(4, "0"),
            textEdit: { range: range(source, start, offset), newText: name }
        }));
        return items.length ? items : null;
    }
    const [providers] = project.providers(module);
    for (const provider of providers.get(target) ?? []) {
        if (provider.declaration.kind === "enum") {
            const members = provider.module.parsed.enumMembers.get(target) ?? [];
            const items = members.map((member) => ({
                label: member,
                kind: CompletionItemKind.EnumMember,
                detail: `${target} (${provider.module.relative})`,
                textEdit: { range: range(source, start, offset), newText: member }
            }));
            return items.length ? items : null;
        }
    }
    return null;
}

/**
 * The parameters of the features whose definition reaches the code at offset (`Project.featuresUsing`), in order,
 * each with the names of the features declaring it.
 */
export function definitionParameters(
    project: Project,
    module: Module,
    offset: number
): [FeatureParameter, string[]][] {
    const found = new Map<string, [FeatureParameter, string[]]>();
    for (const [owner, feature] of project.featuresUsing(module, offset)) {
        for (const parameter of project.featureParameters(owner, feature)) {
            let entry = found.get(parameter.name);
            if (!entry) {
                entry = [parameter, []];
                found.set(parameter.name, entry);
            }
            entry[1].push(feature.name ?? "");
        }
    }
    return [...found.values()];
}

/** A feature parameter's hover: its declaration, its name in the dialog, how it's shown, and where it's from. */
export function parameterMarkdown(parameter: FeatureParameter, features: string[]): string {
    const lines = [`\`\`\`featurescript\n${parameter.declaration}\n\`\`\``];
    if (parameter.label) lines.push(`**${parameter.label}**`);
    if (parameter.kind === "hidden") {
        lines.push("Hidden (`ALWAYS_HIDDEN`): set by editing logic, not shown in the dialog");
    } else if (parameter.kind === "horizontal") {
        lines.push("A horizontal enum (tabs at the top of the dialog)");
    }
    lines.push(
        `Parameter of ${features.map((name) => `\`${name}\``).join(", ")}, declared in \`${parameter.module.relative}\``
    );
    return lines.join("\n\n");
}

/** The hover for `definition.x` at offset, when x is a parameter of a feature whose definition reaches it. */
export function definitionHover(project: Project, module: Module, offset: number): string | null {
    const token = module.index.tokenAt(offset);
    if (token === null || token.kind !== "identifier") return null;
    const dot = module.index.previousToken(token);
    const target = dot !== null ? module.index.previousToken(dot) : null;
    if (dot === null || (dot.value !== "." && dot.value !== "?.") || target === null || target.value !== "definition") {
        return null;
    }
    for (const [parameter, features] of definitionParameters(project, module, offset)) {
        if (parameter.name === token.value) return parameterMarkdown(parameter, features);
    }
    return null;
}

/** The parameters the file's features' preconditions declare (directly or through predicates), in order. */
function fileDefinitionParameters(project: Project, module: Module): string[] {
    const names: string[] = [];
    for (const node of module.parsed.nodes) {
        if (node.type !== "PreconditionBlock") continue;
        for (const [name] of project.declaredParameters(module, node.start, node.end, "definition", new Set())) {
            if (!names.includes(name)) names.push(name);
        }
    }
    return names;
}

// Names

function nameCompletions(project: Project, module: Module, start: number, offset: number): CompletionItem[] {
    const source = module.parsed.source;
    const replace = range(source, start, offset);
    const items = new Map<string, CompletionItem>();

    const add = (name: string, kind: string, detail: string, rank: number, data?: Record<string, unknown>): void => {
        if (items.has(name)) return;
        const item: CompletionItem = {
            label: name,
            kind: KINDS[kind] ?? CompletionItemKind.Text,
            detail,
            sortText: `${rank}_${name}`,
            textEdit: { range: replace, newText: name }
        };
        if (data !== undefined) item.data = data;
        items.set(name, item);
    };

    // In scope here (locals, parameters, and the file's declarations)
    for (const declaration of module.index.declarations) {
        if ((declaration.kind as string) === "property" || declaration.name === "_") continue;
        if (
            declaration.scopeStart <= offset &&
            offset <= declaration.scopeEnd &&
            declaration.visibleFrom <= offset
        ) {
            add(declaration.name, declaration.kind, declaration.kind, 0);
        }
    }
    const [providers, seesStd] = project.providers(module);
    for (const [name, found] of providers) {
        const provider = found[0]!;
        add(name, provider.declaration.kind, `${provider.declaration.kind} (${provider.module.relative})`, 1);
    }
    if (seesStd) {
        const library = stdlib();
        const visible = new Set<string>();
        for (const imported of module.imports) {
            if (imported.isStd) {
                for (const name of library.visibleModules(removePrefix(imported.path, STD_PREFIX))) visible.add(name);
            }
        }
        for (const symbol of library.symbols) {
            if (
                symbol.parent != null ||
                symbol.kind === "enumMember" ||
                (symbol.module && !visible.has(symbol.module))
            ) {
                continue;
            }
            // Internal ones too: std marks much of what's useful (opExtractSurface, ...) as @internal, and it works
            const internal = symbol.doc && symbol.doc.includes("@internal") ? ", internal" : "";
            add(symbol.name, symbol.kind, `${symbol.kind} (${symbol.module ?? "None"}${internal})`, 2, {
                std: symbol.name,
                module: symbol.module ?? null
            });
        }
    }
    for (const keyword of sorted(KEYWORDS)) {
        add(keyword, "keyword", "keyword", 3);
        items.get(keyword)!.kind = CompletionItemKind.Keyword;
    }
    return [...items.values()];
}

/** Fills in a std name's signature and documentation. */
export function resolveItem(item: CompletionItem): CompletionItem {
    const data =
        typeof item.data === "object" && item.data !== null && !Array.isArray(item.data)
            ? (item.data as Record<string, unknown>)
            : null;
    if (data && data.std) {
        const symbol = stdlib()
            .lookup(String(data.std))
            .find((s) => (s.module ?? null) === (data.module ?? null));
        if (symbol !== undefined) {
            if (symbol.signature) item.detail = symbol.signature;
            if (symbol.doc) {
                item.documentation = {
                    kind: MarkupKind.Markdown,
                    value: renderMarkdown(parseDoc(symbol.doc), symbol.signature ?? null)
                };
            }
        }
    }
    return item;
}

function range(source: string, start: number, end: number): Range {
    return { start: position(source, start), end: position(source, end) };
}

function position(source: string, offset: number): Position {
    const before = source.slice(0, offset);
    const line = before.split("\n").length - 1;
    const lineStart = before.lastIndexOf("\n") + 1;
    return { line, character: offset - lineStart };
}
