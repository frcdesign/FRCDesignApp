// Port of fs/tests/library_test.py: FRCDesignLib's parts as features' tables declare them.

import { describe, expect, it } from "vitest";
import { boreNamed, products } from "../src/cli/library-products.ts";
import { type LibraryPart, product, records } from "../src/cli/library.ts";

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
