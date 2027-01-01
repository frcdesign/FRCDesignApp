// Port of fs/tests/library_test.py: FRCDesignLib's parts as features' tables declare them.

import { describe, expect, it } from "vitest";
import { boreNamed, products } from "../src/cli/library-products.ts";
import { END, START, libraryGroups, setsWithoutGroup, withGroups } from "../src/cli/library-groups.ts";
import { type LibraryPart, product, records } from "../src/cli/library.ts";
import { type PartSet, loadConfig } from "../src/cli/config.ts";
import { releasedDefinitions, strandedTabs } from "../src/cli/left-tabs.ts";
import { partSetDefinitions } from "../src/cli/parts.ts";
import { pending } from "../src/cli/release-files.ts";
import { nodeFiles } from "../src/util/node-files.ts";

const PARTS: Record<string, LibraryPart> = {
    "NEO Brushless Motor": {
        name: "NEO Brushless Motor",
        documentId: "doc",
        elementId: "tab",
        elementType: "PARTSTUDIO",
        parameters: [
            {
                id: "List_version",
                name: "Version",
                type: "enum",
                default: "V1_1",
                options: [
                    { id: "V1_0", name: "V1.0" },
                    { id: "V1_1", name: "V1.1" }
                ]
            }
        ]
    }
};

describe("library", () => {
    it("a product names its options by id and has no version", () => {
        expect(product(PARTS, "NEO Brushless Motor", { Version: "V1.0" })).toBe(
            '{ "documentId" : "doc", "elementId" : "tab", "configuration" : { "List_version" : "V1_0" }, ' +
                '"name" : "NEO Brushless Motor" }'
        );
        expect(product(PARTS, "NEO Brushless Motor", {}, { label: "NEO" })).toBe(
            '{ "documentId" : "doc", "elementId" : "tab", "configuration" : {}, "name" : "NEO" }'
        );
    });

    it("a product the snapshot can't give fails", () => {
        expect(() => product(PARTS, "Kraken")).toThrow(/has no Kraken/);
        expect(() => product(PARTS, "NEO Brushless Motor", { Version: "V3" })).toThrow(
            /Version has no option V3 \(it offers V1.0, V1.1\)/
        );
    });

    it("records name every enum option by its name", () => {
        const bushing = {
            name: "Flanged Bushing",
            documentId: "doc",
            elementId: "tab",
            elementType: "PARTSTUDIO",
            parameters: [
                {
                    id: "List_vendor",
                    name: "Vendor",
                    type: "enum",
                    default: "Default",
                    options: [
                        { id: "Default", name: "Generic" },
                        { id: "WCP", name: "West Coast Products" }
                    ]
                },
                { id: "Flag", name: "Simplified Model", type: "boolean", default: true, options: [] }
            ],
            records: [
                { values: {}, name: "Generic bushing" },
                { values: { List_vendor: "WCP" }, name: "WCP bushing", partNumber: "WCP-0999" }
            ]
        } as unknown as LibraryPart;
        expect(records(bushing)).toEqual([
            { name: "Generic bushing", partNumber: undefined, options: { Vendor: "Generic" } },
            { name: "WCP bushing", partNumber: "WCP-0999", options: { Vendor: "West Coast Products" } }
        ]);
    });

    it("a part's products are its records with a part number, once each, in full", () => {
        const pulley: LibraryPart = {
            name: "Pulley",
            documentId: "doc",
            elementId: "tab",
            elementType: "PARTSTUDIO",
            vendors: ["WCP", "TTB"],
            parameters: [
                { id: "List_teeth", name: "Teeth", type: "enum", default: "Default", options: [{ id: "Default", name: "12T" }, { id: "_18t", name: "18T" }] },
                { id: "Flag", name: "Simplified Model", type: "boolean", default: "true", options: [] }
            ],
            records: [
                { values: {}, name: "12t Pulley", partNumber: "WCP-0001" },
                // The same product, simplified
                { values: { Flag: "false" }, name: "12t Pulley", partNumber: "WCP-0001" },
                { values: { List_teeth: "_18t" }, name: "18t Pulley", partNumber: "TTB-0002" },
                { values: { List_teeth: "_18t" }, name: "No part number" }
            ]
        } as unknown as LibraryPart;
        // Several vendors sell it, so each product's is its part number's
        expect([...products([pulley])].map(({ vendor, partNumber, configuration }) => [vendor, partNumber, configuration])).toEqual([
            ["WCP", "WCP-0001", { List_teeth: "Default", Flag: "false" }],
            ["TTB", "TTB-0002", { List_teeth: "_18t", Flag: "false" }]
        ]);
        expect([boreNamed('1/2" Rounded Hex'), boreNamed("8mm Keyed"), boreNamed("Unknown")]).toEqual(['1/2" Hex', "8mm CIM/NEO", undefined]);
    });
});

describe("library groups", () => {
    const groups = (named: Record<string, string>) => ({
        groupOrder: Object.keys(named),
        groups: Object.fromEntries(Object.entries(named).map(([documentId, name]) => [documentId, { name, documentId }]))
    });
    const library: Record<string, unknown> = {
        "/library-version/library/frc-design-lib": { version: 3 },
        "/library-data/library/frc-design-lib": groups({ d1: "Gears", d2: "Sprockets & Chain Accessories", d3: "Shaft & Bearings" }),
        "/library-version/library/config-lib": { version: 4 },
        "/library-data/library/config-lib": groups({ d4: "Gears & Gearboxes", d5: "Gears, Custom" })
    };
    const session = (answers: Record<string, unknown>) => ({
        async get(url: string) {
            const path = url.replace("https://app.frcdesign.org/api", "");
            return { status: path in answers ? 200 : 500, text: "", json: () => answers[path] };
        }
    });

    it("names each group's document after it, and keeps the names it has", async () => {
        const found = await libraryGroups(new Map([["d3", "frcdesignlib-shafts"]]), session(library));
        expect(found.map(({ name, documentId }) => [name, documentId])).toEqual([
            ["frcdesignlib-gears", "d1"],
            ["frcdesignlib-sprockets", "d2"],
            ["frcdesignlib-shafts", "d3"],
            ["configlib-gears", "d4"],
            ["configlib-gears-custom", "d5"]
        ]);
        const toml = withGroups(`before\n${START}\nold\n${END}\nafter\n`, found.slice(0, 1));
        expect(toml).toBe(
            `before\n${START}\n[documents.frcdesignlib-gears]   # FRCDesignLib's Gears\nrole = "frontend"\n` +
                `url = "https://cad.onshape.com/documents/d1"\n${END}\nafter\n`
        );
    });

    it("lists nothing when the app fails or answers no groups", async () => {
        await expect(libraryGroups(new Map(), session({}))).rejects.toThrow(/returned 500/);
        const empty = { ...library, "/library-data/library/config-lib": groups({}) };
        await expect(libraryGroups(new Map(), session(empty))).rejects.toThrow(/no groups in ConfigLib/);
    });

    it("no part set leaves tabs behind that no release is asked to clean up", async () => {
        const config = loadConfig(nodeFiles, process.cwd());
        const sets: { partSet: PartSet; definitions: Awaited<ReturnType<typeof partSetDefinitions>> }[] = [];
        for (const partSet of config.parts) sets.push({ partSet, definitions: await partSetDefinitions({ config }, partSet) });
        const asked = new Set(pending(nodeFiles, config).map(({ name }) => name));
        // See docs/featurescripts/parts.md#moving-parts-between-sets
        expect(strandedTabs(sets, releasedDefinitions(config), asked)).toEqual([]);
        expect(strandedTabs([], releasedDefinitions(config), asked)).not.toEqual([]);
        const [moved] = sets.filter(({ partSet }) => partSet.name === "bushings");
        const elsewhere = { ...moved!, partSet: { ...moved!.partSet, frontend: config.backendDocument } as PartSet };
        expect(strandedTabs([elsewhere], [], new Set())).toEqual([expect.stringContaining("bushings leaves tabs behind")]);
        expect(strandedTabs([elsewhere], [], new Set(["bushings"]))).toEqual([]);
        const raised = { ...moved!, partSet: { ...moved!.partSet, edition: 99 } as PartSet };
        expect(strandedTabs([raised], [], new Set())).toEqual([expect.stringContaining("bushings's edition was raised")]);
    });

    it("every part set in fs.toml is released into a library group", () => {
        const config = loadConfig(nodeFiles, process.cwd());
        const toml = nodeFiles.readText(`${config.root}/fs.toml`);
        const listed = toml.slice(toml.indexOf(START), toml.indexOf(END));
        // A new set needs the group its parts belong in: docs/featurescripts/parts.md#choosing-its-group
        expect(config.parts.filter(({ frontend }) => frontend === null).map(({ name }) => name)).toEqual([]);
        for (const { name, frontend } of config.parts) expect(listed, name).toContain(`[documents.${frontend!.name}]`);
        expect(setsWithoutGroup(config, [])).toHaveLength(config.parts.length);
    });
});
