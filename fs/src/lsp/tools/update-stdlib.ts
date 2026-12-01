/**
 * Regenerates the language server's stdlib indexes (`fs/src/lsp/data/stdlib_symbols.json` and
 * `stdlib_metadata.json`) from the Onshape std library checked in at `fs/std/`.
 *
 *     npx tsx fs/src/lsp/tools/update-stdlib.ts [--std DIR] [--out DIR]
 *
 * `fs pull-std` updates std/ and runs this. Ported from gatrall/featurescript-language-support's
 * scripts/update-stdlib-symbols.ts (MIT).
 */

import * as fs from "node:fs";
import * as nodePath from "node:path";
import { fileURLToPath } from "node:url";
import { leadingDocComment } from "../doc-comments.ts";
import { compareTuples, escapeRegExp, rstrip, splitlines, strip } from "../../util/text.ts";

type Json = Record<string, unknown>;

const UNIT_NAMES = new Set([
    "unitless",
    "meter",
    "centimeter",
    "millimeter",
    "micrometer",
    "nanometer",
    "inch",
    "foot",
    "yard",
    "degree",
    "radian",
    "second",
    "minute",
    "hour",
    "kilogram",
    "gram",
    "newton",
    "pound",
    "pascal",
    "psi"
]);

const VALIDATOR_TYPES: Record<string, string> = {
    isLength: "ValueWithUnits",
    isAngle: "ValueWithUnits",
    isInteger: "number",
    isReal: "number",
    isRealInRange: "number",
    isNonNegativeInteger: "number",
    isPositiveInteger: "number"
};

const NON_ENUM_TYPES = new Set([
    "Context",
    "Id",
    "Query",
    "Vector",
    "Transform",
    "Line",
    "Plane",
    "ValueWithUnits",
    "LengthBoundSpec",
    "PartStudioData",
    "boolean",
    "number",
    "string",
    "array",
    "map",
    "box",
    "function"
]);

const MANUAL_BUILTINS = (): Json[] =>
    [
        "undefined",
        "boolean",
        "number",
        "string",
        "array",
        "map",
        "box",
        "builtin",
        "function",
        "Context",
        "Id",
        "Query",
        "Vector",
        "Transform",
        "Line",
        "Plane",
        "ValueWithUnits",
        "LengthBoundSpec"
    ].map((name) => ({ name, kind: "type" }));

// Symbols the tests rely on, in case they're ever missing from the std
const MANUAL_REQUIRED_SYMBOLS = (): Json[] => [
    { name: "defineFeature", kind: "function", module: "feature.fs" },
    { name: "opExtrude", kind: "function", module: "extrude.fs" },
    { name: "evOwnerSketchPlane", kind: "function", module: "evaluate.fs" },
    { name: "qCreatedBy", kind: "function", module: "query.fs" },
    { name: "isLength", kind: "predicate", module: "valueBounds.fs" },
    { name: "PI", kind: "constant", module: "math.fs" },
    { name: "LENGTH_BOUNDS", kind: "constant", module: "valueBounds.fs" },
    { name: "inch", kind: "unit", module: "units.fs" },
    { name: "meter", kind: "unit", module: "units.fs" },
    { name: "EntityType", kind: "enum", module: "entitytype.gen.fs" },
    { name: "EDGE", kind: "enumMember", module: "entitytype.gen.fs", parent: "EntityType" },
    { name: "BodyType", kind: "enum", module: "bodytype.gen.fs" },
    { name: "BoundingType", kind: "enum", module: "boundingtype.gen.fs" },
    { name: "THROUGH_ALL", kind: "enumMember", module: "boundingtype.gen.fs", parent: "BoundingType" }
];

const IDENTIFIER = "[A-Za-z_][A-Za-z0-9_]*";
const ENUM_TYPE_NAME = /^[A-Z][A-Za-z0-9_]*$/;
const NEWLINE = /\r?\n/;

export class SourceFile {
    constructor(
        public module: string,
        public text: string
    ) {}
}

const get = (object: Json, key: string): string | undefined => object[key] as string | undefined;

// Symbols

export function readSignature(lines: string[], start: number): string {
    const parts: string[] = [];
    let depth = 0;
    for (const line of lines.slice(start, start + 12)) {
        const beforeBody = line.split("{", 1)[0]!;
        parts.push(strip(beforeBody));
        depth += count(beforeBody, "(") - count(beforeBody, ")");
        if (depth <= 0 && beforeBody.includes(")")) break;
    }
    return strip(parts.join(" ").replace(/\s+/g, " "));
}

function count(text: string, char: string): number {
    return text.split(char).length - 1;
}

export function constKind(name: string, module: string, line: string): string {
    if (name === "defineFeature" || /=\s*(?:function\b|defineFeature\s*\()/.test(line)) return "function";
    if (UNIT_NAMES.has(name)) return "unit";
    if (module.endsWith("units.fs") && /^[a-z][A-Za-z0-9_]*$/.test(name)) return "unit";
    return "constant";
}

const EXPORT_FUNCTION = new RegExp(`^\\s*export\\s+function\\s+(${IDENTIFIER})\\s*\\(`);
const EXPORT_PREDICATE = new RegExp(`^\\s*export\\s+predicate\\s+(${IDENTIFIER})\\s*\\(`);
const EXPORT_TYPE = new RegExp(`^\\s*export\\s+type\\s+(${IDENTIFIER})\\b`);
const EXPORT_CONST = new RegExp(`^\\s*export\\s+const\\s+(${IDENTIFIER})\\b`);
const EXPORT_ENUM = new RegExp(`^\\s*export\\s+enum\\s+(${IDENTIFIER})\\b`);

export function extractSymbols(text: string, module: string): Json[] {
    const symbols: Json[] = [];
    const lines = text.split(NEWLINE);
    for (let index = 0; index < lines.length; index++) {
        const line = lines[index]!;
        let match: RegExpExecArray | null;
        if ((match = EXPORT_FUNCTION.exec(line))) {
            symbols.push(symbol(match[1]!, "function", module, readSignature(lines, index), index));
        } else if ((match = EXPORT_PREDICATE.exec(line))) {
            symbols.push(symbol(match[1]!, "predicate", module, readSignature(lines, index), index));
        } else if ((match = EXPORT_TYPE.exec(line))) {
            symbols.push(symbol(match[1]!, "type", module, strip(line), index));
        } else if ((match = EXPORT_CONST.exec(line))) {
            const name = match[1]!;
            symbols.push(symbol(name, constKind(name, module, line), module, strip(line), index));
        } else if ((match = EXPORT_ENUM.exec(line))) {
            const parent = match[1]!;
            symbols.push(symbol(parent, "enum", module, strip(line), index));
            let body = index + 1;
            while (body < lines.length && !/^\s*\{/.test(lines[body]!)) body++;
            body++;
            while (body < lines.length && !/^\s*\}/.test(lines[body]!)) {
                const member = /^\s*([A-Z][A-Z0-9_]*)\s*,?/.exec(lines[body]!);
                if (member && member[1] !== "annotation") {
                    symbols.push({ name: member[1], kind: "enumMember", module, parent });
                }
                body++;
            }
        }
    }
    for (const entry of symbols) {
        if (entry.kind !== "enumMember" && "line" in entry) {
            const doc = leadingDocComment(lines, entry.line as number);
            if (doc) entry.doc = doc;
        }
        delete entry.line;
    }
    return symbols;
}

function symbol(name: string, kind: string, module: string, signature: string, line?: number): Json {
    const entry: Json = { name, kind, module, signature };
    // Where its doc comment is found, then dropped
    if (line !== undefined) entry.line = line;
    return entry;
}

/**
 * Symbols less repeats: one per name, kind, and module, and for functions and predicates, per signature, so every
 * overload is kept, and so is the module each is declared in, which decides where it can be used.
 */
export function dedupeSymbols(symbols: Json[]): Json[] {
    const merged = new Map<string, [string[], Json]>();
    for (const entry of symbols) {
        const overload = entry.kind === "function" || entry.kind === "predicate" ? (get(entry, "signature") ?? "") : "";
        const key = [
            get(entry, "parent") ?? "",
            get(entry, "name")!,
            get(entry, "kind")!,
            get(entry, "module") ?? "",
            overload
        ];
        const id = key.join("\u0000");
        const existing = merged.get(id)?.[1];
        if (
            existing === undefined ||
            (!("signature" in existing) && "signature" in entry) ||
            (!("module" in existing) && "module" in entry)
        ) {
            merged.set(id, [key, entry]);
        }
    }
    return [...merged.values()].sort((a, b) => compareTuples(a[0], b[0])).map(([, entry]) => entry);
}

// Metadata

const STD_EXPORT_IMPORT = /\bexport\s+import\s*\(\s*path\s*:\s*"onshape\/std\/([^"]+)"/g;

export function extractMetadata(files: SourceFile[], symbols: Json[]): Json {
    const enums = new Map<string, Json>();
    for (const entry of symbols) {
        if (entry.kind === "enum") {
            enums.set(get(entry, "name")!, {
                ...withModule({ name: entry.name }, get(entry, "module")),
                members: []
            });
        }
    }
    for (const entry of symbols) {
        if (entry.kind !== "enumMember" || !("parent" in entry)) continue;
        const parentName = get(entry, "parent")!;
        let parent = enums.get(parentName);
        if (parent === undefined) {
            parent = { ...withModule({ name: parentName }, get(entry, "module")), members: [] };
            enums.set(parentName, parent);
        }
        const members = parent.members as Json[];
        if (!members.some((member) => member.name === entry.name)) {
            members.push(withModule({ name: entry.name }, get(entry, "module")));
        }
    }

    const predicateFields = new Map<string, Json[]>();
    for (const file of files) {
        for (const [name, parameter, body] of extractPredicateBlocks(file.text)) {
            predicateFields.set(name, dedupeFields(extractFieldsFromBlock(body, [parameter], "precondition")));
        }
    }

    const features: Json[] = [];
    for (const file of files) {
        for (const feature of extractFeatureBlocks(file.text, file.module)) {
            const docFields = feature.doc ? extractFieldsFromDocComment(feature.doc as string) : [];
            const precondition = (feature.precondition as string | undefined) ?? "";
            const fields = dedupeFields([
                ...docFields,
                ...extractFieldsFromBlock(precondition, ["definition"], "precondition"),
                ...inlinePredicateFields(precondition, predicateFields)
            ]);
            const entry: Json = { name: feature.name, module: file.module, signature: feature.signature };
            if (feature.description) entry.description = feature.description;
            entry.fields = fields;
            features.push(entry);
        }
    }

    // The std modules each module re-exports with `export import`
    const exports: [string, string[]][] = [];
    for (const file of files) {
        const reexported = [...new Set([...file.text.matchAll(STD_EXPORT_IMPORT)].map((match) => match[1]!))].sort(
            compareCodePoints
        );
        if (reexported.length) exports.push([file.module, reexported]);
    }
    exports.sort((a, b) => compareCodePoints(a[0], b[0]));

    const byName = (a: Json, b: Json): number => compareCodePoints(get(a, "name")!, get(b, "name")!);
    return {
        enums: [...enums.values()]
            .sort(byName)
            .map((entry) => ({ ...entry, members: [...(entry.members as Json[])].sort(byName) })),
        features: features.sort(byName),
        exports: Object.fromEntries(exports)
    };
}

function compareCodePoints(a: string, b: string): number {
    return compareTuples([a], [b]);
}

function withModule(entry: Json, module: string | null | undefined): Json {
    if (module) entry.module = module;
    return entry;
}

const DOC_FIELD = new RegExp(`^@field\\s+(${IDENTIFIER})\\s+\\{([^}]+)\\}\\s*:?\\s*(.*)$`);

export function extractFieldsFromDocComment(comment: string): Json[] {
    const fields: Json[] = [];
    let current: Json | null = null;
    for (const rawLine of splitlines(cleanBlockComment(comment))) {
        const line = strip(rawLine);
        const match = DOC_FIELD.exec(line);
        if (match) {
            if (current) fields.push(cleanField(current));
            const rest = match[3] ?? "";
            current = {
                name: match[1],
                type: strip(match[2]!),
                source: "docblock",
                required: !/@optional\b/.test(rest)
            };
            const type = current.type as string;
            if (ENUM_TYPE_NAME.test(type) && !NON_ENUM_TYPES.has(type)) current.enumType = type;
            const condition = /@requiredif\s+\{([^}]+)\}/.exec(rest);
            if (condition) current.condition = strip(condition[1]!.replaceAll("`", ""));
            const description = cleanDocFieldDescription(rest);
            if (description) current.description = description;
            continue;
        }
        if (!current || line.startsWith("@field") || line.startsWith("@param")) continue;
        const description = cleanDocFieldDescription(line);
        if (description) {
            current.description = [current.description as string | undefined, description]
                .filter((part) => part)
                .join(" ");
        }
    }
    if (current) fields.push(cleanField(current));
    return dedupeFields(fields);
}

const PREDICATE_BLOCK = new RegExp(`\\b(?:export\\s+)?predicate\\s+(${IDENTIFIER})\\s*\\(\\s*(${IDENTIFIER})\\b`, "g");

export function extractPredicateBlocks(text: string): [string, string, string][] {
    const predicates: [string, string, string][] = [];
    for (const match of text.matchAll(PREDICATE_BLOCK)) {
        const bodyOpen = text.indexOf("{", match.index);
        const bodyClose = bodyOpen >= 0 ? findMatchingBrace(text, bodyOpen) : -1;
        if (bodyOpen >= 0 && bodyClose > bodyOpen) {
            predicates.push([match[1]!, match[2]!, text.slice(bodyOpen + 1, bodyClose)]);
        }
    }
    return predicates;
}

const FEATURE_BLOCK = new RegExp(
    `export\\s+const\\s+(${IDENTIFIER})\\s*=\\s*defineFeature\\s*\\(\\s*function\\s*\\(`,
    "g"
);

export function extractFeatureBlocks(text: string, module: string): Json[] {
    const features: Json[] = [];
    const lines = text.split(NEWLINE);
    for (const match of text.matchAll(FEATURE_BLOCK)) {
        const startLine = count(text.slice(0, match.index), "\n");
        const feature: Json = { name: match[1], module, signature: readSignature(lines, startLine) };
        const doc = leadingDocBlock(text, match.index);
        if (doc) {
            feature.doc = doc;
            feature.description = docSummary(doc);
        }
        const precondition = extractPreconditionBlock(text, match.index);
        if (precondition) feature.precondition = precondition;
        features.push(feature);
    }
    return features;
}

export function extractPreconditionBlock(text: string, start: number): string | null {
    const precondition = text.indexOf("precondition", start);
    if (precondition < 0) return null;
    const bodyOpen = text.indexOf("{", precondition);
    const bodyClose = bodyOpen >= 0 ? findMatchingBrace(text, bodyOpen) : -1;
    if (bodyOpen < 0 || bodyClose <= bodyOpen) return null;
    return text.slice(bodyOpen + 1, bodyClose);
}

interface FieldOptions {
    source: string;
    predicate: string | null;
    nestedPath: string[] | null;
}

export function extractFieldsFromBlock(
    block: string,
    rootNames: string[],
    source: string,
    predicate: string | null = null,
    nestedPath: string[] | null = null
): Json[] {
    if (!block || !rootNames.length) return [];
    const roots = rootNames.map(escapeRegExp).join("|");
    const options: FieldOptions = { source, predicate, nestedPath };
    const fields: Json[] = [];
    for (const match of block.matchAll(new RegExp(`\\b(?:${roots})\\.(${IDENTIFIER})\\s+is\\s+(${IDENTIFIER})`, "g"))) {
        fields.push(fieldFromMatch(block, match.index, match[1]!, match[2]!, options));
    }
    for (const match of block.matchAll(new RegExp(`\\b(${IDENTIFIER})\\s*\\(\\s*(?:${roots})\\.(${IDENTIFIER})\\s*,`, "g"))) {
        if (Object.hasOwn(VALIDATOR_TYPES, match[1]!)) {
            fields.push(fieldFromMatch(block, match.index, match[2]!, VALIDATOR_TYPES[match[1]!]!, options));
        }
    }
    if (rootNames.includes("definition")) fields.push(...extractNestedLoopFields(block, source, predicate));
    return dedupeFields(fields);
}

const NESTED_LOOP = new RegExp(`for\\s*\\(\\s*var\\s+(${IDENTIFIER})\\s+in\\s+definition\\.(${IDENTIFIER})\\s*\\)`, "g");

function extractNestedLoopFields(block: string, source: string, predicate: string | null): Json[] {
    const fields: Json[] = [];
    for (const match of block.matchAll(NESTED_LOOP)) {
        const bodyOpen = block.indexOf("{", match.index);
        const bodyClose = bodyOpen >= 0 ? findMatchingBrace(block, bodyOpen) : -1;
        if (bodyOpen < 0 || bodyClose <= bodyOpen) continue;
        fields.push(
            ...extractFieldsFromBlock(block.slice(bodyOpen + 1, bodyClose), [match[1]!], source, predicate, [
                match[2]!
            ])
        );
    }
    return fields;
}

const INLINE_PREDICATE = new RegExp(`\\b(${IDENTIFIER})\\s*\\(\\s*definition\\s*\\)`, "g");

export function inlinePredicateFields(block: string, predicateFields: Map<string, Json[]>): Json[] {
    const fields: Json[] = [];
    const seen = new Set<string>();
    for (const match of block.matchAll(INLINE_PREDICATE)) {
        const predicate = match[1]!;
        if (seen.has(predicate)) continue;
        seen.add(predicate);
        for (const field of predicateFields.get(predicate) ?? []) {
            fields.push(cleanField({ ...field, source: "predicate", predicate }));
        }
    }
    return fields;
}

function fieldFromMatch(block: string, index: number, name: string, type: string | null, options: FieldOptions): Json {
    const field: Json = { name, source: options.source };
    if (type) field.type = type;
    Object.assign(field, annotationBefore(block, index));
    if (options.predicate) field.predicate = options.predicate;
    if (options.nestedPath) field.nestedPath = options.nestedPath;
    if (type && ENUM_TYPE_NAME.test(type) && !NON_ENUM_TYPES.has(type)) field.enumType = type;
    return cleanField(field);
}

export function annotationBefore(block: string, offset: number): Json {
    const windowStart = Math.max(0, offset - 1200);
    const annotation = offset - "annotation".length >= 0 ? block.lastIndexOf("annotation", offset - "annotation".length) : -1;
    if (annotation < windowStart) return {};
    const openBrace = block.indexOf("{", annotation);
    if (openBrace < 0 || openBrace > offset) return {};
    const closeBrace = findMatchingBrace(block, openBrace);
    if (closeBrace < openBrace || closeBrace > offset) return {};
    if (/\b(?:definition|isLength|isAngle|isInteger|isReal|annotation)\b/.test(block.slice(closeBrace + 1, offset))) {
        return {};
    }
    const body = block.slice(openBrace + 1, closeBrace);
    const result: Json = {};
    let match = /["']Name["']\s*:\s*["']([^"']+)["']/.exec(body);
    if (match) result.label = match[1];
    match = /["']Description["']\s*:\s*["']([^"']+)["']/.exec(body);
    if (match) result.description = match[1];
    match = /["']Default["']\s*:\s*([^,}\n]+)/.exec(body);
    if (match) result.defaultValue = strip(match[1]!);
    return result;
}

export function cleanBlockComment(comment: string): string {
    comment = comment.replace(/^\/\*\*?/, "").replace(/\*\/(?=\n?$)/, "");
    return strip(
        comment
            .split(NEWLINE)
            .map((line) => rstrip(line.replace(/^\s*\*\s?/, "")))
            .join("\n")
    );
}

export function docSummary(comment: string): string | null {
    const paragraph: string[] = [];
    for (let line of splitlines(cleanBlockComment(comment))) {
        line = strip(line);
        if (!line) continue;
        if (line.startsWith("@")) break;
        paragraph.push(line);
    }
    return strip(paragraph.join(" ").replace(/\s+/g, " ")) || null;
}

function cleanDocFieldDescription(text: string): string {
    text = text
        .replace(/@optional\b/g, "")
        .replace(/@requiredif\s+\{[^}]+\}/g, "")
        .replace(/@ex\b/g, "")
        .replaceAll("`", "");
    text = strip(text.replace(/\s+/g, " "));
    return text.replace(/^:\s*/, "");
}

const FIELD_ORDER = [
    "name",
    "source",
    "type",
    "label",
    "description",
    "required",
    "predicate",
    "nestedPath",
    "enumType",
    "defaultValue",
    "condition"
];

function truthy(value: unknown): boolean {
    if (Array.isArray(value)) return value.length > 0;
    return Boolean(value);
}

export function cleanField(field: Json): Json {
    const cleaned: Json = {};
    for (const key of FIELD_ORDER) {
        let value = field[key];
        if (key === "description" && truthy(value)) value = strip((value as string).replace(/\s+/g, " "));
        if (key === "required" && value != null) cleaned[key] = value;
        else if (truthy(value)) cleaned[key] = value;
    }
    return cleaned;
}

export function dedupeFields(fields: Json[]): Json[] {
    const merged = new Map<string, [string[], Json]>();
    for (const field of fields) {
        const key = [((field.nestedPath as string[] | undefined) ?? []).join("."), get(field, "name")!];
        const id = key.join("\u0000");
        const existing = merged.get(id)?.[1];
        if (existing === undefined) {
            merged.set(id, [key, cleanField(field)]);
            continue;
        }
        const combined: Json = { ...existing, ...field };
        for (const attribute of ["description", "label", "type", "required"]) {
            if (existing[attribute] != null) combined[attribute] = existing[attribute];
        }
        merged.set(id, [key, cleanField(combined)]);
    }
    return [...merged.values()].sort((a, b) => compareTuples(a[0], b[0])).map(([, field]) => field);
}

export function leadingDocBlock(text: string, offset: number): string | null {
    const start = offset >= 3 ? text.lastIndexOf("/**", offset - 3) : -1;
    if (start < 0) return null;
    const end = text.indexOf("*/", start);
    if (end < 0 || end + 2 > offset) return null;
    if (/\bexport\s+(?:const|function|predicate|enum|type)\b/.test(text.slice(end + 2, offset))) return null;
    return text.slice(start, end + 2);
}

export function findMatchingBrace(text: string, openOffset: number): number {
    let depth = 0;
    let quote: string | null = null;
    let index = openOffset;
    while (index < text.length) {
        const char = text[index]!;
        if (quote) {
            if (char === "\\") index++;
            else if (char === quote) quote = null;
        } else if (char === '"' || char === "'") {
            quote = char;
        } else if (text.startsWith("//", index)) {
            const newline = text.indexOf("\n", index + 2);
            index = newline < 0 ? text.length : newline;
        } else if (text.startsWith("/*", index)) {
            const close = text.indexOf("*/", index + 2);
            index = close < 0 ? text.length : close + 1;
        } else if (char === "{") {
            depth++;
        } else if (char === "}") {
            depth--;
            if (depth === 0) return index;
        }
        index++;
    }
    return -1;
}

// Sources

const HERE = nodePath.dirname(fileURLToPath(import.meta.url));
export const STD_DIR = nodePath.resolve(HERE, "../../../std");
export const DATA_DIR = nodePath.resolve(HERE, "../data");

/** Reads a file as Python's `read_text()` does: UTF-8, with universal newlines. */
function readText(path: string): string {
    return new TextDecoder("utf-8", { fatal: true }).decode(fs.readFileSync(path)).replace(/\r\n?/g, "\n");
}

export function readSourceDir(root: string): SourceFile[] {
    const found: string[] = [];
    const visit = (dir: string): void => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const path = nodePath.join(dir, entry.name);
            if (entry.isDirectory()) visit(path);
            else if (entry.name.endsWith(".fs")) found.push(nodePath.relative(root, path).replaceAll("\\", "/"));
        }
    };
    visit(root);
    found.sort(comparePathParts);
    return found.map((relative) => new SourceFile(relative, readText(nodePath.join(root, relative))));
}

/** Python's ordering of the paths `rglob` finds, part by part (case-insensitively on Windows, as `WindowsPath`). */
function comparePathParts(a: string, b: string): number {
    const fold = (path: string): string[] =>
        path.split("/").map((part) => (process.platform === "win32" ? part.toLowerCase() : part));
    return compareTuples(fold(a), fold(b));
}

export function generate(files: SourceFile[]): [Json[], Json] {
    let symbols: Json[] = [...MANUAL_BUILTINS(), ...MANUAL_REQUIRED_SYMBOLS()];
    for (const file of files) symbols.push(...extractSymbols(file.text, file.module));
    symbols = dedupeSymbols(symbols);
    return [symbols, extractMetadata(files, symbols)];
}

/** Regenerates the indexes from stdDir into outDir. Returns a summary of what was written. */
export function regenerate(stdDir: string = STD_DIR, outDir: string = DATA_DIR): string {
    const files = readSourceDir(stdDir);
    if (!files.length) throw new Error(`No std .fs files were found in ${stdDir}.`);
    const [symbols, metadata] = generate(files);
    fs.writeFileSync(nodePath.join(outDir, "stdlib_symbols.json"), pythonJson(symbols, 2) + "\n", "utf-8");
    fs.writeFileSync(nodePath.join(outDir, "stdlib_metadata.json"), pythonJson(metadata, 2) + "\n", "utf-8");
    const counts = metadata as { enums: unknown[]; features: unknown[] };
    return `${symbols.length} symbols, ${counts.enums.length} enums, and ${counts.features.length} features`;
}

/** Python's `json.dumps(value, indent=indent, ensure_ascii=False)`. */
export function pythonJson(value: unknown, indent: number, current = ""): string {
    if (value === null || value === undefined) return "null";
    if (typeof value === "boolean") return value ? "true" : "false";
    if (typeof value === "number") return String(value);
    if (typeof value === "string") return pythonString(value);
    const next = current + " ".repeat(indent);
    if (Array.isArray(value)) {
        if (!value.length) return "[]";
        return `[\n${next}${value.map((item) => pythonJson(item, indent, next)).join(`,\n${next}`)}\n${current}]`;
    }
    const entries = Object.entries(value as Json);
    if (!entries.length) return "{}";
    const items = entries.map(([key, item]) => `${pythonString(key)}: ${pythonJson(item, indent, next)}`);
    return `{\n${next}${items.join(`,\n${next}`)}\n${current}}`;
}

function pythonString(value: string): string {
    const escapes: Record<string, string> = {
        "\\": "\\\\",
        '"': '\\"',
        "\n": "\\n",
        "\r": "\\r",
        "\t": "\\t",
        "\b": "\\b",
        "\f": "\\f"
    };
    return (
        '"' +
        value.replace(
            /[\\"\u0000-\u001f]/g,
            (char) => escapes[char] ?? "\\u" + char.charCodeAt(0).toString(16).padStart(4, "0")
        ) +
        '"'
    );
}

function main(argv: string[]): void {
    let stdDir = STD_DIR;
    let outDir = DATA_DIR;
    for (let i = 0; i < argv.length; i++) {
        if (argv[i] === "--std") stdDir = argv[++i]!;
        else if (argv[i] === "--out") outDir = argv[++i]!;
        else {
            console.log("Usage: update-stdlib [--std DIR] [--out DIR]");
            process.exit(argv[i] === "--help" || argv[i] === "-h" ? 0 : 2);
        }
    }
    console.log(`Wrote ${regenerate(stdDir, outDir)}.`);
}

if (process.argv[1] && nodePath.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    main(process.argv.slice(2));
}
