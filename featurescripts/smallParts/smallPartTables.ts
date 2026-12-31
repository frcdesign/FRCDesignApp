/**
 * Parts too unlike the library's others to share a set's dimensions, generated for FRCDesignApp: servos and what goes on
 * them, a ratchet and pawl, idlers, belt tensioners and more (see smallParts.md). Their shapes are in smallParts.fs,
 * beltParts.fs and deviceParts.fs.
 *
 * They're nine part sets, since FRCDesignLib keeps them in nine documents: this one's, and one for each of the other
 * tables beside it.
 */

import { ConfiguredStudio, LookupTable, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { fsFields, listInput, nested, partManifest, studiosManifest, vendorsManifest } from "../../fs/src/cli/part-sets.ts";
import { Enum, string } from "../../fs/src/cli/tables.ts";
import { VENDORS } from "../../fs/src/cli/vendors.ts";
import { basename } from "../../fs/src/util/path.ts";
import { KeyMap } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

const UNBRANDED = "UNBRANDED";
const VENDOR_IDS = ["ANDYMARK", "SWYFT", "REV", "WCP", "LAI", "MCMASTER"] as const;
export const SmallPartVendor = new Enum("SmallPartVendor", [...VENDOR_IDS, UNBRANDED], {
    ...Object.fromEntries(VENDOR_IDS.map((id) => [id, VENDORS[id].name])),
    [UNBRANDED]: "Any brand"
});

const TYPES = {
    HIGH_TORQUE_1_TURN_FEEDBACK: "High torque, 1 turn, analog feedback",
    HIGH_TORQUE_5_TURN_FEEDBACK: "High torque, 5 turns, analog feedback",
    HIGH_TORQUE_5_TURN: "High torque, 5 turns",
    HIGH_SPEED_1_TURN_FEEDBACK: "High speed, 1 turn, analog feedback",
    HIGH_SPEED_5_TURN_FEEDBACK: "High speed, 5 turns, analog feedback",
    HIGH_SPEED_5_TURN: "High speed, 5 turns",
    NANO: "Nano",
    SERVO_HORN: "Horn",
    DOUBLE_SERVO_ARM: "Double arm",
    HEX_SHAFT: "1/2 in rounded hex shaft",
    HEX_ADAPTER_ALUMINUM: "5 mm hex adapter (aluminum)",
    HEX_ADAPTER_ACETAL: "5 mm hex adapter (acetal)",
    SERVO_GEAR: "15t gear (0.75 module)",
    RATCHET_GEAR: "Ratchet gear (1/2 in hex)",
    PAWL: "Pawl",
    CHAIN_BRACKET_LEFT: "Left",
    CHAIN_BRACKET_RIGHT: "Right",
    CHAIN_IDLER: "#25 chain idler (12t)",
    BELT_TENSIONER: "Continuous belt tensioner",
    OPEN_LOOP_TENSIONER_9: "Open loop tensioner (9 mm belt)",
    OPEN_LOOP_TENSIONER_18: "Open loop tensioner (18 mm belt)",
    BELT_CLAMP_9: "Belt clamping block (9 mm belt)",
    BELT_CLAMP_18: "Belt clamping block (18 mm belt)",
    BELT_IDLER_SMOOTH: "Smooth",
    BELT_IDLER_14T: "14t HTD 5 mm",
    ROPE_PULLEY_1625: "1.625 in",
    ROPE_PULLEY_2: "2 in",
    ROLLER_INSERT: "Tube roller insert (hex end)",
    BUMPER_STUD: "Bumper mounting stud",
    BUMPER_NUT: "Bumper mounting nut",
    ZIP_TIE: "Zip tie",
    SNAP_LATCH: "Snap latch",
    BREAKER_SHROUD: "Screwed on",
    BREAKER_SHROUD_INSERTS_10: "#10 heat set inserts",
    BREAKER_SHROUD_INSERTS_14: "1/4 in heat set inserts",
    BREAKER_SHROUD_ZIP_TIE: "Zip tied on",
    ACTUATOR_50_FAST: "50 mm stroke, 35:1",
    ACTUATOR_100_FAST: "100 mm stroke, 35:1",
    ACTUATOR_140_FAST: "140 mm stroke, 35:1",
    ACTUATOR_50_MEDIUM: "50 mm stroke, 63:1",
    ACTUATOR_100_MEDIUM: "100 mm stroke, 63:1",
    ACTUATOR_140_MEDIUM: "140 mm stroke, 63:1",
    ACTUATOR_50_STRONG: "50 mm stroke, 150:1",
    ACTUATOR_100_STRONG: "100 mm stroke, 150:1",
    ACTUATOR_140_STRONG: "140 mm stroke, 150:1",
    AIR_CYLINDER_05: "1/2 in stroke",
    AIR_CYLINDER_2: "2 in stroke",
    AIR_CYLINDER_4: "4 in stroke",
    AIR_CYLINDER_6: "6 in stroke",
    AIR_CYLINDER_7: "7 in stroke",
    AIR_TANK: "Air tank (574 mL)",
    COMPRESSOR: "Viair 90C"
};
export type Type = keyof typeof TYPES;
export const SmallPartType = new Enum("SmallPartType", Object.keys(TYPES), TYPES);

type Material = "ALUMINUM" | "STEEL" | "ACETAL" | "NYLON" | "PLASTIC";
/** `core/robotProperties.fs`'s names. */
const MATERIAL_NAMES: Record<Material, string> = { ALUMINUM: "Aluminum - 6061", STEEL: "Steel", ACETAL: "Acetal", NYLON: "Nylon 6/6", PLASTIC: "Onyx" };

export interface Part {
    vendor: (typeof VENDOR_IDS)[number] | typeof UNBRANDED;
    name: string;
    builder: string;
    material: Material;
    color: "BLACK" | "PRINTED_GREEN" | "REV_ORANGE" | "ZINC_COATED_STEEL";
    /** Where its volume doesn't give it, in grams. */
    mass?: number;
    partNumber?: string;
    url?: string;
}

const OUNCE = 28.3495;
const PROGRAMMABLE_SERVO = "https://andymark.com/products/programmable-servos";
const programmableServo = (partNumber: string, title: string): Part => ({
    vendor: "ANDYMARK",
    name: `Programmable Servo (${title})`,
    builder: "buildProgrammableServo",
    material: "NYLON", // TODO: assumed
    color: "BLACK",
    mass: 2.4 * OUNCE,
    partNumber,
    url: PROGRAMMABLE_SERVO
});

/** A part of a REV product, whose page may be a pack's. */
const revPart = (partNumber: string, name: string, builder: string, material: Material, color: Part["color"], page = partNumber): Part => ({
    vendor: "REV",
    name,
    builder,
    material,
    color,
    partNumber,
    url: `https://www.revrobotics.com/${page.toLowerCase()}/`
});

const RATCHET = { vendor: "WCP", material: "STEEL", color: "BLACK", url: "https://wcproducts.com/products/wcp-0405" } as const; // TODO: material assumed
const CHAIN_BRACKET = { vendor: "WCP", material: "ALUMINUM", color: "BLACK", url: "https://wcproducts.com/products/wcp-0583" } as const; // TODO: material assumed
const ZINC_STEEL = { material: "STEEL", color: "ZINC_COATED_STEEL" } as const;

/** A part of LAI's, black anodized but for its bearings and screws. */
const laiPart = (partNumber: string, name: string, builder: string, page: string, mass?: number): Part => ({
    vendor: "LAI",
    name,
    builder,
    material: "ALUMINUM",
    color: "BLACK",
    mass,
    partNumber,
    url: `https://lastanvil.com/products/${page}`
});

const ropePulley = (partNumber: string, size: string, builder: string): Part => ({
    vendor: "WCP",
    name: `${size}" Pulley (1/4" Groove, Single)`,
    builder,
    material: "NYLON", // TODO: assumed
    color: "BLACK",
    partNumber,
    url: `https://wcproducts.com/products/${partNumber.toLowerCase()}`
});

const breakerShroud = (title: string, builder: string): Part => ({
    vendor: UNBRANDED,
    name: `Breaker Shroud (${title})`,
    builder,
    material: "PLASTIC",
    color: "PRINTED_GREEN"
});

/** The grams a distributor lists for each stroke. */
const ACTUATOR_MASSES = { 50: 56, 100: 74, 140: 84 } as const;
const actuator = (partNumber: string, stroke: keyof typeof ACTUATOR_MASSES, ratio: string): Part => ({
    vendor: "WCP",
    name: `Miniature Linear Servo Actuator (${stroke} mm Stroke, ${ratio})`,
    builder: `buildLinearActuator${stroke}`,
    material: "NYLON", // TODO: assumed
    color: "BLACK",
    mass: ACTUATOR_MASSES[stroke],
    partNumber,
    url: `https://wcproducts.com/products/${partNumber.toLowerCase()}`
});

const airCylinder = (suffix: string, stroke: string, inches: number): Part => ({
    ...ZINC_STEEL,
    vendor: "ANDYMARK",
    name: `Double Acting Air Cylinder (3/4" Bore, ${stroke}" Stroke)`,
    builder: `buildAirCylinder${suffix}`,
    mass: 98 + 24 * inches, // TODO: weigh one: estimated from its volume
    partNumber: `am-2034_${suffix}`,
    url: "https://andymark.com/products/double-acting-3-4-in-bore-air-cylinders-different-lengths"
});

export const PARTS: Record<Type, Part> = {
    HIGH_TORQUE_1_TURN_FEEDBACK: programmableServo("am-4954a", "High Torque, 1 Turn, Analog Feedback"),
    HIGH_TORQUE_5_TURN_FEEDBACK: programmableServo("am-5216a", "High Torque, 5 Turns, Analog Feedback"),
    HIGH_TORQUE_5_TURN: programmableServo("am-5216", "High Torque, 5 Turns"),
    HIGH_SPEED_1_TURN_FEEDBACK: programmableServo("am-4955a", "High Speed, 1 Turn, Analog Feedback"),
    HIGH_SPEED_5_TURN_FEEDBACK: programmableServo("am-5217a", "High Speed, 5 Turns, Analog Feedback"),
    HIGH_SPEED_5_TURN: programmableServo("am-5217", "High Speed, 5 Turns"),
    NANO: {
        vendor: "SWYFT",
        name: "SWYFT Nano Servo",
        builder: "buildNanoServo",
        material: "ALUMINUM",
        color: "BLACK",
        mass: 20,
        url: "https://swyftrobotics.com/products/swyft-mini-servos"
    },
    SERVO_HORN: revPart("REV-41-1828", "Aluminum Servo Horn V2", "buildServoHorn", "ALUMINUM", "REV_ORANGE"),
    DOUBLE_SERVO_ARM: revPart("REV-41-1820", "Aluminum Double Servo Arm", "buildDoubleServoArm", "ALUMINUM", "REV_ORANGE"),
    HEX_SHAFT: revPart("REV-21-2892", '1/2" Rounded Hex Servo Shaft', "buildRoundedHexServoShaft", "ALUMINUM", "BLACK", "ION-Servo-Accessories"),
    HEX_ADAPTER_ALUMINUM: revPart("REV-41-1558", "Aluminum Servo Shaft Adapter", "buildAluminumHexAdapter", "ALUMINUM", "REV_ORANGE"),
    HEX_ADAPTER_ACETAL: revPart("REV-41-1328", "Servo Shaft Adapter", "buildAcetalHexAdapter", "ACETAL", "BLACK", "rev-41-1328-pk4"),
    SERVO_GEAR: revPart("REV-41-1364", "Servo Gear Adapter", "buildServoGear", "ACETAL", "BLACK", "rev-41-1364-pk4"),
    RATCHET_GEAR: { ...RATCHET, name: 'Ratchet Gear (1/2" Hex Bore)', builder: "buildRatchetGear", partNumber: "WCP-0405-001" },
    PAWL: { ...RATCHET, name: 'Pawl (0.375" ID)', builder: "buildPawl", partNumber: "WCP-0405-002" },
    CHAIN_BRACKET_LEFT: { ...CHAIN_BRACKET, name: "#25 Chain Attachment Bracket (Left)", builder: "buildLeftChainBracket", partNumber: "WCP-0583-025" },
    CHAIN_BRACKET_RIGHT: { ...CHAIN_BRACKET, name: "#25 Chain Attachment Bracket (Right)", builder: "buildRightChainBracket", partNumber: "WCP-0583-026" },
    CHAIN_IDLER: laiPart("250161", "Idler Sprocket (#25, 12t)", "buildChainIdler", "idler-sprocket"),
    BELT_TENSIONER: laiPart("240333", "Continuous Belt Tensioner", "buildBeltTensioner", "continuous-belt-tensioner"),
    OPEN_LOOP_TENSIONER_9: laiPart("240350", "Open Loop Belt Tensioner (9 mm Belt)", "buildOpenLoopTensioner9", "reinforced-compact-open-loop-belt-tensioner", 2.19 * OUNCE),
    OPEN_LOOP_TENSIONER_18: laiPart("240351", "Open Loop Belt Tensioner (18 mm Belt)", "buildOpenLoopTensioner18", "reinforced-compact-open-loop-belt-tensioner", 2.47 * OUNCE),
    BELT_CLAMP_9: laiPart("250155", "Belt Clamping Block (9 mm Belt)", "buildBeltClampingBlock9", "belt-clamping-blocks", 2.05 * OUNCE),
    BELT_CLAMP_18: laiPart("250156", "Belt Clamping Block (18 mm Belt)", "buildBeltClampingBlock18", "belt-clamping-blocks", 2.26 * OUNCE),
    BELT_IDLER_SMOOTH: laiPart("250160", "Idler Pulley (Smooth)", "buildSmoothBeltIdler", "idler-pulley"),
    BELT_IDLER_14T: laiPart("250162", "Idler Pulley (14t HTD 5 mm)", "buildToothedBeltIdler", "idler-pulley"),
    ROPE_PULLEY_1625: ropePulley("WCP-0096", "1.625", "buildRopePulley1625"),
    ROPE_PULLEY_2: ropePulley("WCP-0358", "2", "buildRopePulley2"),
    ROLLER_INSERT: {
        ...ZINC_STEEL,
        vendor: "ANDYMARK",
        name: "Tube Roller Insert (Hex End)",
        builder: "buildRollerInsert",
        partNumber: "am-4594",
        url: "https://andymark.com/products/tube-roller-inserts"
    },
    BUMPER_STUD: { ...ZINC_STEEL, vendor: "MCMASTER", name: "Bumper Mounting Stud", builder: "buildBumperStud" },
    BUMPER_NUT: { ...ZINC_STEEL, vendor: "MCMASTER", name: "Bumper Mounting Nut", builder: "buildBumperNut" },
    ZIP_TIE: { vendor: UNBRANDED, name: "Zip Tie", builder: "buildZipTie", material: "NYLON", color: "BLACK" },
    SNAP_LATCH: {
        ...ZINC_STEEL, // TODO: assumed
        vendor: "ANDYMARK",
        name: "Snap Latch",
        builder: "buildSnapLatch",
        partNumber: "am-5286a",
        url: "https://andymark.com/products/snap-latch-a"
    },
    BREAKER_SHROUD: breakerShroud("Screwed On", "buildBreakerShroud"),
    BREAKER_SHROUD_INSERTS_10: breakerShroud("#10 Heat Set Inserts", "buildBreakerShroudInserts10"),
    BREAKER_SHROUD_INSERTS_14: breakerShroud('1/4" Heat Set Inserts', "buildBreakerShroudInserts14"),
    BREAKER_SHROUD_ZIP_TIE: breakerShroud("Zip Tied On", "buildBreakerShroudZipTie"),
    ACTUATOR_50_FAST: actuator("WCP-0407", 50, "35:1"),
    ACTUATOR_100_FAST: actuator("WCP-0408", 100, "35:1"),
    ACTUATOR_140_FAST: actuator("WCP-0409", 140, "35:1"),
    ACTUATOR_50_MEDIUM: actuator("WCP-0410", 50, "63:1"),
    ACTUATOR_100_MEDIUM: actuator("WCP-0411", 100, "63:1"),
    ACTUATOR_140_MEDIUM: actuator("WCP-0412", 140, "63:1"),
    ACTUATOR_50_STRONG: actuator("WCP-0413", 50, "150:1"),
    ACTUATOR_100_STRONG: actuator("WCP-0414", 100, "150:1"),
    ACTUATOR_140_STRONG: actuator("WCP-0415", 140, "150:1"),
    AIR_CYLINDER_05: airCylinder("05", "1/2", 0.5),
    AIR_CYLINDER_2: airCylinder("2", "2", 2),
    AIR_CYLINDER_4: airCylinder("4", "4", 4),
    AIR_CYLINDER_6: airCylinder("6", "6", 6),
    AIR_CYLINDER_7: airCylinder("7", "7", 7),
    AIR_TANK: {
        vendor: "ANDYMARK",
        name: "574 mL Air Reservoir",
        builder: "buildAirTank",
        material: "NYLON", // TODO: assumed
        color: "BLACK",
        partNumber: "am-2649",
        url: "https://andymark.com/products/574-ml-air-reservoir-with-push-connect-fittings"
    },
    COMPRESSOR: {
        ...ZINC_STEEL,
        vendor: "ANDYMARK",
        name: "Viair 90C Air Compressor",
        builder: "buildCompressor",
        mass: 38.4 * OUNCE,
        partNumber: "am-2005",
        url: "https://andymark.com/products/viair-90c-air-compressor"
    }
};

/** (vendor, type) */
type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");
const COLUMNS = ["vendor", "partType"];

const companyOf = ({ vendor }: Part): string | undefined => (vendor === UNBRANDED ? undefined : VENDORS[vendor].company);

/** One configuration of a studio: its inputs' options, and the part it makes. */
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
        const { name, partNumber, material, mass, url } = this.part;
        return partManifest(this.values, {
            name,
            vendor: companyOf(this.part),
            partNumber,
            material: MATERIAL_NAMES[material],
            mass: mass === undefined ? undefined : Number((mass / 1000).toFixed(4)),
            url
        });
    }
}
export { Record_ as Record };

export interface Studios {
    studios: Record<string, ConfiguredStudio>;
    records: Record<string, KeyMap<Key, Record_>>;
}

/**
 * A studio offering `types`, the first by default, and its records. The studios share a table, so one that offers a part
 * beside another vendor's needs every type that part's vendor has: a hidden Type stands for the only one in the table.
 */
function studioOf(name: string, tab: string, types: readonly Type[]): Studios {
    const items = types.map((type): [Key, Part] => [[PARTS[type].vendor, type], PARTS[type]]);
    const table = new LookupTable(
        COLUMNS,
        items.map(([key]) => key)
    );
    const [[[vendor, type]]] = items as [[Key, Part]];
    const studio = new ConfiguredStudio({
        name,
        feature: "librarySmallPart",
        tab,
        inputs: [
            table.input(listInput({ id: "vendor", name: "Vendor", enumeration: SmallPartVendor, default: vendor! })),
            table.input(listInput({ id: "partType", name: "Type", enumeration: SmallPartType, default: type! }))
        ],
        mateConnector: "mateConnector"
    });
    return {
        studios: { [name]: studio },
        records: { [name]: new KeyMap(keyOf, items.map(([key, part]): [Key, Record_] => [key, new Record_(table.shown(key), key, part)])) }
    };
}

/** Studios as a definition exports them, each its name, tab and types. */
export function studiosOf(...specs: [name: string, tab: string, types: readonly Type[]][]): Studios {
    const made = specs.map((spec) => studioOf(...spec));
    return {
        studios: Object.assign({}, ...made.map(({ studios }) => studios)) as Studios["studios"],
        records: Object.assign({}, ...made.map(({ records }) => records)) as Studios["records"]
    };
}

export const { studios: STUDIOS, records: RECORDS } = studiosOf(
    ["servoAttachment", "Servo attachment", ["SERVO_HORN", "DOUBLE_SERVO_ARM", "HEX_SHAFT", "HEX_ADAPTER_ALUMINUM", "HEX_ADAPTER_ACETAL", "SERVO_GEAR"]],
    ["ratchet", "Ratchet and pawl", ["RATCHET_GEAR", "PAWL"]]
);

// Where each studio was last released: `fs release smallParts` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

function fields(part: Part): string {
    const optional = { url: part.url, vendor: companyOf(part), partNumber: part.partNumber };
    return fsFields({
        builder: string(part.builder),
        material: string(part.material),
        color: string(part.color),
        ...(part.mass === undefined ? {} : { mass: `${Number(part.mass.toFixed(1))} * gram` }),
        name: string(part.name),
        ...Object.fromEntries(Object.entries(optional).flatMap(([field, value]) => (value === undefined ? [] : [[field, string(value)]])))
    });
}

export const CONTENTS = [
    SmallPartVendor,
    SmallPartType,
    new Code(
        "/** What each vendor sells, by vendor and type: what builds it (smallParts.fs) and its properties. */\n" +
            "export const SMALL_PARTS = " +
            nested(
                Object.entries(PARTS).map(([type, part]): [Key, string] => [[part.vendor, type], fields(part)]),
                [SmallPartVendor, SmallPartType]
            ) +
            ";"
    )
];

// FRCDesign's manifest

/** A part set's manifest, for FRCDesign: its studios and records. */
export function manifest({ studios, records }: Studios, locations: ReturnType<typeof readLocations>, source: string): Record<string, unknown> {
    return {
        source: `featurescripts/smallParts/${source}`,
        studios: studiosManifest(studios, records, locations),
        vendors: vendorsManifest(
            SmallPartVendor,
            SmallPartVendor.values.filter((vendor) => Object.values(records).some((parts) => parts.keys().some(([each]) => each === vendor)))
        )
    };
}

export const EXPORTS = {
    "smallParts.gen.json":
        jsonDumps(manifest({ studios: STUDIOS, records: RECORDS }, LOCATIONS, basename(modulePath(import.meta.url))), 2) + "\n"
};
