/** Tests for the FeatureScript language server, ported from gatrall/featurescript-language-support. */

import * as fs from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { EnumCompletion, FeatureMapCompletion, completionData } from "../../src/lsp/completion.ts";
import { diagnostics } from "../../src/lsp/diagnostics.ts";
import { leadingDocComment } from "../../src/lsp/doc-comments.ts";
import { hoverMarkdown } from "../../src/lsp/hover.ts";
import { documentSymbols, foldingRanges } from "../../src/lsp/navigation.ts";
import { parse } from "../../src/lsp/parser.ts";
import { buildSemanticTokens, encode } from "../../src/lsp/semantic.ts";
import { stdlib } from "../../src/lsp/stdlib.ts";
import { SymbolIndex } from "../../src/lsp/symbol-index.ts";
import { SourceFile, generate } from "../../src/lsp/tools/update-stdlib.ts";
import { FIXTURES, STD } from "./helpers.ts";

const FIXTURE_NAMES = fs
    .readdirSync(FIXTURES)
    .filter((name) => name.endsWith(".fs"))
    .sort();

function fixture(name: string): string {
    return fs.readFileSync(`${FIXTURES}/${name}`, "utf-8").replace(/\r\n?/g, "\n");
}

function nodeTypes(name: string): Set<string> {
    return new Set(parse(fixture(name)).nodes.map((node) => node.type));
}

function expectSubset(subset: Iterable<string>, of: Iterable<string>): void {
    const all = new Set(of);
    expect([...subset].filter((item) => !all.has(item))).toEqual([]);
}

// Parser

describe("parser", () => {
    it("headers, imports and features", () => {
        const parsed = parse(fixture("semantic.fs"));
        expectSubset(
            ["VersionDirective", "ImportDeclaration", "NamespacedImportDeclaration", "FeatureDeclaration"],
            parsed.nodes.map((node) => node.type)
        );
        expect(parsed.importsStdlib).toBe(true);
    });

    it("annotations, maps, blocks and preconditions", () => {
        expectSubset(
            ["AnnotationStatement", "AnnotationMap", "MapLiteral", "Block", "PreconditionBlock"],
            nodeTypes("annotations.fs")
        );
    });

    it("annotation after a block", () => {
        // An if statement is parsed as an expression up to its `;` or `}`, which the next annotation mustn't be part of
        const source =
            "predicate p(definition is map)\n{\n" +
            '    if (definition.a)\n    {\n        annotation { "Name" : "B" }\n        definition.b is boolean;\n    }\n' +
            '    annotation { "Name" : "C", "Icon" : Icon.HOLE_DEPTH }\n    definition.c is boolean;\n}\n';
        const parsed = parse(source);
        const maps = parsed.nodes.filter((node) => node.type === "AnnotationMap").map((node) => source.slice(node.start, node.end));
        expect(maps).toEqual(['{ "Name" : "B" }', '{ "Name" : "C", "Icon" : Icon.HOLE_DEPTH }']);
    });

    it("predicates, types, operators and enums", () => {
        expectSubset(["PredicateDeclaration", "TypeDeclaration"], nodeTypes("predicates.fs"));
        expect(nodeTypes("operators.fs").has("OperatorDeclaration")).toBe(true);
        expectSubset(["EnumDeclaration", "EnumMember"], nodeTypes("semantic.fs"));
    });

    it("lambdas, safe access and type expressions", () => {
        expectSubset(["ArrowFunction", "FunctionExpression"], nodeTypes("operators.fs"));
        expectSubset(
            ["SafeMemberAccess", "SafeIndexAccess", "BoxAccess", "SafeBoxAccess", "TypeConversion", "TypeCheck"],
            nodeTypes("maps-vs-blocks.fs")
        );
    });

    it.each(FIXTURE_NAMES)("handles every prefix of %s", (name) => {
        // The parser must never crash or hang on incomplete code
        const source = fixture(name);
        for (let end = 0; end < source.length; end += 7) {
            const parsed = parse(source.slice(0, end));
            new SymbolIndex(parsed);
            encode(buildSemanticTokens(parsed));
            documentSymbols(parsed);
            foldingRanges(parsed);
        }
    });
});

// Semantic tokens

type Entry = [string, string, string[]];

describe("semantic tokens", () => {
    let semanticTokens: Entry[];
    beforeAll(() => {
        const parsed = parse(fixture("semantic.fs"));
        semanticTokens = buildSemanticTokens(parsed).map((entry) => [entry.token.value, entry.type, entry.modifiers]);
    });

    function find(tokens: Entry[], value: string, type: string | null = null, modifier: string | null = null): Entry {
        const found = tokens.find(
            (token) =>
                token[0] === value && (type === null || token[1] === type) && (modifier === null || token[2].includes(modifier))
        );
        if (!found) throw new Error(`Missing semantic token ${value} ${type ?? ""}`);
        return found;
    }

    it("declarations and parameters", () => {
        expectSubset(["declaration", "readonly"], find(semanticTokens, "slot", "feature")[2]);
        expect(find(semanticTokens, "helper", "function")[2]).toContain("declaration");
        find(semanticTokens, "canBePerson", "predicate", "declaration");
        expect(find(semanticTokens, "Person", "type")[2]).toContain("declaration");
        expect(find(semanticTokens, "MyOption", "enum")[2]).toContain("declaration");
        expect(find(semanticTokens, "definition", "parameter")[2]).toContain("declaration");
    });

    it("keys, properties and namespaces", () => {
        expect(find(semanticTokens, '"Feature Type Name"')[1]).toBe("annotationKey");
        expect(find(semanticTokens, '"entities"')[1]).toBe("mapKey");
        expect(find(semanticTokens, "unquotedKey")[1]).toBe("mapKey");
        find(semanticTokens, "width", "property");
        expect(find(semanticTokens, "foo")[1]).toBe("namespace");
    });

    it("stdlib symbols and enum members", () => {
        const cases: [string, string, string[]][] = [
            ["Context", "type", ["defaultLibrary"]],
            ["defineFeature", "function", ["defaultLibrary"]],
            ["opExtrude", "function", ["defaultLibrary"]],
            ["qCreatedBy", "function", ["defaultLibrary"]],
            ["LENGTH_BOUNDS", "variable", ["readonly", "defaultLibrary"]],
            ["inch", "variable", ["readonly", "defaultLibrary"]],
            ["BoundingType", "enum", ["defaultLibrary"]],
            ["THROUGH_ALL", "enumMember", ["readonly", "defaultLibrary"]],
            ["ONE", "enumMember", ["readonly"]]
        ];
        for (const [value, type, modifiers] of cases) expectSubset(modifiers, find(semanticTokens, value, type)[2]);
        expect(
            semanticTokens.some(([value, type, modifiers]) => value === "ONE" && type === "enumMember" && !modifiers.includes("declaration"))
        ).toBe(true);
    });

    it("encoding is relative", () => {
        const data = encode(buildSemanticTokens(parse("FeatureScript 2909;\nconst a = 1;")));
        expect(data.length % 5).toBe(0);
        // Second line's first token ("const") starts at column 0 of a new line
        const lines = data.filter((_, i) => i % 5 === 0);
        expect(lines.filter((line) => line === 1)).toHaveLength(1);
    });
});

// Symbol index

const SYMBOL_SOURCE = [
    "FeatureScript 2909;",
    'import(path : "onshape/std/geometry.fs", version : "2909.0");',
    "export enum MyOption",
    "{",
    "    ONE,",
    "    TWO",
    "}",
    "export type Person typecheck canBePerson;",
    "export predicate canBePerson(value)",
    "{",
    "    value is map;",
    "}",
    "function helper(context is Context, query is Query) returns Query",
    "{",
    "    const local = query;",
    "    return local;",
    "}",
    "const shared = 1;",
    "function scopeA(x is number)",
    "{",
    "    const shared = x;",
    "    return shared;",
    "}",
    "function scopeB(x is number)",
    "{",
    "    return shared;",
    "}",
    "const keyName = 1;",
    "const ordinaryMap = { keyName : keyName };",
    'annotation { keyName : "Ignored" }',
    'annotation { "Feature Type Name" : "Slot" }',
    "export const slot = defineFeature(function(context is Context, id is Id, definition is map)",
    "precondition",
    "{",
    '    annotation { "Name" : "Width" }',
    "    definition.width is number;",
    "    definition.mode is MyOption;",
    "}",
    "{",
    "    helper(context, definition.width);",
    "    const selected = MyOption.ONE;",
    "    const again = slot;",
    "});"
].join("\n");

function offsetOf(needle: string, after: number | string = 0): number {
    const offset = SYMBOL_SOURCE.indexOf(needle);
    expect(offset, needle).toBeGreaterThanOrEqual(0);
    return offset + (typeof after === "string" ? after.length : after);
}

describe("symbol index", () => {
    let index: SymbolIndex;
    beforeAll(() => {
        index = new SymbolIndex(parse(SYMBOL_SOURCE));
    });

    const definitionAt = (needle: string, after: number | string = 0) => index.definitionAt(offsetOf(needle, after));

    it("functions, features and typecheck predicates", () => {
        expect(definitionAt("helper(context, definition.width)")!.token.offset).toBe(offsetOf("helper(context is Context"));
        expect(definitionAt("slot;")!.token.offset).toBe(offsetOf("slot = defineFeature"));
        expect(definitionAt("typecheck canBePerson", "typecheck ")!.token.offset).toBe(
            offsetOf("predicate canBePerson", "predicate ")
        );
    });

    it("enum members", () => {
        const one = definitionAt("MyOption.ONE", "MyOption.")!;
        expect(one.kind).toBe("enumMember");
        expect(one.parent).toBe("MyOption");
        expect(one.token.offset).toBe(offsetOf("ONE,"));
    });

    it("prefers inner scopes", () => {
        expect(definitionAt("const local = query", "const local = ")!.token.offset).toBe(offsetOf("query is Query"));
        expect(definitionAt("return local", "return ")!.token.offset).toBe(offsetOf("local = query"));
        expect(definitionAt("return shared;", "return ")!.token.offset).toBe(offsetOf("shared = x"));
        const prefix = "scopeB(x is number)\n{\n    return ";
        expect(definitionAt(prefix + "shared", prefix)!.token.offset).toBe(offsetOf("shared = 1"));
    });

    it("definition properties", () => {
        const width = definitionAt("helper(context, definition.width)", "helper(context, definition.")!;
        expect(width.kind).toBe("definitionProperty");
        expect(width.token.offset).toBe(offsetOf("definition.width is number", "definition."));
        const references = index.referencesAt(offsetOf("definition.width is number", "definition."), true);
        expect(references.filter((r) => r.token.value === "width")).toHaveLength(2);
    });

    it("ignores map and annotation keys", () => {
        expect(definitionAt("ordinaryMap = { keyName", "ordinaryMap = { ")).toBeNull();
        expect(definitionAt("keyName : keyName", "keyName : ")!.token.offset).toBe(offsetOf("keyName = 1"));
        expect(definitionAt("annotation { keyName", "annotation { ")).toBeNull();
    });

    it("include declaration", () => {
        const declaration = offsetOf("helper(context is Context");
        const withDeclaration = index.referencesAt(declaration, true);
        const without = index.referencesAt(declaration, false);
        expect(withDeclaration.some((r) => r.token.offset === declaration)).toBe(true);
        expect(withDeclaration.some((r) => r.token.offset === offsetOf("helper(context, definition.width)"))).toBe(true);
        expect(without.some((r) => r.token.offset === declaration)).toBe(false);
    });
});

// Hover

describe("hover", () => {
    it("local and stdlib", () => {
        const parsed = parse(SYMBOL_SOURCE);
        const index = new SymbolIndex(parsed);
        let [markdown, token] = hoverMarkdown(parsed, index, offsetOf("helper(context, definition.width)"))!;
        expect(token.value).toBe("helper");
        expect(markdown).toContain("FeatureScript function");
        expect(markdown).toContain("helper(context is Context, query is Query) returns Query");

        [markdown] = hoverMarkdown(parsed, index, offsetOf("MyOption\n{"))!;
        expect(markdown).toContain("MyOption variants (2)");

        [markdown] = hoverMarkdown(parsed, index, offsetOf("defineFeature"))!;
        expect(markdown).toContain("stdlib function");
    });

    it("parameter shows its own doc", () => {
        const source = `FeatureScript 2909;
import(path : "onshape/std/common.fs", version : "2909.0");

/**
 * Does something with the context.
 * @param context : The context it's done in.
 * @param query : What it's done to.
 */
function helper(context is Context,
    query is Query) returns Query
{
    return qUnion([query, qNothing(context)]);
}
`;
        const parsed = parse(source);
        const index = new SymbolIndex(parsed);
        let [markdown, token] = hoverMarkdown(parsed, index, source.indexOf("qNothing(context") + "qNothing(".length)!;
        expect(token.value).toBe("context");
        expect(markdown).toContain("FeatureScript parameter");
        expect(markdown).toContain("context is Context");
        expect(markdown).toContain("The context it's done in.");
        // Not the function's own doc, or its other parameters'
        expect(markdown).not.toContain("Does something");
        expect(markdown).not.toContain("What it's done to.");

        // One on a later line of the signature finds the same doc comment
        [markdown, token] = hoverMarkdown(parsed, index, source.indexOf("[query") + 1)!;
        expect(markdown).toContain("query is Query");
        expect(markdown).toContain("What it's done to.");
    });
});

// Doc comments

describe("doc comments", () => {
    it("line comments", () => {
        const lines = ["FeatureScript 2909;", "/// First line.", "// Second line.", "function helper(context is Context)", "{", "}"];
        expect(leadingDocComment(lines, 3)).toBe("First line.\nSecond line.");
    });

    it("block comments", () => {
        const lines = [
            "FeatureScript 2909;",
            "/**",
            " * Builds a slot.",
            " * Uses a path query.",
            " */",
            "export const slot = defineFeature(function(context is Context, id is Id, definition is map)",
            "{",
            "});"
        ];
        expect(leadingDocComment(lines, 5)).toBe("Builds a slot.\nUses a path query.");
    });

    it("skips annotations", () => {
        const lines = [
            "FeatureScript 2909;",
            "/// Width parameter docs.",
            "annotation",
            "{",
            '    "Name" : "Width"',
            "}",
            "definition.width is number;"
        ];
        expect(leadingDocComment(lines, 6)).toBe("Width parameter docs.");
    });
});

// Completion

const HEADER = ["FeatureScript 2909;", 'import(path : "onshape/std/geometry.fs", version : "2909.0");'].join("\n");

function completionAt(source: string, marker = "<>") {
    const offset = source.indexOf(marker);
    const clean = source.slice(0, offset) + source.slice(offset + marker.length);
    return completionData(parse(clean), offset);
}

describe("completion", () => {
    it("enum members", () => {
        const source = HEADER + "\nexport enum MyOption\n{\n    ONE,\n    TWO\n}";
        const stdlibData = completionAt(source + "\nconst a = BoundingType.<>;");
        expect(stdlibData).toBeInstanceOf(EnumCompletion);
        expect((stdlibData as EnumCompletion).members.some((m) => m.name === "THROUGH_ALL")).toBe(true);

        const localData = completionAt(source + "\nconst b = MyOption.<>;");
        expect(localData).toBeInstanceOf(EnumCompletion);
        expect((localData as EnumCompletion).members.map((m) => m.name)).toEqual(["ONE", "TWO"]);
    });

    it("stdlib feature fields", () => {
        const prefix = HEADER + "\nfunction run(context is Context, id is Id)\n{";
        const fields = (call: string): Set<string> => {
            const data = completionAt(`${prefix}\n    ${call}\n}`);
            expect(data).toBeInstanceOf(FeatureMapCompletion);
            return new Set((data as FeatureMapCompletion).fields.map((field) => field.name));
        };
        expectSubset(["entities", "endBound"], fields('extrude(context, id + "extrude", { <> });'));
        expect(fields('frame(context, id + "frame", { <> });').has("profileSketch")).toBe(true);
        expectSubset(["keepTools", "operationType"], fields('enclose(context, id + "enclose", { <> });'));

        const quoted = completionAt(`${prefix}\n    extrude(context, id + "extrude", { "<> });\n}`);
        expect(quoted).toBeInstanceOf(FeatureMapCompletion);
        expect(quoted!.replacementEnd).toBe(quoted!.replacementStart + 1);
    });

    it("local feature fields", () => {
        const source = [
            "FeatureScript 2909;",
            "export const slot = defineFeature(function(context is Context, id is Id, definition is map)",
            "precondition",
            "{",
            "    definition.width is number;",
            "    isLength(definition.depth, LENGTH_BOUNDS);",
            "}",
            "{",
            "});",
            "function run(context is Context, id is Id)",
            "{",
            '    slot(context, id + "slot", { "width" : 1, <> });',
            "}"
        ].join("\n");
        const data = completionAt(source);
        expect(data).toBeInstanceOf(FeatureMapCompletion);
        const names = new Set((data as FeatureMapCompletion).fields.map((field) => field.name));
        expect(names.has("width")).toBe(false);
        expect(names.has("depth")).toBe(true);
    });

    it("not in comments or strings", () => {
        const source = HEADER + '\n// BoundingType.<>\nconst text = "BoundingType.<>";';
        expect(completionAt(source)).toBeNull();
        expect(completionAt(source.replace("// BoundingType.<>", "// BoundingType.BLIND"))).toBeNull();
    });
});

// Diagnostics

function messages(source: string): string[] {
    return diagnostics(parse(source)).map((d) => d.message);
}

describe("diagnostics", () => {
    it("clean fixtures", () => {
        for (const name of FIXTURE_NAMES) {
            const found = messages(fixture(name));
            if (name === "operators.fs") {
                // Deliberately uses the invalid ++ and -- operators
                expect(found).toHaveLength(2);
                expect(found.every((m) => m.includes("operator"))).toBe(true);
            } else {
                expect(found, name).toEqual([]);
            }
        }
    });

    it("reserved type names", () => {
        const found = messages("function f(context is Context)\n{\n    const box = 1;\n    var map = {};\n}");
        expect(found.filter((m) => m.includes("reserves"))).toHaveLength(2);
        expect(messages("function f(value is box, other is map)\n{\n    return value[];\n}")).toEqual([]);
        expect(messages("const lookup = (name is string, data is map) => data[name];")).toEqual([]);
    });

    it("brackets and operators", () => {
        expect(messages("function f() {\n  g(1;\n}").some((m) => m.includes("never closed"))).toBe(true);
        expect(messages("const a = 1);").some((m) => m.includes("Unmatched"))).toBe(true);
        expect(messages("i++;").some((m) => m.includes("no ++ operator"))).toBe(true);
        expect(messages('const a = "abc').some((m) => m.includes("Unterminated string"))).toBe(true);
        expect(messages("/* abc").some((m) => m.includes("Unterminated comment"))).toBe(true);
    });
});

// Navigation

describe("navigation", () => {
    it("document symbols", () => {
        const symbols = new Map(documentSymbols(parse(SYMBOL_SOURCE)).map((s) => [s.name, s]));
        expectSubset(["MyOption", "Person", "canBePerson", "helper", "slot"], symbols.keys());
        expect(symbols.get("MyOption")!.children!.map((c) => c.name)).toEqual(["ONE", "TWO"]);
    });

    it("folding ranges", () => {
        const ranges = foldingRanges(parse(SYMBOL_SOURCE));
        expect(ranges.some((r) => r.startLine === 2 && r.endLine === 6)).toBe(true);
    });
});

// Stdlib index generation

const STDLIB_SOURCE = [
    "FeatureScript 2909;",
    "export enum MyEnum",
    "{",
    "    ONE,",
    "    TWO",
    "}",
    "export predicate extraFields(booleanDefinition is map)",
    "{",
    '    annotation { "Name" : "Merge scope" }',
    "    booleanDefinition.mergeScope is Query;",
    "}",
    "/**",
    " * Build a test feature.",
    " *",
    " * @param definition {{",
    " *      @field width {ValueWithUnits} : @optional Width field docs.",
    " * }}",
    " */",
    "export const testFeature = defineFeature(function(context is Context, id is Id, definition is map)",
    "precondition",
    "{",
    '    annotation { "Name" : "Entities", "Description" : "Input faces" }',
    "    definition.entities is Query;",
    '    annotation { "Name" : "Depth" }',
    "    isLength(definition.depth, LENGTH_BOUNDS);",
    "    extraFields(definition);",
    "}",
    "{",
    "});"
].join("\n");

type Json = Record<string, unknown>;

describe("stdlib", () => {
    it("metadata extraction", () => {
        const [symbols, metadata] = generate([new SourceFile("fixture.fs", STDLIB_SOURCE)]);
        expect(symbols.find((s) => s.name === "testFeature")).toMatchObject({ name: "testFeature", kind: "function" });

        const myEnum = (metadata.enums as Json[]).find((e) => e.name === "MyEnum")!;
        expect((myEnum.members as Json[]).map((m) => m.name)).toEqual(["ONE", "TWO"]);

        const feature = (metadata.features as Json[]).find((f) => f.name === "testFeature")!;
        expect(feature.description).toBe("Build a test feature.");
        const fields = Object.fromEntries((feature.fields as Json[]).map((field) => [field.name, field]));
        expect(fields.width!.source).toBe("docblock");
        expect(fields.width!.type).toBe("ValueWithUnits");
        expect(fields.width!.required).toBe(false);
        expect(fields.entities!.source).toBe("precondition");
        expect(fields.entities!.label).toBe("Entities");
        expect(fields.entities!.description).toBe("Input faces");
        expect(fields.depth!.type).toBe("ValueWithUnits");
        expect(fields.mergeScope!.source).toBe("predicate");
        expect(fields.mergeScope!.predicate).toBe("extraFields");
    });

    it("bundled stdlib data loads", () => {
        const index = stdlib();
        expect(index.features.has("extrude")).toBe(true);
        expect(index.enumNames.has("BoundingType")).toBe(true);
    });

    it("std library parses cleanly", () => {
        // The Onshape std (std/) is a large real-world corpus: it should produce no diagnostics
        const files = fs
            .readdirSync(STD)
            .filter((name) => name.endsWith(".fs"))
            .sort();
        expect(files.length).toBeGreaterThan(200);
        for (const name of files) {
            const parsed = parse(fs.readFileSync(`${STD}/${name}`, "utf-8").replace(/\r\n?/g, "\n"));
            expect(diagnostics(parsed).map((d) => d.message), name).toEqual([]);
        }
    });

    it("stray closing braces terminate", () => {
        const parsed = parse("enum A { B }\n    C,\n}\n}\nconst d = 1;\n");
        expect(parsed.nodes.some((node) => node.type === "TopLevelConst" && node.name === "d")).toBe(true);
    });
});
