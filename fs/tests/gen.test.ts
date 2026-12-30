/** Tests for generating Feature Studios (lookup tables and sketch profiles) from TypeScript definitions. */

import * as fs from "node:fs";
import * as os from "node:os";
import { zlibSync } from "fflate";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { loadConfig } from "../src/cli/config.ts";
import { GenerateError, Import, generate, render } from "../src/cli/gen.ts";
import { runGen } from "../src/cli/gen-main.ts";
import { fsFields, fsMap, listInput, nested, partManifest } from "../src/cli/part-sets.ts";
import { Arc, Circle, FitSpline, Line, Point, Profile, Sketch, SketchMap, polar } from "../src/cli/sketches.ts";
import { Enum, Node, Table, Value, inch, number, string } from "../src/cli/tables.ts";
import { pyFloatRepr, pyFormatG, pyRound } from "../src/util/pyformat.ts";
import { nodeFiles } from "../src/util/node-files.ts";
import { toPosix } from "../src/util/path.ts";
import { decodePng, encodePng } from "../src/util/png.ts";

const TABLES = new URL("../src/cli/tables.ts", import.meta.url).href;
const GEN = new URL("../src/cli/gen.ts", import.meta.url).href;

let tmp: string;

beforeEach(() => {
    tmp = toPosix(fs.realpathSync(fs.mkdtempSync(`${os.tmpdir()}/fs-gen-`)));
});

afterEach(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
});

function write(path: string, text: string): void {
    fs.mkdirSync(path.slice(0, path.lastIndexOf("/")), { recursive: true });
    fs.writeFileSync(path, text);
}

/** A definition exporting CONTENTS of one enum. */
const ENUM_DEFINITION = `import { Enum } from "${TABLES}";\nexport const CONTENTS = [new Enum("E", ["A"])];\n`;

it("renders", () => {
    const color = new Enum("Color", ["RED", "BLUE"]);
    const size = new Node("size", [new Value("Small", { width: inch(1) }), new Value("Large", { width: inch(2.5) })]);
    const node = new Node(
        "color",
        [
            new Value("Red", { color: color.get("RED") }, size),
            new Value("Blue", { color: color.get("BLUE"), label: string('say "hi"') })
        ],
        { displayName: "Paint", default: "Blue" }
    );
    expect(render([color, new Table("paint", node)], "2615", "paint.ts")).toBe(
        "FeatureScript 2615;\n" +
            'import(path : "onshape/std/common.fs", version : "2615.0");\n' +
            "\n" +
            "/* Generated from paint.ts by `fs gen` -- DO NOT EDIT */\n" +
            "\n" +
            "export enum Color\n" +
            "{\n" +
            "    RED,\n" +
            "    BLUE,\n" +
            "}\n" +
            "\n" +
            "export const paint = {\n" +
            '        "name" : "color",\n' +
            '        "displayName" : "Paint",\n' +
            '        "default" : "Blue",\n' +
            '        "entries" : {\n' +
            '            "Red" : {\n' +
            '                "name" : "size",\n' +
            '                "displayName" : "Size",\n' +
            // Written even when it's the first: without one, Onshape picks the first in key order ("Large")
            '                "default" : "Small",\n' +
            '                "entries" : {\n' +
            '                    "Small" : { "color" : Color.RED, "width" : 1 * inch },\n' +
            '                    "Large" : { "color" : Color.RED, "width" : 2.5 * inch },\n' +
            "                },\n" +
            "            },\n" +
            '            "Blue" : { "color" : Color.BLUE, "label" : "say \\"hi\\"" },\n' +
            "        },\n" +
            "    };\n"
    );
});

it("values closer to the root win", () => {
    const leaf = new Node("b", [new Value("x", { key: "2" }), new Value("z", { key: "3" })]);
    const node = new Node("a", [new Value("y", { key: "1" }, leaf)]);
    expect(render([new Table("t", node)], "1", "t.ts")).toContain('"x" : { "key" : 1 }');
});

it("a last level with one option is folded into the option above", () => {
    const seals = new Node("seal", [new Value("Shielded", { seal: "1" })]);
    const sizes = new Node("size", [new Value("1/2 in", { size: "2" }, seals), new Value("3/8 in", { size: "3" })]);
    const table = new Table("t", new Node("vendor", [new Value("WCP", { vendor: "4" }, sizes)]));
    // Seal goes into 1/2 in; Size has two options, so it stays
    const half = table.node.entries[0]!.next!.entries[0]!;
    expect(half.next).toBeNull();
    expect(half.values).toEqual({ seal: "1", size: "2" });
    // A level left with one option is folded too, but the first level stays
    const single = new Table(
        "t",
        new Node("vendor", [new Value("REV", {}, new Node("size", [new Value("8 mm", { x: "1" })]))])
    );
    expect(single.node.name).toBe("vendor");
    expect(single.node.entries[0]!.next).toBeNull();
});

it("a level with one option below the first is refused", () => {
    const materials = new Node("material", [new Value("7075", { x: "1" }), new Value("6061", { x: "2" })]);
    const sizes = new Node("size", [new Value("1/2 in", {}, materials)]);
    expect(
        () => new Table("t", new Node("vendor", [new Value("Swyft", {}, sizes), new Value("WCP", { x: "3" })]))
    ).toThrow("Swyft > Size = 1/2 in is its level's one option");
    // The first level can have one
    new Table("t", new Node("vendor", [new Value("Swyft", {}, materials)]));
});

it("a definition can import another definition's output before it's written", async () => {
    write(`${tmp}/parts/aTables.ts`, `import { Enum } from "${TABLES}";\nexport const CONTENTS = [new Enum("A", ["X"])];\n`);
    write(`${tmp}/parts/bTables.ts`, `import { Import } from "${GEN}";\nexport const CONTENTS = [new Import("parts/aTables.gen.fs")];\n`);
    const results = await generate(nodeFiles, tmp, "2960");
    const b = results.find((result) => result.output.endsWith("/bTables.gen.fs"))!;
    expect(b.code).toContain('import(path : "parts/aTables.gen.fs", version : "");');
});

it("with next", () => {
    const node = new Node("a", [new Value("x"), new Value("y")]);
    const leaf = new Node("b", [new Value("z")]);
    expect(node.withNext(leaf).entries.map((entry) => entry.next)).toEqual([leaf, leaf]);
    expect(node.withNext({ y: leaf }).entries.map((entry) => entry.next)).toEqual([null, leaf]);
    expect(() => node.withNext({ w: leaf })).toThrow();
});

it("rejects invalid nodes", () => {
    expect(() => new Node("a", [new Value("x")], { default: "y" })).toThrow();
    expect(() => new Node("a", [new Value("x"), new Value("x")])).toThrow();
});

it("generate keeps the existing version", async () => {
    write(`${tmp}/tables.ts`, ENUM_DEFINITION);
    let [result] = await generate(nodeFiles, tmp, "2960");
    expect(result!.output).toBe(`${tmp}/tables.gen.fs`);
    expect(result!.code.startsWith("FeatureScript 2960;")).toBe(true);
    expect(result!.changed).toBe(true);

    fs.writeFileSync(result!.output, result!.code.replaceAll("2960", "2615"));
    [result] = await generate(nodeFiles, tmp, "2960");
    expect(result!.code.startsWith("FeatureScript 2615;")).toBe(true);
    expect(result!.changed).toBe(false);
});

it("a definition configuring studios alone writes its exports alone", async () => {
    // As ftcFastenerTables.ts configures studios from fastenerTables.ts's tables, and writes no Feature Studio
    write(`${tmp}/otherTables.ts`, `export const STUDIOS = {};\nexport const EXPORTS = { "other.gen.json": "{}\\n" };\n`);
    const results = await generate(nodeFiles, tmp, "2960");
    expect(results.map((result) => [result.output, result.code])).toEqual([[`${tmp}/other.gen.json`, "{}\n"]]);
    write(`${tmp}/nothing.ts`, "export const X = 1;\n");
    await expect(generate(nodeFiles, tmp, "2960")).rejects.toThrow(/doesn't define CONTENTS, STUDIOS, or ICON/);
    await expect(generate(nodeFiles, tmp, "2960")).rejects.toBeInstanceOf(GenerateError);
});

it("generate refuses a Generic vendor missing what another makes", async () => {
    const studios = new URL("../src/cli/configured-studios.ts", import.meta.url).href;
    const definition = (generic: string) => `import { ConfiguredStudio, Input, LookupTable, Option } from "${studios}";
const TABLE = new LookupTable(["vendor", "finish"], [["GENERIC", "BLACK"], ${generic} ["ACME", "ZINC"]]);
const input = (id, values) => TABLE.input(
    new Input({ id, name: id, parameter: id, enumName: id, options: values.map((value) => new Option({ id: value, name: value, value })) })
);
export const STUDIOS = {
    bolt: new ConfiguredStudio({
        name: "bolt", feature: "bolt", inputs: [input("vendor", ["GENERIC", "ACME"]), input("finish", ["BLACK", "ZINC"])], made: TABLE
    })
};
`;
    write(`${tmp}/boltTables.ts`, definition(""));
    const refused = generate(nodeFiles, tmp, "2960");
    await expect(refused).rejects.toBeInstanceOf(GenerateError);
    await expect(refused).rejects.toThrow(/^boltTables\.ts: Generic must .*\n  bolt: ACME makes \{'finish': 'ZINC'\}, and Generic doesn't$/);
    write(`${tmp}/boltTables.ts`, definition('["GENERIC", "ZINC"],'));
    expect(await generate(nodeFiles, tmp, "2960")).toEqual([]);
});

it("gen tables command", async () => {
    write(
        `${tmp}/fs.toml`,
        'path = "featurescripts"\nstd = "std"\nbackend = "backend"\n\n[documents.backend]\nrole = "backend"\nurl = "https://cad.onshape.com/documents/d/w/w"\n'
    );
    const codeDir = `${tmp}/featurescripts/belt`;
    write(`${codeDir}/beltTables.ts`, ENUM_DEFINITION);
    const config = loadConfig(nodeFiles, tmp);
    const lines: string[] = [];
    const run = (dryRun = false): Promise<number> =>
        runGen({
            files: nodeFiles,
            config,
            dryRun,
            write: (path, text) => fs.writeFileSync(path, text),
            print: (line) => lines.push(line),
            error: (line) => lines.push(line)
        });

    // No std version to use yet
    expect(await run()).toBe(2);

    write(`${tmp}/std/std.json`, '{"version": "2960.0"}');
    expect(await run(true)).toBe(0);
    expect(fs.existsSync(`${codeDir}/beltTables.gen.fs`)).toBe(false);
    expect(await run()).toBe(0);
    expect(fs.readFileSync(`${codeDir}/beltTables.gen.fs`, "utf8").startsWith("FeatureScript 2960;")).toBe(true);
    lines.length = 0;
    expect(await run()).toBe(0);
    expect(lines.join("\n")).toContain("up to date");
});

// Imports

it("imports by path", async () => {
    write(
        `${tmp}/profiles.ts`,
        `import { Import } from "${GEN}";\nexport const CONTENTS = [new Import("core/sketchData.fs"), new Import("core/a.fs", true)];\n`
    );
    write(`${tmp}/core/sketchData.fs`, "");
    write(`${tmp}/core/a.fs`, "");
    let [result] = await generate(nodeFiles, tmp, "2960");
    expect(result!.code.split("\n").slice(2, 4)).toEqual([
        'import(path : "core/sketchData.fs", version : "");',
        'export import(path : "core/a.fs", version : "");'
    ]);
    fs.writeFileSync(result!.output, result!.code);
    [result] = await generate(nodeFiles, tmp, "2960");
    expect(result!.changed).toBe(false);

    fs.unlinkSync(`${tmp}/core/a.fs`);
    await expect(generate(nodeFiles, tmp, "2960")).rejects.toThrow(/imports core\/a\.fs, which doesn't exist/);
});

it("needs a resolver for imports", () => {
    expect(() => render([new Import("core/a.fs")], "1", "t.ts")).toThrow(GenerateError);
});

// Sketches

function close(a: Point, b: Point): boolean {
    return Math.hypot(a.x - b.x, a.y - b.y) < 1e-12;
}

describe("sketches", () => {
    it("arcs", () => {
        const arc = Arc.around(new Point(0, 0), 1, 350, 10);
        expect(close(arc.start, polar(1, -10)) && close(arc.mid, new Point(1, 0)) && close(arc.end, polar(1, 10))).toBe(true);

        // between keeps the given start and end, going the short way unless major
        const start = polar(2, 90, new Point(1, 1));
        const end = polar(2, 0, new Point(1, 1));
        const minor = Arc.between(new Point(1, 1), start, end);
        expect(close(minor.start, start) && close(minor.end, end)).toBe(true);
        expect(close(minor.mid, polar(2, 45, new Point(1, 1)))).toBe(true);
        const major = Arc.between(new Point(1, 1), start, end, true);
        expect(close(major.start, start) && close(major.mid, polar(2, 225, new Point(1, 1)))).toBe(true);
    });

    it("profile order", () => {
        const entities = [new Line(new Point(0, 0), new Point(1, 0)), new Circle(new Point(0, 0), 1)];
        expect(new Profile(entities, [1, 0]).ordered()).toEqual([...entities].reverse());
        expect(() => new Profile(entities, [0, 0])).toThrow();
    });

    it("renders fit splines", () => {
        const spline = new FitSpline([new Point(0, 0), new Point(1, 0.5), new Point(2, 0)]);
        expect(spline.render()).toBe(
            '{ "operation" : SketchOperation.SPLINE, "points" : ' +
                "[vector(0, 0) * inch, vector(1, 0.5) * inch, vector(2, 0) * inch] }"
        );
        expect(spline.rotated(90).end.equals(new Point(2, 0).rotated(90))).toBe(true);
    });

    it("renders sketches", () => {
        const profile = new Profile([new Line(new Point(0, 0), new Point(0.5, 1 / 3)), new Circle(new Point(1, 0), 2)]);
        expect(new Sketch("HOLE", profile).render()).toBe(
            "export const HOLE = [\n" +
                '            { "operation" : SketchOperation.LINE, "start" : vector(0, 0) * inch, ' +
                '"end" : vector(0.5, 0.333333333333) * inch },\n' +
                '            { "operation" : SketchOperation.CIRCLE, "center" : vector(1, 0) * inch, "radius" : 2 * inch },\n' +
                "        ] as SketchDataArray;\n"
        );
        const rendered = new SketchMap("BY_SIDE", { "ProfileSide.INSIDE": profile }).render();
        expect(rendered.startsWith("export const BY_SIDE = {\n        ProfileSide.INSIDE : [\n")).toBe(true);
        expect(rendered.endsWith("            ] as SketchDataArray,\n    };\n")).toBe(true);
    });
});

it("generate writes exports beside the definition", async () => {
    write(
        `${tmp}/tables.ts`,
        `import { Enum } from "${TABLES}";\nexport const CONTENTS = [new Enum("E", ["A"])];\nexport const EXPORTS = { "tables.gen.json": "{}\\n" };\n`
    );
    const [studio, exported] = await generate(nodeFiles, tmp, "2960");
    expect(studio!.output).toBe(`${tmp}/tables.gen.fs`);
    expect([exported!.output, exported!.code, exported!.changed]).toEqual([`${tmp}/tables.gen.json`, "{}\n", true]);

    fs.writeFileSync(exported!.output, exported!.code);
    expect((await generate(nodeFiles, tmp, "2960"))[1]!.changed).toBe(false);
});

it("options flagged with what they show write a function of a path", () => {
    // True for a path choosing any of them, in any of the file's tables
    const sizes = new Node("size", [new Value("Small"), new Value("Custom", {}, null, "customSize")]);
    const vendors = new Node("vendor", [new Value("Acme", {}, sizes), new Value("Custom", {}, null, "customSize")]);
    const other = new Node("kind", [new Value("Plain"), new Value("Fancy", {}, null, "fancy")]);
    const code = render([new Table("parts", vendors), new Table("kinds", other)], "2615", "parts.ts");
    expect(code).toContain(
        'export function showsCustomSize(path is LookupTablePath) returns boolean\n{\n    return path["vendor"] == "Custom" || path["size"] == "Custom";\n}'
    );
    expect(code).toContain('export function showsFancy(path is LookupTablePath) returns boolean\n{\n    return path["kind"] == "Fancy";\n}');
    const plain = new Node("kind", [new Value("Plain"), new Value("Other")]);
    expect(render([new Table("plain", plain)], "2615", "plain.ts")).not.toContain("export function shows");
});

it("generate rejects exported Feature Studios", async () => {
    write(`${tmp}/tables.ts`, `export const CONTENTS = [];\nexport const EXPORTS = { "other.fs": "" };\n`);
    await expect(generate(nodeFiles, tmp, "2960")).rejects.toThrow(/Feature Studio/);
});

it("formats numbers as Python does", () => {
    expect([1e-5, 1e16, 0.1, 2.5, -0.0001].map(pyFloatRepr)).toEqual(["1e-05", "1e+16", "0.1", "2.5", "-0.0001"]);
    expect([number(2), number(0.3125), number(1e-5)]).toEqual(["2", "0.3125", "1e-05"]);
    expect([pyFormatG(0.09375), pyFormatG(10.9), pyFormatG(1234567), pyFormatG(0.00001)]).toEqual(["0.09375", "10.9", "1.23457e+06", "1e-05"]);
    // Exact ties round to even
    expect([pyRound(25 / 128, 6), pyRound(0.125, 2), pyRound(0.375, 2), pyRound(1 / 3, 12)]).toEqual([0.195312, 0.12, 0.38, 0.333333333333]);
});

it("a table's vendor is its first level", () => {
    const sizes = new Node("size", [new Value("1/2 in", { x: "1" })]);
    new Table("t", new Node("vendor", [new Value("WCP", {}, sizes)]));
    expect(
        () => new Table("t", new Node("size", [new Value("1/2 in", {}, new Node("vendor", [new Value("WCP", { x: "1" })]))]))
    ).toThrow(/vendor goes first/);
});

describe("part sets", () => {
    const Vendor = new Enum("Vendor", ["WCP", "REV"], { WCP: "WCP", REV: "REV" });
    const Size = new Enum("Size", ["A", "B"], { A: "a", B: "b" });

    it("nests a table by its enums", () => {
        const table: [string[], number][] = [
            [["WCP", "A"], 1],
            [["WCP", "B"], 2],
            [["REV", "A"], 3]
        ];
        expect(nested(table, [Vendor, Size], (value) => fsFields({ x: String(value) }))).toBe(
            [
                "{",
                "    Vendor.WCP : {",
                '        Size.A : { "x" : 1 },',
                '        Size.B : { "x" : 2 }',
                "    },",
                "    Vendor.REV : {",
                '        Size.A : { "x" : 3 }',
                "    }",
                "}"
            ].join("\n")
        );
        expect(fsMap([["a", "1"]], 4)).toBe(["{", "        a : 1", "    }"].join("\n"));
        expect(fsFields({})).toBe("{}");
    });

    it("offers an input's ordered values first", () => {
        const input = listInput({ id: "vendor", name: "Vendor", enumeration: Vendor, default: "WCP", order: ["REV"] });
        expect(input.options.map((option) => option.id)).toEqual(["REV", "WCP"]);
        expect(input.parameter).toBe("vendor");
    });

    it("leaves a record's missing properties out of its manifest", () => {
        expect(partManifest({ size: "A" }, { name: "Part", partNumber: undefined })).toEqual({ values: { size: "A" }, name: "Part" });
    });
});

// Images

const ART = new URL("../src/cli/decal-art.ts", import.meta.url).href;

it("writes a decal's image, and leaves it once it's written", async () => {
    write(
        `${tmp}/logoTables.ts`,
        `import { Decal } from "${ART}";\nconst square = "0,0 200,0 200,200 0,200|50,50 150,50 150,150 50,150";\n` +
            `const decal = new Decal([{ color: "#0072CE", shapes: [square] }], { place: ([x, y]) => [-x, y], pixelsPerMm: 10 });\n` +
            `export const CONTENTS = [{ render: () => decal.placement() }];\nexport const EXPORTS = { "logo.png": decal.png };\n`
    );
    const image = (await generate(nodeFiles, tmp, "2960")).find(({ output }) => output.endsWith("logo.png"))!;
    expect(image.changed).toBe(true);
    const { width, height, rgba } = decodePng(image.png!);
    expect([width, height]).toEqual([24, 24]);
    const pixel = (x: number, y: number) => [...rgba.subarray((y * width + x) * 4, (y * width + x + 1) * 4)];
    expect(pixel(4, 4)).toEqual([0, 0x72, 0xce, 255]);
    expect(pixel(12, 12)[3]).toBe(0);
    fs.writeFileSync(image.output, image.png!);
    const again = await generate(nodeFiles, tmp, "2960");
    expect(again.find(({ output }) => output === image.output)!.changed).toBe(false);
    // Turned to how it's seen, its middle is a millimeter to the left
    expect(again[0]!.code).toContain('"center" : vector(-1, 1) * millimeter');
});

it("reads a PNG another program filtered", () => {
    // Each row: a filter, then its bytes: left, above, average, Paeth
    const rows = [[1, 10, 20, 30, 1, 1, 1], [2, 5, 5, 5, 5, 5, 5], [3, 0, 0, 0, 0, 0, 0], [4, 1, 1, 1, 1, 1, 1]];
    const png = Buffer.from(encodePng({ width: 2, height: 4, rgba: new Uint8Array(32) }));
    png[25] = 2;
    const data = zlibSync(Uint8Array.from(rows.flat()));
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const file = Buffer.concat([png.subarray(0, 33), length, Buffer.from("IDAT"), data, Buffer.alloc(4), png.subarray(-12)]);
    const { rgba } = decodePng(file);
    expect([...rgba].filter((_, i) => i % 4 === 0)).toEqual([10, 11, 15, 16, 7, 11, 8, 12]);
});
