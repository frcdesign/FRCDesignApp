/**
 * FRCDesign's library elevator blocks, generated for FRCDesignApp: the bearing blocks WCP, REV, Swerve Drive Specialties
 * and The Thrifty Bot sell, each built by its own function in FeatureScript (`wcpBlocks.fs` and the rest).
 *
 * The studio asks Vendor, Type, then every input a block declares (`choices`), each shown only where more than one of its
 * options is made with the choices before it (`LookupTable`). A block without an input has its `NONE` option, which is
 * never shown.
 */

import { ConfiguredStudio, LookupTable, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { fsFields, keyOf, listInput, nested, partManifest, studiosManifest, vendorsManifest, type Key } from "../../fs/src/cli/part-sets.ts";
import { productPages } from "../../fs/src/cli/stores.ts";
import { Enum, number, string } from "../../fs/src/cli/tables.ts";
import { vendorEnum, type VendorId } from "../../fs/src/cli/vendors.ts";
import { dirname } from "../../fs/src/util/path.ts";
import { KeyMap } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

const FILES = definitionFiles();
const productPage = productPages(FILES, dirname(dirname(modulePath(import.meta.url))));

export const ElevatorBlockVendor = vendorEnum("ElevatorBlockVendor", ["WCP", "REV", "SDS", "THRIFTYBOT"]);

const TYPES: Record<string, string> = {
    BELT_IN_TUBE: "Belt in tube",
    ALIGNMENT_PIN: "Alignment pin",
    PLATE: "Plate",
    INLINE: "Inline",
    INLINE_CLAMPING: "Inline clamping",
    CLAMPING: "Clamping",
    CORNER: "Corner",
    BEARING: "Bearing block",
    MAXLIFT_FACE: "MAXLift face mount",
    MAXLIFT_END: "MAXLift end mount"
};
export const ElevatorBlockType = new Enum("ElevatorBlockType", Object.keys(TYPES), TYPES);

const NONE = "NONE";

/** Each input after Type: its label, enum and options. */
const CHOICES: Record<string, { name: string; enumName: string; options: Record<string, string> }> = {
    pulleyType: { name: "Pulley type", enumName: "ElevatorBlockPulleyType", options: { SMOOTH: "Smooth", TOOTHED: "Toothed", NONE_PULLEY: "None" } },
    hardstop: { name: "Hardstop", enumName: "ElevatorBlockHardstop", options: { WCP: "WCP", CUSTOM: "Custom", NO_HARDSTOP: "None" } },
    bearingSize: { name: "Bearing size", enumName: "ElevatorBlockBearingSize", options: { IN_1_2: "1/2 in", IN_5_8: "5/8 in", IN_3_4: "3/4 in" } },
    spacerLength: { name: "Spacer length", enumName: "ElevatorBlockSpacerLength", options: { LONG: "Long", SHORT: "Short" } },
    tubePlug: { name: "Tube plug", enumName: "ElevatorBlockTubePlug", options: { YES: "Yes", NO: "No" } },
    version: { name: "Version", enumName: "ElevatorBlockVersion", options: { V2: "V2", V1: "V1" } },
    mountingHardware: { name: "Mounting hardware", enumName: "ElevatorBlockMountingHardware", options: { NO: "No", YES: "Yes" } }
};

const POUND = 0.45359237;

/** A block as one configuration makes it. */
export interface Block {
    vendor: VendorId;
    type: string;
    /** Its option of each input it has. */
    choices?: Record<string, string>;
    name: string;
    partNumber?: string;
    /** The function that builds it, and what it takes: inches, and whether it has what's optional. */
    builder: string;
    fields?: Record<string, number | boolean | string>;
    material?: "ALUMINUM" | "STEEL";
    /** Its main part's color, as robotProperties.fs names it. */
    color: "LIGHT_GRAY" | "BLACK";
    /** In kilograms: its vendor's published weight (`published`), or what the parts in its vendor's STEP file weigh. */
    mass: number;
    published: boolean;
}

const published = (mass: number) => ({ mass, published: true });
const modeled = (mass: number) => ({ mass, published: false });

// WCP: weights from its Elevator Components page (wcproducts.ca)

// WCP-1472, a plain idler, and WCP-0562, a 15 tooth HTD 5 mm pulley
const PULLEYS: Record<string, { label: string; fields: Record<string, string> }> = {
    SMOOTH: { label: "Smooth", fields: { pulley: "SMOOTH" } },
    TOOTHED: { label: "Toothed", fields: { pulley: "TOOTHED" } },
    NONE_PULLEY: { label: "No", fields: {} }
};
const HARDSTOPS: Record<string, { label: string; fields: Record<string, boolean> }> = {
    WCP: { label: "WCP Hardstops", fields: { hardstops: true, fasteners: true } },
    CUSTOM: { label: "Custom Hardstops", fields: { hardstops: false, fasteners: true } },
    NO_HARDSTOP: { label: "No Hardstops or Fasteners", fields: { hardstops: false, fasteners: false } }
};
const BELT_IN_TUBE_MASSES: Record<string, Record<string, { mass: number; published: boolean }>> = {
    SMOOTH: { WCP: modeled(0.1322), CUSTOM: modeled(0.1145), NO_HARDSTOP: modeled(0.1014) },
    TOOTHED: { WCP: modeled(0.134), CUSTOM: modeled(0.1163), NO_HARDSTOP: modeled(0.1032) },
    NONE_PULLEY: { WCP: modeled(0.104), CUSTOM: published(0.248 * POUND), NO_HARDSTOP: modeled(0.0732) }
};
const WCP_BELT_IN_TUBE = Object.entries(PULLEYS).flatMap(([pulleyType, pulley]) =>
    Object.entries(HARDSTOPS).map(
        ([hardstop, stop]): Block => ({
            vendor: "WCP",
            type: "BELT_IN_TUBE",
            choices: { pulleyType, hardstop },
            name: `Elevator Belt-in-Tube Block (${pulley.label} Pulley, ${stop.label})`,
            partNumber: "WCP-2113",
            builder: "buildWcpBeltInTube",
            fields: { ...pulley.fields, ...stop.fields },
            color: "LIGHT_GRAY",
            ...BELT_IN_TUBE_MASSES[pulleyType]![hardstop]!
        })
    )
);

// A bigger dowel bearing sets the next tube further off, so WCP's assembly table spaces the side bearings out too,
// under their shoulder bolts as well, and fills the dowel bearings' slots with 0.010 in washers. It sells one kit, WCP-0199, with 3/4 in bearings: the others take its block with smaller ones.
const WCP_INLINE = [
    { id: "IN_1_2", bearingDiameter: 0.5, bearingWidth: 0.188, spacerLength: 0.125, underSpacer: 0, innerWashers: 5, outerWashers: 5, weight: modeled(0.1342) },
    { id: "IN_5_8", bearingDiameter: 0.625, bearingWidth: 0.196, spacerLength: 0.1875, underSpacer: 0.0625, innerWashers: 5, outerWashers: 4, weight: modeled(0.1386) },
    { id: "IN_3_4", bearingDiameter: 0.75, bearingWidth: 0.281, spacerLength: 0.25, underSpacer: 0.125, innerWashers: 1, outerWashers: 1, weight: published(0.31 * POUND) }
].map(
    ({ id, weight, ...fields }): Block => ({
        vendor: "WCP",
        type: "INLINE",
        choices: { bearingSize: id },
        name: `Elevator Bearing Block - Inline (${CHOICES.bearingSize!.options[id]!} Bearings)`,
        partNumber: "WCP-0199",
        builder: "buildWcpInline",
        fields,
        color: "BLACK",
        ...weight
    })
);

// Each corner kit comes with both spacers, 7/32 and 1/16 in, under its cam followers
const SPACERS: Record<string, number> = { LONG: 0.21875, SHORT: 0.0625 };
const WCP_CORNER = Object.entries(SPACERS).flatMap(([length, spacerLength]) =>
    [true, false].map(
        (tubePlug): Block => ({
            vendor: "WCP",
            type: "CORNER",
            choices: { spacerLength: length, tubePlug: tubePlug ? "YES" : "NO" },
            name: `Elevator Corner Bearing Block (${tubePlug ? "Built-in Tube Plug, " : ""}${CHOICES.spacerLength!.options[length]!} Spacers)`,
            partNumber: tubePlug ? "WCP-1810" : "WCP-2072",
            builder: "buildWcpCorner",
            fields: { spacerLength, tubePlug },
            color: "LIGHT_GRAY",
            ...published((tubePlug ? 0.273 : 0.237) * POUND)
        })
    )
);

// Weights from SDS's Billet Elevator Bearing Block page
const SDS = Object.entries(SPACERS).map(
    ([length, spacerLength]): Block => ({
        vendor: "SDS",
        type: "BEARING",
        choices: { spacerLength: length },
        name: `Elevator Bearing Block (${CHOICES.spacerLength!.options[length]!} Spacers)`,
        builder: "buildSdsBearingBlock",
        fields: { spacerLength },
        color: "LIGHT_GRAY",
        ...published((length === "LONG" ? 0.26 : 0.25) * POUND)
    })
);

// V2 has 1/4-20 screws and nuts, V1 shoulder bolts tapped into its plate. The weight is one block of the kit on The
// Thrifty Bot's Sliding Elevator Bearing Block Kit page, with its hardware.
const TTB = [
    { version: "V2", fields: { nuts: true }, weight: published((3 / 16) * POUND) },
    { version: "V1", fields: { nuts: false }, weight: modeled(0.0743) }
].map(
    ({ version, fields, weight }): Block => ({
        vendor: "THRIFTYBOT",
        type: "BEARING",
        choices: { version },
        name: `Sliding Elevator Bearing Block ${version}`,
        partNumber: "TTB-ELEV-SLIDE",
        builder: "buildTtbBearingBlock",
        fields,
        color: "BLACK",
        ...weight
    })
);

// Weights from REV's product pages. The MAXLift face mount's mounting screws are bought apart from its kit.
const REV_MAXLIFT_FACE = [false, true].map(
    (mountingHardware): Block => ({
        vendor: "REV",
        type: "MAXLIFT_FACE",
        choices: { mountingHardware: mountingHardware ? "YES" : "NO" },
        name: `Elevator Bearing Block - MAXLift Face-Mount ${mountingHardware ? "with Mounting Hardware " : ""}(REV)`,
        partNumber: "REV-21-2634",
        builder: "buildRevMaxLiftFace",
        fields: { mountingHardware },
        color: "BLACK",
        ...(mountingHardware ? modeled(0.0988) : published(0.086))
    })
);

/** Every block, in the order FRCDesignLib's Elevator Blocks folder lists them; the first is the studio's default. */
export const BLOCKS: Block[] = [
    ...WCP_BELT_IN_TUBE,
    {
        vendor: "WCP",
        type: "ALIGNMENT_PIN",
        name: '#10-32 x .156" L Alignment Pin (Steel, Black Oxide)',
        partNumber: "WCP-2115",
        builder: "buildWcpAlignmentPin",
        material: "STEEL",
        color: "BLACK",
        ...published(0.002 * POUND)
    },
    { vendor: "WCP", type: "PLATE", name: "Plate Bearing Block", partNumber: "WCP-1458", builder: "buildWcpPlate", color: "LIGHT_GRAY", ...modeled(0.0617) },
    ...WCP_INLINE,
    {
        vendor: "WCP",
        type: "INLINE_CLAMPING",
        name: "Elevator Bearing Block - Inline Clamping (WCP)",
        partNumber: "WCP-0897",
        builder: "buildWcpInlineClamping",
        color: "LIGHT_GRAY",
        // Its store listing's 88 g: the Elevator Components page's 71 g is less than its parts weigh
        ...published(0.088)
    },
    {
        vendor: "WCP",
        type: "CLAMPING",
        name: "Elevator Bearing Block - Clamping (WCP)",
        partNumber: "WCP-0323",
        builder: "buildWcpClamping",
        color: "BLACK",
        ...published(0.092 * POUND)
    },
    ...WCP_CORNER,
    ...SDS,
    ...TTB,
    {
        vendor: "REV",
        type: "BEARING",
        name: "Elevator Bearing Block (REV)",
        partNumber: "REV-20-2051",
        builder: "buildRevBearingBlock",
        color: "BLACK",
        ...published(0.026)
    },
    {
        vendor: "REV",
        type: "CLAMPING",
        name: "Elevator Bearing Block - Clamping (REV)",
        partNumber: "REV-21-2636",
        builder: "buildRevClamping",
        color: "BLACK",
        ...published(0.033)
    },
    ...REV_MAXLIFT_FACE,
    {
        vendor: "REV",
        type: "MAXLIFT_END",
        name: "Elevator Bearing Block - MAXLift End-Mount (REV)",
        partNumber: "REV-21-2618",
        builder: "buildRevMaxLiftEnd",
        color: "BLACK",
        ...published(0.1)
    }
];

export const COLUMNS = ["vendor", "blockType", ...Object.keys(CHOICES)];
const ENUMS: Record<string, [string, Enum]> = {
    vendor: ["Vendor", ElevatorBlockVendor],
    blockType: ["Type", ElevatorBlockType],
    ...Object.fromEntries(
        Object.entries(CHOICES).map(([id, { name, enumName, options }]) => [
            id,
            [name, new Enum(enumName, [...Object.keys(options), NONE], { ...options, [NONE]: "None" })]
        ])
    )
};
const enums = COLUMNS.map((id) => ENUMS[id]![1]);

const CATALOG = new KeyMap<Key, Block>(
    keyOf,
    BLOCKS.map((block): [Key, Block] => [[block.vendor, block.type, ...Object.keys(CHOICES).map((id) => block.choices?.[id] ?? NONE)], block])
);

export const TABLE = new LookupTable(COLUMNS, CATALOG.keys());

// An input the default block lacks defaults to its first option: `resolveChoices` takes `NONE` where it's the only one
export const DEFAULTS = CATALOG.keys()[0]!.map((value, index) => (value === NONE ? enums[index]!.values[0]! : value));

export const STUDIOS = {
    elevatorBlock: new ConfiguredStudio({
        name: "elevatorBlock",
        feature: "libraryElevatorBlock",
        inputs: COLUMNS.map((id, index) => {
            const [name, enumeration] = ENUMS[id]!;
            return TABLE.input(listInput({ id, name, enumeration, default: DEFAULTS[index]! }));
        }),
        tab: "Elevator Block",
        mateConnector: "mateConnector"
    })
};

// SDS gives its block no part number
function blockPage({ vendor, partNumber }: Block): string | undefined {
    return vendor === "SDS"
        ? "https://www.swervedrivespecialties.com/products/billet-elevator-bearing-block"
        : productPage(vendor, partNumber);
}

/** One configuration of the studio: its inputs' options, and the part it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly block: Block
    ) {}

    get name(): string {
        return this.block.name;
    }

    manifest(): Record<string, unknown> {
        return partManifest(this.values, {
            name: this.name,
            vendor: ElevatorBlockVendor.names![this.block.vendor],
            partNumber: this.block.partNumber,
            material: this.block.material === "STEEL" ? "Steel" : "Aluminum - 6061",
            mass: this.block.mass,
            url: blockPage(this.block)
        });
    }
}
export { Record_ as Record };

export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    elevatorBlock: new KeyMap(
        keyOf,
        CATALOG.items().map(([key, block]): [Key, Record_] => [key, new Record_(TABLE.shown(key), block)])
    )
};

// Where the studio was last released: `fs release elevatorBlocks` records it beside this file
export const LOCATIONS = readLocations(FILES, modulePath(import.meta.url));

// FeatureScript

function blockFields(block: Block): string {
    return fsFields({
        builder: string(block.builder),
        ...Object.fromEntries(Object.entries(block.fields ?? {}).map(([id, value]) => [id, typeof value === "boolean" ? String(value) : typeof value === "number" ? number(value) : string(value)])),
        name: string(block.name),
        vendor: string(ElevatorBlockVendor.names![block.vendor]!),
        ...(block.partNumber ? { partNumber: string(block.partNumber) } : {}),
        ...(blockPage(block) ? { url: string(blockPage(block)!) } : {}),
        material: string(block.material ?? "ALUMINUM"),
        color: string(block.color),
        mass: `${number(Number(block.mass.toPrecision(6)))} * kilogram`
    });
}

const predicate =
    "/** The feature's parameters: an enum per input of its configuration. */\nexport predicate elevatorBlockPredicate(definition is map)\n{\n" +
    COLUMNS.map((id) => {
        const [name, enumeration] = ENUMS[id]!;
        return `    annotation { "Name" : ${string(name)}, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }\n    definition.${id} is ${enumeration.name};\n`;
    }).join("\n") +
    "}";

export const CONTENTS = [
    ...enums,
    new Code(predicate),
    new Code(
        `/** The feature's parameters, in the order \`ELEVATOR_BLOCKS\` is nested by. */\nexport const ELEVATOR_BLOCK_INPUTS = [${COLUMNS.map(string).join(", ")}];`
    ),
    new Code(
        "/** What each vendor makes, by vendor, type and each input after: what builds each block, its sizes in inches, and its properties. */\n" +
            `export const ELEVATOR_BLOCKS = ${nested(
                CATALOG.items().map(([key, block]): [Key, string] => [key, blockFields(block)]),
                enums
            )};`
    )
];

// FRCDesign's manifest

/** The part set's manifest, for FRCDesign: its studio and records, and its catalog. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/elevatorBlocks/blockTables.ts",
        studios: studiosManifest(STUDIOS, RECORDS, LOCATIONS),
        vendors: vendorsManifest(ElevatorBlockVendor),
        elevatorBlocks: CATALOG.items().map(([key, block]) => ({
            ...Object.fromEntries(COLUMNS.map((id, index) => [id, key[index]])),
            ...(block.partNumber ? { partNumber: block.partNumber } : {})
        }))
    };
}

export const EXPORTS = { "elevatorBlocks.gen.json": jsonDumps(manifest(), 2) + "\n" };
