// Port of fs/tests/featurescript/bearings_manifest_test.py: what bearingTables.ts reads from FRCDesign's snapshot and
// goBILDA's catalog, the configurations it lays out for each part set, and the manifests it writes for FRCDesign.

import * as fs from "node:fs";
import { describe, expect, it } from "vitest";
import * as DEFINITION from "../../../featurescripts/bearings/bearingTables.ts";
import * as BUSHING_SET from "../../../featurescripts/bushings/bushingTables.ts";
import { bearingNode, bushingNode } from "../../../featurescripts/released/bearing/robotBearingTables.ts";
import { type ConfiguredStudio, inputShows, shows } from "../../src/cli/configured-studios.ts";

const FOLDER = new URL("../../../featurescripts/bearings/", import.meta.url);
const MANIFEST = JSON.parse(fs.readFileSync(new URL("bearings.gen.json", FOLDER), "utf8"));
const FTC_MANIFEST = JSON.parse(fs.readFileSync(new URL("ftcBearings.gen.json", FOLDER), "utf8"));
const STUDIO = DEFINITION.STUDIOS.bearing!;
const FTC_STUDIO = DEFINITION.FTC.studios.bearing!;
const BEARINGS = DEFINITION.FRC_BEARINGS;
const FTC_BEARINGS = DEFINITION.FTC_BEARINGS;
const keyOf = (key: readonly string[]): string => key.join("\u0000");

function shown(inputId: string, selection: Record<string, string>, studio: ConfiguredStudio = STUDIO): string[] {
    const input = studio.inputs.find((each) => each.id === inputId)!;
    if (input.fixed || !inputShows(input, selection)) return [];
    return input.options.filter((option) => shows(option, selection)).map((option) => option.id);
}

/** `json.dumps(value, sort_keys=True)`, to compare configurations whatever their key order. */
function sortedJson(value: Record<string, string>): string {
    return JSON.stringify(Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))));
}

describe("bearings manifest", () => {
    it("the configuration asks vendor, then type, bore, size, dimensions and seal", () => {
        expect(STUDIO.configuredInputs().map((input) => input.id)).toEqual(["vendor", "type", "bore", "size", "dimensions", "seal"]);
        // The catalog's fixed, so the feature looks its bearings up in this studio's alone
        const catalog = STUDIO.inputs.find((input) => input.id === "catalog")!;
        expect(catalog.fixed).toBe(true);
        expect(catalog.options[0]!.id).toBe("FRC");
        // 1/2 in and 3/8 in come first, wherever they're made
        const genericRound = { vendor: "GENERIC", type: "FLANGED", bore: "ROUND" };
        expect(shown("size", genericRound).slice(0, 2)).toEqual(["IN_1_2", "IN_3_8"]);
        expect(shown("bore", { vendor: "WCP", type: "FLANGED" })).toEqual(["HEX", "ROUNDED_HEX", "ROUND"]);
    });

    it("the default is the most inserted bearing", () => {
        expect(STUDIO.defaults()).toEqual({
            vendor: "GENERIC",
            type: "FLANGED",
            bore: "ROUNDED_HEX",
            size: "IN_1_2",
            dimensions: "OD_1_125_X_0_313",
            seal: "SHIELDED"
        });
    });

    it("dimensions and seal show only where there's a choice", () => {
        const roundedHex = { vendor: "WCP", type: "FLANGED", bore: "ROUNDED_HEX" };
        expect(shown("dimensions", { ...roundedHex, size: "IN_1_2" })).toEqual([
            "OD_0_875_X_0_281",
            "OD_1_X_0_281",
            "OD_1_125_X_0_313"
        ]);
        expect(shown("dimensions", { ...roundedHex, size: "IN_3_8" })).toEqual([]);
        const andymark = { vendor: "ANDYMARK", type: "FLANGED", bore: "ROUND", size: "IN_3_8", dimensions: "OD_0_875_X_0_281" };
        expect(shown("seal", andymark)).toEqual(["SHIELDED", "SEALED"]);
        // An open FR6 is its own width
        expect(shown("seal", { ...andymark, dimensions: "OD_0_875_X_0_219" })).toEqual([]);
    });

    it("bearings come from FRCDesign's dimensions", () => {
        const wcp = BEARINGS.get(["WCP", "FLANGED", "ROUNDED_HEX", "IN_1_2", "OD_1_X_0_281", "SHIELDED"])!;
        expect(wcp[1].partNumber).toBe("WCP-2058");
        expect(BEARINGS.get(["GENERIC", "RADIAL", "ROUND", "IN_3_8", "OD_0_875_X_0_219", "OPEN"])![1].partNumber).toBe("R6");
        expect(BEARINGS.has(["ANDYMARK", "RADIAL", "ROUND", "NO_10", "OD_0_375_X_0_156_EXTENDED", "SHIELDED"])).toBe(true);
        // FRCDesign has F126ZZ 8 mm wide; it's 4 mm
        expect(BEARINGS.has(["ANDYMARK", "FLANGED", "ROUND", "MM_6", "MM_12_X_4", "SHIELDED"])).toBe(true);
    });

    it("Generic makes every bearing by its designation", () => {
        const made = new Set(BEARINGS.keys().map((key) => keyOf(key.slice(1))));
        const generic = new Map(
            BEARINGS.items()
                .filter(([key]) => key[0] === "GENERIC")
                .map(([key, [, stock]]) => [keyOf(key.slice(1)), stock])
        );
        expect(made).toEqual(new Set(generic.keys()));
        expect(generic.get(keyOf(["FLANGED", "HEX", "IN_1_2", "OD_1_125_X_0_313", "SHIELDED"]))!.partNumber).toBe("FR8ZZ-HexHD");
        expect(generic.get(keyOf(["FLANGED", "ROUNDED_HEX", "IN_3_8", "OD_0_875_X_0_281", "SHIELDED"]))!.partNumber).toBeNull();
        expect([...generic.values()].every((stock) => stock.url === null)).toBe(true);
    });

    it("names", () => {
        const name = DEFINITION.bearingName;
        const bearing = BEARINGS.get(["GENERIC", "FLANGED", "ROUNDED_HEX", "IN_1_2", "OD_1_125_X_0_313", "SHIELDED"])![0];
        expect(name(bearing)).toBe("1/2 in Rounded Hex Flanged Bearing (1.125 in OD x 0.313 in)");
        const sealed = BEARINGS.get(["GENERIC", "RADIAL", "ROUND", "IN_3_8", "OD_0_875_X_0_281", "SEALED"])![0];
        expect(name(sealed)).toBe("3/8 in Round Radial Bearing (0.875 in OD x 0.281 in, Sealed)");
        const metric = BEARINGS.get(["GENERIC", "FLANGED", "ROUND", "MM_8", "MM_16_X_5", "SHIELDED"])![0];
        expect(name(metric)).toBe("8 mm Round Flanged Bearing (16 mm OD x 5 mm)");
    });

    it.each([
        ["FRC", MANIFEST, STUDIO],
        ["FTC", FTC_MANIFEST, FTC_STUDIO]
    ])("the %s manifest has a record per configuration", (_name, manifest, studio) => {
        expect(studio.problems()).toEqual([]);
        const names = manifest.studios.bearing;
        expect(names.feature).toBe("libraryBearing");
        expect([names.mateConnector, names.topMateConnector, names.bottomMateConnector]).toEqual([
            "mateConnector",
            "topMateConnector",
            "bottomMateConnector"
        ]);
        const values = (names.records as { values: Record<string, string> }[]).map((record) => sortedJson(record.values));
        expect(new Set(values).size).toBe(values.length);
        expect(values.sort()).toEqual(studio.combinations().map(sortedJson).sort());
    });

    it("FTC offers goBILDA, REV and AndyMark's FTC bearings", () => {
        expect(new Set(FTC_BEARINGS.keys().map((key) => key[0]))).toEqual(new Set(["GOBILDA", "REV", "ANDYMARK", "MCMASTER"]));
        expect(BEARINGS.keys().some((key) => key[0] === "GOBILDA")).toBe(false);
        expect(FTC_STUDIO.inputs[0]!.options.map((option) => option.id)).toEqual(["GOBILDA", "REV", "ANDYMARK", "MCMASTER"]);
        expect(FTC_STUDIO.defaults()).toEqual({
            vendor: "GOBILDA",
            type: "FLANGED",
            bore: "ROUND",
            size: "MM_8",
            dimensions: "MM_14_X_5",
            seal: "SHIELDED"
        });
        expect(shown("bore", { vendor: "GOBILDA", type: "FLANGED" }, FTC_STUDIO)).toEqual(["ROUND", "REX"]);
        const rex = FTC_BEARINGS.get(["GOBILDA", "FLANGED", "REX", "MM_8", "MM_14_X_5", "SHIELDED"])![1];
        expect([rex.partNumber, rex.url]).toEqual([
            "1611-0514-4008",
            "https://www.gobilda.com/1611-series-flanged-ball-bearing-8mm-rex-id-x-14mm-od-5mm-thickness-2-pack/"
        ]);
        const records = new Map<unknown, any>(FTC_MANIFEST.studios.bearing.records.map((record: any) => [record.partNumber, record]));
        expect(records.get("1611-0514-4008").name).toBe("8 mm REX Flanged Bearing (14 mm OD x 5 mm)");
        expect(records.get("am-3377").material).toBe("Steel");
    });

    it("flanges are each vendor's where its model differs", () => {
        const flange = DEFINITION.flange;
        expect(flange("REV", "IN_1_2", "OD_1_X_0_281")).toEqual(["1.0625", "0.062"]);
        expect(flange("ANDYMARK", "IN_1_2", "OD_1_125_X_0_313")).toEqual(["1.225", "0.06"]);
        expect(flange("WCP", "IN_1_2", "OD_1_125_X_0_313")).toEqual(["1.225", "0.063"]);
    });

    it("a radial bearing's top connector is its seat", () => {
        const records = MANIFEST.studios.bearing.records as any[];
        const radial = records.filter((record) => record.name.includes("Radial"));
        const flanged = records.filter((record) => record.name.includes("Flanged"));
        expect(radial.length > 0 && radial.every((record) => record.topMateConnector === "mateConnector")).toBe(true);
        expect(flanged.length > 0 && flanged.every((record) => !("topMateConnector" in record))).toBe(true);
    });

    it("records say what their configuration hides, and which are common", () => {
        const records = MANIFEST.studios.bearing.records as any[];
        for (const { values, locked } of records) {
            expect(Object.keys({ ...values, ...locked }).sort()).toEqual([...DEFINITION.COLUMNS].sort());
        }
        // Swyft makes one type and size, so its configuration asks neither
        expect(records.find((record) => record.values.vendor === "SWYFT").locked).toMatchObject({ type: "FLANGED", size: "IN_1_2" });
        const common = (manifest: any) => new Set(manifest.studios.bearing.records.filter((record: any) => record.common).map((record: any) => record.name));
        expect(common(MANIFEST).has("1/2 in Hex Flanged Bearing (1.125 in OD x 0.313 in)")).toBe(true);
        expect(common(MANIFEST).has("8 mm Round Flanged Bearing (14 mm OD x 5 mm)")).toBe(false);
        expect(common(FTC_MANIFEST)).toEqual(
            new Set(["8 mm Round Flanged Bearing (14 mm OD x 5 mm)", "8 mm REX Flanged Bearing (14 mm OD x 5 mm)"])
        );
    });

    it("the default record is the most inserted bearing", () => {
        const records = MANIFEST.studios.bearing.records as any[];
        const selection = {
            vendor: "GENERIC",
            type: "FLANGED",
            bore: "ROUNDED_HEX",
            size: "IN_1_2",
            dimensions: "OD_1_125_X_0_313"
        };
        const found = records.find((record) => JSON.stringify(record.values) === JSON.stringify(selection));
        expect(found.name).toBe("1/2 in Rounded Hex Flanged Bearing (1.125 in OD x 0.313 in)");
    });

    it("discontinued parts are dropped", () => {
        const sold = new Set(BEARINGS.items().map(([key, [, stock]]) => keyOf([key[0]!, stock.partNumber ?? "\u0001None"])));
        expect([...sold].filter((each) => DEFINITION.DISCONTINUED.has(each))).toEqual([]);
        // Generic still makes a standard bearing only a discontinued part was, by its designation: AndyMark's 1621ZZ
        const generic = BEARINGS.get(["GENERIC", "RADIAL", "ROUND", "IN_1_2", "OD_1_375_X_0_438", "SHIELDED"])![1];
        expect(generic.partNumber).toBe("1621ZZ");
        expect(BEARINGS.has(["ANDYMARK", "RADIAL", "ROUND", "IN_1_2", "OD_1_375_X_0_438", "SHIELDED"])).toBe(false);
    });

    it("McMaster-Carr's rows are vendor and Generic bearings", () => {
        // Its cheapest of a bearing's rows: a 5 x 16 x 5 mm shielded bearing in 440C stainless, not steel at three times the price
        const radial = DEFINITION.MCMASTER_BEARINGS.get(["MCMASTER", "RADIAL", "ROUND", "MM_5", "MM_16_X_5", "SHIELDED"])![1];
        expect([radial.partNumber, radial.material]).toEqual(["6153K15", "STAINLESS_STEEL"]);
        // Nothing over $20 no other vendor sells: its flanged 6805, $48.69, isn't offered, by it or Generic
        expect(BEARINGS.has(["MCMASTER", "FLANGED", "ROUND", "MM_25", "MM_37_X_7", "SHIELDED"])).toBe(false);
        expect(BEARINGS.has(["GENERIC", "FLANGED", "ROUND", "MM_25", "MM_37_X_7", "SHIELDED"])).toBe(false);
        // but its 6807, $24.24, is, as REV and ThriftyBot sell it too
        expect(BEARINGS.get(["MCMASTER", "RADIAL", "ROUND", "MM_35", "MM_47_X_7", "SHIELDED"])![1].partNumber).toBe("6656K216");
        // Its ABEC 3 608 costs less than its ABEC 1
        expect(BEARINGS.get(["MCMASTER", "RADIAL", "ROUND", "MM_8", "MM_22_X_7", "SHIELDED"])![1].partNumber).toBe("6661K12");
        // Its shielded R8 is a standard bearing; its open one, narrower, a specialty bearing
        const records = DEFINITION.RECORDS;
        expect(records.bearing!.has(["MCMASTER", "RADIAL", "ROUND", "IN_1_2", "OD_1_125_X_0_313", "SHIELDED"])).toBe(true);
        expect(records.specialtyBearing!.has(["MCMASTER", "RADIAL", "ROUND", "IN_1_2", "OD_1_125_X_0_25", "OPEN"])).toBe(true);
        const record = (MANIFEST.studios.specialtyBearing.records as any[]).find((each) => each.partNumber === "6153K15");
        expect(record.material).toBe("Stainless Steel");
        // A 5 mm bore, which clears a #10 screw, shielded or open
        const shielded = BEARINGS.get(["MCMASTER", "FLANGED", "ROUND", "MM_5", "MM_14_X_5", "SHIELDED"])![1];
        expect([shielded.partNumber, shielded.url]).toEqual(["57155K577", "https://www.mcmaster.com/57155K577/"]);
        const specialty = DEFINITION.STUDIOS.specialtyBearing!;
        const five = { vendor: "MCMASTER", type: "FLANGED", size: "MM_5", dimensions: "MM_14_X_5" };
        expect(shown("seal", five, specialty)).toEqual(["SHIELDED", "OPEN"]);
        expect(DEFINITION.flange("MCMASTER", "MM_5", "MM_14_X_5")).toEqual(["16", "1"]);
        // Generic offers a size only McMaster-Carr sells, with its flange; FTC's catalog its metric rows alone
        expect(BEARINGS.has(["GENERIC", "FLANGED", "ROUND", "MM_5", "MM_8_X_2", "OPEN"])).toBe(true);
        expect(DEFINITION.flange("GENERIC", "MM_5", "MM_8_X_2")).toEqual(["9.2", "0.6"]);
        expect(FTC_BEARINGS.has(["MCMASTER", "RADIAL", "ROUND", "MM_5", "MM_19_X_6", "OPEN"])).toBe(true);
        expect(FTC_BEARINGS.keys().filter((key) => key[0] === "MCMASTER" && key[3]!.startsWith("IN_"))).toEqual([]);
    });

    it("VEX and vendorless bearings are gone", () => {
        expect(BEARINGS.keys().some((key) => key[0] === "VEX")).toBe(false);
        // VEX's ThunderSquare and WCP's 3/4 in flanged bearing were sold by no one else, and have no designation
        expect(BEARINGS.keys().filter((key) => key[3] === "IN_3_4" && key[1] === "FLANGED")).toEqual([]);
        // A vendor's own bearing is still Generic's while someone sells it: WCP's rounded hex
        expect(BEARINGS.has(["GENERIC", "FLANGED", "ROUNDED_HEX", "IN_1_2", "OD_1_125_X_0_313", "SHIELDED"])).toBe(true);
    });

    it("bushings aren't bearings", () => {
        // REV's Through Bore Bearings are acetal bushings, for a bushing part of their own
        expect(FTC_BEARINGS.keys().filter((key) => key[0] === "REV" && key[2] === "HEX")).toEqual([]);
    });

    it("thrust bearings are a studio of their own, and in no bore", () => {
        const thrust = DEFINITION.RECORDS.thrustBearing!;
        expect(thrust.get(["WCP", "THRUST_BALL", "ROUND", "MM_8", "MM_16_X_5", "OPEN"])!.name).toBe(
            "8 mm Round Thrust Ball Bearing (16 mm OD x 5 mm)"
        );
        expect(thrust.get(["ANDYMARK", "THRUST_NEEDLE", "ROUND", "IN_5_16", "OD_0_75_X_0_078", "OPEN"])!.stock.partNumber).toBe("am-2345");
        expect(DEFINITION.STUDIOS.thrustBearing!.problems()).toEqual([]);
        // FTC's are in its one studio: goBILDA's, and McMaster-Carr's metric ones
        expect(FTC_BEARINGS.has(["GOBILDA", "THRUST_BALL", "ROUND", "MM_12", "MM_21_X_5", "OPEN"])).toBe(true);
        expect(JSON.stringify(bearingNode())).not.toContain("THRUST");
    });

    it("FRC's bearings split into standard, specialty and thrust studios", () => {
        const records = DEFINITION.RECORDS;
        expect(new Set(Object.keys(records))).toEqual(new Set(["bearing", "specialtyBearing", "thrustBearing"]));
        const standardKeys = new Set(records.bearing!.keys().map(keyOf));
        const specialtyKeys = new Set(records.specialtyBearing!.keys().map(keyOf));
        // Each bearing is in exactly one
        expect([...standardKeys].filter((key) => specialtyKeys.has(key))).toEqual([]);
        const thrustKeys = records.thrustBearing!.keys().map(keyOf);
        expect(thrustKeys.length).toBe(BEARINGS.size - standardKeys.size - specialtyKeys.size);
        expect(new Set([...standardKeys, ...specialtyKeys, ...thrustKeys])).toEqual(new Set(BEARINGS.keys().map(keyOf)));
        // The flanged bearings clearing a #10 screw, and the 1/4 in bores, are standard
        const standard = records.bearing!.keys().map((key) => key.slice(1, 5));
        const has = (key: string[]) => standard.some((each) => keyOf(each) === keyOf(key));
        expect(has(["FLANGED", "ROUND", "MM_5", "MM_11_X_4"]) && has(["FLANGED", "ROUND", "NO_10", "OD_0_875_X_0_281"])).toBe(true);
        expect(new Set(standard.filter((key) => key[2] === "IN_1_4").map((key) => key[3]))).toEqual(
            new Set(["OD_0_5_X_0_188", "OD_0_625_X_0_196", "OD_0_75_X_0_281", "OD_0_375_X_0_125"])
        );
        // A specialty bearing is never in the standard studio's lists
        expect(records.specialtyBearing!.has(["GENERIC", "FLANGED", "ROUND", "MM_6", "MM_17_X_6", "SHIELDED"])).toBe(true);
        const studios = MANIFEST.studios;
        expect(new Set(Object.keys(studios))).toEqual(new Set(["bearing", "specialtyBearing", "thrustBearing"]));
        expect(Object.values<any>(studios).every((studio) => studio.feature === "libraryBearing")).toBe(true);
        expect(DEFINITION.STUDIOS.specialtyBearing!.tabName).toBe("Specialty Bearing");
        for (const [name, studio] of Object.entries(DEFINITION.STUDIOS)) {
            const values = (studios[name].records as any[]).map((record) => sortedJson(record.values)).sort();
            expect(values).toEqual(studio.combinations().map(sortedJson).sort());
        }
    });
});

describe("bushings manifest", () => {
    const { BUSHINGS, RECORDS, STUDIOS, manifest } = BUSHING_SET;
    const records = (manifest() as any).studios.bushing.records as any[];
    const partOf = (key: string[]) => BUSHINGS.get(key)?.[1].partNumber;

    it("a configuration saved before Type was asked still makes its bushing", () => {
        // Every option id released on 2026-11-16's studio, which documents hold
        const released = {
            vendor: ["GENERIC", "WCP", "THRIFTYBOT"],
            bore: ["ROUNDED_HEX", "ROUND"],
            size: ["IN_1_2", "IN_3_8", "IN_1_4", "IN_3_4", "IN_7_8", "IN_1"],
            material: ["BRONZE", "NYLON"],
            dimensions: [
                "OD_0_5_X_0_313",
                "OD_0_625_X_0_313",
                "OD_0_625_X_0_375",
                "OD_0_75_X_0_313",
                "OD_0_75_X_0_333",
                "OD_0_75_X_0_375",
                "OD_0_875_X_0_313",
                "OD_1_125_X_0_313",
                "OD_1_125_X_0_333"
            ]
        };
        for (const [id, options] of Object.entries(released)) {
            const offered = STUDIOS.bushing.inputs.find((input) => input.id === id)!.options.map((option) => option.id);
            expect(offered).toEqual(expect.arrayContaining(options));
        }
        expect(STUDIOS.bushing.defaults()).toEqual({
            vendor: "GENERIC",
            type: "FLANGED",
            bore: "ROUNDED_HEX",
            size: "IN_1_2",
            material: "BRONZE",
            dimensions: "OD_0_75_X_0_313"
        });
        expect(STUDIOS.bushing.problems()).toEqual([]);
    });

    it("Generic makes every bushing a vendor does", () => {
        const sold = BUSHINGS.keys().filter((key) => key[0] !== "GENERIC").map((key) => keyOf(key.slice(1)));
        const generic = BUSHINGS.keys().filter((key) => key[0] === "GENERIC").map((key) => keyOf(key.slice(1)));
        expect(new Set(generic)).toEqual(new Set(sold));
    });

    it("each vendor's bushings are its own parts", () => {
        expect(partOf(["WCP", "FLANGED", "ROUND", "MM_16", "PLASTIC", "OD_0_875_X_0_375"])).toBe("WCP-2468");
        expect(partOf(["WCP", "FLANGED", "ROUND", "IN_3_8", "BRONZE", "HEX_0_5_X_0_313"])).toBe("WCP-0567");
        expect(partOf(["REV", "FLANGED", "ROUND", "IN_3_4", "BRONZE", "OD_1_X_0_563_STEPPED"])).toBe("REV-21-2396");
        expect(partOf(["ANDYMARK", "FLANGED", "ROUND", "IN_0_425", "ACETAL", "OD_0_6875_X_0_5"])).toBe("am-5021");
        expect(partOf(["MCMASTER", "THRUST", "ROUND", "IN_1_4", "BRONZE", "OD_0_625_X_0_0625"])).toBe("5906K531");
        // Of two only their flanges tell apart, the cheapest
        expect(partOf(["MCMASTER", "FLANGED", "ROUND", "IN_3_8", "BRONZE", "OD_0_5_X_0_5"])).toBe("6338K415");
    });

    it("names, and a sleeve's top connector, its seat", () => {
        const named = (name: string) => records.find((record) => record.name === name && record.vendor === "McMaster-Carr");
        expect(named("1/4 in Round Bronze Thrust Bushing (0.625 in OD x 0.0625 in)")).not.toHaveProperty("topMateConnector");
        expect(named("1/4 in Round Bronze Sleeve Bushing (0.375 in OD x 0.5 in)").topMateConnector).toBe("mateConnector");
        expect(named("1/4 in Round Flanged Nylon Bushing (0.375 in OD x 0.375 in)").partNumber).toBe("6389K627");
        expect(records).toHaveLength(RECORDS.bushing!.size);
    });

    it("Robot bushing offers only those a round bore takes", () => {
        const table = JSON.stringify(bushingNode());
        expect(table).toContain("SLEEVE");
        for (const id of ["THRUST", "HEX_0_5", "STEPPED"]) expect(table).not.toContain(id);
    });
});
