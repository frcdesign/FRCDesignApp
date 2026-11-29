import * as fs from "node:fs";
import { describe, expect, it } from "vitest";
import { checkedLines, edits, formatSource, isGenerated, joinLines, sameTokens } from "../../src/lsp/formatter.ts";
import { STD, dedent } from "./helpers.ts";

function check(source: string, expected: string): void {
    source = dedent(source).replace(/^\n+/, "");
    expected = dedent(expected).replace(/^\n+/, "");
    expect(formatSource(source)).toBe(expected);
    expect(formatSource(expected)).toBe(expected);
}

function unchanged(source: string): void {
    check(source, source);
}

describe("formatter", () => {
    it("blocks are indented", () => {
        check(
            `
            function f(x)
            {
            if (x)
              {
                    return 1;
               }
              else
            {
            for (var i = 0; i < 3; i += 1)
            {
            x += i;
            }
            }
            }
            `,
            `
            function f(x)
            {
                if (x)
                {
                    return 1;
                }
                else
                {
                    for (var i = 0; i < 3; i += 1)
                    {
                        x += i;
                    }
                }
            }
            `
        );
    });

    it("block after a multi-line header lines up with its first line", () => {
        unchanged(`
            export function f(context is Context, id is Id,
                definition is map) returns map
            {
                return definition;
            }
            `);
    });

    it("feature preconditions and bodies", () => {
        check(
            `
            export const f = defineFeature(function(context is Context, id is Id, definition is map)
                precondition
                  {
                        definition.a is boolean;
                  }
                  {
                        return;
                  });
            `,
            `
            export const f = defineFeature(function(context is Context, id is Id, definition is map)
                precondition
                {
                    definition.a is boolean;
                }
                {
                    return;
                });
            `
        );
    });

    it("continuations keep their indentation", () => {
        // Std indents calls with a map argument both of these ways
        unchanged(`
            function f()
            {
                opExtrude(context, id, {
                            "entities" : faces,
                            "direction" : direction
                        });
                opExtrude(context, id, {
                        "entities" : faces
                    });
                const long = first +
                    second;
            }
            `);
    });

    it("continuations move with their statement", () => {
        check(
            `
            function f()
            {
              opExtrude(context, id, {
                          "entities" : faces
                      });
            }
            `,
            `
            function f()
            {
                opExtrude(context, id, {
                            "entities" : faces
                        });
            }
            `
        );
    });

    it("function literal bodies are indented from their line", () => {
        check(
            `
            function f()
            {
                const g = mapArray(values, function(value)
                    {
                    return value * 2;
                    });
                const h = function(x)
                    {
                            return x;
                    };
            }
            `,
            `
            function f()
            {
                const g = mapArray(values, function(value)
                    {
                        return value * 2;
                    });
                const h = function(x)
                    {
                        return x;
                    };
            }
            `
        );
    });

    it("maps aren't blocks", () => {
        unchanged(`
            const a = { "x" : 1, "y" : { "z" : 2 } };
            function f(x)
            {
                return switch (x) {
                        "a" : 1,
                        "b" : 2
                    };
            }
            `);
    });

    it("nested bare blocks", () => {
        check(
            `
            function f()
            {
                {
                {
                g();
                }
                }
            }
            `,
            `
            function f()
            {
                {
                    {
                        g();
                    }
                }
            }
            `
        );
    });

    it("annotations", () => {
        check(
            `
            annotation { "Feature Type Name" : "Thing",
                    "Icon" : ICON }
            export const thing = defineFeature(function(context is Context, id is Id, definition is map)
                precondition
                {
                annotation { "Name" : "Width" }
                isLength(definition.width, LENGTH_BOUNDS);
                }
                {
                });
            `,
            `
            annotation { "Feature Type Name" : "Thing",
                    "Icon" : ICON }
            export const thing = defineFeature(function(context is Context, id is Id, definition is map)
                precondition
                {
                    annotation { "Name" : "Width" }
                    isLength(definition.width, LENGTH_BOUNDS);
                }
                {
                });
            `
        );
    });

    it("comments are indented with the code", () => {
        check(
            `
            function f()
            {
            // A comment
              /**
               * A doc comment
               */
            g(); // Trailing,   with its gap kept
            }
            `,
            `
            function f()
            {
                // A comment
                /**
                 * A doc comment
                 */
                g(); // Trailing,   with its gap kept
            }
            `
        );
    });

    it("spacing", () => {
        check(
            `
            function f(a,b , c)
            {
                if(a==b&&c){
                    g( a , [ 1,2 ] );
                }
                const m = {"a":1, "b"  :  2};
                const e = {};
                return h (a)?b:c;
            }
            `,
            `
            function f(a, b, c)
            {
                if (a == b && c) {
                    g(a, [1, 2]);
                }
                const m = { "a" : 1, "b"  : 2 };
                const e = {};
                return h(a) ? b : c;
            }
            `
        );
    });

    it("arithmetic and unary operators are left as written", () => {
        unchanged(`
            const a = -b + c*d - (e/2);
            const f = x -> y;
            `);
    });

    it("aligned columns are kept", () => {
        unchanged(`
            const BOUNDS = {
                        (meter)      : [0, 0.005, 500],
                        (centimeter) : 0.5,
                        (inch)       : 0.25
                    } as LengthBoundSpec;
            `);
    });

    it("strings are untouched", () => {
        unchanged(`
            const a = "  spaces ,inside  ";
            const b = "a string
                  over lines   ";
            `);
    });

    it("whitespace", () => {
        expect(formatSource("a;   \n\n\n\n\nb;\t\n\n")).toBe("a;\n\n\nb;\n");
        expect(formatSource("a;")).toBe("a;\n");
        expect(formatSource("a;\r\nb;\r\n")).toBe("a;\nb;\n");
        expect(formatSource("function f()\n{\n\tg();\n}\n")).toBe("function f()\n{\n    g();\n}\n");
    });

    it("only whitespace changes", () => {
        // Unbalanced braces (while typing) give odd indentation, but nothing else changes
        const source = "function f()\n{\n    if (a)\n    {\n        g(\n}\n";
        expect(sameTokens(source, formatSource(source))).toBe(true);
    });

    it.each([
        "",
        "a;",
        "a;\n",
        "a;\n\n\n\n",
        "\n\n\n\na;",
        "a;\r\nb;\r\n",
        "function f()\n{\ng();\n}",
        "function f()\n{\n  g();\n\n\n\n  h();  \n}\n\n\n"
    ])("edits give the formatted source (%j)", (source) => {
        let result = source;
        for (const [start, end, text] of edits(source).reverse()) {
            result = result.slice(0, start) + text + result.slice(end);
        }
        expect(result).toBe(formatSource(source));
    });

    it("edits only change changed lines", () => {
        const source = "function f()\n{\n    g();\n  h();\n    i();\n}\n";
        expect(edits(source)).toEqual([[24, 31, "    h();\n"]]);
    });

    it.skipIf(!fs.existsSync(STD))("std is nearly formatted", () => {
        // Formatting std's hand-written files changes few lines (mostly fixing its own inconsistent indentation),
        // only whitespace, and formats them the same again
        let lines = 0;
        let changed = 0;
        const count = (text: string): number => text.split("\n").length - 1;
        for (const name of fs.readdirSync(STD).filter((name) => name.endsWith(".fs")).sort()) {
            if (isGenerated(name)) continue;
            const source = fs.readFileSync(`${STD}/${name}`, "utf-8").replace(/\r\n?/g, "\n");
            const checked = checkedLines(source);
            expect(checked, name).not.toBeNull();
            const formatted = joinLines(checked!);
            expect(formatSource(formatted), name).toBe(formatted);
            lines += count(source);
            for (const [start, end] of edits(source)) changed += count(source.slice(start, end));
        }
        expect(lines).toBeGreaterThan(10000);
        expect(changed / lines).toBeLessThan(0.025);
    });
});
