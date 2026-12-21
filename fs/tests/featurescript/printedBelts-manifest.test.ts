// What printedBeltTables.ts lays out for each part set, FRC's and FTC's, and the manifests it writes for FRCDesign.

import * as fs from "node:fs";
import { describe, expect, it } from "vitest";
import { FRC, FTC, teethRange } from "../../../featurescripts/printedBelts/printedBeltTables.ts";
import { type ConfiguredStudio, inputShows, shows } from "../../src/cli/configured-studios.ts";

const FOLDER = new URL("../../../featurescripts/printedBelts/", import.meta.url);
const MANIFESTS = {
    FRC: JSON.parse(fs.readFileSync(new URL("printedBelts.gen.json", FOLDER), "utf8")),
    FTC: JSON.parse(fs.readFileSync(new URL("ftcPrintedBelts.gen.json", FOLDER), "utf8"))
};
const STUDIOS = { FRC: FRC.studios.printedBelt!, FTC: FTC.studios.printedBelt! };

function shown(studio: ConfiguredStudio, inputId: string, selection: Record<string, string>): string[] {
    const input = studio.inputs.find((each) => each.id === inputId)!;
    if (input.fixed || !inputShows(input, selection)) return [];
    return input.options.filter((option) => shows(option, selection)).map((option) => option.id);
}

function sortedJson(value: Record<string, string>): string {
    return JSON.stringify(Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))));
}

describe("printed belts manifest", () => {
    it("asks belt type, width, teeth and back thickness, with the catalog fixed", () => {
        expect(STUDIOS.FRC.configuredInputs().map((input) => input.id)).toEqual(["beltType", "width", "teeth", "backThickness"]);
        // FTC prints each type in one width
        expect(STUDIOS.FTC.configuredInputs().map((input) => input.id)).toEqual(["beltType", "teeth", "backThickness"]);
        for (const [catalog, studio] of Object.entries(STUDIOS)) {
            const input = studio.inputs.find((each) => each.id === "catalog")!;
            expect(input.fixed).toBe(true);
            expect(input.options[0]!.id).toBe(catalog);
            expect(studio.problems()).toEqual([]);
        }
    });

    it("defaults to a 60T 5mm HTD belt, 9 mm wide", () => {
        expect(STUDIOS.FRC.defaults()).toEqual({ beltType: "_5_MM_HTD", width: "MM_9", teeth: "T_60", backThickness: "MM_1_6" });
        expect(STUDIOS.FTC.defaults()).toEqual({ beltType: "_5_MM_HTD", teeth: "T_60", backThickness: "MM_1_6" });
    });

    it("shows width only where there's a choice, and each type's teeth", () => {
        expect(shown(STUDIOS.FRC, "width", { beltType: "_5_MM_HTD" })).toEqual(["MM_9", "MM_15"]);
        expect(shown(STUDIOS.FRC, "width", { beltType: "RT25" })).toEqual([]);
        const teeth = shown(STUDIOS.FRC, "teeth", { beltType: "_5_MM_HTD", width: "MM_15" });
        expect(teeth[0]).toBe("T_24");
        expect(teeth[teeth.length - 1]).toBe("T_130");
        expect(shown(STUDIOS.FTC, "teeth", { beltType: "_2_MM_GT2" })).toEqual(teethRange("_2_MM_GT2").map((count) => `T_${count}`));
        expect(shown(STUDIOS.FTC, "backThickness", { beltType: "_2_MM_GT2", teeth: "T_100" })).toEqual(["MM_1_2", "MM_1_6", "MM_2"]);
    });

    it("tooth counts run from a 120 mm loop to the largest that prints on a 256 mm bed", () => {
        expect(teethRange("_5_MM_HTD")).toHaveLength(130 - 24 + 1);
        expect(teethRange("RT25")[0]).toBe(19);
        expect(teethRange("_3_MM_GT2").at(-1)).toBe(216);
    });

    it("lists one record per configuration, each named for itself", () => {
        for (const catalog of ["FRC", "FTC"] as const) {
            const records = MANIFESTS[catalog].studios.printedBelt.records as { values: Record<string, string>; name: string }[];
            expect(records.map((record) => sortedJson(record.values)).sort()).toEqual(STUDIOS[catalog].combinations().map(sortedJson).sort());
            expect(new Set(records.map((record) => record.name)).size).toBe(records.length);
        }
        const records = MANIFESTS.FRC.studios.printedBelt.records as { values: Record<string, string>; name: string; material: string }[];
        expect(records.find((record) => sortedJson(record.values) === sortedJson(STUDIOS.FRC.defaults()))).toEqual({
            values: STUDIOS.FRC.defaults(),
            name: "60T 5mm HTD Printed Belt (9 mm wide, 1.6 mm back)",
            material: "TPU 95A"
        });
    });
});
