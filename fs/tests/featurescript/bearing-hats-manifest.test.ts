// What hatTables.ts offers: every WCP and TTB bearing hat, laid out by vendor, style, bearing size and centers.

import * as fs from "node:fs";
import { describe, expect, it } from "vitest";
import * as DEFINITION from "../../../featurescripts/bearingHats/hatTables.ts";
import { inputShows, shows } from "../../src/cli/configured-studios.ts";

const MANIFEST = JSON.parse(fs.readFileSync(new URL("../../../featurescripts/bearingHats/bearingHats.gen.json", import.meta.url), "utf8"));
const STUDIO = DEFINITION.STUDIOS.bearingHat;

function shown(inputId: string, selection: Record<string, string>): string[] {
    const input = STUDIO.inputs.find((each) => each.id === inputId)!;
    if (input.fixed || !inputShows(input, selection)) return [];
    return input.options.filter((option) => shows(option, selection)).map((option) => option.id);
}

describe("bearing hats manifest", () => {
    it("the configuration asks vendor, then style, bearing size and center to center", () => {
        expect(STUDIO.inputs.map((input) => input.id)).toEqual(["vendor", "style", "size", "centers"]);
        expect(STUDIO.defaults()).toEqual({ vendor: "WCP", style: "CENTER", size: "OD_1_125", centers: "IN_2" });
    });

    it("offers every hat each vendor sells", () => {
        const parts = (vendor: string) =>
            MANIFEST.hats.filter((hat: { vendor: string }) => hat.vendor === vendor).map((hat: { partNumber: string }) => hat.partNumber);
        expect(parts("WCP").sort()).toEqual(["WCP-0327", "WCP-0328", "WCP-0487", "WCP-0488"]);
        expect(parts("THRIFTYBOT").sort()).toEqual(["TTB-0059", "TTB-0101"]);
    });

    it("shows each input only where there's a choice", () => {
        // WCP makes only center hats, in two sizes
        expect(shown("style", { vendor: "WCP" })).toEqual([]);
        expect(shown("size", { vendor: "WCP", style: "CENTER" })).toEqual(["OD_1_125", "OD_0_875"]);
        expect(shown("centers", { vendor: "WCP", style: "CENTER", size: "OD_0_875" })).toEqual(["IN_2", "IN_1_25"]);
        // TTB makes one of each style, for 1.125 in bearings
        expect(shown("style", { vendor: "THRIFTYBOT" })).toEqual(["CENTER", "END"]);
        expect(shown("size", { vendor: "THRIFTYBOT", style: "END" })).toEqual([]);
        expect(shown("centers", { vendor: "THRIFTYBOT", style: "END", size: "OD_1_125" })).toEqual([]);
    });

    it("TTB's are as their STEP files have them", () => {
        const inline = DEFINITION.HATS.get(["THRIFTYBOT", "END", "OD_1_125", "IN_0_5"])!;
        expect(inline.holes.map((hole) => hole.x)).toEqual([1, 1.5]);
        expect(inline.shape.thickness).toBe(0.125);
        expect(inline.shape.counterbore).toEqual({ diameter: 1.235, depth: 0.065 });
    });
});
