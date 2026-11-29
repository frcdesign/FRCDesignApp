import { describe, expect, it } from "vitest";
import { parseDoc, renderMarkdown } from "../../src/lsp/fsdoc.ts";
import { scan } from "../../src/lsp/scanner.ts";
import { callAt, parseSignature, sourceSignature } from "../../src/lsp/signatures.ts";

const DOC = `Extrudes faces. Use [qCreatedBy] to find what it made.
@param id : @autocomplete \`id + "extrude1"\`
@param definition {{
     @field entities {Query} : Faces to extrude.
     @field endDepth {ValueWithUnits} : @requiredif {\`endBound\` is \`BLIND\`.}
             How far to extrude.
             @eg \`1 * inch\`
     @field startBound {BoundingType} : @optional
             The type of start bound.
     @field options {{
          @field draft {boolean} : Whether to draft.
     }}
}}
@returns {Query} : The new bodies.
@throws {GBTErrorStringEnum.BAD_GEOMETRY} : If there's nothing to extrude.
@seealso [opRevolve]
`;

describe("fsdoc", () => {
    it("parse doc", () => {
        const doc = parseDoc(DOC);
        expect(doc.description).toBe("Extrudes faces. Use [qCreatedBy] to find what it made.");
        expect(doc.params).toHaveLength(2);
        const [id, definition] = doc.params as [(typeof doc.params)[0], (typeof doc.params)[0]];
        expect([id.name, id.description]).toEqual(["id", ""]);
        expect(definition.fields).toHaveLength(4);
        const [entities, depth, start, options] = definition.fields as (typeof doc.params)[0][];
        expect([entities!.name, entities!.type, entities!.description]).toEqual(["entities", "Query", "Faces to extrude."]);
        expect(depth!.requiredIf).toBe("`endBound` is `BLIND`.");
        expect(depth!.description).toBe("How far to extrude.");
        expect(depth!.examples).toEqual(["`1 * inch`"]);
        expect(start!.optional).toBe(true);
        expect(start!.description).toBe("The type of start bound.");
        expect(options!.fields.map((field) => field.name)).toEqual(["draft"]);
        expect([doc.returns!.type, doc.returns!.description]).toEqual(["Query", "The new bodies."]);
        expect(doc.throws[0]!.type).toBe("GBTErrorStringEnum.BAD_GEOMETRY");
        expect(doc.seeAlso).toEqual(["[opRevolve]"]);
    });

    it("render like fsdoc", () => {
        const markdown = renderMarkdown(parseDoc(DOC), "extrude(context is Context, id is Id, definition is map)");
        expect(markdown.startsWith("Extrudes faces. Use `qCreatedBy` to find what it made.")).toBe(true);
        expect(markdown).toContain("**See also**\n\n`opRevolve`");
        // The id has only completion text, so it isn't listed; the definition's type comes from the signature
        expect(markdown).not.toContain("| `id` |");
        expect(markdown).toContain("| `definition` | `map` |  |");
        expect(markdown).toContain(
            "| • `endDepth` | `ValueWithUnits` | *Required if `endBound` is `BLIND`.* How far to extrude. **EXAMPLE** `1 * inch` |"
        );
        expect(markdown).toContain("| • `startBound` | `BoundingType` | *Optional* The type of start bound. |");
        expect(markdown).toContain("| &nbsp;&nbsp;&nbsp;&nbsp;• `draft` | `boolean` | Whether to draft. |");
        expect(markdown).toContain("| Return type | Description |\n| --- | --- |\n| `Query` | The new bodies. |");
        expect(markdown).toContain("| `GBTErrorStringEnum.BAD_GEOMETRY` | If there's nothing to extrude. |");
    });

    it("enum values and code", () => {
        const doc = parseDoc("A direction.\n@value UP : Toward `{ y : 1 }`, up.\n@value DOWN : Down.");
        expect(doc.values.map((value) => [value.name, value.description])).toEqual([
            ["UP", "Toward `{ y : 1 }`, up."],
            ["DOWN", "Down."]
        ]);
        expect(renderMarkdown(doc)).toContain("| `UP` | Toward `{ y : 1 }`, up. |");
    });

    it("signatures", () => {
        const signature = parseSignature(
            "opExtrude",
            "export const opExtrude = function(context is Context, id is Id, definition is map)"
        )!;
        expect(signature.label).toBe("opExtrude(context is Context, id is Id, definition is map)");
        const start = signature.label.indexOf("id is Id");
        expect(signature.parameterOffsets()[1]).toEqual([start, start + "id is Id".length]);
        const feature = parseSignature(
            "extrude",
            "export const extrude = defineFeature(function(context is Context, id is Id, definition is map)"
        )!;
        expect(feature.parameters).toEqual(["context is Context", "id is Id", "definition is map"]);
        const returning = parseSignature("f", "export function f(a is map, b) returns Query")!;
        expect(returning.label).toBe("f(a is map, b) returns Query");

        const source =
            "/**\n * Adds.\n * @param a : The first.\n */\nexport function add(a is number,\n    b is number) returns number\n{\n}";
        const added = sourceSignature(source, "add", 4)!;
        expect(added.label).toBe("add(a is number, b is number) returns number");
        expect(added.parameterDoc(0)).toBe("The first.");
        expect(added.parameterDoc(1)).toBeNull();
    });

    it("call at", () => {
        const source = 'f(a, g(b, { "x" : [1, 2], "y" : 3 }), c)';
        const tokens = scan(source).tokens;
        let call = callAt(tokens, source.indexOf('"y"'))!;
        expect([call.callee.value, call.argument]).toEqual(["g", 1]);
        call = callAt(tokens, source.indexOf("c)"))!;
        expect([call.callee.value, call.argument]).toEqual(["f", 2]);
        expect(callAt(tokens, 0)).toBeNull();
    });

    it("type fields", () => {
        const doc = parseDoc(
            "A length of stock.\n\n@type {{\n     @field width {ValueWithUnits} : Its width.\n" +
                "     @field holes {array} : @optional Its holes.\n}}\n@seealso [stockFor]\n"
        );
        expect(doc.description).toBe("A length of stock.");
        expect(doc.fields.map((field) => [field.name, field.type, field.optional])).toEqual([
            ["width", "ValueWithUnits", false],
            ["holes", "array", true]
        ]);
        expect(doc.seeAlso).toEqual(["[stockFor]"]);
        expect(renderMarkdown(doc)).not.toContain("{{");
        expect(renderMarkdown(doc)).not.toContain("}}");
    });
});
