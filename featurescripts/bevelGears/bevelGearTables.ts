/**
 * FRCDesign's library bevel gears, generated for FRCDesignApp: each vendor's straight bevel gears (see bevelGears.md). Run
 * `npm run fs -- gen` after editing it.
 *
 * `CATALOG` is what each vendor lists, `vendor/bevel-gears.json` what its STEP file measures, and `lib/bodies.ts` its body
 * round its teeth.
 *
 * The studio asks Vendor, Bore and Teeth, each shown only where more than one is made with the choices before it
 * (`LookupTable`). Teeth names a gear's material, pitch and ratio too: `15T Steel (12 DP, 3:1)`.
 */

import { ConfiguredStudio, LookupTable, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { fsFields as fields, type Key, keyOf, listInput, nested, partManifest, studiosManifest, vendorsManifest } from "../../fs/src/cli/part-sets.ts";
import { discontinuedParts, productPages } from "../../fs/src/cli/stores.ts";
import { Enum, inch, number, string } from "../../fs/src/cli/tables.ts";
import { vendorEnum, type VendorId, VENDORS } from "../../fs/src/cli/vendors.ts";
import { dirname, join } from "../../fs/src/util/path.ts";
import { KeyMap, pyRound } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { boreEnum } from "../core/lib/bores.ts";
import { BODIES } from "./lib/bodies.ts";

const FOLDER = dirname(modulePath(import.meta.url));
const productPage = productPages(definitionFiles(), dirname(FOLDER));

const BevelGearVendor = vendorEnum("BevelGearVendor", ["WCP", "ANDYMARK", "THRIFTYBOT"]);
const BevelGearBore = boreEnum("BevelGearBore", ["HEX_3_8", "ROUNDED_HEX_3_8", "HEX_1_2", "KEY_8MM", "ROUND_1", "ROUND_3_4"]);
const BevelGearMaterial = new Enum("BevelGearMaterial", ["ALUMINUM", "STEEL"], { ALUMINUM: "Aluminum", STEEL: "Steel" });

/** A bevel gear as its vendor lists it. Its pitch is a diametral pitch (`dp`, teeth per inch) or a module (mm). */
export interface Listing {
    vendor: VendorId;
    partNumber: string;
    title: string;
    teeth: number;
    /** The teeth of the gear it meshes with, at a right angle */
    mateTeeth: number;
    pitch: { dp: number } | { module: number };
    bore: string;
    material: "ALUMINUM" | "STEEL";
    /** What its vendor publishes it weighs. WCP publishes none */
    pounds?: number;
    /** Which of two alike it is, where a vendor sells both */
    version?: string;
    /** Where it's sold, if not on a page of its own */
    url?: string;
}

const listing = (
    vendor: VendorId,
    partNumber: string,
    title: string,
    teeth: number,
    mateTeeth: number,
    pitch: Listing["pitch"],
    bore: string,
    material: Listing["material"],
    rest: Pick<Listing, "pounds" | "version" | "url"> = {}
): Listing => ({ vendor, partNumber, title, teeth, mateTeeth, pitch, bore, material, ...rest });

// Each sells two gears
const THRIFTY_PAIR = "https://www.thethriftybot.com/products/15t-45t-bevel-gear-pair-set-1-25-module";
const THRIFTY_SWERVE_KIT = "https://www.thethriftybot.com/products/thrifty-swerve-bevel-gear-kit";

/** Every bevel gear each vendor lists, as its listing names it. */
export const CATALOG: Listing[] = [
    // https://wcproducts.com/products/bevel-gears
    listing("WCP", "WCP-0751", '15t Steel Bevel Gear (12 DP, 3/8" Hex Bore)', 15, 15, { dp: 12 }, "HEX_3_8", "STEEL"),
    listing("WCP", "WCP-2140", '15t 1:1 Steel Bevel Gear (15t:15t, 12 DP, 1/2" Hex Bore)', 15, 15, { dp: 12 }, "HEX_1_2", "STEEL"),
    listing("WCP", "WCP-2141", '15t 1:1 Aluminum Bevel Gear (15t:15t, 12 DP, 1/2" Hex Bore)', 15, 15, { dp: 12 }, "HEX_1_2", "ALUMINUM"),
    listing("WCP", "WCP-2437", '15t 2:1 Steel Bevel Gear (15t:30t, 12 DP, 1/2" Hex Bore)', 15, 30, { dp: 12 }, "HEX_1_2", "STEEL"),
    listing("WCP", "WCP-2438", '30t 2:1 Steel Bevel Gear (15t:30t, 12 DP, 1/2" Hex Bore)', 30, 15, { dp: 12 }, "HEX_1_2", "STEEL"),
    listing("WCP", "WCP-2439", '30t 2:1 Aluminum Bevel Gear (15t:30t, 12 DP, 1/2" Hex Bore)', 30, 15, { dp: 12 }, "HEX_1_2", "ALUMINUM"),
    listing("WCP", "WCP-2440", '15t 3:1 Steel Bevel Gear (15t:45t, 12 DP, 1/2" Hex Bore)', 15, 45, { dp: 12 }, "HEX_1_2", "STEEL"),
    listing("WCP", "WCP-2441", '45t 3:1 Steel Bevel Gear (15t:45t, 12 DP, 1/2" Hex Bore)', 45, 15, { dp: 12 }, "HEX_1_2", "STEEL"),
    listing("WCP", "WCP-2442", '45t 3:1 Aluminum Bevel Gear (15t:45t, 12 DP, 1/2" Hex Bore)', 45, 15, { dp: 12 }, "HEX_1_2", "ALUMINUM"),
    listing("WCP", "WCP-0233", '45t Steel Bevel Gear (1.5 Module, 1" Round Bore)', 45, 15, { module: 1.5 }, "ROUND_1", "STEEL"),
    listing("WCP", "WCP-0453", '45t Aluminum Bevel Gear (1.5 Module, 1" Round Bore)', 45, 15, { module: 1.5 }, "ROUND_1", "ALUMINUM"),
    listing("WCP", "WCP-0276", '15t Steel Bevel Gear (1.5 Module, 3/8" Hex Bore)', 15, 45, { module: 1.5 }, "HEX_3_8", "STEEL"),
    listing("WCP", "WCP-1114", "45t Steel Bevel Gear (1.25 Module, Round Bore)", 45, 15, { module: 1.25 }, "ROUND_3_4", "STEEL"),
    // https://andymark.com/search?q=bevel+gear: those with STEP files (not SDS's gears, or am-4826)
    listing("ANDYMARK", "am-4869", "20 Tooth 1.5 Module 3/8 in. Hex Bore Steel Bevel Gear", 20, 20, { module: 1.5 }, "HEX_3_8", "STEEL", { pounds: 0.065 }),
    listing("ANDYMARK", "am-2620", "40 Tooth 1.25 Module 0.375 in. Hex Bore Steel Bevel Gear", 40, 20, { module: 1.25 }, "HEX_3_8", "STEEL", { pounds: 0.4 }),
    listing("ANDYMARK", "am-2621", "20 Tooth 1.25 Module 8 mm Round Bore Steel Bevel Gear", 20, 40, { module: 1.25 }, "KEY_8MM", "STEEL", { pounds: 0.3 }),
    listing("ANDYMARK", "am-3772", "20 Tooth 1.25 Module 0.5 in. Hex Bore Steel Miter Gear", 20, 20, { module: 1.25 }, "HEX_1_2", "STEEL", { pounds: 0.06 }),
    listing("ANDYMARK", "am-3776", "20 Tooth 1.25 Module 8 mm Round Bore Steel Miter Gear", 20, 20, { module: 1.25 }, "KEY_8MM", "STEEL", { pounds: 0.09 }),
    // Its STEP files are in the Google Drive folder its page links, and Thrifty Swerve's (v2) in that module's
    listing("THRIFTYBOT", "TTB-S-015", '15t v1 Steel Bevel Gear (1.25 Module, 3/8" Hex Bore)', 15, 45, { module: 1.25 }, "ROUNDED_HEX_3_8", "STEEL", { pounds: 0.03, version: "v1", url: THRIFTY_PAIR }),
    listing("THRIFTYBOT", "TTB-S-016", '45t v1 Steel Bevel Gear (1.25 Module, 1" Round Bore)', 45, 15, { module: 1.25 }, "ROUND_1", "STEEL", { pounds: 0.14, version: "v1", url: THRIFTY_PAIR }),
    listing("THRIFTYBOT", "TTB-S-07", '45t v2 Steel Bevel Gear (1.25 Module, 1" Round Bore)', 45, 15, { module: 1.25 }, "ROUND_1", "STEEL", { version: "v2", url: THRIFTY_SWERVE_KIT }),
    listing("THRIFTYBOT", "TTB-S-08", '15t v2 Steel Bevel Gear (1.25 Module, 3/8" Hex Bore)', 15, 45, { module: 1.25 }, "ROUNDED_HEX_3_8", "STEEL", { version: "v2", url: THRIFTY_SWERVE_KIT })
];

/** Its module, in inches. */
const moduleInches = ({ pitch }: Listing): number => ("dp" in pitch ? 1 / pitch.dp : pitch.module / 25.4);

/** A listing's Teeth option: `T15_STEEL_12DP_3_1` and `15T Steel (12 DP, 3:1)`. */
function teethOption({ teeth, mateTeeth, pitch, material, version }: Listing): [string, string] {
    const [high, low] = [Math.max(teeth, mateTeeth), Math.min(teeth, mateTeeth)];
    const [pitchId, pitchName] = "dp" in pitch ? [`${pitch.dp}DP`, `${pitch.dp} DP`] : [`M${String(pitch.module).replace(".", "_")}`, `${pitch.module} Module`];
    return [`T${teeth}_${material}_${pitchId}_${high / low}_1${version ? `_${version.toUpperCase()}` : ""}`, `${teeth}T ${BevelGearMaterial.names![material]} (${pitchName}, ${high / low}:1${version ? `, ${version}` : ""})`];
}

const sortedTeeth = [...new Map(CATALOG.map((each) => [teethOption(each)[0], each])).values()].sort(
    (a, b) => a.teeth - b.teeth || a.material.localeCompare(b.material) || moduleInches(b) - moduleInches(a) || a.mateTeeth / a.teeth - b.mateTeeth / b.teeth
);
const BevelGearTeeth = new Enum("BevelGearTeeth", sortedTeeth.map((each) => teethOption(each)[0]), Object.fromEntries(sortedTeeth.map(teethOption)));

/**
 * What a gear's STEP file measures, in inches and degrees, standing on its back on the origin, its axis up the Z axis toward its
 * apex: its teeth's form, its outline, and its size.
 */
export interface Measured {
    apex: number;
    pressureAngle: number;
    /** Its teeth's, on its pitch cone */
    thickness: number;
    /** How far round from X its first tooth is */
    toothAngle: number;
    rootAngle: number;
    tipAngle: number;
    /** Where its gaps end along its pitch cone, over the cone distance */
    gapReach: [number, number];
    /** Its section through a tooth's middle, its bore filled in: `[r, z]` points from its axis out round it and back */
    outline: [number, number][];
    diameter: number;
    height: number;
    /** In cubic inches */
    volume: number;
}

export const MEASURED = JSON.parse(definitionFiles().readText(join(FOLDER, "vendor", "bevel-gears.json"))) as Record<string, Measured>;

const PARTS = new KeyMap<Key, Listing>(
    keyOf,
    CATALOG.map((each): [Key, Listing] => [[each.vendor, each.bore, teethOption(each)[0]], each])
);
if (PARTS.size !== CATALOG.length) throw new Error("Two bevel gears have the same options");

const isDiscontinued = discontinuedParts(definitionFiles(), dirname(FOLDER));

const propertiesOf = ({ vendor, partNumber, title, url }: Listing) => ({
    name: title,
    vendor: VENDORS[vendor].company,
    partNumber: `${partNumber}${isDiscontinued(vendor, partNumber) ? " (Discontinued)" : ""}`,
    url: url ?? productPage(vendor, partNumber)!
});

/** One configuration of the studio: its inputs' options, and the gear it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly part: Listing
    ) {}

    get name(): string {
        return this.part.title;
    }

    manifest(): Record<string, unknown> {
        return partManifest(this.values, {
            ...propertiesOf(this.part),
            material: this.part.material === "ALUMINUM" ? "Aluminum - 7075" : "Steel",
            ...(this.part.pounds === undefined ? {} : { mass: this.part.pounds * 0.45359237 })
        });
    }
}
export { Record_ as Record };

// WCP's 15T steel pinion of its 3:1 pair, on 1/2 in. hex (WCP-2440)
const INPUTS: Record<string, [string, Enum, string]> = {
    vendor: ["Vendor", BevelGearVendor, "WCP"],
    bore: ["Bore", BevelGearBore, "HEX_1_2"],
    teeth: ["Teeth", BevelGearTeeth, "T15_STEEL_12DP_3_1"]
};
const LOOKUP = new LookupTable(Object.keys(INPUTS), PARTS.keys());

export const STUDIOS: Record<string, ConfiguredStudio> = {
    bevelGear: new ConfiguredStudio({
        name: "bevelGear",
        feature: "libraryBevelGear",
        tab: "Bevel gear",
        inputs: Object.entries(INPUTS).map(([id, [name, enumeration, fallback]]) => LOOKUP.input(listInput({ id, name, enumeration, default: fallback }))),
        mateConnector: "mateConnector",
        topMateConnector: "topMateConnector",
        bottomMateConnector: "bottomMateConnector"
    })
};
export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    bevelGear: new KeyMap(
        keyOf,
        PARTS.items().map(([key, part]): [Key, Record_] => [key, new Record_(LOOKUP.shown(key), part)])
    )
};

// Where the studio was last released: `fs release bevelGears` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

const angle = (value: number): string => `${number(value)} * degree`;
const list = (values: readonly string[]): string => `[${values.join(", ")}]`;
const pair = (values: readonly number[]): string => list(values.map(inch));
/** `values`, less those that are undefined. */
const present = (values: Record<string, string | undefined>): string =>
    fields(Object.fromEntries(Object.entries(values).filter((entry): entry is [string, string] => entry[1] !== undefined)));
const maybe = <T>(value: T | undefined, written: (value: T) => string): string | undefined => (value === undefined ? undefined : written(value));

/** A gear's sizes and properties, as bevelGears.fs reads them. */
function gearFields(part: Listing): string {
    const measured = MEASURED[part.partNumber]!;
    const { bore, holes } = BODIES[part.partNumber]!;
    const { name, vendor, partNumber, url } = propertiesOf(part);
    return present({
        name: string(name),
        vendor: string(vendor),
        partNumber: string(partNumber),
        url: string(url),
        material: BevelGearMaterial.get(part.material),
        mass: maybe(part.pounds, (pounds) => `${number(pounds)} * pound`),
        teeth: number(part.teeth),
        mateTeeth: number(part.mateTeeth),
        module: inch(pyRound(moduleInches(part), 9)),
        pressureAngle: angle(measured.pressureAngle),
        thickness: inch(measured.thickness),
        toothAngle: angle(measured.toothAngle),
        rootAngle: angle(measured.rootAngle),
        tipAngle: angle(measured.tipAngle),
        gapReach: list(measured.gapReach.map(number)),
        apex: inch(measured.apex),
        outline: list(measured.outline.map(pair)),
        top: inch(Math.max(...measured.outline.map(([, z]) => z))),
        bore: present({
            across: maybe(bore.across, inch),
            diameter: maybe(bore.diameter, inch),
            rounded: bore.rounded ? "true" : undefined,
            angle: angle(bore.angle),
            key: maybe(bore.key, ({ width, reach }) => fields({ width: inch(width), reach: inch(reach) })),
            notch: maybe(bore.notch, ({ width, reach, bottom }) => fields({ width: inch(width), reach: inch(reach), bottom: inch(bottom) }))
        }),
        holes: maybe(holes, ({ bottom, circles, tappedTo }) =>
            present({
                bottom: inch(bottom),
                tappedTo: maybe(tappedTo, inch),
                circles: list(
                    circles.map(({ radius, count, angle: first, diameter }) =>
                        fields({ radius: inch(pyRound(radius, 5)), count: number(count), angle: angle(pyRound(first, 4)), diameter: inch(diameter) })
                    )
                )
            })
        )
    });
}

export const CONTENTS = [
    BevelGearVendor,
    BevelGearBore,
    BevelGearTeeth,
    BevelGearMaterial,
    new Code(
        `/** The bevel gears each vendor sells, by the feature's parameters in order. */\nexport const BEVEL_GEARS = ${nested(
            PARTS.items().map(([key, part]): [Key, string] => [key, gearFields(part)]),
            Object.values(INPUTS).map(([, enumeration]) => enumeration)
        )};`
    )
];

// FRCDesign's manifest

export const EXPORTS = {
    "bevelGears.gen.json":
        jsonDumps(
            {
                source: "featurescripts/bevelGears/bevelGearTables.ts",
                studios: studiosManifest(STUDIOS, RECORDS, LOCATIONS),
                vendors: vendorsManifest(BevelGearVendor)
            },
            2
        ) + "\n"
};
