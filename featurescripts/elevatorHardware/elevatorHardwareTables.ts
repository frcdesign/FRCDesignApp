/**
 * What an elevator kit has besides its bearing blocks, generated for FRCDesignApp: The Thrifty Bot's plates, gussets, chain
 * attachment, cable pulleys and constant force spring (see elevatorHardware.md). Their shapes are in elevatorHardware.fs.
 *
 * They're three part sets, since FRCDesignLib keeps them in three documents: this one's, and those of
 * elevatorPlateTables.ts and chainAttachmentTables.ts.
 */

import { ConfiguredStudio, LookupTable, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { fsFields, listInput, nested, partManifest, studiosManifest, vendorsManifest } from "../../fs/src/cli/part-sets.ts";
import { Enum, string } from "../../fs/src/cli/tables.ts";
import { vendorEnum, VENDORS } from "../../fs/src/cli/vendors.ts";
import { basename } from "../../fs/src/util/path.ts";
import { KeyMap } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

export const ElevatorHardwareVendor = vendorEnum("ElevatorHardwareVendor", ["THRIFTYBOT", "WCP", "ANDYMARK"]);

const TYPES = {
    TOP_BEARING_PLATE: "Top bearing plate",
    PLANETARY_PLATE: "Planetary mount plate",
    PLANETARY_SPACER: "Planetary mount spacer",
    CROSSBAR_SPACER: "Crossbar spacer",
    CHAIN_ATTACHMENT: "#25 chain attachment",
    GUSSET: "Gusset",
    THIN_GUSSET: "Thin gusset",
    PULLEY: "Cable pulley",
    PULLEY_BRACKET: "Cable pulley bracket",
    TENSIONING_CAM: "Cable tensioning cam",
    CLAMP_BASE: "Cable clamp base",
    CLAMP_TOP: "Cable clamp top",
    SPRING: "Constant force spring",
    SPRING_BRACKET: "Spring bracket",
    SPRING_SPOOL: "Spring spool",
    SPRING_RETAINER: "Spring retainer",
    SPRING_KIT: "Constant force spring kit",
    HARDSTOP: "Belt in tube hardstop",
    CLIMBER_WINCH_KIT_2: "Climber winch kit (2 in tube)",
    CLIMBER_WINCH_KIT_1_5: "Climber winch kit (1.5 in tube)",
    CLIMBER_BEARING_KIT_2: "Climber bearing kit (1.5 in into 2 in tube)",
    CLIMBER_BEARING_KIT_1_5: "Climber bearing kit (1 in into 1.5 in tube)",
    CLIMBER_SLIDER_BLOCK: "Climber slider block (1.5 in tube)",
    CLIMBER_HOOK_KIT: "Climber hook kit (1 in tube)"
};
export const ElevatorHardwareType = new Enum("ElevatorHardwareType", Object.keys(TYPES), TYPES);

export type Material = "ALUMINUM" | "STEEL" | "PRINTED";
/** As its vendor's photos show it. */
export type Finish = "BLACK" | "BARE_ALUMINUM" | "BARE_STEEL" | "GOLD";
/** `core/robotProperties.fs`'s names. */
const MATERIAL_NAMES: Record<Material, string> = { ALUMINUM: "Aluminum - 6061", STEEL: "Steel", PRINTED: "Onyx" };

export interface Part {
    partNumber: string;
    name: string;
    material: Material;
    finish: Finish;
    /** The kit it's sold in, as its product page is named, or that page. */
    kit: string;
    /** In pounds, for what's assembled, whose materials differ. */
    mass?: number;
}

/** (vendor, type) */
export type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");

const STORES = { THRIFTYBOT: "https://www.thethriftybot.com/products/", WCP: "https://wcproducts.com/products/", ANDYMARK: "https://andymark.com/products/" };

const DRIVE = "elevator-25h-chain-drive-kit";
const PULLEYS = "elevator-dyneema-pulley-kit";
const SPRING = "constant-force-spring-kit";
const WINCHES = "climber-in-a-box-winch-kits";
const BEARINGS = "climber-in-a-box-bearing-kits";
const GUSSETS = "elevator-gusset-kit";

const part = (
    type: keyof typeof TYPES,
    partNumber: string,
    name: string,
    material: Material,
    finish: Finish,
    kit: string,
    vendor: keyof typeof STORES = "THRIFTYBOT",
    mass?: number
): [Key, Part] => [
    [vendor, type],
    { partNumber, name, material, finish, kit, mass }
];

// The Thrifty Bot names only the chain attachment's steel and the spring bracket's aluminum. The rest are as they look in
// its photos, where the spool and retainers show a printer's layers.
export const PARTS = new KeyMap<Key, Part>(keyOf, [
    part("TOP_BEARING_PLATE", "ELEV-DRIVE-002", "Top Elevator Bearing Plate", "ALUMINUM", "BLACK", DRIVE),
    part("PLANETARY_PLATE", "ELEV-DRIVE-004", "Thrifty Planetary Mount Plate", "ALUMINUM", "BLACK", DRIVE),
    part("PLANETARY_SPACER", "ELEV-DRIVE-005", "Planetary Mount Spacer", "ALUMINUM", "BARE_ALUMINUM", DRIVE),
    part("CROSSBAR_SPACER", "ELEV-DRIVE-008", '1.375" Long Aluminum Spacer for Crossbar', "ALUMINUM", "BARE_ALUMINUM", DRIVE),
    part("CHAIN_ATTACHMENT", "ELEV-DRIVE-001", "25 Chain Attachment Part", "STEEL", "BARE_STEEL", DRIVE),
    part("GUSSET", "ELEV-GUSSETS-001", "Regular 90 Degree Elevator Gusset", "ALUMINUM", "BARE_ALUMINUM", GUSSETS),
    part("THIN_GUSSET", "ELEV-GUSSETS-002", "2nd Stage Elevator Gusset", "ALUMINUM", "BARE_ALUMINUM", GUSSETS),
    part("PULLEY", "ELEV-PULLEY-002", "4mm Dyneema Cable Pulley Assembly", "ALUMINUM", "BLACK", PULLEYS),
    part("PULLEY_BRACKET", "ELEV-PULLEY-001", "4mm Dyneema Cable Pulley Bracket", "ALUMINUM", "BLACK", PULLEYS),
    part("TENSIONING_CAM", "ELEV-PULLEY-003", "Dyneema Tensioning CAM", "ALUMINUM", "BLACK", PULLEYS),
    part("CLAMP_BASE", "ELEV-PULLEY-004", "Cable Clamp Base Plate", "ALUMINUM", "BLACK", PULLEYS),
    part("CLAMP_TOP", "ELEV-PULLEY-005", "Cable Clamp Top Plate", "ALUMINUM", "BLACK", PULLEYS),
    part("SPRING", "ELEV-SPRING-002", 'Constant Force Spring 50" Travel 16.5 lbs', "STEEL", "GOLD", SPRING),
    part("SPRING_BRACKET", "ELEV-SPRING-001", "Constant Force Spring Holder", "ALUMINUM", "BLACK", SPRING),
    part("SPRING_SPOOL", "ELEV-SPRING-003", "Constant Force Spring Spool", "PRINTED", "BLACK", SPRING),
    part("SPRING_RETAINER", "ELEV-SPRING-004", "Constant Force Spring Retainer", "PRINTED", "BLACK", SPRING),
    part("HARDSTOP", "WCP-2169", "Elevator Belt in Tube Block Hardstop", "ALUMINUM", "BLACK", "elevator-components", "WCP"),
    part("SPRING_KIT", "TTB-ELEV-SPRING", "Constant Force Spring Kit", "ALUMINUM", "BLACK", SPRING, "THRIFTYBOT", 0.6),
    // Estimated: AndyMark lists the bearing kits at 3.22 and 3.34 lb, more than their size could weigh in solid steel
    part("CLIMBER_WINCH_KIT_2", "am-4664", "Climber in a Box Winch Kit (2 x 2 in. Extrusion)", "ALUMINUM", "BARE_ALUMINUM", WINCHES, "ANDYMARK", 0.78),
    part("CLIMBER_WINCH_KIT_1_5", "am-4663", "Climber in a Box Winch Kit (1.5 x 1.5 in. Extrusion)", "ALUMINUM", "BARE_ALUMINUM", WINCHES, "ANDYMARK", 0.72),
    part("CLIMBER_BEARING_KIT_2", "am-4662", "Climber in a Box Bearing Kit (1.5 to 2 in. Extrusion)", "ALUMINUM", "BARE_ALUMINUM", BEARINGS, "ANDYMARK", 0.79),
    part("CLIMBER_BEARING_KIT_1_5", "am-4661", "Climber in a Box Bearing Kit (1 to 1.5 in. Extrusion)", "ALUMINUM", "BARE_ALUMINUM", BEARINGS, "ANDYMARK", 0.7),
    part("CLIMBER_SLIDER_BLOCK", "am-4631", "1.5 x 1.5 in. Clamp Slider Block", "PRINTED", "BLACK", BEARINGS, "ANDYMARK"),
    part("CLIMBER_HOOK_KIT", "am-4660", "Climber in a Box Hook Kit", "ALUMINUM", "BARE_ALUMINUM", "climber-in-a-box-hook-kit", "ANDYMARK", 0.45)
]);

export const productUrl = ([vendor]: Key, { kit }: Part): string => STORES[vendor as keyof typeof STORES] + kit;

const COLUMNS = ["vendor", "hardwareType"];

/** One configuration of the studio: its inputs' options, and the part it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly key: Key,
        readonly part: Part
    ) {}

    get name(): string {
        return this.part.name;
    }

    manifest(): Record<string, unknown> {
        return partManifest(this.values, {
            name: this.name,
            vendor: VENDORS[this.key[0] as keyof typeof VENDORS].company,
            partNumber: this.part.partNumber,
            material: MATERIAL_NAMES[this.part.material],
            url: productUrl(this.key, this.part)
        });
    }
}
export { Record_ as Record };

type Type = keyof typeof TYPES;

/** What another set offers, as FRCDesignLib keeps it elsewhere. The drive kit's spacers go with the plates they hold. */
export const PLATE_TYPES: readonly Type[] = [
    "GUSSET",
    "TOP_BEARING_PLATE",
    "PLANETARY_PLATE",
    "PLANETARY_SPACER",
    "CROSSBAR_SPACER",
    "THIN_GUSSET"
];
export const CHAIN_TYPES: readonly Type[] = ["CHAIN_ATTACHMENT"];

/** The studio offering `types`, the first by default, and its records, as a definition exports them. */
export function studioOf(
    name: string,
    tab: string,
    types: readonly Type[]
): { studios: Record<string, ConfiguredStudio>; records: Record<string, KeyMap<Key, Record_>> } {
    const items = PARTS.items().filter(([[, type]]) => (types as readonly string[]).includes(type!));
    const table = new LookupTable(
        COLUMNS,
        items.map(([key]) => key)
    );
    const studio = new ConfiguredStudio({
        name,
        feature: "libraryElevatorHardware",
        tab,
        inputs: [
            table.input(listInput({ id: "vendor", name: "Vendor", enumeration: ElevatorHardwareVendor, default: "THRIFTYBOT" })),
            table.input(listInput({ id: "hardwareType", name: "Type", enumeration: ElevatorHardwareType, default: types[0]! }))
        ],
        mateConnector: "mateConnector"
    });
    const records = items.map(([key, each]): [Key, Record_] => [key, new Record_(table.shown(key), key, each)]);
    return { studios: { [name]: studio }, records: { [name]: new KeyMap(keyOf, records) } };
}

const elsewhere = [...PLATE_TYPES, ...CHAIN_TYPES];
export const { studios: STUDIOS, records: RECORDS } = studioOf(
    "elevatorHardware",
    "Elevator hardware",
    (Object.keys(TYPES) as Type[]).filter((type) => !elsewhere.includes(type))
);

// Where the studio was last released: `fs release elevatorHardware` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

/** `CHAIN_ATTACHMENT` as `buildChainAttachment`. */
const builderOf = (type: string): string =>
    `build${type
        .split("_")
        .map((word) => word[0] + word.slice(1).toLowerCase())
        .join("")}`;

const fields = (key: Key, each: Part): string =>
    fsFields({
        builder: string(builderOf(key[1]!)),
        material: string(each.material),
        finish: string(each.finish),
        url: string(productUrl(key, each)),
        name: string(each.name),
        vendor: string(VENDORS[key[0] as keyof typeof VENDORS].company),
        partNumber: string(each.partNumber),
        ...(each.mass === undefined ? {} : { mass: `${each.mass} * pound` })
    });

export const CONTENTS = [
    ElevatorHardwareVendor,
    ElevatorHardwareType,
    new Code(
        "/** What each vendor sells, by vendor and type: what builds it (elevatorHardware.fs) and its properties. */\n" +
            "export const ELEVATOR_HARDWARE = " +
            nested(
                PARTS.items().map(([key, each]): [Key, string] => [key, fields(key, each)]),
                [ElevatorHardwareVendor, ElevatorHardwareType]
            ) +
            ";"
    )
];

// FRCDesign's manifest

/** A part set's manifest, for FRCDesign: its studio and records. */
export function manifest(
    { studios, records }: ReturnType<typeof studioOf>,
    locations: ReturnType<typeof readLocations>,
    source: string
): Record<string, unknown> {
    return {
        source: `featurescripts/elevatorHardware/${source}`,
        studios: studiosManifest(studios, records, locations),
        vendors: vendorsManifest(ElevatorHardwareVendor)
    };
}

export const EXPORTS = {
    "elevatorHardware.gen.json":
        jsonDumps(manifest({ studios: STUDIOS, records: RECORDS }, LOCATIONS, basename(modulePath(import.meta.url))), 2) + "\n"
};
