/**
 * Tests for configurations.ts: Part Studio configurations, read from Onshape's JSON, shown as Onshape's panel would
 * (in TypeScript for VS Code's preview, and by `RUNTIME` on `fs audit`'s page), for a part set's preview. They build
 * their own studios, so that changing a part set doesn't change what these see.
 */

import { runInNewContext } from "node:vm";

import { describe, expect, it } from "vitest";

import { auditPage, splitPage } from "../src/cli/audit.ts";
import { type Config, PartSet } from "../src/cli/config.ts";
import {
    type Configuration,
    ConfigurationError,
    configurationPage,
    configurationScript,
    inputsHtml,
    parseConfiguration,
    partSetViews
} from "../src/cli/configurations.ts";
import { ConfiguredStudio, Input, LookupTable, Option } from "../src/cli/configured-studios.ts";
import { MemoryFiles } from "../src/util/files.ts";
import { capitalize, title } from "../src/util/text.ts";

/** What's made: vendor, size, and finish */
const MADE = [
    ["A", "S1", "BLACK"],
    ["A", "S2", "BLACK"],
    ["A", "S2", "ZINC"],
    ["B", "S1", "ZINC"]
];

function studio(): ConfiguredStudio {
    const table = new LookupTable(["vendor", "size", "finish"], MADE);
    const spec = (id: string, values: string[]): Input =>
        table.input(
            new Input({
                id,
                name: capitalize(id),
                parameter: id,
                options: values.map((value) => new Option({ id: value, name: title(value), value })),
                enumName: "E"
            })
        );
    return new ConfiguredStudio({
        name: "part",
        feature: "feature",
        inputs: [
            spec("vendor", ["A", "B"]),
            spec("size", ["S1", "S2"]),
            spec("finish", ["BLACK", "ZINC"]),
            new Input({ id: "washer", name: "Washer", parameter: "washer", kind: "boolean", shownWhen: [{ vendor: "A" }] })
        ]
    });
}

function settings(values: Record<string, string>): Map<string, string> {
    return new Map(Object.entries(values));
}

function shown(configuration: Configuration, values: Record<string, string>): Record<string, string> {
    return Object.fromEntries(configuration.state(settings(values)).map((item) => [item.input.id, item.value]));
}

describe("configurations", () => {
    it("state shows what the configuration offers", () => {
        const configuration = parseConfiguration(studio().configurationBody());
        // Each configuration the studio offers shows its own choices, and nothing more (its checkbox aside)
        for (const combination of studio().combinations()) {
            const state = shown(configuration, combination);
            const withoutWasher = (values: Record<string, string>) =>
                Object.fromEntries(Object.entries(values).filter(([key]) => key !== "washer"));
            expect(withoutWasher(state)).toEqual(withoutWasher(combination));
        }
        // B makes one size and one finish, so neither shows; A's S2 comes in two finishes
        expect(shown(configuration, { vendor: "B" })).toEqual({ vendor: "B" });
        expect(shown(configuration, { vendor: "A", size: "S2" })).toEqual({ vendor: "A", size: "S2", finish: "BLACK", washer: "false" });
        const finish = configuration.state(settings({ size: "S2" })).find((item) => item.input.id === "finish")!;
        expect(finish.options).toEqual([
            ["BLACK", "Black"],
            ["ZINC", "Zinc"]
        ]);
    });

    it("a hidden choice shows the first shown option", () => {
        const configuration = parseConfiguration(studio().configurationBody());
        // Zinc was chosen, then a size made only in black
        expect(shown(configuration, { size: "S1", finish: "ZINC" })).toEqual({ vendor: "A", size: "S1", washer: "false" });
        expect(configuration.values(settings({ vendor: "A", size: "S2", finish: "GOLD" })).get("finish")).toBe("BLACK");
    });

    it("conditions and kinds", () => {
        const body = {
            configurationParameters: [
                { btType: "BTMConfigurationParameterBoolean-2550", parameterId: "on", parameterName: "On", defaultValue: true },
                {
                    btType: "BTMConfigurationParameterEnum-105",
                    parameterId: "pick",
                    parameterName: "Pick",
                    defaultValue: "X",
                    options: [
                        { option: "X", optionName: "Ex" },
                        { option: "Y", optionName: "Why" }
                    ],
                    visibilityCondition: {
                        btType: "BTParameterVisibilityLogical-178",
                        operation: "AND",
                        children: [{ btType: "BTParameterVisibilityOnEqual-180", parameterId: "on", value: true }]
                    }
                }
            ]
        };
        const configuration = parseConfiguration(body);
        expect(configuration.state(new Map()).map((item) => item.input.id)).toEqual(["on", "pick"]);
        expect(configuration.state(settings({ on: "false" })).map((item) => item.input.id)).toEqual(["on"]);
        const unknown = { configurationParameters: [{ btType: "BTMConfigurationParameterUnknown-0", parameterId: "s" }] };
        expect(() => parseConfiguration(unknown)).toThrow(ConfigurationError);
        expect(() => parseConfiguration(unknown)).toThrow(/can't show/);
    });

    it("page sets inputs when clicked", () => {
        const configuration = parseConfiguration(studio().configurationBody());
        const page = configurationPage("Part", configuration, settings({ vendor: "A", size: "S2" }));
        expect(page).toContain("data-set='finish' data-value='ZINC'");
        expect(page).toContain("data-set='washer' data-value='true'");
        expect(page).toContain("<span class='ns-dialog-title'>Part</span>");
    });

    it("the page's script draws what TypeScript does", () => {
        const configuration = parseConfiguration(studio().configurationBody());
        const cases: Record<string, string>[] = [{}, { vendor: "B" }, { vendor: "A", size: "S2" }, { size: "S1", finish: "ZINC" }, { washer: "true" }];
        const context: Record<string, unknown> = { cases };
        runInNewContext(
            `${configurationScript(configuration)}\nglobalThis.results = JSON.stringify(cases.map((s) => renderList(s).html));\n`,
            context
        );
        expect(JSON.parse(context.results as string)).toEqual(cases.map((each) => inputsHtml(configuration.state(settings(each)))));
    });

    it("a variable is a field typed in, drawn by the script as by TypeScript", () => {
        const typed = new ConfiguredStudio({
            name: "belt",
            feature: "belt",
            inputs: [
                studio().inputs[0]!,
                new Input({ id: "teeth", name: "Teeth", parameter: "teeth", kind: "variable", min: 10, max: 500, default: "60" })
            ]
        });
        const configuration = parseConfiguration(typed.configurationBody());
        expect(shown(configuration, {})).toEqual({ vendor: "A", teeth: "60" });
        expect(configurationPage("Belt", configuration, settings({ teeth: "87" }))).toContain("value='87' data-set='teeth'");
        const cases: Record<string, string>[] = [{}, { teeth: "87" }];
        const context: Record<string, unknown> = { cases };
        runInNewContext(
            `${configurationScript(configuration)}\nglobalThis.results = JSON.stringify(cases.map((s) => renderList(s).html));\n`,
            context
        );
        expect(JSON.parse(context.results as string)).toEqual(cases.map((each) => inputsHtml(configuration.state(settings(each)))));
    });

    it("part set views are the studios using a file's features", () => {
        const files = new MemoryFiles({
            "/tmp/parts/parts.fs": "export const feature = defineFeature(function(context, id, definition) {});\n",
            "/tmp/parts/other.fs": "export const elsewhere = defineFeature(function(context, id, definition) {});\n",
            "/tmp/parts/partTables.ts": "// A definition, given loaded below\n"
        });
        const config = { parts: [new PartSet("parts", "Parts", "parts", null, "partTables.ts")], codeDir: "/tmp" } as unknown as Config;
        const loaded: string[] = [];
        const definitions = (path: string) => {
            loaded.push(path);
            return { STUDIOS: { part: studio() } };
        };
        const [view, ...rest] = partSetViews(config, files, "/tmp/parts/parts.fs", definitions);
        expect(rest).toEqual([]);
        expect([view!.label, view!.tab]).toEqual(["Parts: Part", "Part"]);
        expect(loaded).toEqual(["/tmp/parts/partTables.ts"]);
        expect(partSetViews(config, files, "/tmp/parts/other.fs", definitions)).toEqual([]);
    });

    it("audit page shows each studio's panel in the dialog's place", () => {
        const configuration = parseConfiguration(studio().configurationBody());
        const shell = splitPage(configurationPage("Part", configuration, new Map()))[0];
        const script = configurationScript(configuration);
        const panel = { title: "Feature", source: "feature.fs", shell: "", script: "", writeup: null, problems: [], theme: "dark" };
        const page = auditPage({
            ...panel,
            configurations: [
                ["Parts: Part", shell, script, "parts/part"],
                ["FTC Parts: Part", shell, script, "ftcParts/part"]
            ]
        });
        expect(page.split('class="dialog-frame"').length - 1).toBe(2);
        // One at a time, chosen by its label
        expect(page).toContain('aria-pressed="false">FTC Parts: Part</button>');
        expect(page).toContain('data-target="ftcParts/part" hidden>');
        // A panel whose studio's part was built has its picture
        expect(page).not.toContain('<figure class="picture">');
        const part = { target: "parts/part", configuration: { size: "A" }, name: "<Part>", facts: [], pictures: { iso: "data:image/png;base64," } };
        const withParts = auditPage({ ...panel, configurations: [["Parts: Part", shell, script, "parts/part"]], parts: [part], open: { "parts/part": { size: "A" } } });
        expect(withParts).toContain('<figure class="picture">');
        expect(withParts).not.toContain('class="studios"');
        expect(withParts).toContain("OPEN_SETTINGS = {&quot;size&quot;:&quot;A&quot;};");
        expect(withParts).toContain('"name":"\\u003cPart>"');
        expect(withParts).not.toContain("<Part>");
    });
});
