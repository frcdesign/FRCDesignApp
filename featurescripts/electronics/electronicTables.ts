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
}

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
        mass: 0.215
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
        mass: 0.517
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
        mass: 5.86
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
        mass: 0.24 * POUND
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
        mass: 0.4 * POUND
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
        mass: 0.1085 * POUND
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
        mass: 0.1133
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
        mass: 0.057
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

function deviceFields({ builder, name, vendor, partNumber, url, material, color, mass }: Device): string {
    return fsFields({
        builder: string(builder),
        name: string(name),
        vendor: string(ElectronicVendor.names![vendor]!),
        partNumber: string(partNumber),
        url: string(url),
        material,
        color,
        mass: `${number(Number(mass.toPrecision(6)))} * kilogram`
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
        electronics: DEVICES.map(({ id, vendor, partNumber }) => ({ device: id, vendor, partNumber }))
    };
}

export const EXPORTS = { "electronics.gen.json": jsonDumps(manifest(), 2) + "\n" };
