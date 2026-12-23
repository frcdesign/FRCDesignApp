// What printedBeltTables.ts lays out for each part set, FRC's and FTC's, and the manifests it writes for FRCDesign.

import * as fs from "node:fs";
import { describe, expect, it } from "vitest";
import { backThicknessMm, FRC, FTC } from "../../../featurescripts/printedBelts/printedBeltTables.ts";
import { type ConfiguredStudio, inputShows, shows } from "../../src/cli/configured-studios.ts";

const FOLDER = new URL("../../../featurescripts/printedBelts/", import.meta.url);
const MANIFESTS = {
    FRC: JSON.parse(fs.readFileSync(new URL("printedBelts.gen.json", FOLDER), "utf8")),
    FTC: JSON.parse(fs.readFileSync(new URL("ftcPrintedBelts.gen.json", FOLDER), "utf8"))
};
const STUDIOS = { FRC: FRC.studios.printedBelt!, FTC: FTC.studios.printedBelt! };

interface ManifestRecord {
    values: Record<string, string>;
    name: string;
    vendor: string;
    material: string;
}

function shown(studio: ConfiguredStudio, inputId: string, selection: Record<string, string>): string[] {
    const input = studio.inputs.find((each) => each.id === inputId)!;
    if (input.fixed || !inputShows(input, selection)) return [];
    return input.options.filter((option) => shows(option, selection)).map((option) => option.id);
}

function sortedJson(value: Record<string, string>): string {
    return JSON.stringify(Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))));
}

function records(catalog: "FRC" | "FTC"): ManifestRecord[] {
    return MANIFESTS[catalog].studios.printedBelt.records;
}

// A record names its belt for any teeth and color
function recordValues(values: Record<string, string>): Record<string, string> {
    return Object.fromEntries(Object.entries(values).filter(([id]) => id !== "color" && id !== "teeth"));
}

describe("printed belts manifest", () => {
    it("asks belt type, width, teeth, back thickness and color, with the catalog fixed", () => {
        expect(STUDIOS.FRC.configuredInputs().map((input) => input.id)).toEqual(["beltType", "width", "teeth", "backThickness", "color"]);
        // FTC prints each type in one width
        expect(STUDIOS.FTC.configuredInputs().map((input) => input.id)).toEqual(["beltType", "teeth", "backThickness", "color"]);
        for (const [catalog, studio] of Object.entries(STUDIOS)) {
            const input = studio.inputs.find((each) => each.id === "catalog")!;
            expect(input.fixed).toBe(true);
            expect(input.options[0]!.id).toBe(catalog);
            expect(studio.problems()).toEqual([]);
            expect(studio.tab).toBe("Printed Belt (Custom)");
        }
    });

    it("types teeth in, from 10 to 500, and color as text", () => {
        const color = STUDIOS.FRC.inputs.find((input) => input.id === "color")!;
        expect([color.kind, color.default]).toEqual(["text", "4DD188"]);
        const teeth = STUDIOS.FRC.inputs.find((input) => input.id === "teeth")!;
        expect([teeth.kind, teeth.min, teeth.max, teeth.default]).toEqual(["variable", 10, 500, "60"]);
        expect(teeth.takes("87")).toBe(true);
        expect(teeth.takes("9")).toBe(false);
        expect(teeth.takes("60.5")).toBe(false);
    });

    it("defaults to a 60T printed green 5mm HTD belt, 9 mm wide", () => {
        expect(STUDIOS.FRC.defaults()).toEqual({
            beltType: "_5_MM_HTD",
            width: "MM_9",
            teeth: "60",
            backThickness: "STANDARD",
            color: "4DD188"
        });
        expect(STUDIOS.FTC.defaults()).toEqual({ beltType: "_5_MM_HTD", teeth: "60", backThickness: "STANDARD", color: "4DD188" });
    });

    it("shows width only where there's a choice, and thin, standard and thick backs", () => {
        expect(shown(STUDIOS.FRC, "width", { beltType: "_5_MM_HTD" })).toEqual(["MM_9", "MM_15"]);
        expect(shown(STUDIOS.FRC, "width", { beltType: "RT25" })).toEqual([]);
        expect(shown(STUDIOS.FRC, "backThickness", { beltType: "RT25" })).toEqual(["THIN", "STANDARD", "THICK"]);
        expect(shown(STUDIOS.FTC, "backThickness", { beltType: "_2_MM_GT2" })).toEqual(["THIN", "STANDARD", "THICK"]);
    });

    it("names each back's thickness, which its belt type decides", () => {
        expect(backThicknessMm("_5_MM_HTD", "THIN")).toBe(2.4);
        expect(backThicknessMm("_5_MM_HTD", "THICK")).toBe(3.2);
        expect(backThicknessMm("_2_MM_GT2", "STANDARD")).toBe(1.6);
        const names = records("FRC").map((record) => record.name);
        expect(names).toContain("5mm HTD Printed Belt, 15 mm wide, 3.2 mm back (Custom)");
        expect(names).toContain("RT25 Printed Belt, 12.7 mm wide, 2 mm back (Custom)");
    });

    it("lists a Custom record per belt type, width and back, for any teeth and color", () => {
        for (const catalog of ["FRC", "FTC"] as const) {
            const combinations = STUDIOS[catalog].combinations().map(sortedJson);
            expect(
                records(catalog)
                    .map((record) => sortedJson(record.values))
                    .sort()
            ).toEqual(combinations.sort());
            expect(new Set(records(catalog).map((record) => record.name)).size).toBe(records(catalog).length);
            expect(records(catalog).every((record) => record.vendor === "Custom" && record.name.endsWith(" (Custom)"))).toBe(true);
        }
        const defaults = recordValues(STUDIOS.FRC.defaults());
        expect(records("FRC").find((record) => sortedJson(record.values) === sortedJson(defaults))).toEqual({
            values: defaults,
            name: "5mm HTD Printed Belt, 9 mm wide, 2.8 mm back (Custom)",
            vendor: "Custom",
            material: "TPU 95A"
        });
    });
});
