// What hatTables.ts offers: every WCP, TTB, AndyMark and REV bearing plate, laid out by vendor, type, style, bearing
// size and centers.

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
    it("the configuration asks vendor, then type, style, bearing size and center to center", () => {
        expect(STUDIO.inputs.map((input) => input.id)).toEqual(["vendor", "plateType", "style", "size", "centers"]);
        expect(STUDIO.defaults()).toEqual({ vendor: "WCP", plateType: "RETENTION", style: "CENTER", size: "OD_1_125", centers: "IN_2" });
    });

    it("offers every plate each vendor sells", () => {
        const parts = (vendor: string) =>
            MANIFEST.hats
                .filter((hat: { vendor: string }) => hat.vendor === vendor)
                .map((hat: { partNumber: string }) => hat.partNumber)
                .sort();
        expect(parts("WCP")).toEqual(["WCP-0104", "WCP-0105", "WCP-0327", "WCP-0328", "WCP-0475", "WCP-0476", "WCP-0487", "WCP-0488"]);
        expect(parts("THRIFTYBOT")).toEqual(["TTB-0059", "TTB-0101"]);
        expect(parts("ANDYMARK")).toEqual(["am-5273a", "am-5667", "am-5668", "am-5669", "am-5670", "am-5671"]);
        expect(parts("REV")).toEqual(["REV-21-2286"]);
    });

    it("each plate has its vendor's STEP file beside it", () => {
        const files = fs.readdirSync(new URL("../../../featurescripts/bearingHats/vendor/", import.meta.url)).map((file) => file.toLowerCase());
        for (const hat of DEFINITION.HATS.values()) {
            expect(files.some((file) => file.startsWith(hat.partNumber.toLowerCase() + ".st")), hat.partNumber).toBe(true);
        }
    });

    it("shows each input only where there's a choice", () => {
        // WCP's retention plates are center plates, in two sizes; its roller plates are mounts, of either style
        expect(shown("plateType", { vendor: "WCP" })).toEqual(["RETENTION", "MOUNT"]);
        expect(shown("style", { vendor: "WCP", plateType: "RETENTION" })).toEqual([]);
        expect(shown("style", { vendor: "WCP", plateType: "MOUNT" })).toEqual(["CENTER", "END"]);
        expect(shown("centers", { vendor: "WCP", plateType: "RETENTION", style: "CENTER", size: "OD_0_875" })).toEqual(["IN_2", "IN_1_25"]);
        // TTB makes one retention plate of each style, for 1.125 in bearings
        expect(shown("plateType", { vendor: "THRIFTYBOT" })).toEqual([]);
        expect(shown("style", { vendor: "THRIFTYBOT", plateType: "RETENTION" })).toEqual(["CENTER", "END"]);
        expect(shown("size", { vendor: "THRIFTYBOT", plateType: "RETENTION", style: "END" })).toEqual([]);
        // AndyMark's mounts are symmetric alone
        expect(shown("style", { vendor: "ANDYMARK", plateType: "MOUNT" })).toEqual([]);
        expect(shown("size", { vendor: "ANDYMARK", plateType: "MOUNT", style: "CENTER" })).toEqual(["OD_1_125", "OD_0_875"]);
        // REV makes one
        for (const input of ["plateType", "style", "size", "centers"]) expect(shown(input, { vendor: "REV" })).toEqual([]);
    });

    it("WCP's roller plates are tapped #10-32 and REV's slotted, as their drawings have them", () => {
        const roller = DEFINITION.HATS.get(["WCP", "MOUNT", "END", "OD_1_125", "IN_1"])!;
        expect(roller.partNumber).toBe("WCP-0475");
        expect(roller.holes.map((hole) => hole.x)).toEqual([1, 2]);
        expect(roller.shape.thread).toBe("#10-32");
        const rev = DEFINITION.HATS.get(["REV", "RETENTION", "CENTER", "OD_1_125", "IN_2"])!;
        expect(rev.shape.slot).toBe(0.118);
        expect(rev.material).toBe("NYLON");
    });
});
