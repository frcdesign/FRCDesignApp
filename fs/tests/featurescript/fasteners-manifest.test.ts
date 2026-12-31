// Port of fs/tests/featurescript/fasteners_manifest_test.py: what fastenerTables.ts reads from FRCDesign's snapshot and
// FTC's vendors, the configurations it lays out for each part set, and the manifests it writes for FRCDesign (FRC's, and
// FTC's through ftcFastenerTables.ts, and the retainers' through retainerTables.ts and ftcRetainerTables.ts).

import * as fs from "node:fs";
import { describe, expect, it } from "vitest";
import * as DEFINITION from "../../../featurescripts/fasteners/fastenerTables.ts";
import * as FTC_DEFINITION from "../../../featurescripts/fasteners/ftcFastenerTables.ts";
import * as FTC_RETAINERS from "../../../featurescripts/fasteners/ftcRetainerTables.ts";
import * as RETAINERS from "../../../featurescripts/fasteners/retainerTables.ts";
import * as CAM_FOLLOWERS from "../../../featurescripts/hardware/camFollowerTables.ts";
import * as HARDWARE from "../../../featurescripts/hardware/hardwareTables.ts";
import { type ConfiguredStudio, inputShows, type LookupTable, shows } from "../../src/cli/configured-studios.ts";
import { Fraction } from "../../src/util/pyformat.ts";

const FOLDER = new URL("../../../featurescripts/fasteners/", import.meta.url);
const read = (name: string): string => fs.readFileSync(new URL(name, FOLDER), "utf8");
const MANIFEST = JSON.parse(read("fasteners.gen.json"));
const FTC_MANIFEST = JSON.parse(read("ftcFasteners.gen.json"));
const RETAINER_DEFINITIONS: Record<string, { STUDIOS: Record<string, ConfiguredStudio>; EXPORTS: Record<string, string> }> = {
    retainers: RETAINERS,
    ftcRetainers: FTC_RETAINERS
};
const CATALOGS = { frc: DEFINITION.FRC, ftc: DEFINITION.FTC };
const MANIFESTS = { frc: MANIFEST, ftc: FTC_MANIFEST };
type SetName = keyof typeof CATALOGS;
const SETS: SetName[] = ["frc", "ftc"];

const { STANDARD, Variant, Millimeters } = DEFINITION;
const F = (numerator: number, denominator = 1): Fraction => new Fraction(BigInt(numerator), BigInt(denominator));
const joined = (key: readonly unknown[]): string => key.map(String).join("\u0000");
const sameSet = (a: Iterable<unknown>, b: Iterable<unknown>): void => expect(new Set(a)).toEqual(new Set(b));

/** A manifest's records of a kind, by their values in order (Python's `tuple(record["values"].values())`). */
function recordsByValues(manifest: any, kind: string): Map<string, any> {
    return new Map(manifest.studios[kind].records.map((record: any) => [joined(Object.values(record.values)), record]));
}

describe("fasteners manifest", () => {
    it("a nylock's dome is McMaster-Carr's", () => {
        // Measured from its model, in the catalog's exact fractions (the tables round them to 6 places)
        const nylock = DEFINITION.NUT_DIMENSIONS.NO_10_32!.NYLOCK!;
        expect(Fraction.from(nylock.height).sub(Fraction.from(nylock.hexHeight!)).equals(new Fraction(5, 128))).toBe(true);
    });

    it("store screws replace the snapshot's", () => {
        const screws = DEFINITION.SCREWS;
        const wcpButton = screws.get(["WCP", "NO_10_32", "BUTTON"])!;
        // The group's 3/4 in. is WCP-0254, which WCP no longer lists
        expect(wcpButton.get(F(3, 4))!.get(STANDARD)!.partNumber).toBe("WCP-0135");
        expect(wcpButton.get(F(3, 4))!.get(STANDARD)!.url).toBe("https://wcproducts.com/products/wcp-0135");
        // Sizes the group has none of from WCP, and its aluminum screws, but no ultra low profile one as another head
        expect(screws.get(["WCP", "NO_8_32", "BUTTON"])!.get(F(1, 2))!.get(STANDARD)!.partNumber).toBe("WCP-0250");
        const aluminum = wcpButton.get(F(1, 4))!.get(new Variant("ALUMINUM"))!;
        expect([aluminum.partNumber, aluminum.material.name]).toEqual(["WCP-2110", "Aluminum - 6061"]);
        expect(screws.has(["WCP", "NO_10_32", "FLAT"])).toBe(false);
        expect(screws.get(["WCP", "NO_10_32", "ULTRA_LOW"])!.get(F(3, 8))!.get(STANDARD)!.partNumber).toBe("WCP-0034");
        expect(screws.get(["ANDYMARK", "QUARTER_20", "BUTTON"])!.get(F(1))!.get(STANDARD)!.partNumber).toBe("am-1525");
    });

    it("Auto Assembly isn't offered ultra low profile screws", () => {
        expect(MANIFEST.heads.map((head: any) => head.id)).toEqual(["SOCKET", "BUTTON", "FLAT"]);
        expect(MANIFEST.screws.some((screw: any) => screw.head === "ULTRA_LOW")).toBe(false);
    });

    it("a store screw without a thread lock patch is preferred", () => {
        // AndyMark sells #10-32 x 1/2 in. socket heads with (am-1744) and without (am-1002) one
        const socket = DEFINITION.SCREWS.get(["ANDYMARK", "NO_10_32", "SOCKET"])!;
        expect(socket.get(F(1, 2))!.get(STANDARD)!.partNumber).toBe("am-1002");
    });

    it("store titles parse", () => {
        const wcp = DEFINITION.STORE_SCREWS.WCP!;
        const andymark = DEFINITION.STORE_SCREWS.ANDYMARK!;
        const steel = wcp.exec("#10-32 x 4.750 L BHCS (Steel, Black Oxide) (25-Pack)");
        expect({ ...steel!.groups }).toEqual({ size: "#10-32", length: "4.750", head: "BHCS", finish: "Steel, Black Oxide" });
        // A Kraken's spares, whose drive isn't a hex socket
        expect(wcp.exec('#4-40 x 1/4" BHCS (IP8, Kraken CAN Terminal) (25-Pack)')).toBeNull();
        expect(wcp.exec('#10-32 x .250" L BHCS (Aluminum, Anodized) (25-Pack)')!.groups!.finish).toBe("Aluminum, Anodized");
        expect(wcp.exec('#10-32 x .375" L SHCS (Steel, Ultra Low Profile) (2-Pack)')).toBeNull();
        const patched = andymark.exec("10-32 x 3/8 in. Button Head Cap Screw with Nylon Patch");
        expect({ ...patched!.groups }).toEqual({
            size: "10-32",
            length: "3/8",
            head: "Button Head Cap Screw",
            patch: " with Nylon Patch"
        });
        expect(andymark.exec("1/4-20 x 1 in. Pan Head Phillips Screw")).toBeNull();
    });

    it("only a store's catalog screws are kept", () => {
        const storeScrew = DEFINITION.storeScrew;
        const product = (title: string, sku = "am-1", url = "https://andymark.com/products/x") => ({
            store: "andymark.com",
            title,
            sku,
            url
        });
        expect(storeScrew(product("10-32 x 0.5 in. Socket Head Cap Screw"))).not.toBeNull();
        // Listed again to ship from abroad, metric, or not a cap screw
        expect(storeScrew(product("Ships from Sydney - 10-32 x 0.5 in. Socket Head Cap Screw", "am-1AUS"))).toBeNull();
        expect(storeScrew(product("M3-0.5 x 10 mm Socket Head Cap Screw"))).toBeNull();
        expect(storeScrew(product("10-12 x 1.25 in. Self Piercing Hex Head Cap Screw"))).toBeNull();
        // A zinc plated one, named so only in its url
        const zinc = storeScrew(
            product("1/4-20 x 0.75 in. Button Head Cap Screw", "am-1", "https://andymark.com/products/screw-bhcs-1-4-20-x-750-zinc")
        );
        expect(zinc!.variant).toEqual(new Variant("ZINC_PLATED"));
    });

    it("reads screws from the stores' synced products, a length in thousandths as its sixty-fourth", () => {
        const screws = DEFINITION.storeProducts().filter((product) => DEFINITION.storeScrew(product) !== null);
        expect(new Set(screws.map((product) => product.store))).toEqual(new Set(["wcproducts.com", "andymark.com"]));
        expect(DEFINITION.nominalInches(F(313, 1000))).toEqual(F(5, 16));
        expect(DEFINITION.nominalInches(F(3, 10))).toEqual(F(3, 10));
    });

    it("screws come from the snapshot", () => {
        const screws = DEFINITION.FRC.screws;
        const revButton = screws.get(["REV", "NO_10_32", "BUTTON"])!;
        expect(revButton.get(F(3, 8))!.get(STANDARD)!.partNumber).toBe("REV-29-2941-PK50");
        expect(revButton.get(F(3, 8))!.get(new Variant("ZINC_PLATED"))!.partNumber).toBe("REV-29-1221-PK100");
        // REV only makes #10-32
        sameSet(screws.keys().filter(([vendor]) => vendor === "REV").map(([, size]) => size), ["NO_10_32"]);
        // Generic makes every length anyone does, without part numbers, in every finish anyone does
        const generic = screws.get(["GENERIC", "NO_10_32", "BUTTON"])!;
        const genericLengths = new Set(generic.keys().map(String));
        const stainless = new Variant("STAINLESS");
        expect(revButton.keys().every((length) => genericLengths.has(String(length)))).toBe(true);
        const finishes = [STANDARD, new Variant("ZINC_PLATED"), stainless, new Variant("ALUMINUM")];
        expect(generic.values().every((variants) => joined(variants.keys()) === joined(finishes))).toBe(true);
        expect(generic.values().every((variants) => variants.values().every((stock) => stock.partNumber === null))).toBe(true);
        expect(finishes.map((finish) => generic.get(F(1, 2))!.get(finish)!.material.name)).toEqual([
            "Steel",
            "Steel",
            "Stainless Steel",
            "Aluminum - 6061"
        ]);
    });

    it("McMaster-Carr's long socket heads come fully threaded too", () => {
        const socket = DEFINITION.SCREWS.get(["MCMASTER", "NO_8_32", "SOCKET"])!;
        expect(socket.get(F(2))!.get(STANDARD)!.partNumber).toBe("91251A205");
        expect(socket.get(F(2))!.get(new Variant(undefined, true))!.partNumber).toBe("90044A113");
        expect(socket.get(F(1, 2))!.keys()).toEqual([STANDARD, new Variant("ZINC_PLATED")]);
        // So Generic's do, in the finish sold so
        const generic = DEFINITION.SCREWS.get(["GENERIC", "NO_8_32", "SOCKET"])!;
        expect(generic.get(F(2))!.keys().filter((variant) => variant.fullThread)).toEqual([new Variant(undefined, true)]);
        expect(generic.get(F(2))!.get(new Variant(undefined, true))!.fullThread).toBe(true);
        expect(generic.get(F(1, 2))!.keys().some((variant) => variant.fullThread)).toBe(false);
    });

    it.each(SETS)("every McMaster-Carr part has a part number of its own, and its link (%s)", (partSet) => {
        const parts = Object.values<any>(MANIFESTS[partSet].studios)
            .flatMap((studio) => studio.records)
            .filter((record) => record.vendor === "McMaster-Carr");
        for (const { name, partNumber, url } of parts) {
            expect(partNumber, name).toMatch(/^\d{5}[A-Z]\d{3}$/);
            expect(url, name).toBe(`https://www.mcmaster.com/${partNumber}/`);
        }
        expect(new Set(parts.map((part) => part.partNumber)).size).toBe(parts.length);
    });

    it("McMaster-Carr's 1/4-20 socket heads are partly threaded as standard", () => {
        const socket = DEFINITION.SCREWS.get(["MCMASTER", "QUARTER_20", "SOCKET"])!;
        expect(socket.get(F(3, 2))!.get(STANDARD)!.partNumber).toBe("91251A546");
        expect(socket.get(F(3, 2))!.get(new Variant(undefined, true))!.partNumber).toBe("90044A123");
    });

    it.each(SETS)("fully threaded shows only where a length is sold both ways (%s)", (partSet) => {
        const screw = CATALOGS[partSet].studios.screw!;
        const fullyThreaded = screw.inputs.find((input) => input.id === "fullyThreaded")!;
        expect(screw.inputs[screw.inputs.length - 1]).toBe(fullyThreaded);
        expect(fullyThreaded.kind).toBe("switch");
        for (const [[vendor, size, head], stocked] of CATALOGS[partSet].screws) {
            for (const [length, variants] of stocked) {
                for (const variant of variants.keys()) {
                    const selection = {
                        vendor: vendor!,
                        size: size!,
                        head: head!,
                        finish: variant.finish,
                        length: DEFINITION.lengthId(length)
                    };
                    const both = variants.has(new Variant(variant.finish)) && variants.has(new Variant(variant.finish, true));
                    const shown = fullyThreaded.options.filter((option) => shows(option, selection)).map((option) => option.id);
                    expect(shown, JSON.stringify(selection)).toEqual(both ? ["false", "true"] : []);
                }
            }
        }
    });

    it("finish comes between head and length, and shows where there's a choice", () => {
        const screw = DEFINITION.STUDIOS.screw!;
        expect(screw.inputs.map((input) => input.id)).toEqual(["vendor", "size", "head", "finish", "length", "fullyThreaded"]);
        const finish = screw.inputs[3]!;
        const generic = { vendor: "GENERIC", size: "NO_10_32", head: "BUTTON" };
        expect(finish.options.filter((option) => shows(option, generic)).map((option) => option.id)).toEqual([
            "BLACK",
            "ZINC_PLATED",
            "ALUMINUM",
            "STAINLESS"
        ]);
        const mcmaster = { vendor: "MCMASTER", size: "NO_10_32", head: "BUTTON" };
        expect(finish.options.filter((option) => shows(option, mcmaster)).map((option) => option.id)).toEqual([
            "BLACK",
            "ZINC_PLATED",
            "STAINLESS"
        ]);
    });

    it("McMaster's stainless button heads reach four inches", () => {
        const lengths = DEFINITION.SCREWS.get(["MCMASTER", "NO_10_32", "BUTTON"])!;
        const variant = new Variant("STAINLESS");
        const stainless = lengths.items().filter(([, variants]) => variants.has(variant)).map(([length]) => length as Fraction);
        expect(stainless.length).toBe(23);
        expect(stainless[stainless.length - 1]!.equals(4)).toBe(true);
        const four = lengths.get(F(4))!.get(variant)!;
        expect([four.partNumber, four.material.name, four.fullThread]).toEqual(["92949A831", "Stainless Steel", true]);
        // Generic offers every length anyone makes
        expect(DEFINITION.SCREWS.get(["GENERIC", "NO_10_32", "BUTTON"])!.has(F(7, 2))).toBe(true);
    });

    it("washer finishes", () => {
        const washers = DEFINITION.WASHERS;
        expect(washers.get(["MCMASTER", "NO_10_32", "OD_7_16_X_0_03", "BLACK"])!.stock.partNumber).toBe("96765A125");
        const plain = washers.get(["MCMASTER", "NO_10_32", "OD_7_16_X_0_03", "STAINLESS"])!;
        expect([plain.stock.partNumber, plain.stock.material.name]).toEqual(["92141A011", "Stainless Steel"]);
        // WCP's black zinc washers are its standard black, and AndyMark's zink finish is zinc plating
        expect(washers.has(["WCP", "NO_10_32", "OD_3_8_X_0_031", "BLACK"])).toBe(true);
        expect(washers.get(["ANDYMARK", "NO_10_32", "OD_3_4_X_0_062", "ZINC_PLATED"])!.stock.partNumber).toBe("am-1523");
        const records = recordsByValues(MANIFEST, "washer");
        expect(records.get(joined(["MCMASTER", "NO_10_32", "OD_7_16_X_0_03", "STAINLESS"])).name).toBe(
            "#10 Washer (7/16 in OD x 0.03 in, Stainless steel)"
        );
        // Generic makes SAE washers, in black alone, and every other one made in a size, in black and each finish it's made in
        const generic = (type: string) => DEFINITION.FRC.washerFinishes("GENERIC", "NO_10_32", type);
        expect(generic("OD_1_2_X_0_049")).toEqual(["BLACK"]);
        expect(generic("OD_7_16_X_0_03")).toEqual(["BLACK", "STAINLESS"]);
        expect(generic("OD_3_4_X_0_062")).toEqual(["BLACK", "ZINC_PLATED"]);
        const stainless = records.get(joined(["GENERIC", "NO_10_32", "OD_7_16_X_0_03", "STAINLESS"]));
        expect([stainless.material, "partNumber" in stainless]).toEqual(["Stainless Steel", false]);
        expect(records.get(joined(["GENERIC", "NO_10_32", "OD_1_2_X_0_049"])).name).toBe("#10 Washer (1/2 in OD x 0.049 in)");
    });

    it("AndyMark's washers take their stated bores", () => {
        const washers = DEFINITION.WASHERS;
        const quarter = washers.get(["ANDYMARK", "QUARTER_20", "OD_5_8_X_0_063", "ZINC_PLATED"])!;
        // FRCDesign's record names it 0.625", its outer diameter
        expect([quarter.stock.partNumber, quarter.innerDiameter]).toEqual(["am-1027", 0.281]);
        expect(washers.get(["ANDYMARK", "QUARTER_20", "OD_3_X_0_06", "ZINC_PLATED"])!.innerDiameter).toBe(0.252);
        // Bores no screw here fits are left out
        sameSet(
            washers
                .items()
                .filter(([key]) => key[0] === "ANDYMARK")
                .map(([, washer]) => washer.stock.partNumber),
            ["am-1658", "am-1523", "am-1575", "am-1628", "am-1027", "am-1421"]
        );
    });

    it.each(SETS)("lengths show only where they're made (%s)", (partSet) => {
        const screw = CATALOGS[partSet].studios.screw!;
        const length = screw.inputs.find((input) => input.id === "length")!;
        for (const [[vendor, size, head], stocked] of CATALOGS[partSet].screws) {
            const finishes = new Set(stocked.values().flatMap((variants) => variants.keys().map((variant) => variant.finish)));
            for (const finish of finishes) {
                const selection = { vendor: vendor!, size: size!, head: head!, finish };
                const shown = new Set(length.options.filter((option) => shows(option, selection)).map((option) => option.id));
                const made = new Set(
                    stocked
                        .items()
                        .filter(([, variants]) => variants.has(new Variant(finish)))
                        .map(([each]) => DEFINITION.lengthId(each))
                );
                // Hidden where there's one, like REV's zinc plated #10-32 flat heads
                expect(shown, JSON.stringify(selection)).toEqual(made.size > 1 ? made : new Set());
            }
        }
    });

    it("length names and ids", () => {
        expect(DEFINITION.lengthId(F(3, 8))).toBe("IN_0_375");
        expect(DEFINITION.lengthName(F(3, 8))).toBe("3/8 in");
        expect(DEFINITION.lengthName(F(5, 4))).toBe("1-1/4 in");
        expect(DEFINITION.lengthName(F(2))).toBe("2 in");
        expect(DEFINITION.parseInches("1-1/4").equals(F(5, 4))).toBe(true);
        expect(DEFINITION.parseInches("0.031").equals(Fraction.from("0.031"))).toBe(true);
    });

    it.each(SETS)("washers and nuts fit their screws (%s)", (partSet) => {
        const manifest = MANIFESTS[partSet];
        const byId = new Map<string, any>(manifest.sizes.map((size: any) => [size.id, size]));
        for (const washer of manifest.washers) {
            // goBILDA's M4 washers have a 4 mm bore, a slip fit
            expect(washer.innerDiameter).toBeGreaterThanOrEqual(byId.get(washer.size).majorDiameter);
            expect(washer.outerDiameter).toBeGreaterThan(washer.innerDiameter);
        }
        for (const nut of manifest.nuts) expect(nut.acrossFlats).toBeGreaterThan(byId.get(nut.size).majorDiameter);
        for (const size of manifest.sizes) {
            expect(size.tapDrillDiameter < size.majorDiameter && size.majorDiameter < size.closeClearanceDiameter).toBe(true);
            expect(size.closeClearanceDiameter).toBeLessThan(size.freeClearanceDiameter);
        }
    });

    // FRCDesignApp indexes these instead of asking Onshape, so they must be exactly what the configuration offers
    it.each(SETS.flatMap((partSet) => ["screw", "nut", "washer"].map((kind) => [partSet, kind] as const)))(
        "each configuration has one record (%s %s)",
        (partSet, kind) => {
            const records = MANIFESTS[partSet].studios[kind].records.map((record: any) => JSON.stringify(record.values));
            const combinations = CATALOGS[partSet].studios[kind]!.combinations().map((each) => JSON.stringify(each));
            expect(records.sort()).toEqual(combinations.sort());
        }
    );

    it("records name and sell each part", () => {
        const records = recordsByValues(MANIFEST, "screw");
        const mcmaster = records.get(joined(["MCMASTER", "NO_10_32", "BUTTON", "BLACK", "IN_0_5"]));
        expect(mcmaster.name).toBe("#10-32 x 1/2 in Button Head Screw");
        expect(mcmaster.vendor).toBe("McMaster-Carr");
        expect(mcmaster.partNumber).toBe("91255A265");
        expect(mcmaster.material).toBe("Steel");
        const zinc = records.get(joined(["MCMASTER", "NO_10_32", "BUTTON", "ZINC_PLATED", "IN_0_5"]));
        expect(zinc.name).toBe("#10-32 x 1/2 in Button Head Screw (Zinc plated)");
        const full = records.get(joined(["MCMASTER", "NO_8_32", "SOCKET", "BLACK", "IN_2", "true"]));
        expect([full.name, full.partNumber]).toEqual(["#8-32 x 2 in Socket Head Screw (Fully threaded)", "90044A113"]);
        expect(records.get(joined(["MCMASTER", "NO_8_32", "SOCKET", "BLACK", "IN_2", "false"])).partNumber).toBe("91251A205");
        // Generic parts have no vendor or part number
        const generic = records.get(joined(["GENERIC", "NO_10_32", "BUTTON", "BLACK", "IN_0_5"]));
        expect("vendor" in generic || "partNumber" in generic).toBe(false);
        const stainless = records.get(joined(["GENERIC", "NO_10_32", "BUTTON", "STAINLESS", "IN_0_5"]));
        expect([stainless.name, stainless.material]).toEqual(["#10-32 x 1/2 in Button Head Screw (Stainless steel)", "Stainless Steel"]);
    });
});

// The configuration rules (see docs/featurescripts/fs-cli.md's "Configured Part Studios"), checked on each studio as generated

const KINDS = ["screw", "nut", "washer"] as const;
type Kind = (typeof KINDS)[number];
const STUDIOS: [SetName, Kind][] = SETS.flatMap((partSet) => KINDS.map((kind) => [partSet, kind] as [SetName, Kind]));

function tableOf(partSet: SetName, kind: Kind): LookupTable {
    const catalog = CATALOGS[partSet];
    return { screw: catalog.screwTable, nut: catalog.nutTable, washer: catalog.washerTable }[kind];
}

function madeOf(partSet: SetName, kind: Kind): string[][] {
    const catalog = CATALOGS[partSet];
    if (kind === "screw") return catalog.records.screw!.keys().map((key) => key.slice(0, 5).map(String));
    return (kind === "nut" ? catalog.nuts : catalog.washers).keys().map((key) => [...key]);
}

/** As fasteners.fs's `resolve`: `value` where it's made, or the one option made, a size of its own set's. */
function resolve(entries: Map<string, unknown>, value: string): string | undefined {
    if (entries.has(value)) return value;
    const sets = [DEFINITION.IMPERIAL, DEFINITION.METRIC];
    const own = sets.find((sizes) => sizes.has(value));
    const options = [...entries.keys()].filter((option) => own === undefined || own.has(option));
    return options.length === 1 ? options[0] : undefined;
}

type Level = Map<string, Level>;

/** What the feature reads: both sets' parts, nested by the table's columns. */
function featureTable(kind: Kind): Level {
    const table: Level = new Map();
    for (const record of DEFINITION.ALL_RECORDS[kind]!.keys()) {
        const key = (kind === "screw" ? record.slice(0, 5) : record).map(String);
        let level = table;
        for (const option of key) {
            if (!level.has(option)) level.set(option, new Map());
            level = level.get(option)!;
        }
    }
    return table;
}

describe("fastener configuration rules", () => {
    it("each set offers its own sizes", () => {
        sameSet(DEFINITION.FRC.screws.keys().map((key) => key[1]), DEFINITION.IMPERIAL);
        sameSet(DEFINITION.FTC.screws.keys().map((key) => key[1]), DEFINITION.METRIC);
        expect(FTC_MANIFEST.sizes.map((size: any) => size.id)).toEqual(["M3", "M4"]);
        sameSet(Object.keys(DEFINITION.STUDIOS), ["screw", "nut", "washer", "rivet", "shoulderScrew"]);
        sameSet(Object.keys(FTC_DEFINITION.STUDIOS), ["screw", "nut", "washer"]);
        const retainers = (catalog: typeof DEFINITION.FRC) => new Set(catalog.retainers.keys().map((key) => joined(key.slice(1))));
        expect(retainers(DEFINITION.FRC)).toEqual(
            new Set([
                ...["MM_2", "IN_3_16", "IN_3_8", "IN_1_2"].map((size) => joined(["E_CLIP", size])),
                joined(["RETAINING_RING", "IN_3_8"]),
                joined(["RETAINING_RING", "IN_1_2"])
            ])
        );
        expect(retainers(DEFINITION.FTC)).toEqual(new Set([joined(["E_CLIP", "MM_8"]), joined(["E_CLIP", "MM_12"])]));
    });

    // Released beside the shafts, so the fasteners' manifests hold no retainer
    it.each([
        ["retainers", "frc"],
        ["ftcRetainers", "ftc"]
    ] as const)("retainers are part sets of their own (%s)", (partSet, catalog) => {
        const definition = RETAINER_DEFINITIONS[partSet]!;
        expect(Object.keys(definition.STUDIOS)).toEqual(["retainer"]);
        expect(definition.STUDIOS.retainer).toBe(CATALOGS[catalog].studios.retainer);
        const entries = Object.entries(definition.EXPORTS);
        expect(entries).toHaveLength(1);
        const [name, text] = entries[0]!;
        const manifest = JSON.parse(text);
        expect(name).toBe(`${partSet}.gen.json`);
        expect(JSON.parse(read(name))).toEqual(manifest);
        expect(Object.keys(manifest.studios)).toEqual(["retainer"]);
        expect(manifest.studios.retainer.records.length).toBe(CATALOGS[catalog].records.retainer!.size);
        expect(Object.values(MANIFESTS).every((each) => !("retainer" in each.studios))).toBe(true);
    });

    it("each studio keeps to the configuration rules", () => {
        // What `fs build` and `fs release` check before they send anything to Onshape
        for (const [partSet, kind] of STUDIOS) expect(CATALOGS[partSet].studios[kind]!.problems()).toEqual([]);
    });

    it("an input shows only with a choice of options", () => {
        for (const [partSet, kind] of STUDIOS) {
            const studio = CATALOGS[partSet].studios[kind]!;
            for (const combination of studio.combinations()) {
                for (const input of studio.configuredInputs()) {
                    const shown = input.options
                        .filter((option) => inputShows(input, combination) && shows(option, combination))
                        .map((option) => option.id);
                    const where = JSON.stringify([input.id, combination]);
                    if (!input.showsOne) expect(shown.length, where).not.toBe(1);
                    expect(input.id in combination, where).toBe(shown.length > 0);
                }
            }
        }
    });

    it("a hidden input has one option made where it's hidden", () => {
        // So the feature resolves it to that one, whatever value Onshape's configuration holds
        for (const [partSet, kind] of STUDIOS) {
            const table = tableOf(partSet, kind);
            const made = madeOf(partSet, kind);
            for (const key of made) {
                const shown = table.shown(key);
                table.ids.forEach((id, index) => {
                    if (id in shown) return;
                    const before = joined(key.slice(0, index));
                    const options = new Set(made.filter((other) => joined(other.slice(0, index)) === before).map((other) => other[index]));
                    expect(options, JSON.stringify([id, key])).toEqual(new Set([key[index]]));
                });
            }
        }
    });

    it("the feature resolves whatever a hidden input holds", () => {
        // From the tables both sets share: a hidden input holds any option of its studio's, or a fixed one its default
        for (const [partSet, kind] of STUDIOS) {
            const studio = CATALOGS[partSet].studios[kind]!;
            const table = tableOf(partSet, kind);
            const inputs = new Map(studio.inputs.map((input) => [input.id, input]));
            const tables = featureTable(kind);
            for (const key of madeOf(partSet, kind)) {
                const shown = table.shown(key);
                table.ids.forEach((id, index) => {
                    if (id in shown) return;
                    const input = inputs.get(id)!;
                    const held = input.fixed ? [input.defaultOption] : input.options.map((option) => option.id);
                    for (const value of held) {
                        let level = tables;
                        key.forEach((option, column) => {
                            const resolved = resolve(level, column === index ? value : option);
                            expect(resolved, JSON.stringify([id, value, key])).toBe(option);
                            level = level.get(resolved!)!;
                        });
                    }
                });
            }
        }
    });

    it("every option is controlled by a rule", () => {
        // Onshape hides every option no rule controls, once an input has any rule
        for (const [partSet, kind] of STUDIOS) {
            for (const parameter of CATALOGS[partSet].studios[kind]!.configurationBody().configurationParameters) {
                const rules = parameter.enumOptionVisibilityConditions?.visibilityConditions ?? [];
                if (rules.length) {
                    const controlled = new Set(rules.flatMap((rule: any) => rule.controlledOptions));
                    expect(controlled, parameter.parameterId).toEqual(new Set(parameter.options.map((option: any) => option.option)));
                }
            }
        }
    });

    it("each default shows with the others", () => {
        // Onshape refuses a configuration whose default hides an input's default while it shows others
        for (const [partSet, kind] of STUDIOS) {
            const studio = CATALOGS[partSet].studios[kind]!;
            const selection: Record<string, string> = {};
            for (const input of studio.configuredInputs()) {
                const shown = input.options
                    .filter((option) => inputShows(input, selection) && shows(option, selection))
                    .map((option) => option.id);
                if (shown.length) {
                    expect(shown, input.id).toContain(input.defaultOption);
                    selection[input.id] = input.defaultOption;
                }
            }
            expect(studio.combinations()).toContainEqual(selection);
        }
    });

    it("defaults", () => {
        expect(DEFINITION.STUDIOS.screw!.defaults()).toEqual({
            vendor: "MCMASTER",
            size: "NO_10_32",
            head: "BUTTON",
            finish: "BLACK",
            length: "IN_0_5",
            fullyThreaded: "false"
        });
        expect(DEFINITION.STUDIOS.nut!.defaults()).toEqual({ vendor: "MCMASTER", size: "NO_10_32", type: "NYLOCK" });
        expect(DEFINITION.STUDIOS.washer!.defaults()).toEqual({
            vendor: "MCMASTER",
            size: "NO_10_32",
            type: "OD_7_16_X_0_03",
            finish: "STAINLESS"
        });
    });

    it("FRC's nuts are McMaster-Carr's and the stores', and Generic's of the same", () => {
        expect(DEFINITION.STUDIOS.nut!.inputs[0]!.options.map((option) => option.id)).toEqual(["GENERIC", "MCMASTER", "REV", "WCP", "ANDYMARK"]);
        const made = (vendor: string) => DEFINITION.FRC.nuts.keys().filter((key) => key[0] === vendor).map((key) => joined(key.slice(1)));
        expect(made("GENERIC")).toEqual(made("MCMASTER"));
        const generic = recordsByValues(MANIFEST, "nut").get(joined(["GENERIC", "NO_10_32", "NYLOCK"]));
        expect([generic.name, "vendor" in generic, "partNumber" in generic]).toEqual(["#10-32 Nylock Nut", false, false]);
        // REV makes one nut, so its size and type are fixed
        const nuts = recordsByValues(MANIFEST, "nut");
        const rev = nuts.get(joined(["REV"]));
        expect([rev.name, rev.partNumber, rev.url]).toEqual(["#10-32 Thin Nylock Nut", "REV-29-1016-PK100", "https://www.revrobotics.com/rev-29-1016/"]);
        expect(nuts.get(joined(["WCP", "NO_8_32"])).partNumber).toBe("WCP-0325");
        expect(nuts.get(joined(["ANDYMARK", "NO_10_32", "NYLOCK"])).partNumber).toBe("am-1042");
        // AndyMark's are as tall as its store says, and McMaster-Carr's where it doesn't
        const height = (vendor: string, size: string, type: string) => Number(DEFINITION.nutDimensions(vendor, size, type).height);
        expect(height("ANDYMARK", "NO_10_32", "NYLOCK")).toBe(0.249);
        expect(height("ANDYMARK", "QUARTER_20", "NYLOCK")).toBe(height("MCMASTER", "QUARTER_20", "NYLOCK"));
    });

    // FRCDesignApp fastens to a generated studio's connectors by the ids the manifest names, so its feature makes each
    // once, and no other
    it.each([...KINDS, "shoulderScrew"])("each feature makes the mate connectors its studio names (%s)", (kind) => {
        const studio = DEFINITION.STUDIOS[kind]!;
        const code = read("fasteners.fs");
        const start = code.indexOf(`export const ${studio.feature} = defineFeature(`);
        expect(start).toBeGreaterThanOrEqual(0);
        const end = code.indexOf("\n    });\n", start);
        const body = code.slice(start, end);
        const named = [studio.mateConnector, studio.topMateConnector, studio.bottomMateConnector].filter(Boolean) as string[];
        const count = (text: string) => body.split(text).length - 1;
        expect(count("opMateConnector(") + count("addSeatMateConnector(")).toBe(named.length);
        for (const id of named) expect(body).toContain(`id + "${id}"`);
        expect(body.includes("for (") || body.includes("while (")).toBe(false);
    });
});

describe("rivets", () => {
    const INCH = 0.0254;

    it("lists every grip of every size, longer than its grip by the tail", () => {
        expect(MANIFEST.rivetSizes.map((size: any) => size.id)).toEqual(["IN_1_8", "IN_5_32", "IN_3_16"]);
        const sizes = new Map<string, any>(MANIFEST.rivetSizes.map((size: any) => [size.id, size]));
        for (const rivet of MANIFEST.rivets) {
            const size = sizes.get(rivet.size);
            for (const grip of rivet.grips) {
                expect(grip.minGrip).toBeLessThan(grip.maxGrip);
                expect(grip.length).toBeCloseTo(grip.maxGrip + size.diameter, 9);
            }
            expect(size.holeDiameter).toBeGreaterThan(size.diameter);
        }
        const generic = MANIFEST.rivets.filter((rivet: any) => rivet.vendor === "GENERIC");
        expect(generic.map((rivet: any) => `${rivet.size} ${rivet.head} ${rivet.material}`)).toEqual(
            ["IN_1_8", "IN_5_32", "IN_3_16"].flatMap((size) =>
                ["DOME", "COUNTERSUNK"].flatMap((head) => ["ALUMINUM", "STEEL"].map((material) => `${size} ${head} ${material}`))
            )
        );
        for (const rivet of generic) {
            // As long as the longest any vendor sells in the size
            const longer = ["GRIP_5_8", "GRIP_3_4", "GRIP_7_8", "GRIP_1_1", "GRIP_9_8", "GRIP_5_4"];
            const count = { IN_1_8: 3, IN_5_32: 0, IN_3_16: 6 }[rivet.size as string];
            expect(rivet.grips.map((grip: any) => grip.id)).toEqual([
                ...["GRIP_1_8", "GRIP_3_16", "GRIP_1_4", "GRIP_3_8", "GRIP_1_2"],
                ...longer.slice(0, count)
            ]);
            for (const [shorter, longer] of rivet.grips.slice(1).map((grip: any, i: number) => [rivet.grips[i], grip])) {
                expect(longer.minGrip).toBeCloseTo(shorter.maxGrip, 9);
            }
        }
        expect(sizes.get("IN_3_16").holeDiameter).toBeCloseTo(0.191 * INCH, 9);
    });

    it("has a dome head and a 120 degree countersunk head in every size", () => {
        const heads = new Map<string, any>(MANIFEST.rivetHeads.map((head: any) => [head.id, head]));
        expect([...heads.keys()]).toEqual(["DOME", "COUNTERSUNK"]);
        for (const size of MANIFEST.rivetSizes) {
            expect(heads.get("DOME").sizes[size.id].countersunk).toBe(false);
            const countersunk = heads.get("COUNTERSUNK").sizes[size.id];
            expect(countersunk.countersunk).toBe(true);
            expect(countersunk.height).toBeCloseTo((countersunk.diameter - size.diameter) / 2 / Math.tan(Math.PI / 3), 9);
        }
        expect(heads.get("COUNTERSUNK").sizes.IN_3_16.diameter).toBeCloseTo(0.348 * INCH, 9);
    });

    it("sells each vendor's rivets in the grips its store lists, Vendor first", () => {
        const vendors = MANIFEST.rivets.filter((rivet: any) => rivet.vendor !== "GENERIC");
        expect(vendors.map((rivet: any) => `${rivet.vendor} ${rivet.size} ${rivet.head} ${rivet.material}`)).toEqual([
            "MCMASTER IN_1_8 DOME ALUMINUM",
            "MCMASTER IN_1_8 DOME STEEL",
            "MCMASTER IN_1_8 COUNTERSUNK ALUMINUM",
            "MCMASTER IN_1_8 COUNTERSUNK STEEL",
            "MCMASTER IN_5_32 DOME ALUMINUM",
            "MCMASTER IN_5_32 DOME STEEL",
            "MCMASTER IN_5_32 COUNTERSUNK ALUMINUM",
            "MCMASTER IN_5_32 COUNTERSUNK STEEL",
            "MCMASTER IN_3_16 DOME ALUMINUM",
            "MCMASTER IN_3_16 DOME STEEL",
            "MCMASTER IN_3_16 COUNTERSUNK ALUMINUM",
            "MCMASTER IN_3_16 COUNTERSUNK STEEL",
            "REV IN_3_16 DOME ALUMINUM",
            "WCP IN_5_32 DOME ALUMINUM",
            "WCP IN_3_16 DOME ALUMINUM",
            "ANDYMARK IN_1_8 DOME ALUMINUM",
            "ANDYMARK IN_1_8 DOME STEEL",
            "ANDYMARK IN_3_16 DOME ALUMINUM",
            "ANDYMARK IN_3_16 DOME STEEL"
        ]);
        const records = MANIFEST.studios.rivet.records;
        // A value a vendor makes alone is left out of its record's
        const record = (vendor: string, size: string, grip: string, head = "DOME", material = "ALUMINUM") =>
            records.find(
                (each: any) =>
                    (each.values.vendor ?? "GENERIC") === vendor &&
                    (each.values.size ?? "IN_3_16") === size &&
                    (each.values.head ?? "DOME") === head &&
                    (each.values.material ?? "ALUMINUM") === material &&
                    each.values.grip === grip
            );
        const byPart = (partNumber: string) => records.find((each: any) => each.partNumber === partNumber);
        expect(record("GENERIC", "IN_3_16", "GRIP_1_4")).toMatchObject({
            name: "3/16 in Rivet (3/16 to 1/4 in grip)",
            material: "Aluminum - 5052"
        });
        expect(record("GENERIC", "IN_3_16", "GRIP_9_8").name).toBe("3/16 in Rivet (1 to 1-1/8 in grip)");
        expect(record("MCMASTER", "IN_3_16", "GRIP_876_1000")).toMatchObject({
            name: "3/16 in Rivet (0.876 to 1.000 in grip)",
            partNumber: "97447A072",
            url: "https://www.mcmaster.com/97447A072/"
        });
        expect(record("WCP", "IN_3_16", "GRIP_125_250")).toMatchObject({
            name: "3/16 in Rivet (0.125 to 0.250 in grip)",
            partNumber: "WCP-0449"
        });
        expect(record("REV", "IN_3_16", "GRIP_251_375").partNumber).toBe("REV-29-2972-PK100");
        // AndyMark sells this grip in aluminum and steel, and two 3/16 in grips in steel alone
        expect(record("ANDYMARK", "IN_1_8", "GRIP_251_312")).toMatchObject({ partNumber: "am-1363", material: "Aluminum - 5052" });
        expect(byPart("am-1471")).toMatchObject({ name: "1/8 in Rivet (0.251 to 0.312 in grip, Steel)", material: "Carbon Steel" });
        expect(record("ANDYMARK", "IN_3_16", "GRIP_126_250", "DOME", "STEEL")).toMatchObject({ partNumber: "am-1226", material: "Carbon Steel" });
        expect(record("MCMASTER", "IN_3_16", "GRIP_188_250", "COUNTERSUNK", "ALUMINUM")).toMatchObject({
            name: "3/16 in Countersunk Rivet (0.188 to 0.250 in grip)",
            partNumber: "97447A230"
        });
        expect(record("MCMASTER", "IN_3_16", "GRIP_063_125", "COUNTERSUNK", "STEEL")).toMatchObject({
            name: "3/16 in Countersunk Rivet (0.063 to 0.125 in grip, Steel)",
            partNumber: "97519A234",
            material: "Carbon Steel"
        });
        // WCP's structural rivets are another kind
        expect(records.some((each: any) => each.partNumber === "WCP-0452")).toBe(false);
    });

    it("is FRC's alone", () => {
        expect(FTC_MANIFEST.rivets ?? []).toEqual([]);
        expect(FTC_MANIFEST.studios.rivet).toBeUndefined();
    });
});

describe("shoulder screws", () => {
    const records = MANIFEST.studios.shoulderScrew.records;
    const byPart = (partNumber: string) => records.find((each: any) => each.partNumber === partNumber);

    it("sells each part once, under its own part number", () => {
        const partNumbers = records.map((each: any) => each.partNumber);
        expect(partNumbers.every(Boolean)).toBe(true);
        expect(new Set(partNumbers).size).toBe(partNumbers.length);
    });

    it("offers every shoulder screw FRCDesign has a part number for", () => {
        const group = JSON.parse(read("vendor/frcdesign-shoulder-screws.json"));
        const partNumbers = JSON.stringify(group).match(/\b\d{5}A\d{3}\b|\bWCP-\d{4}\b/g)!;
        expect(partNumbers.length).toBeGreaterThan(0);
        expect([...new Set(partNumbers)].filter((each) => !byPart(each))).toEqual([]);
    });

    it("names each by its head, and its stainless steel", () => {
        expect(byPart("91259A542")).toMatchObject({ name: "1/4 x 1 in Shoulder Screw (#10-24)", material: "Steel" });
        expect(byPart("90337A196")).toMatchObject({
            name: "1/4 x 1/2 in Low Profile Shoulder Screw (#10-32, Stainless steel)",
            material: "Stainless Steel"
        });
        expect(byPart("WCP-0574").name).toBe("6 x 4 mm Ultra Low Profile Shoulder Screw (#8-32)");
        expect(byPart("am-1617").name).toBe("3/8 x 3/8 in Shoulder Screw (5/16-18)");
    });

    it("prefers McMaster-Carr's standard thread length to its short one", () => {
        const threadLength = (partNumber: string) =>
            DEFINITION.SHOULDER_SCREWS.values().find((screw) => screw.stock.partNumber === partNumber)?.threadLength;
        expect(threadLength("91259A542")).toBe(3 / 8);
        expect(threadLength("94361A112")).toBe(5 / 32);
        const half = DEFINITION.SHOULDER_SCREWS.get(["MCMASTER", "IN_1_4", "STANDARD", "NO_10_32", "IN_0_5"])!;
        expect(half.stock.partNumber).toMatch(/^91259A/);
        expect(half.threadLength).toBe(1 / 4);
    });

    it("is FRC's alone", () => {
        expect(FTC_MANIFEST.studios.shoulderScrew).toBeUndefined();
    });
});

// FTC's metric catalog (docs/featurescripts/ftc-fasteners.md)

describe("FTC fasteners", () => {
    it("McMaster-Carr's metric screws take the cheapest small pack", () => {
        const socket = DEFINITION.FTC.screws.get(["MCMASTER", "M4", "SOCKET"])!;
        // 18-8 M4 x 10: its imported small pack, not its 2,000
        expect(socket.get(new Millimeters(10))!.get(new Variant("STAINLESS"))!.partNumber).toBe("91292A116");
        // Black oxide M4 x 10 is sold made in the United States alone
        expect(socket.get(new Millimeters(10))!.get(new Variant("BLACK"))!.partNumber).toBe("91290A144");
        // Its M3 x 8 black oxide imported pack costs less than its United States one
        const m3 = DEFINITION.FTC.screws.get(["MCMASTER", "M3", "SOCKET"])!;
        expect(m3.get(new Millimeters(8))!.get(new Variant("BLACK"))!.partNumber).toBe("91290A400");
    });

    it("McMaster-Carr's lengths sold both ways offer full threading", () => {
        const socket = DEFINITION.FTC.screws.get(["MCMASTER", "M4", "SOCKET"])!;
        const both = socket.get(new Millimeters(30))!;
        expect(both.get(new Variant("BLACK"))!.partNumber).toBe("91290A639");
        expect(both.get(new Variant("BLACK", true))!.partNumber).toBe("91290A172");
        // Sold one way, it's the standard, and says whether it's threaded its whole length
        expect(socket.get(new Millimeters(25))!.get(new Variant("STAINLESS"))!.fullThread).toBe(true);
        expect(socket.get(new Millimeters(30))!.get(new Variant("STAINLESS"))!.fullThread).toBe(false);
    });

    it("goBILDA's screws are threaded their whole length but its longest", () => {
        const socket = DEFINITION.FTC.screws.get(["GOBILDA", "M4", "SOCKET"])!;
        expect(socket.get(new Millimeters(60))!.get(new Variant("ZINC_PLATED"))!.fullThread).toBe(true);
        expect(socket.get(new Millimeters(75))!.get(new Variant("ZINC_PLATED"))!.fullThread).toBe(false);
        expect(socket.get(new Millimeters(10))!.get(new Variant("ZINC_PLATED"))!.partNumber).toBe("2800-0004-0010");
    });

    it("AndyMark's metric screws come from its store", () => {
        const metric = DEFINITION.metricStoreScrew;
        const product = (title: string, sku: string) => ({ store: "andymark.com", title, sku, url: "https://andymark.com/products/x" });
        const screw = metric(product("M4-0.7 x 10 mm Socket Head Cap Screw", "am-1264"))!;
        expect([screw.key, screw.length, screw.variant]).toEqual([
            ["ANDYMARK", "M4", "SOCKET"],
            new Millimeters(10),
            new Variant("ZINC_PLATED")
        ]);
        // Its titles leave its black and stainless out, and its M4 flat heads take a Phillips driver
        expect(metric(product("M4-0.7 x 55 mm Socket Head Cap Screw", "am-1251"))!.variant).toEqual(new Variant("BLACK"));
        expect(metric(product("M3-0.5 x 45 mm Socket Head Cap Screw", "am-1659"))!.stock.material.name).toBe("Stainless Steel");
        expect(metric(product("M4-0.7 x 8 mm Flat Head Cap Screw", "am-1788"))).toBeNull();
        const patched = metric(product("M3-0.5 x 5 mm Zinc Flat Head Cap Screw with Nylon Patch", "am-1724"))!;
        expect(patched.hasPatch).toBe(true);
        expect(patched.key).toEqual(["ANDYMARK", "M3", "FLAT"]);
        expect(metric(product("M3-0.5 x 12 mm Phillips Pan Head Screw", "am-1557"))).toBeNull();
    });

    it("FTC screws name their finish, but Generic's stainless", () => {
        const records = recordsByValues(FTC_MANIFEST, "screw");
        expect(records.get(joined(["MCMASTER", "M4", "SOCKET", "STAINLESS", "MM_10"])).name).toBe(
            "M4 x 10 mm Socket Head Screw (Stainless steel)"
        );
        const full = records.get(joined(["MCMASTER", "M4", "SOCKET", "BLACK", "MM_30", "true"]));
        expect([full.name, full.partNumber]).toEqual(["M4 x 30 mm Socket Head Screw (Black, fully threaded)", "91290A172"]);
        expect(records.get(joined(["GENERIC", "M4", "SOCKET", "STAINLESS", "MM_10"])).name).toBe("M4 x 10 mm Socket Head Screw");
        expect(records.get(joined(["GENERIC", "M4", "SOCKET", "BLACK", "MM_10"])).name).toBe("M4 x 10 mm Socket Head Screw (Black)");
        // REV makes M3 hex heads alone, so its size and head are fixed
        const rev = records.get(joined(["REV", "MM_8"]));
        expect([rev.name, rev.partNumber]).toEqual(["M3 x 8 mm Hex Head Screw (Zinc plated)", "REV-41-1359"]);
    });

    it("FTC nuts and washers come in finishes", () => {
        const nuts = recordsByValues(FTC_MANIFEST, "nut");
        expect(nuts.get(joined(["MCMASTER", "M4", "NYLOCK", "ZINC_PLATED"])).partNumber).toBe("90576A103");
        expect(nuts.get(joined(["MCMASTER", "M4", "NYLOCK", "STAINLESS"])).name).toBe("M4 Nylock Nut (Stainless steel)");
        // goBILDA makes M4 alone
        expect(nuts.get(joined(["GOBILDA", "SQUARE"])).partNumber).toBe("2803-0007-0007");
        // Generic's nuts have no vendor or part number, in every type and finish a vendor makes
        const generic = nuts.get(joined(["GENERIC", "M3", "HEX", "ZINC_PLATED"]));
        expect(generic.name).toBe("M3 Hex Nut");
        expect(nuts.get(joined(["GENERIC", "M3", "HEX", "STAINLESS"])).material).toBe("Stainless Steel");
        expect(nuts.has(joined(["GENERIC", "M4", "SQUARE"])) && nuts.has(joined(["GENERIC", "M3", "THIN_HEX"]))).toBe(true);
        expect("partNumber" in generic || "vendor" in generic).toBe(false);
        const washers = recordsByValues(FTC_MANIFEST, "washer");
        expect(washers.get(joined(["MCMASTER", "M3", "BLACK"])).partNumber).toBe("98269A420");
        expect(washers.get(joined(["GENERIC", "M4", "MM_9_X_0_9", "STAINLESS"])).name).toBe("M4 Washer (9 mm OD x 0.9 mm, Stainless steel)");
        expect(DEFINITION.FTC.studios.washer!.defaults()).toEqual({
            vendor: "GENERIC",
            size: "M4",
            type: "MM_9_X_0_8",
            finish: "ZINC_PLATED"
        });
        // REV makes one washer, so its size is fixed
        expect(washers.get(joined(["REV"])).name).toBe("M3 Washer (7 mm OD x 0.5 mm, Stainless steel)");
        // FRC's nuts come in one finish, so their configuration doesn't ask
        expect(MANIFEST.studios.nut.records.every((record: any) => !("finish" in record.values))).toBe(true);
    });

    it("FTC defaults and finishes are cheapest first", () => {
        const studios = DEFINITION.FTC.studios;
        expect(studios.screw!.defaults()).toEqual({
            vendor: "GENERIC",
            size: "M4",
            head: "SOCKET",
            finish: "STAINLESS",
            length: "MM_10",
            fullyThreaded: "false"
        });
        expect(studios.nut!.defaults()).toEqual({ vendor: "GENERIC", size: "M4", type: "NYLOCK", finish: "ZINC_PLATED" });
        const finish = studios.screw!.inputs.find((input) => input.id === "finish")!;
        expect(finish.options.map((option) => option.id)).toEqual(["STAINLESS", "ZINC_PLATED", "BLACK"]);
        const nutFinish = studios.nut!.inputs.find((input) => input.id === "finish")!;
        expect(nutFinish.options.map((option) => option.id)).toEqual(["ZINC_PLATED", "STAINLESS", "BLACK"]);
        expect(FTC_MANIFEST.vendors.map((vendor: any) => vendor.id)).toEqual(["GENERIC", "MCMASTER", "GOBILDA", "REV", "ANDYMARK"]);
    });

    it("metric flat heads sit in 90 degree countersinks", () => {
        const heads = new Map<string, any>(FTC_MANIFEST.heads.map((head: any) => [head.id, head]));
        expect(heads.get("FLAT").sizes.M4).toEqual({ diameter: 0.008, height: 0.0023, countersunk: true });
        expect(DEFINITION.HEADS.M4!.FLAT!.countersinkAngle).toBe(90);
        expect(DEFINITION.HEADS.NO_10_32!.FLAT!.countersinkAngle).toBe(82);
    });
});

describe("hardware manifest", () => {
    const partNumbers = (exported: Record<string, string>, studio: string): (string | undefined)[] => {
        const [text] = Object.values(exported);
        return JSON.parse(text!).studios[studio].records.map((record: any) => record.partNumber);
    };

    it("makes the parts of FRCDesign's it replaces, by the same part numbers", () => {
        expect(partNumbers(HARDWARE.EXPORTS, "shaftEndScrew")).toEqual(
            expect.arrayContaining(["REV-21-2805", "REV-21-3741", "WCP-0571", "WCP-1740", "WCP-2397", "WCP-2404"])
        );
        expect(partNumbers(HARDWARE.EXPORTS, "insert")).toEqual(
            expect.arrayContaining(["WCP-0297", "WCP-0305", "WCP-0306", "WCP-0469", "WCP-0470", "TTB-0074", "94459A250", "94459A390"])
        );
        expect(partNumbers(HARDWARE.EXPORTS, "tubeNut")).toEqual(
            expect.arrayContaining(["REV-21-2382", "REV-21-2383", "WCP-0428", "WCP-0431", "WCP-1187", "WCP-1190"])
        );
        expect(partNumbers(HARDWARE.EXPORTS, "rodEnd")).toEqual(["REV-21-2596", "REV-21-2597", "WCP-0019", "WCP-0020"]);
        expect(partNumbers(CAM_FOLLOWERS.EXPORTS, "camFollower")).toContain("WCP-2073");
    });

    it("each studio's configuration makes only its records", () => {
        for (const [studios, records] of [
            [HARDWARE.STUDIOS, HARDWARE.RECORDS],
            [CAM_FOLLOWERS.STUDIOS, CAM_FOLLOWERS.RECORDS]
        ] as const) {
            for (const [name, studio] of Object.entries(studios as Record<string, ConfiguredStudio>)) {
                expect(studio.problems()).toEqual([]);
                expect(studio.combinations()).toHaveLength((records as Record<string, { size: number }>)[name]!.size);
            }
        }
    });
});
