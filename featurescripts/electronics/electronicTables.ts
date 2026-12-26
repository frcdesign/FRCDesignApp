/**
 * FRCDesign's library electronics, generated for FRCDesignApp: the devices FRC robots carry most, each built by its own
 * function in FeatureScript (`revElectronics.fs` and the rest).
 *
 * Each device has a Part Studio of its own, so FRCDesign lists each by its own name. Its one input, the device, is fixed.
 */

import { ConfiguredStudio, Input, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code, Import } from "../../fs/src/cli/gen.ts";
import { fsFields, keyOf, nested, partManifest, studiosManifest, vendorsManifest, type Key } from "../../fs/src/cli/part-sets.ts";
import { Enum, number, string } from "../../fs/src/cli/tables.ts";
import { vendorEnum, type VendorId } from "../../fs/src/cli/vendors.ts";
import { KeyMap } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

export const ElectronicVendor = vendorEnum("ElectronicVendor", ["REV", "ANDYMARK", "WCP", "MK"]);

/** Each material, as robotProperties.fs names it, and as Onshape shows it. */
const MATERIALS = { ABS: "ABS", POLYCARBONATE: "Polycarbonate" };

export interface Device {
    /** Its option of the feature's Device. */
    id: string;
    /** Its Part Studio's name, and its tab's. */
    studio: string;
    tab: string;
    name: string;
    vendor: VendorId;
    partNumber: string;
    url: string;
    /** The function that builds it. */
    builder: string;
    /** What its housing is made of. */
    material: keyof typeof MATERIALS;
    /** Its housing's color, as robotProperties.fs names it. */
    color: "BLACK" | "LIGHT_GRAY" | "WHITE";
    /** In kilograms. */
    mass: number;
    /** What it does in a robot, for FRCDesign's assembly checks. */
    role?: "battery" | "main-breaker" | "power-distribution" | "robot-controller" | "radio" | "signal-light" | "motor-controller";
    /** Where its power wires go, each with a mate connector its wire leaves along. */
    terminals?: Terminal[];
    /** The boxes its wires need clear to bend in, from one corner to the other, in its millimeters. */
    wireRoom?: { name: string; from: Point; to: Point }[];
}

type Point = [number, number, number];

export interface Terminal {
    /** Its mate connector's. */
    id: string;
    name: string;
    at: Point;
    out: Point;
}

/** How far wires need to turn, in millimeters. TODO: assumed: 2 in. for the battery's 6 AWG, and 1.5 in. for the rest. */
const HEAVY_BEND = 50.8;
const BEND = 38.1;

const POUND = 0.45359237;

/** Every device, the most used first. */
export const DEVICES: Device[] = [
    {
        id: "SYSTEM_CORE",
        studio: "systemCore",
        tab: "SystemCore",
        name: "SystemCore",
        vendor: "ANDYMARK",
        // AndyMark's am-6000_2GB and am-6000_4GB, which are the same but for their memory
        partNumber: "am-6000",
        url: "https://andymark.com/products/limelight-systemcore",
        builder: "buildSystemCore",
        // TODO: assumed
        material: "ABS",
        color: "BLACK",
        // Limelight's alpha specification
        mass: 0.215,
        // TODO: which of its connectors takes power: its STEP file doesn't say
        role: "robot-controller"
    },
    {
        id: "POWER_DISTRIBUTION_HUB",
        studio: "powerDistributionHub",
        tab: "Power Distribution Hub",
        name: "Power Distribution Hub (PDH)",
        vendor: "REV",
        partNumber: "REV-11-1850",
        url: "https://www.revrobotics.com/rev-11-1850/",
        builder: "buildPowerDistributionHub",
        // TODO: assumed
        material: "ABS",
        color: "BLACK",
        // REV's product page
        mass: 0.517,
        role: "power-distribution",
        // REV's drawing labels them, + on the left with the input toward the reader
        terminals: [
            { id: "batteryPositive", name: "Battery +, from the main breaker", at: [20, -112, 20], out: [0, -1, 0] },
            { id: "batteryNegative", name: "Battery -, from the battery", at: [33, -112, 20], out: [0, -1, 0] }
        ],
        wireRoom: [
            { name: "battery", from: [13, -115 - HEAVY_BEND, 8], to: [40, -115, 36] },
            { name: "channels 10 to 23", from: [-56 - BEND, -87, 6], to: [-56, 100, 36] },
            { name: "channels 0 to 9", from: [56, -55, 6], to: [56 + BEND, 100, 36] }
        ]
    },
    {
        id: "BATTERY",
        studio: "battery",
        tab: "Robot Battery",
        name: "Robot Battery",
        vendor: "MK",
        partNumber: "ES17-12",
        url: "https://andymark.com/products/mk-es17-12-12v-sla-battery-set-of-2",
        builder: "buildBattery",
        material: "ABS",
        color: "LIGHT_GRAY",
        // MK's datasheet
        mass: 5.86,
        role: "battery",
        // MK's drawing labels them
        terminals: [
            { id: "positive", name: "+, to the main breaker", at: [70, -24.6, 163.3], out: [0, 0, 1] },
            { id: "negative", name: "-, to the power distribution's -", at: [-70, -24.6, 163.3], out: [0, 0, 1] }
        ],
        wireRoom: [{ name: "battery", from: [-90, -38, 168], to: [90, -10, 168 + HEAVY_BEND] }]
    },
    {
        id: "MAIN_BREAKER",
        studio: "mainBreaker",
        tab: "120A Main Breaker",
        name: "120A Main Breaker",
        vendor: "ANDYMARK",
        partNumber: "am-0282a",
        url: "https://andymark.com/products/surface-mount-120-amp-breaker-by-eaton-bussmann",
        builder: "buildMainBreaker",
        // TODO: assumed. The sheet says only a thermoset plastic.
        material: "ABS",
        color: "BLACK",
        // AndyMark's product page
        mass: 0.24 * POUND,
        role: "main-breaker",
        // TODO: which is the battery's: the sheet doesn't say, but the breaker's own label does
        terminals: [
            { id: "stud1", name: "Stud, battery or load as the breaker is labeled", at: [13.34, 28.32, 21.2], out: [0, 1, 0] },
            { id: "stud2", name: "Stud, battery or load as the breaker is labeled", at: [-13.34, -28.32, 21.2], out: [0, -1, 0] }
        ],
        wireRoom: [
            { name: "battery", from: [3, 37, 11], to: [24, 37 + HEAVY_BEND, 24] },
            { name: "battery", from: [-24, -37 - HEAVY_BEND, 11], to: [-3, -37, 24] }
        ]
    },
    {
        id: "RADIO",
        studio: "radio",
        tab: "Robot Radio",
        name: "Robot Radio (VH-109)",
        vendor: "WCP",
        partNumber: "WCP-1538",
        url: "https://wcproducts.com/products/frc-radio",
        builder: "buildRadio",
        // TODO: assumed
        material: "ABS",
        color: "BLACK",
        // Vivid-Hosting's drawing
        mass: 0.4 * POUND,
        role: "radio",
        // Its drawing leaves its polarity to frc-radio.vivid-hosting.net
        terminals: [{ id: "power", name: "Power", at: [59.7, 13.7, 12.1], out: [1, 0, 0] }],
        wireRoom: [
            { name: "power and Ethernet", from: [60, -20, 5], to: [60 + BEND, 18, 20] },
            { name: "Ethernet", from: [-58 - BEND, -15, 5], to: [-58, 15, 20] }
        ]
    },
    {
        id: "SIGNAL_LIGHT",
        studio: "signalLight",
        tab: "Robot Signal Light",
        name: "Robot Signal Light (RSL)",
        vendor: "ANDYMARK",
        partNumber: "am-3583",
        url: "https://andymark.com/products/robot-signal-light",
        builder: "buildSignalLight",
        // Its dome's
        material: "POLYCARBONATE",
        color: "BLACK",
        // AndyMark's product page, with its bulb: Werma's data sheet says 39 g without
        mass: 0.1085 * POUND,
        role: "signal-light"
    },
    {
        id: "SPARK_MAX",
        studio: "sparkMax",
        tab: "SPARK MAX",
        name: "SPARK MAX Brushless Motor Controller",
        vendor: "REV",
        partNumber: "REV-11-2158",
        url: "https://www.revrobotics.com/rev-11-2158/",
        builder: "buildSparkMax",
        // TODO: assumed
        material: "ABS",
        color: "WHITE",
        // REV's product page
        mass: 0.1133,
        role: "motor-controller",
        // REV's STEP file colors them
        terminals: [
            { id: "positive", name: "Power +", at: [-40.6, 4.9, 7.6], out: [-1, 0, 0] },
            { id: "negative", name: "Power -", at: [-40.6, -4.9, 7.6], out: [-1, 0, 0] },
            { id: "motor", name: "Motor's three wires", at: [40.6, 0, 7.6], out: [1, 0, 0] }
        ],
        wireRoom: [
            { name: "power", from: [-41 - BEND, -10, 3], to: [-41, 10, 13] },
            { name: "motor", from: [41, -13, 3], to: [41 + BEND, 13, 13] }
        ]
    },
    {
        id: "MINI_POWER_MODULE",
        studio: "miniPowerModule",
        tab: "Mini Power Module",
        name: "Mini Power Module (MPM)",
        vendor: "REV",
        partNumber: "REV-11-1956",
        url: "https://www.revrobotics.com/rev-11-1956/",
        builder: "buildMiniPowerModule",
        // TODO: assumed
        material: "ABS",
        color: "BLACK",
        // TODO: weigh one. REV's page says 18 g, under half what its STEP file's 38.2 cm³ of parts could weigh, so this is
        // that volume at the Power Distribution Hub's density.
        mass: 0.057,
        // REV's drawing labels them
        terminals: [
            { id: "positive", name: "Input +", at: [-4.1, -43, 13], out: [0, -1, 0] },
            { id: "negative", name: "Input -", at: [3.4, -43, 13], out: [0, -1, 0] }
        ],
        wireRoom: [{ name: "input", from: [-9, -43 - BEND, 6], to: [9, -43, 26] }]
    }
];

export const ElectronicDevice = new Enum(
    "ElectronicDevice",
    DEVICES.map(({ id }) => id),
    Object.fromEntries(DEVICES.map(({ id, name }) => [id, name]))
);

export const STUDIOS: Record<string, ConfiguredStudio> = Object.fromEntries(
    DEVICES.map(({ id, studio, tab, name }) => [
        studio,
        new ConfiguredStudio({
            name: studio,
            feature: "libraryElectronicDevice",
            inputs: [
                new Input({
                    id: "device",
                    name: "Device",
                    parameter: "device",
                    enumName: ElectronicDevice.name,
                    options: [new Option({ id, name, value: id })]
                })
            ],
            tab,
            mateConnector: "mateConnector"
        })
    ])
);

/** A studio's one configuration, and the part it makes. */
export class Record_ {
    readonly values: Record<string, string> = {};

    constructor(readonly device: Device) {}

    get name(): string {
        return this.device.name;
    }

    manifest(): Record<string, unknown> {
        const { name, vendor, partNumber, material, mass, url } = this.device;
        return partManifest(this.values, { name, vendor: ElectronicVendor.names![vendor], partNumber, material: MATERIALS[material], mass, url });
    }
}
export { Record_ as Record };

export const RECORDS: Record<string, KeyMap<Key, Record_>> = Object.fromEntries(
    DEVICES.map((device) => [device.studio, new KeyMap(keyOf, [[[device.id], new Record_(device)] as [Key, Record_]])])
);

// Where the studios were last released: `fs release electronics` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

const vector = (point: Point) => `vector(${point.map(number).join(", ")})`;

function deviceFields({ builder, name, vendor, partNumber, material, color, mass, terminals = [] }: Device): string {
    return fsFields({
        builder: string(builder),
        name: string(name),
        vendor: string(ElectronicVendor.names![vendor]!),
        partNumber: string(partNumber),
        material,
        color,
        mass: `${number(Number(mass.toPrecision(6)))} * kilogram`,
        terminals: `[${terminals
            .map(({ id, at, out }) => fsFields({ id: string(id), at: `${vector(at)} * millimeter`, out: vector(out) }))
            .join(", ")}]`
    });
}

export const CONTENTS = [
    new Import("core/robotProperties.fs"),
    ElectronicDevice,
    new Code(
        "/** What builds each device, and its properties. */\n" +
            `export const ELECTRONIC_DEVICES = ${nested(
                DEVICES.map((device): [Key, string] => [[device.id], deviceFields(device)]),
                [ElectronicDevice]
            )};`
    )
];

// FRCDesign's manifest

/** The part set's manifest, for FRCDesign: its studios and records, and its catalog. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/electronics/electronicTables.ts",
        studios: studiosManifest(STUDIOS, RECORDS, LOCATIONS),
        vendors: vendorsManifest(ElectronicVendor),
        electronics: DEVICES.map(({ id, studio, vendor, partNumber, role, terminals, wireRoom }) => ({
            device: id,
            studio,
            vendor,
            partNumber,
            role,
            terminals: terminals?.map(({ id, name }) => ({ id, name })),
            wireRoom
        }))
    };
}

export const EXPORTS = { "electronics.gen.json": jsonDumps(manifest(), 2) + "\n" };
