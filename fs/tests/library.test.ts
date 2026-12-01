// Port of fs/tests/library_test.py: FRCDesignLib's parts as features' tables declare them.

import { describe, expect, it } from "vitest";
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
});
