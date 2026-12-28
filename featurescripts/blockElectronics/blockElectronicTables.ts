/**
 * FRCDesign's block electronics, generated for FRCDesignApp: each device's outside box with its mounting holes, for block
 * CAD. The `electronics` set has some of them in more detail, with other origins.
 *
 * Sizes are measured from FRCDesignLib's Block Electrical Component (blockElectronics.md).
 */

import { ConfiguredStudio, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { fsFields, fsMap, listInput } from "../../fs/src/cli/part-sets.ts";
import { Enum, inch, number, string } from "../../fs/src/cli/tables.ts";
import { VENDORS, type VendorId } from "../../fs/src/cli/vendors.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { listedPartNumber } from "../core/lib/pages.ts";

/** A device's mounting holes, along Z, in inches. */
export interface MountingHoles {
    diameter: number;
    /** Their centers, from the origin. */
    at: [number, number][];
    /** The screw its maker says they take. */
    screw?: string;
    /** How deep they go into its bottom, tapped. Without it, they go through. */
    tappedDepth?: number;
}

export interface Device {
    /** Its option's, and its part's: FRCDesignLib's own. */
    name: string;
    /** Along X, Y and Z, in inches. Its top is centered on the origin. */
    size: [number, number, number];
    holes?: MountingHoles;
    /** What its housing is made of, a key of blockElectronics.fs's HOUSINGS. */
    housing: "plastic" | "whitePlastic" | "polycarbonate" | "aluminum";
    vendor: VendorId;
    partNumber: string;
    url: string;
    /** In kilograms. */
    mass: number;
}

const POUND = 0.45359237;

/** Centers `x` and `y` either side of the middle, in all four corners. */
const corners = (x: number, y: number): [number, number][] => [
    [-x, -y],
    [x, -y],
    [x, y],
    [-x, y]
];

export const DEVICES: Record<string, Device> = {
    POWER_DISTRIBUTION_HUB: {
        name: "Power Distribution Hub (PDH)",
        size: [8.875, 4.375, 1.5625],
        // REV's product page
        holes: { diameter: 0.19685, screw: "#10", at: corners(4.25, 2) },
        housing: "plastic",
        vendor: "REV",
        partNumber: "REV-11-1850",
        url: "https://www.revrobotics.com/rev-11-1850/",
        // REV's product page
        mass: 0.517
    },
    POWER_DISTRIBUTION_PANEL_2_0: {
        name: "Power Distribution Panel (PDP) 2.0",
        size: [9.25, 4.12, 1.44],
        holes: { diameter: 0.196, at: corners(4.375, 1.81) },
        housing: "plastic",
        vendor: "WCP",
        partNumber: "WCP-1690",
        url: "https://wcproducts.com/products/wcp-1690",
        // CTRE's product page, without its breakers
        mass: 1.2 * POUND
    },
    ANDYMARK_POWER_DISTRIBUTION: {
        name: "AndyMark Power Distribution (AMPD)",
        size: [9.271, 4.021, 1.57],
        // AndyMark's product page. They're off center.
        holes: {
            diameter: 0.196,
            screw: "#10",
            at: [
                [-3.7232, -1.75],
                [4.2768, -1.75],
                [4.2768, 1.75],
                [-3.7232, 1.75]
            ]
        },
        housing: "plastic",
        vendor: "ANDYMARK",
        partNumber: "am-5754",
        url: "https://andymark.com/products/ampd-andymark-power-distribution",
        // AndyMark's product page
        mass: 1.25 * POUND
    },
    MINI_POWER_MODULE: {
        name: "Mini Power Module (MPM)",
        size: [3.375, 1.875, 1.161],
        // REV's product page
        holes: { diameter: 0.19685, screw: "#10", at: corners(1.5, 0.75) },
        housing: "plastic",
        vendor: "REV",
        partNumber: "REV-11-1956",
        url: "https://www.revrobotics.com/rev-11-1956/",
        // TODO: weigh one: electronicTables.ts's estimate, as REV's page says too little
        mass: 0.057
    },
    MAIN_BREAKER: {
        name: "Main Breaker",
        size: [1.9, 2.89, 1.74],
        holes: {
            diameter: 0.26,
            at: [
                [-0.525, 1.115],
                [0.525, -1.115]
            ]
        },
        housing: "plastic",
        vendor: "ANDYMARK",
        partNumber: "am-0282a",
        url: "https://andymark.com/products/surface-mount-120-amp-breaker-by-eaton-bussmann",
        // AndyMark's product page
        mass: 0.24 * POUND
    },
    ROBORIO: {
        name: "RoboRio 1.0/2.0",
        size: [5.637, 5.754, 1.3665],
        // NI's user manual
        holes: { diameter: 0.089, screw: "#4", at: corners(2.5, 2), tappedDepth: 0.157 },
        housing: "plastic",
        vendor: "ANDYMARK",
        partNumber: "am-3000a",
        url: "https://andymark.com/products/ni-roborio-2-0",
        // NI's specifications of the roboRIO 2.0. The 1.0's is 5 g less.
        mass: 0.335
    },
    SYSTEM_CORE: {
        name: "SystemCore",
        size: [2.815, 5.33465, 1.1],
        holes: { diameter: 0.1772, at: corners(1.2598, 2.5197) },
        housing: "plastic",
        vendor: "ANDYMARK",
        partNumber: "am-6000",
        url: "https://andymark.com/products/limelight-systemcore",
        // Limelight's alpha specification
        mass: 0.215
    },
    RADIO_2_0: {
        name: "Robot Radio (VH-109 V2) 2.0",
        size: [2.126, 1.181, 4.525],
        housing: "plastic",
        vendor: "ANDYMARK",
        partNumber: "am-5583b",
        url: "https://andymark.com/products/vivid-hosting-vh-109-frc-radio-v2",
        // TODO: weigh one: AndyMark's shipping weight
        mass: 0.194
    },
    RADIO_1_0: {
        name: "Robot Radio (VH-109) 1.0",
        size: [2.05, 1.26, 4.69],
        housing: "plastic",
        vendor: "WCP",
        partNumber: "WCP-1538",
        url: "https://wcproducts.com/products/frc-radio",
        // Vivid-Hosting's drawing
        mass: 0.4 * POUND
    },
    PIGEON_2_0: {
        name: "Pigeon 2.0",
        size: [1.77, 1.77, 0.5],
        // CTRE's guide
        holes: {
            diameter: 0.1285,
            screw: "#4",
            at: [
                [-0.569, -0.569],
                [0.569, 0.569]
            ]
        },
        housing: "polycarbonate",
        vendor: "WCP",
        partNumber: "WCP-1521",
        url: "https://wcproducts.com/products/wcp-1521",
        // CTRE's guide, with its wires
        mass: 0.03039
    },
    CANANDGYRO: {
        name: "CANandGyro",
        size: [1.45669, 1.3937, 0.70472],
        holes: {
            diameter: 0.1695,
            at: [
                [-0.5, -0.5],
                [0.5, 0.5]
            ]
        },
        housing: "plastic",
        vendor: "REDUX",
        partNumber: "boron-canandgyro",
        url: "https://shop.reduxrobotics.com/products/boron-canandgyro",
        // Redux's documentation
        mass: 0.017
    },
    CANIVORE: {
        name: "CANivore",
        size: [2.2548, 1.55, 0.75],
        holes: { diameter: 0.1285, at: corners(0.8, 0.45) },
        housing: "plastic",
        vendor: "WCP",
        partNumber: "WCP-1522",
        url: "https://wcproducts.com/products/wcp-1522",
        // CTRE's guide, without its cables
        mass: 0.03289
    },
    SPARK_MAX: {
        name: "SparkMax",
        size: [2.72638, 1.35827, 0.98228],
        housing: "whitePlastic",
        vendor: "REV",
        partNumber: "REV-11-2158",
        url: "https://www.revrobotics.com/rev-11-2158/",
        // REV's product page
        mass: 0.1133
    },
    TALON_FXS: {
        name: "Talon FXS",
        // With its mounting plate
        size: [4.5, 1.43, 1.025],
        // CTRE's guide
        holes: {
            diameter: 0.21,
            screw: "#10",
            at: [
                [-2, 0],
                [2, 0]
            ]
        },
        housing: "aluminum",
        vendor: "WCP",
        partNumber: "WCP-1692",
        url: "https://wcproducts.com/products/wcp-1692",
        // CTRE's guide, with its mounting plate
        mass: 0.3 * POUND
    },
    NOVA: {
        name: "Nova",
        size: [2.17924, 2.147, 0.7607],
        holes: {
            diameter: 0.1065,
            at: [
                [0, -0.9449],
                [0, 0.9449]
            ]
        },
        housing: "plastic",
        vendor: "THRIFTYBOT",
        partNumber: "TTB-0100",
        url: "https://www.thethriftybot.com/products/thrifty-nova",
        // The Thrifty Bot's product page
        mass: 0.21 * POUND
    }
};

const IDS = Object.keys(DEVICES);

export const BlockElectronicDevice = new Enum(
    "BlockElectronicDevice",
    IDS,
    Object.fromEntries(IDS.map((id) => [id, DEVICES[id]!.name]))
);

export const STUDIOS = {
    blockElectronic: new ConfiguredStudio({
        name: "blockElectronic",
        feature: "blockElectronic",
        inputs: [listInput({ id: "device", name: "Electrical Component", enumeration: BlockElectronicDevice, default: IDS[0]! })],
        tab: "Block Electrical Component",
        mateConnector: "mateConnector"
    })
};

export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

/** What a device's part is sold as. */
const listing = ({ name, vendor, partNumber, url }: Device) => ({
    name,
    vendor: VENDORS[vendor].company as string,
    partNumber: listedPartNumber(vendor, partNumber),
    url
});

function deviceFields(device: Device): string {
    const { size, holes, housing, mass } = device;
    const properties = {
        ...Object.fromEntries(Object.entries(listing(device)).map(([key, value]) => [key, string(value)])),
        housing: string(housing),
        mass: `${number(Number(mass.toPrecision(6)))} * kilogram`
    };
    const vector = (values: number[]) => `vector(${values.map(number).join(", ")}) * inch`;
    return fsFields({
        size: vector(size),
        ...(holes && {
            holes: fsFields({
                diameter: inch(holes.diameter),
                at: `[${holes.at.map(vector).join(", ")}]`,
                ...(holes.screw && { screw: string(holes.screw) }),
                ...(holes.tappedDepth && { tappedDepth: inch(holes.tappedDepth) })
            })
        }),
        properties: fsFields(properties)
    });
}

export const CONTENTS = [
    BlockElectronicDevice,
    new Code(
        "/** Each device's size, its top centered on the origin, its mounting holes along Z, and its properties. */\n" +
            `export const BLOCK_ELECTRONICS = ${fsMap(IDS.map((id) => [BlockElectronicDevice.get(id), deviceFields(DEVICES[id]!)] as const))};`
    )
];

/** The part set's manifest: its studio, where it was last released, and a record for each device. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/blockElectronics/blockElectronicTables.ts",
        studios: Object.fromEntries(
            Object.entries(STUDIOS).map(([name, studio]) => [
                name,
                {
                    ...studio.manifest(),
                    location: LOCATIONS[name] ?? null,
                    records: IDS.map((id) => ({ values: { device: id }, ...listing(DEVICES[id]!) }))
                }
            ])
        )
    };
}

export const EXPORTS = { "blockElectronics.gen.json": jsonDumps(manifest(), 2) + "\n" };
