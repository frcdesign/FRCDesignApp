/**
 * FRCDesign's library electronics, generated for FRCDesignApp: the devices FRC robots carry most, each built by its own
 * function in FeatureScript (`revElectronics.fs` and the rest).
 *
 * Each device has a Part Studio of its own, so FRCDesign lists each by its own name. Its one input, the device, is fixed.
 * The sensors' studios are a part set of their own (sensorTables.ts).
 */

import { Decal, type ArtLayer } from "../../fs/src/cli/decal-art.ts";
import { ConfiguredStudio, Input, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code, Import } from "../../fs/src/cli/gen.ts";
import { fsFields, keyOf, nested, partManifest, studiosManifest, vendorsManifest, type Key } from "../../fs/src/cli/part-sets.ts";
import { Enum, number, string } from "../../fs/src/cli/tables.ts";
import { vendorEnum, type VendorId } from "../../fs/src/cli/vendors.ts";
import { KeyMap } from "../../fs/src/util/pyformat.ts";
import { capitalize, jsonDumps } from "../../fs/src/util/text.ts";
import { listedPartNumber } from "../core/lib/pages.ts";
import {
    CANDI_LABEL,
    CANCODER_LABEL,
    CANIVORE_LABEL,
    CANRANGE_LABEL,
    PIGEON_LABEL,
    TALON_FXS_COVER,
    TALON_FXS_LABEL,
    TALON_FXS_PLATE,
    TALON_FXS_SIDE,
    THROUGH_BORE_LABEL,
    VRM_LABEL
} from "./lib/ctreArt.ts";
import { LIMELIGHT_3_NAME, LIMELIGHT_3_POLARITY, LIMELIGHT_4_NAME, LIMELIGHT_4_POLARITY } from "./lib/limelightArt.ts";
import { THRIFTY_NOVA_LABEL } from "./lib/novaArt.ts";
import { ROBORIO_LABELS } from "./lib/niArt.ts";
import { PDP_END, PDP_LABELS, PDP_SIDE } from "./lib/pdpArt.ts";
import { BATTERY_LABEL, MAIN_BREAKER_LABELS, MAIN_BREAKER_RESET } from "./lib/powerArt.ts";
import { RADIO_LIGHTS, RADIO_NAME, RADIO_PORTS } from "./lib/radioArt.ts";
import { ORANGE_PI_CASE_LABELS } from "./lib/reduxArt.ts";
import { MPM_LABELS, PDH_DIGITS, PDH_LABELS, PDH_TERMINALS, PH_LABELS, PH_PORTS, PH_VOLTAGES, SERVO_HUB_LABEL, SERVO_HUB_PORTS, SERVO_HUB_TERMINALS, SPARK_FLEX_LABEL, SPARK_FLEX_MODE, SPARK_MAX_LABEL, SPARK_MAX_PHASES, SPARK_MAX_POWER } from "./lib/revArt.ts";
import { SIGNAL_LIGHT_BAND } from "./lib/signalLightArt.ts";
import { SYSTEM_CORE_LABELS } from "./lib/systemCoreArt.ts";
import { CANNECT_DIRECT, CANNECT_INJECT } from "./lib/swyftArt.ts";
import { TERMINAL_BLOCK_LABELS } from "./lib/terminalBlockArt.ts";

export const ElectronicVendor = vendorEnum("ElectronicVendor", ["REV", "ANDYMARK", "WCP", "MK", "ADAFRUIT", "GRAPPLE", "PWF", "CZH_LABS", "CTRE", "LIMELIGHT", "SWYFT", "ARDUCAM", "THRIFTYBOT", "REDUX", "ORANGE_PI", "BRAINBOXES", "TP_LINK", "ANDERSON", "FERRULES_DIRECT"]);

/** Each material, as robotProperties.fs names it, and as Onshape shows it. */
const MATERIALS = { ALUMINUM: "Aluminum - 6061", ABS: "ABS", POLYCARBONATE: "Polycarbonate", NYLON: "Nylon 6/6", CIRCUIT_BOARD: "FR-4", NEODYMIUM: "Neodymium magnet", TINNED_COPPER: "Tin-plated copper" };

export interface Device {
    /** Its option of the feature's Device. */
    id: string;
    /** Its Part Studio's name, and its tab's. */
    studio: string;
    tab: string;
    name: string;
    vendor: VendorId;
    /** Without one where its vendor lists none. */
    partNumber?: string;
    url: string;
    /** The function that builds it. */
    builder: string;
    /** What its housing is made of. */
    material: keyof typeof MATERIALS;
    /** Its housing's color, as robotProperties.fs names it, or slate. */
    color: "BLACK" | "LIGHT_GRAY" | "WHITE" | "SLATE" | "RED" | "MEDIUM_GRAY";
    /** In kilograms. */
    mass: number;
    /** What it does in a robot, for FRCDesign's assembly checks. */
    role?: "battery" | "main-breaker" | "power-distribution" | "robot-controller" | "radio" | "signal-light" | "motor-controller" | "sensor" | "imu";
    /** Where its wires go, each with a mate connector its wire leaves along. */
    terminals?: Terminal[];
    /** The boxes its wires need clear to bend in, from one corner to the other, in its millimeters. */
    wireRoom?: { name: string; from: Point; to: Point }[];
    /** Its mounting holes, along Z, which the feature cuts and marks. */
    holes?: Holes;
    /** Its lettering and logos, by name. */
    decals?: Record<string, Print>;
    /** Where a sensor looks, with a mate connector named `beam`. */
    beam?: Beam;
}

type Point = [number, number, number];

/** A decal on a flat face, or round a device's axis. */
export interface Print {
    /** Across then up as it's read, from `on`'s origin along its axes. */
    art: ArtLayer[];
    /** A point on its face within the decal's middle, in the device's millimeters, where that's not its middle. */
    touching?: [number, number];
    pixelsPerMm?: number;
    /** The face: how high it is, for one facing up, its art read from -Y. Otherwise where its art's axes are. */
    on: number | { origin: Point; across: Point; out: Point } | Band;
}

/** Round Z, on -Y: its art's axes' height, and its radius. */
interface Band {
    height: number;
    radius: number;
}

export interface Terminal {
    /** Its mate connector's. */
    id: string;
    name: string;
    at: Point;
    out: Point;
}

interface Holes {
    /** As core/tappedHole.fs's `setHoleAttributes` takes it. */
    spec: string;
    /** Their centers, in (x, y). */
    at: [number, number][];
    /** Where their sides start, and how far they go, between any counterbores. */
    from: number;
    length: number;
}

export interface Beam {
    /** Its window, in the device's millimeters. */
    from: Point;
    along: Point;
    /** The farthest it's sold as sensing. */
    rangeMm: number;
    /** The whole angle it sees, side to side, at its widest setting. Absent where its maker doesn't publish one. */
    spreadDegrees?: number;
    /** What has to face it. A sensor without one sees whatever is in front of it. */
    facing?: "emitter" | "receiver" | "reflector";
}

/** A hole `diameter` millimeters across, for a `size` screw where its maker says. */
const clearance = (diameter: number, size?: string) =>
    fsFields({ holeDiameter: `${number(diameter)} * millimeter`, ...(size ? { size: string(size) } : {}) });

/** How far wires need to turn, in millimeters. TODO: assumed: 2 in. for the battery's 6 AWG, and 1.5 in. for the rest. */
const HEAVY_BEND = 50.8;
const BEND = 38.1;

/** How far its reset lever is turned from the main breaker's length. */
const RESET_TURN = -Math.atan2(4.7, 14.1);

const POUND = 0.45359237;

/** Ferrules Direct's 90 degree lugs for 4 AWG, by the stud they fit. */
function lug(id: string, stud: string, partNumber: string, slug: string, builder: string): Device {
    return {
        id,
        studio: partNumber.toLowerCase(),
        tab: `4 AWG 90 Degree Lug, ${stud} Stud`,
        name: `4 AWG 90 Degree Lug, ${stud} Stud`,
        vendor: "FERRULES_DIRECT",
        partNumber,
        url: `https://www.ferrulesdirect.com/products/${slug}`,
        builder,
        material: "TINNED_COPPER",
        color: "MEDIUM_GRAY",
        // The shop's shipping weight
        mass: 0.012,
        terminals: [{ id: "wire", name: "The wire, in its barrel", at: [LUG_BARREL, 0, 28.9], out: [0, 0, 1] }]
    };
}

/** Ferrules Direct's straight lugs for 4 AWG, by the stud they fit. `tip` is from the hole to where the wire goes in. */
function straightLug(id: string, stud: string, partNumber: string, mass: number, tip: number, builder: string): Device {
    const slug = partNumber.toLowerCase();
    return {
        id,
        studio: slug,
        tab: `4 AWG Straight Lug, ${stud} Stud`,
        name: `4 AWG Straight Lug, ${stud} Stud`,
        vendor: "FERRULES_DIRECT",
        partNumber,
        url: `https://www.ferrulesdirect.com/products/${slug}`,
        builder,
        material: "TINNED_COPPER",
        color: "MEDIUM_GRAY",
        // The shop's shipping weight
        mass,
        terminals: [{ id: "wire", name: "The wire, in its barrel", at: [tip, 0, 4.55], out: [1, 0, 0] }]
    };
}

/** From a lug's hole to its barrel's middle, in millimeters. TODO: scaled off the shop's photo: measure one. */
const LUG_BARREL = 14;

const CANNECT_URL = "https://swyftrobotics.com/kits/swyft-cannect-v2";

/** Adafruit's IR break beam, by its lights' diameter: a studio for each half, since each is placed by itself. */
function breakBeam(light: 3 | 5, partNumber: string, rangeMm: number, tip: number): Device[] {
    return (["Emitter", "Receiver"] as const).map((half): Device => {
        const emits = half === "Emitter";
        return {
            id: `BREAK_BEAM_${half.toUpperCase()}_${light}`,
            studio: `breakBeam${half}${light}`,
            tab: `${light}mm Break Beam ${half}`,
            name: `${light}mm IR Break Beam ${half}`,
            vendor: "ADAFRUIT",
            partNumber,
            url: `https://www.adafruit.com/product/${partNumber}`,
            builder: `buildBreakBeam${half}${light}`,
            // TODO: assumed
            material: "ABS",
            color: "BLACK",
            // Adafruit's product page. TODO: assumed for the 3 mm one
            mass: 0.003,
            role: "sensor",
            // Its data sheet's wiring
            terminals: [
                { id: "wires", name: emits ? "Red 5V and black GND" : "Red 5V, black GND and the signal", at: [-10, 0, 3], out: [-1, 0, 0] }
            ],
            holes: { spec: clearance(2.4), at: [[-5, 0]], from: 0, length: 8 },
            beam: { from: [5, 0, tip], along: [0, 0, 1], rangeMm, spreadDegrees: 10, facing: emits ? "receiver" : "emitter" }
        };
    });
}

/**
 * The Power Distribution Panel 2.0's channels, each a hole for + and one for - beside it, its wires leaving sideways. From
 * above with the battery terminals at the left, 0 to 11 run along the near side, and 23 down to 12 along the far one.
 */
function panelChannels(): Terminal[] {
    // Its two blocks of twelve holes, 7.5 mm apart
    const holes = [-83.3, 8.3].flatMap((start) => Array.from({ length: 12 }, (_, i) => start + (i + 0.5) * 7.5));
    return Array.from({ length: 24 }, (_, channel) => {
        const isNear = channel < 12;
        const side = isNear ? -1 : 1;
        const pair = 2 * (isNear ? channel : 23 - channel);
        const terminal = (half: string, sign: string, hole: number): Terminal => ({
            id: `channel${channel}${half}`,
            name: `Channel ${channel}, ${sign}`,
            at: [holes[hole]!, side * 52, 24.5],
            out: [0, side, 0]
        });
        return [terminal("Positive", "+", isNear ? pair + 1 : pair), terminal("Negative", "-", isNear ? pair : pair + 1)];
    }).flat();
}

/**
 * The Power Distribution Hub's channels, each a pair of lever terminals, + above -, its wire leaving sideways. From
 * above with the battery terminals nearest, 0 to 9 run up the right (+X) from the battery end, 10 to 19 back down the
 * left, and the small 20 to 23 run down toward its CAN.
 */
function hubChannels(): Terminal[] {
    const channel = (number: number, x: number, y: number, z: number, out: number): Terminal => ({
        id: `channel${number}`,
        name: `Channel ${number}`,
        at: [x, y, z],
        out: [out, 0, 0]
    });
    // Each side's levers: two blocks of ten, 7.5 mm apart, from REV's STEP file
    const big = [-54.21, 23.79].flatMap((start) => [0, 1, 2, 3, 4].map((pair) => start + 3.55 + 15 * pair + 3.75));
    return [
        ...big.map((y, i) => channel(i, 45.1, y, 22, 1)),
        ...big.map((y, i) => channel(19 - i, -45.1, y + 0.7, 22, -1)),
        ...[0, 1, 2, 3].map((pair) => channel(23 - pair, -49.5, -86.4 + 1.45 + 7 * pair + 1.75, 18, -1))
    ];
}

/** Every device, the most used of each kind first. */
/** FRCDesignLib's Control System. */
/** The two Limelight 3s, whose power terminals are `x` out. Neither is in a store the tables read, and Limelight lists no part number. */
function limelight3(version: "3" | "3G", { material, mass, x }: { material: Device["material"]; mass: number; x: number }): Device {
    return {
        id: `LIMELIGHT_${version}`,
        studio: `limelight${version}`,
        tab: `Limelight ${version}`,
        name: `Limelight ${version} Camera`,
        vendor: "LIMELIGHT",
        url: `https://docs.limelightvision.io/docs/docs-limelight/getting-started/limelight-${version.toLowerCase()}`,
        builder: `buildLimelight${version}`,
        // The 3G's from its page
        // TODO: the 3's is assumed
        material,
        color: "BLACK",
        // TODO: weigh one: assumed
        mass,
        // Its housing labels them
        terminals: [
            { id: "positive", name: "Power +", at: [x, 12.8, 13], out: [1, 0, 0] },
            { id: "negative", name: "Power -", at: [x, 9.3, 13], out: [1, 0, 0] }
        ],
        wireRoom: [
            { name: "power", from: [x, 6, 9], to: [x + BEND, 16, 19] },
            { name: "Ethernet", from: [13, -24.6 - BEND, 9], to: [30, -24.6, 24] }
        ],
        holes: { spec: "CLEARANCE_HOLE_10", at: [[-36, -20], [36, -20], [-36, 20], [36, 20]], from: 0, length: 26 },
        decals: { name: { art: LIMELIGHT_3_NAME, on: 26 }, polarity: { art: LIMELIGHT_3_POLARITY, on: 26 } }
    };
}

export const CONTROL_DEVICES: Device[] = [
    {
        id: "ROBORIO",
        studio: "roboRio",
        tab: "roboRIO 2.0",
        name: "roboRIO 2.0",
        vendor: "ANDYMARK",
        partNumber: listedPartNumber("ANDYMARK", "am-3000a"),
        url: "https://andymark.com/products/ni-roborio-2-0",
        builder: "buildRoboRio",
        // TODO: assumed
        material: "ABS",
        color: "SLATE",
        // NI's specifications of the first roboRIO: the 2.0's give none
        mass: 0.33,
        role: "robot-controller",
        // Its housing labels them
        terminals: [
            { id: "powerPositive", name: "V, power +", at: [-37.3, 60.85, 25], out: [1, 0, 0] },
            { id: "powerNegative", name: "C, power -", at: [-37.3, 57.45, 25], out: [1, 0, 0] },
            { id: "canLow", name: "CAN L, green", at: [-66.4, 53.6, 22.6], out: [0, 0, 1] },
            { id: "canHigh", name: "CAN H, yellow", at: [-66.4, 50.1, 22.6], out: [0, 0, 1] },
            { id: "ethernet", name: "Ethernet", at: [21.65, 58.3, 29], out: [0, 0, 1] }
        ],
        wireRoom: [
            { name: "PWM and DIO", from: [-70, -56, 21], to: [-60, 21, 21 + BEND] },
            { name: "PWM and DIO", from: [60, -55, 21], to: [70, 22, 21 + BEND] },
            { name: "USB and Ethernet", from: [-32, 47, 35], to: [32, 70, 35 + BEND] }
        ],
        decals: { labels: { art: ROBORIO_LABELS, on: 20.91, touching: [0, -12] } }
    },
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
        color: "SLATE",
        // Limelight's alpha specification
        mass: 0.215,
        role: "robot-controller",
        // Its connectors face up. Its label names them: power comes in on the 2x2 PWR/BRIDGE, which carries a CAN bus too
        terminals: [
            { id: "power", name: "PWR/BRIDGE: power, and a CAN bus", at: [-38.2, 26, 24], out: [0, 0, 1] },
            ...[0, 1, 2, 3, 4].map((bus): Terminal => ({ id: `can${bus}`, name: `CAN bus S${bus}`, at: [-4.9 + 13.69 * bus, 28.5, 24], out: [0, 0, 1] })),
            { id: "ethernet", name: "Ethernet", at: [58.7, 6.3, 28.6], out: [0, 0, 1] },
            // As its housing is labeled in Limelight's picture: its STEP file doesn't say
            { id: "powerNegative", name: "Power -, black", at: [-51.45, 27, 23.6], out: [0, 0, 1] },
            { id: "powerPositive", name: "Power +, red", at: [-48.55, 27, 23.6], out: [0, 0, 1] }
        ],
        decals: { labels: { art: SYSTEM_CORE_LABELS, on: 23.18, touching: [-37, 8.4] } }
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
            { id: "batteryNegative", name: "Battery -, from the battery", at: [33, -112, 20], out: [0, -1, 0] },
            { id: "can", name: "CAN", at: [-20.4, -108, 20], out: [0, -1, 0] },
            ...hubChannels()
        ],
        wireRoom: [
            { name: "battery", from: [13, -115 - HEAVY_BEND, 8], to: [40, -115, 36] },
            { name: "channels 10 to 23", from: [-56 - BEND, -87, 6], to: [-56, 100, 36] },
            { name: "channels 0 to 9", from: [56, -55, 6], to: [56 + BEND, 100, 36] }
        ],
        decals: {
            labels: { art: PDH_LABELS, on: 17.96, touching: [0, 60], pixelsPerMm: 15 },
            terminals: { art: PDH_TERMINALS, on: 39.69, touching: [30, -75] },
            digits: { art: PDH_DIGITS, on: 37.8 }
        }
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
            { id: "positive", name: "+, to the main breaker", at: [69, -24.6, 158.3], out: [-1, 0, 0] },
            { id: "negative", name: "-, to the power distribution's -", at: [-69, -24.6, 158.3], out: [1, 0, 0] }
        ],
        wireRoom: [{ name: "battery", from: [-90, -38, 168], to: [90, -10, 168 + HEAVY_BEND] }],
        decals: { label: { art: BATTERY_LABEL, on: { origin: [0, -38, 0], across: [1, 0, 0], out: [0, -1, 0] }, pixelsPerMm: 14 } }
    },
    {
        id: "BATTERY_CONNECTOR",
        studio: "batteryConnector",
        tab: "SB50 Battery Connector",
        name: "SB50 Battery Connector",
        vendor: "ANDERSON",
        partNumber: "992G1",
        url: "https://www.andersonpower.com/product/sb50-standard-housings-red-bk/",
        builder: "buildBatteryConnector",
        // TODO: assumed
        material: "POLYCARBONATE",
        color: "RED",
        // TODO: weigh one, with its contacts
        mass: 0.028,
        terminals: [
            { id: "positive", name: "+", at: [-9.5, 28, 7.95], out: [0, 1, 0] },
            { id: "negative", name: "-", at: [9.5, 28, 7.95], out: [0, 1, 0] },
            { id: "plug", name: "The other connector, turned over about X", at: [0, -16.65, 7.95], out: [0, -1, 0] }
        ],
        holes: { spec: clearance(3.7), at: [[0, -1.5], [0, 17.6]], from: 0, length: 11 }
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
            { id: "stud1", name: "Stud, battery or load as the breaker is labeled", at: [13.34, 28.32, 11.2], out: [0, 0, 1] },
            { id: "stud2", name: "Stud, battery or load as the breaker is labeled", at: [-13.34, -28.32, 11.2], out: [0, 0, 1] }
        ],
        wireRoom: [
            { name: "battery", from: [3, 37, 11], to: [24, 37 + HEAVY_BEND, 24] },
            { name: "battery", from: [-24, -37 - HEAVY_BEND, 11], to: [-3, -37, 24] }
        ],
        decals: {
            labels: { art: MAIN_BREAKER_LABELS, on: 27.69, touching: [0, 12] },
            reset: { art: MAIN_BREAKER_RESET, on: { origin: [-3, -8.5, 33], across: [Math.cos(RESET_TURN), Math.sin(RESET_TURN), 0], out: [0, 0, 1] } }
        }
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
        // Its four Ethernet ports, two at each end: which is which is assumed
        terminals: [
            { id: "power", name: "Power", at: [59.7, 13.7, 12.1], out: [1, 0, 0] },
            { id: "ethernet1", name: "Ethernet 1", at: [57.5, 1, 13.2], out: [1, 0, 0] },
            { id: "ethernet2", name: "Ethernet 2", at: [57.5, -13.5, 13.2], out: [1, 0, 0] },
            { id: "ethernet3", name: "Ethernet 3", at: [-57.5, 7.2, 13.2], out: [-1, 0, 0] },
            { id: "ethernet4", name: "Ethernet 4", at: [-57.5, -7.5, 13.2], out: [-1, 0, 0] }
        ],
        wireRoom: [
            { name: "power and Ethernet", from: [60, -20, 5], to: [60 + BEND, 18, 20] },
            { name: "Ethernet", from: [-58 - BEND, -15, 5], to: [-58, 15, 20] }
        ],
        decals: {
            ports: { art: RADIO_PORTS, on: { origin: [57.47, 0, 0], across: [0, 1, 0], out: [1, 0, 0] } },
            lights: { art: RADIO_LIGHTS, on: { origin: [-2.4, -21.45, 29.9], across: [1, 0, 0], out: [0, 0, 1] } },
            name: { art: RADIO_NAME, on: { origin: [53, 9.5, 30], across: [0, 1, 0], out: [0, 0, 1] } }
        }
    },
    {
        id: "CANIVORE",
        studio: "canivore",
        tab: "CANivore",
        name: "CANivore CAN FD Adapter",
        vendor: "WCP",
        partNumber: "WCP-1522",
        url: "https://wcproducts.com/products/wcp-1522",
        builder: "buildCanivore",
        material: "POLYCARBONATE",
        color: "WHITE",
        // TODO: weigh one: its volume at the Pigeon's density
        mass: 0.045,
        // Its label gives them, from the left
        terminals: [{ id: "wires", name: "CAN L, CAN H, V+ and V-", at: [0, -27.6, 10], out: [0, -1, 0] }],
        wireRoom: [
            { name: "power and CAN", from: [-8, -28 - BEND, 7], to: [8, -28, 17] },
            { name: "USB", from: [-6, 28, 5], to: [6, 28 + BEND, 14] }
        ],
        holes: { spec: clearance(3.26, "#4"), at: [[-11.43, -20.32], [11.43, 20.32]], from: 4.31, length: 14.99 },
        decals: { label: { art: CANIVORE_LABEL, on: 18.8, touching: [0, 4] } }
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
        role: "signal-light",
        decals: { band: { art: SIGNAL_LIGHT_BAND, on: { height: 7.25, radius: 28.5 } } }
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
        ],
        decals: {
            label: { art: SPARK_MAX_LABEL, on: { origin: [-2.5, 0, 25], across: [0, -1, 0], out: [0, 0, 1] } },
            phases: { art: SPARK_MAX_PHASES, on: { origin: [23.5, 0, 24.95], across: [0, -1, 0], out: [0, 0, 1] } },
            power: { art: SPARK_MAX_POWER, on: { origin: [-25.5, 0, 24.95], across: [0, -1, 0], out: [0, 0, 1] } }
        }
    },
    {
        id: "VORTEX_SOLO_ADAPTER",
        studio: "vortexSoloAdapter",
        tab: "NEO Vortex Solo Adapter",
        name: "NEO Vortex Solo Adapter",
        vendor: "REV",
        partNumber: "REV-11-2828",
        url: "https://www.revrobotics.com/rev-11-2828/",
        builder: "buildVortexSoloAdapter",
        // TODO: assumed
        material: "ABS",
        color: "BLACK",
        // REV's product page, with its wires
        mass: 0.095,
        terminals: [
            { id: "motorA", name: "Motor phase A, red", at: [41.5, 6.5, 9.7], out: [1, 0, 0] },
            { id: "motorB", name: "Motor phase B, black", at: [41.5, 0, 11.95], out: [1, 0, 0] },
            { id: "motorC", name: "Motor phase C, white", at: [41.5, -6.5, 9.7], out: [1, 0, 0] },
            { id: "data", name: "Encoder cable", at: [29.9, 0, 20.1], out: [1, 0, 0] }
        ]
    },
    {
        id: "SPARK_FLEX",
        studio: "sparkFlex",
        tab: "SPARK Flex",
        name: "SPARK Flex Brushless Motor Controller",
        vendor: "REV",
        partNumber: "REV-11-2159",
        url: "https://www.revrobotics.com/rev-11-2159/",
        builder: "buildSparkFlex",
        // TODO: assumed
        material: "ABS",
        color: "BLACK",
        // REV's product page, with its wires
        mass: 0.142,
        role: "motor-controller",
        holes: {
            spec: "TAPPED_HOLE_10_32",
            at: [[-25.4, 0], [25.4, 0], [-17.96, -17.96], [17.96, -17.96], [-17.96, 17.96], [17.96, 17.96]],
            from: 0,
            length: 6.34
        },
        terminals: [
            { id: "positive", name: "Power +", at: [41.5, -5, 9.1], out: [1, 0, 0] },
            { id: "negative", name: "Power -", at: [41.5, 5, 9.1], out: [1, 0, 0] },
            { id: "can", name: "CAN", at: [41.5, 0, 13.35], out: [1, 0, 0] }
        ],
        wireRoom: [{ name: "power", from: [42, -10, 3], to: [42 + BEND, 10, 17] }],
        decals: {
            label: { art: SPARK_FLEX_LABEL, on: { origin: [0, 25.4, 13.3], across: [-1, 0, 0], out: [0, 1, 0] } },
            mode: { art: SPARK_FLEX_MODE, touching: [0, 0], on: { origin: [23.78, 17.04, 14.4], across: [-0.57883, 0.81548, 0], out: [0.81548, 0.57883, 0] } }
        }
    },
    {
        id: "THRIFTY_NOVA",
        studio: "thriftyNova",
        tab: "Thrifty Nova",
        name: "Thrifty Nova Brushless Motor Controller",
        vendor: "THRIFTYBOT",
        partNumber: "TTB-0100",
        url: "https://www.thethriftybot.com/products/thrifty-nova",
        builder: "buildThriftyNova",
        material: "ABS",
        color: "BLACK",
        // Its drawing: 0.225 lb
        mass: 0.102,
        role: "motor-controller",
        holes: { spec: "TAPPED_HOLE_10_32", at: [[-12.6, 1.86], [12.8, 1.86]], from: 0, length: 9.08 },
        terminals: [
            { id: "positive", name: "Power +", at: [-40.5, -2.7, 9.8], out: [-1, 0, 0] },
            { id: "negative", name: "Power -", at: [-40.5, 3.2, 9.8], out: [-1, 0, 0] },
            { id: "motorA", name: "Motor phase A, red", at: [40.25, 7.6, 9.8], out: [1, 0, 0] },
            { id: "motorB", name: "Motor phase B, black", at: [40.25, 0, 9.8], out: [1, 0, 0] },
            { id: "motorC", name: "Motor phase C, white", at: [40.25, -7.6, 9.8], out: [1, 0, 0] },
            { id: "can", name: "CAN", at: [-26.48, 0, 16], out: [-1, 0, 0] },
            { id: "data", name: "Motor's sensor cable", at: [25.28, 0, 16], out: [1, 0, 0] }
        ],
        wireRoom: [
            { name: "power", from: [-41 - BEND, -8, 5], to: [-41, 8, 19] },
            { name: "motor", from: [41, -11, 5], to: [41 + BEND, 11, 19] }
        ],
        decals: { label: { art: THRIFTY_NOVA_LABEL, touching: [0, 0], on: { origin: [0, 0, 19.33], across: [0, 1, 0], out: [0, 0, 1] } } }
    },
    {
        id: "SERVO_HUB",
        studio: "servoHub",
        tab: "Servo Hub",
        name: "Servo Hub",
        vendor: "REV",
        partNumber: "REV-11-1855",
        url: "https://www.revrobotics.com/rev-11-1855/",
        builder: "buildServoHub",
        // TODO: assumed
        material: "ABS",
        color: "BLACK",
        // REV's product page
        mass: 0.044,
        holes: { spec: clearance(5, "#10"), at: [[-19.05, -38.1], [19.05, -38.1], [-19.05, 38.1], [19.05, 38.1]], from: 0, length: 6.35 },
        terminals: [
            { id: "can", name: "CAN H and L, in and out", at: [-4.05, -42.9, 9.6], out: [0, -1, 0] },
            { id: "positive", name: "Power +", at: [4.7, -42.9, 9.6], out: [0, -1, 0] },
            { id: "negative", name: "Power -", at: [8.2, -42.9, 9.6], out: [0, -1, 0] }
        ],
        wireRoom: [{ name: "wires", from: [-12, -43 - BEND, 3], to: [12, -43, 15] }],
        decals: {
            label: { art: SERVO_HUB_LABEL, on: 14.55 },
            ports: { art: SERVO_HUB_PORTS, on: 12.05 },
            terminals: { art: SERVO_HUB_TERMINALS, on: 12, touching: [-15, -30.6] }
        }
    },
    {
        id: "CANDI",
        studio: "candi",
        tab: "CANdi",
        name: "CANdi CAN Digital Input Device",
        vendor: "WCP",
        partNumber: "WCP-1698",
        url: "https://wcproducts.com/products/wcp-1698",
        builder: "buildCandi",
        // TODO: assumed
        material: "POLYCARBONATE",
        color: "WHITE",
        // CTRE's guide, without its wires
        mass: 0.0281,
        holes: { spec: clearance(3.302, "#4"), at: [[-12.7, 0], [12.7, 0]], from: 0, length: 14.998 },
        terminals: [
            { id: "input", name: "Power and CAN, in and out", at: [-28.9, 0, 8], out: [-1, 0, 0] },
            { id: "sensors", name: "Sensors' power and signals", at: [28.9, 0, 8], out: [1, 0, 0] }
        ],
        wireRoom: [
            { name: "input", from: [-31 - BEND, -11, 2], to: [-31, 11, 14] },
            { name: "sensors", from: [31, -11, 2], to: [31 + BEND, 11, 14] }
        ],
        decals: { label: { art: CANDI_LABEL, on: 18.05, touching: [0, 1] } }
    },
    {
        id: "TALON_FXS",
        studio: "talonFxs",
        tab: "Talon FXS",
        name: "Talon FXS Motor Controller",
        vendor: "WCP",
        partNumber: "WCP-1692",
        url: "https://wcproducts.com/products/wcp-1692",
        builder: "buildTalonFxs",
        material: "ALUMINUM",
        color: "BLACK",
        // CTRE's guide, with its mounting plate
        mass: 0.3 * POUND,
        role: "motor-controller",
        terminals: [
            { id: "positive", name: "Power +", at: [-24.384, -10.16, 27.14], out: [-1, 0, 0] },
            { id: "negative", name: "Power -", at: [-24.384, 10.16, 27.14], out: [-1, 0, 0] },
            { id: "motorA", name: "Motor phase A", at: [3.556, 10.16, 27.14], out: [0, 1, 0] },
            { id: "motorB", name: "Motor phase B", at: [3.556, 0, 27.14], out: [0, 1, 0] },
            { id: "motorC", name: "Motor phase C", at: [3.556, -10.16, 27.14], out: [0, -1, 0] },
            { id: "canHigh", name: "CAN H", at: [-32.004, 3.81, 23.57], out: [-1, 0, 0] },
            { id: "canLow", name: "CAN L", at: [-32.004, -3.81, 23.57], out: [-1, 0, 0] }
        ],
        wireRoom: [{ name: "power", from: [-38.9 - BEND, -14, 21], to: [-38.9, 14, 33] }],
        holes: { spec: clearance(5.334, "#10"), at: [[-50.8, 0], [50.8, 0]], from: 0, length: 3.2004 },
        decals: {
            label: { art: TALON_FXS_LABEL, on: { origin: [0, 0, 24.7904], across: [0, -1, 0], out: [0, 0, 1] }, touching: [5, 12] },
            cover: { art: TALON_FXS_COVER, on: { origin: [0, 0, 26.543], across: [0, -1, 0], out: [0, 0, 1] } },
            side: { art: TALON_FXS_SIDE, on: { origin: [0, 18.0594, 0], across: [-1, 0, 0], out: [0, 1, 0] } },
            frontPlate: { art: TALON_FXS_PLATE, on: { origin: [43.4, 0, 3.2004], across: [0, 1, 0], out: [0, 0, 1] } },
            backPlate: { art: TALON_FXS_PLATE, on: { origin: [-43.4, 0, 3.2004], across: [0, -1, 0], out: [0, 0, 1] } }
        }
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
        wireRoom: [{ name: "input", from: [-9, -43 - BEND, 6], to: [9, -43, 26] }],
        decals: { labels: { art: MPM_LABELS, on: 17, touching: [5, 28] } }
    },
    {
        id: "TERMINAL_BLOCK",
        studio: "terminalBlock",
        tab: "Terminal Block",
        name: "2x12 Position Terminal Block (16A)",
        vendor: "CZH_LABS",
        // Amazon's: its listing gives no part number of its maker's
        partNumber: "B091F9CGQF",
        url: "https://www.amazon.com/dp/B091F9CGQF",
        builder: "buildTerminalBlock",
        // TODO: assumed
        material: "NYLON",
        color: "BLACK",
        // TODO: weigh one: its terminals' volume as nylon, with its board's
        mass: 0.038,
        // Its two ends are joined, so either is its input. Every A is joined to A, and every B to B.
        terminals: [
            { id: "inputA", name: "Input A", at: [-33, 3.75, 7.6], out: [-1, 0, 0] },
            { id: "inputB", name: "Input B", at: [-33, -3.75, 7.6], out: [-1, 0, 0] },
            { id: "onA", name: "A, on to the next device", at: [33, 3.75, 7.6], out: [1, 0, 0] },
            { id: "onB", name: "B, on to the next device", at: [33, -3.75, 7.6], out: [1, 0, 0] },
            { id: "outputs1", name: "A and B by turns, 1 to 6", at: [0, -17.2, 7], out: [0, -1, 0] },
            { id: "outputs7", name: "A and B by turns, 7 to 12", at: [0, 17.2, 7], out: [0, 1, 0] }
        ],
        holes: { spec: clearance(3.5, "M3"), at: [[-30.5, -14.5], [30.5, -14.5], [-30.5, 14.5], [30.5, 14.5]], from: 0, length: 1.6 },
        decals: { labels: { art: TERMINAL_BLOCK_LABELS, on: 1.6, touching: [0, 1], pixelsPerMm: 24 } }
    },
    {
        id: "CANNECT_DIRECT",
        studio: "cannectDirect",
        tab: "CANnect Direct",
        name: "CANnect V2 Direct",
        vendor: "SWYFT",
        partNumber: "SR-CAN-DIRECT-02",
        url: CANNECT_URL,
        builder: "buildCannectDirect",
        // TODO: assumed, as its housing is printed in resin
        material: "ABS",
        color: "WHITE",
        // TODO: weigh one: its pieces' volumes, as SWYFT lists its weight with its cable
        mass: 0.032,
        terminals: [
            { id: "power", name: "Power and ground", at: [4.8, 12.85, 11.5], out: [0, 1, 0] },
            { id: "signals1", name: "CAN H and CAN L, left front", at: [-8.4, -12.85, 11.5], out: [0, -1, 0] },
            { id: "signals2", name: "CAN H and CAN L, right front", at: [8.6, -12.85, 11.5], out: [0, -1, 0] },
            { id: "signals3", name: "CAN H and CAN L, back", at: [-8.4, 12.85, 11.5], out: [0, 1, 0] },
            { id: "in", name: "CANnect cable in", at: [-33.9, 0, 12.4], out: [-1, 0, 0] },
            { id: "out", name: "CANnect cable out", at: [33.9, 0, 12.4], out: [1, 0, 0] }
        ],
        holes: { spec: clearance(5.08, "#10"), at: [[-25.4, -12.7], [25.4, -12.7], [-25.4, 12.7], [25.4, 12.7]], from: 0, length: 6.05 },
        decals: { labels: { art: CANNECT_DIRECT, on: 6.05, touching: [0, -14.5], pixelsPerMm: 24 } }
    },
    {
        id: "CANNECT_INJECT",
        studio: "cannectInject",
        tab: "CANnect Inject",
        name: "CANnect V2 Inject",
        vendor: "SWYFT",
        partNumber: "SR-CAN-INJECT-02",
        url: CANNECT_URL,
        builder: "buildCannectInject",
        // TODO: assumed, as its housing is printed in resin
        material: "ABS",
        color: "WHITE",
        // TODO: weigh one, as the Direct
        mass: 0.016,
        terminals: [
            { id: "wires", name: "Power, ground, CAN H and CAN L", at: [15.3, -0.15, 11.5], out: [1, 0, 0] },
            { id: "cable", name: "CANnect cable", at: [-17, -0.25, 12.4], out: [-1, 0, 0] }
        ],
        holes: { spec: clearance(5.08, "#10"), at: [[0, -12.7], [0, 12.7]], from: 0, length: 6.05 },
        decals: { labels: { art: CANNECT_INJECT, on: 6.05, touching: [6, -14], pixelsPerMm: 24 } }
    },
    {
        id: "POWER_DISTRIBUTION_PANEL_2",
        studio: "powerDistributionPanel",
        tab: "Power Distribution Panel 2.0",
        name: "Power Distribution Panel 2.0 (PDP)",
        vendor: "CTRE",
        partNumber: "24-806880",
        url: "https://store.ctr-electronics.com/products/pdp-2",
        builder: "buildPowerDistributionPanel",
        // TODO: assumed
        material: "ABS",
        color: "SLATE",
        // CTRE's guide
        mass: 1.2 * POUND,
        role: "power-distribution",
        // Its label names them
        terminals: [
            { id: "batteryPositive", name: "Battery +, from the main breaker", at: [-109, -2.5, 26.3], out: [0, 1, 0] },
            { id: "batteryNegative", name: "Battery -, from the battery", at: [-96, 50.6, 26.3], out: [0, 1, 0] },
            ...panelChannels()
        ],
        wireRoom: [
            { name: "battery +", from: [-118, -2.5, 19.3], to: [-100.1, 17.5, 35.6] },
            { name: "battery -", from: [-105, 50.7, 19.1], to: [-87, 50.7 + HEAVY_BEND, 35.6] },
            { name: "channels 12 to 23", from: [-83.3, 53.4, 14], to: [98.3, 53.4 + BEND, 32] },
            { name: "channels 0 to 11", from: [-83.3, -53.4 - BEND, 14], to: [98.3, -53.4, 32] }
        ],
        holes: { spec: clearance(5.004, "#10"), at: [[-111.125, -45.97], [111.125, -45.97], [-111.125, 45.97], [111.125, 45.97]], from: 0, length: 8.12 },
        decals: {
            labels: { art: PDP_LABELS, on: 19.06, touching: [-90, -30], pixelsPerMm: 12 },
            near: { art: PDP_SIDE, on: { origin: [6.6, -52.3, 0], across: [1, 0, 0], out: [0, -1, 0] } },
            far: { art: PDP_SIDE, on: { origin: [6.6, 52.3, 0], across: [-1, 0, 0], out: [0, 1, 0] } },
            left: { art: PDP_END, on: { origin: [-117.4, 0, 0], across: [0, -1, 0], out: [-1, 0, 0] } },
            right: { art: PDP_END, on: { origin: [117.4, 0, 0], across: [0, 1, 0], out: [1, 0, 0] } }
        }
    },
    {
        id: "ANDYMARK_POWER_DISTRIBUTION",
        studio: "andyMarkPowerDistribution",
        tab: "AndyMark Power Distribution",
        name: "AndyMark Power Distribution (AMPD)",
        vendor: "ANDYMARK",
        partNumber: "am-5754",
        url: "https://andymark.com/products/ampd-andymark-power-distribution",
        builder: "buildAndyMarkPowerDistribution",
        // TODO: assumed
        material: "ABS",
        color: "SLATE",
        // AndyMark's page
        mass: 1.25 * POUND,
        role: "power-distribution",
        terminals: [
            { id: "batteryPositive", name: "Battery +, from the main breaker", at: [-124.5, 6.5, 18.05], out: [-1, 0, 0] },
            { id: "batteryNegative", name: "Battery -, from the battery", at: [-124.5, -4.3, 18.05], out: [-1, 0, 0] }
        ],
        wireRoom: [
            { name: "battery", from: [-128.8 - HEAVY_BEND, -9.6, 12], to: [-128.8, 12, 24] },
            { name: "outputs toward +Y", from: [-88.9, 51.1, 13], to: [91, 51.1 + BEND, 26] },
            { name: "outputs toward -Y", from: [-88.3, -51.1 - BEND, 13], to: [91.6, -51.1, 26] }
        ],
        holes: { spec: clearance(5.14, "#10"), at: [[-101.6, -44.45], [101.6, -44.45], [-101.6, 44.45], [101.6, 44.45]], from: 0, length: 11.38 }
    },
    {
        id: "CANDLE",
        studio: "candle",
        tab: "CANdle",
        name: "CANdle LED Driver",
        vendor: "CTRE",
        partNumber: "20-676876",
        url: "https://store.ctr-electronics.com/products/candle",
        builder: "buildCandle",
        // TODO: assumed
        material: "ABS",
        color: "WHITE",
        // TODO: weigh one: assumed
        mass: 0.03,
        terminals: [
            { id: "positive", name: "Power +, red", at: [-21.59, -7.62, -10.8], out: [0, 0, -1] },
            { id: "negative", name: "Power -, black", at: [-21.59, -3.81, -10.8], out: [0, 0, -1] },
            { id: "canHigh", name: "CAN H, yellow", at: [-21.59, 7.62, -10.8], out: [0, 0, -1] },
            { id: "canLow", name: "CAN L, green", at: [-21.59, 3.81, -10.8], out: [0, 0, -1] },
            { id: "lights", name: "Wires to the lights", at: [21.59, 0, -10.8], out: [0, 0, -1] }
        ],
        holes: { spec: clearance(4.88, "#10"), at: [[-31.75, 0], [31.75, 0]], from: -9.53, length: 12.7 }
    },
    {
        id: "VOLTAGE_REGULATOR_MODULE",
        studio: "voltageRegulatorModule",
        tab: "Voltage Regulator Module",
        name: "Voltage Regulator Module (VRM)",
        vendor: "CTRE",
        partNumber: "14-868277",
        url: "https://store.ctr-electronics.com/products/voltage-regulator-module",
        builder: "buildVoltageRegulatorModule",
        // TODO: assumed
        material: "ABS",
        color: "BLACK",
        // CTRE's guide
        mass: 1.8 / 16 * POUND,
        // Its label names them
        terminals: [
            { id: "positive", name: "Input +", at: [-1.75, 20, 19.4], out: [0, 0, 1] },
            { id: "negative", name: "Input -", at: [1.75, 20, 19.4], out: [0, 0, 1] },
            { id: "twelveVolts", name: "12 V outputs", at: [-23.2, 0, 19.4], out: [0, 0, 1] },
            { id: "fiveVolts", name: "5 V outputs", at: [23.2, 0, 19.4], out: [0, 0, 1] }
        ],
        wireRoom: [{ name: "wires", from: [-28, -15, 19.9], to: [28, 24, 19.9 + BEND] }],
        // FRCDesignLib's, as CTRE's guide gives only its size
        holes: { spec: clearance(3.81, "#6"), at: [[-23.876, -21.463], [23.876, -21.463], [-23.876, 21.463], [23.876, 21.463]], from: 0, length: 10 },
        decals: { label: { art: VRM_LABEL, on: 18.6 } }
    },
    {
        id: "PNEUMATIC_HUB",
        studio: "pneumaticHub",
        tab: "Pneumatic Hub",
        name: "Pneumatic Hub (PH)",
        vendor: "REV",
        partNumber: "REV-11-1852",
        url: "https://www.revrobotics.com/rev-11-1852/",
        builder: "buildPneumaticHub",
        // TODO: assumed
        material: "ABS",
        color: "BLACK",
        // REV's page
        mass: 0.074,
        // Its labels name them
        terminals: [
            { id: "positive", name: "Input +", at: [-47, -5.7, 16], out: [-1, 0, 0] },
            { id: "negative", name: "Input -", at: [-47, -9.2, 16], out: [-1, 0, 0] },
            { id: "can", name: "CAN H and CAN L", at: [-47, 3, 16], out: [-1, 0, 0] },
            { id: "solenoids0", name: "Solenoids 0 to 7", at: [-3.4, -17.6, 16], out: [0, -1, 0] },
            { id: "solenoids8", name: "Solenoids 8 to 15", at: [-3.4, 17.6, 16], out: [0, 1, 0] },
            { id: "compressor", name: "Compressor", at: [38, 17.6, 16], out: [0, 1, 0] },
            { id: "pressureSwitch", name: "Digital pressure sensor", at: [40.4, -17.6, 16], out: [0, -1, 0] }
        ],
        decals: {
            labels: { art: PH_LABELS, on: 17, touching: [0, 0] },
            ports: { art: PH_PORTS, on: 12, touching: [-33, 5] },
            voltages: { art: PH_VOLTAGES, on: 12, touching: [23, 9.6] }
        }
    },
    {
        id: "ORANGE_PI_5",
        studio: "orangePi5",
        tab: "Orange Pi 5",
        name: "Orange Pi 5",
        vendor: "ORANGE_PI",
        url: "http://www.orangepi.org/html/hardWare/computerAndMicrocontrollers/details/Orange-Pi-5.html",
        builder: "buildOrangePi5",
        material: "CIRCUIT_BOARD",
        color: "BLACK",
        mass: 0.046,
        terminals: [
            { id: "power", name: "USB-C power", at: [-38.5, -32, 2.75], out: [0, -1, 0] },
            { id: "ethernet", name: "Ethernet", at: [52, 16.1, 8.9], out: [1, 0, 0] }
        ],
        holes: { spec: clearance(3, "M2.5"), at: [[-47, -27.9], [47, -27.9], [-47, 27.9], [47, 27.9]], from: 0, length: 1.2 }
    },
    {
        id: "ORANGE_PI_5_CASE",
        studio: "orangePi5Case",
        tab: "Orange Pi 5 Case",
        name: "Orange Pi 5 in Redux's Case",
        vendor: "REDUX",
        url: "https://docs.reduxrobotics.com/zinc-v/",
        builder: "buildOrangePiCase",
        // TODO: assumed
        material: "ABS",
        color: "BLACK",
        // TODO: weigh one: the board's, and the printed case's estimated from its volume
        mass: 0.12,
        terminals: [
            { id: "power", name: "USB-C power", at: [-38.6, -33.6, 9.75], out: [0, -1, 0] },
            { id: "ethernet", name: "Ethernet", at: [51.9, 14.5, 15.9], out: [1, 0, 0] }
        ],
        holes: { spec: clearance(5.33, "#10"), at: [[-63.5, -25.4], [63.5, -25.4], [-63.5, 25.4], [63.5, 25.4]], from: 0, length: 4 },
        decals: { labels: { art: ORANGE_PI_CASE_LABELS, on: 29.2, touching: [0, 0] } }
    },
    {
        id: "ZINC_V",
        studio: "zincV",
        tab: "Zinc-V",
        name: "Zinc-V Step-Down Regulator",
        vendor: "REDUX",
        url: "https://docs.reduxrobotics.com/zinc-v/",
        builder: "buildZincV",
        material: "CIRCUIT_BOARD",
        color: "BLACK",
        // TODO: weigh one: estimated from its volume
        mass: 0.012,
        terminals: [
            { id: "input", name: "Input", at: [-35.1, 0, 4], out: [-1, 0, 0] },
            { id: "output", name: "USB-C, 5 V", at: [33.3, 0, 3.4], out: [1, 0, 0] }
        ],
        // Redux's documentation
        holes: { spec: clearance(3.2, "#4"), at: [[-19.05, 0], [19.05, 0]], from: 0, length: 1.66 }
    },
    {
        id: "MITOCANDRIA",
        studio: "mitoCandria",
        tab: "MitoCANdria",
        name: "MitoCANdria",
        vendor: "THRIFTYBOT",
        partNumber: "TTB-0237",
        url: "https://www.thethriftybot.com/products/mitocandria",
        builder: "buildMitoCandria",
        // TODO: assumed
        material: "ABS",
        color: "BLACK",
        // TODO: weigh one: assumed
        mass: 0.12,
        terminals: [
            { id: "input", name: "Power input", at: [-64.75, 5.8, 13.5], out: [-1, 0, 0] },
            { id: "output2", name: "Two terminals", at: [62.5, 6.65, 11], out: [1, 0, 0] },
            { id: "output4", name: "Four terminals", at: [62.5, -7.22, 11], out: [1, 0, 0] }
        ],
        holes: { spec: "TAPPED_HOLE_10_32", at: [[-33.98, -8.22], [42.22, -8.22], [-33.98, 17.18], [42.22, 17.18]], from: 0, length: 5 }
    },
    {
        id: "BRAINBOXES_SW_005",
        studio: "brainboxesSwitch",
        tab: "Network Switch (Brainboxes)",
        name: "Brainboxes SW-005 Network Switch",
        vendor: "BRAINBOXES",
        partNumber: "SW-005",
        url: "https://www.brainboxes.com/product/industrial-ethernet-switches/fast-ethernet/sw-005",
        builder: "buildBrainboxesSwitch",
        // Its data sheet
        material: "NYLON",
        color: "BLACK",
        mass: 0.134,
        terminals: [{ id: "power", name: "Power", at: [-58.8, 26.38, 12], out: [-1, 0, 0] }],
        holes: { spec: clearance(4), at: [[-14.7, -44.5], [14.7, -44.5], [-14.7, 44.5], [14.7, 44.5]], from: 0, length: 2.5 }
    },
    {
        id: "TP_LINK_SF1005D",
        studio: "tpLinkSwitch",
        tab: "Network Switch (TP-Link)",
        name: "TP-Link TL-SF1005D Network Switch",
        vendor: "TP_LINK",
        partNumber: "TL-SF1005D",
        url: "https://www.tp-link.com/au/business-networking/unmanaged-switch/tl-sf1005d/v15/",
        builder: "buildTpLinkSwitch",
        // TODO: assumed
        material: "ABS",
        color: "WHITE",
        // TODO: weigh one: assumed
        mass: 0.08,
        terminals: [{ id: "power", name: "Power", at: [51.4, 3.85, 11.25], out: [1, 0, 0] }]
    },
    {
        id: "POWERPOLE_PAIR",
        studio: "powerpolePair",
        tab: "Powerpole Pair",
        name: "Powerpole 45A Pair",
        vendor: "WCP",
        // Its red housing's; the black is WCP-2530
        partNumber: "WCP-2529",
        url: "https://wcproducts.com/products/wcp-2529",
        builder: "buildPowerpolePair",
        material: "POLYCARBONATE",
        color: "BLACK",
        // TODO: assumed, with their contacts
        mass: 0.006,
        terminals: [
            { id: "red", name: "+", at: [3.96, 0, 20.6], out: [0, 0, 1] },
            { id: "black", name: "-", at: [-3.96, 0, 20.6], out: [0, 0, 1] }
        ]
    },
    {
        id: "MOLEX_SL",
        studio: "molexSl",
        tab: "Molex SL 2-Pin",
        name: "Molex SL 2-Pin Locking Housing",
        vendor: "ANDYMARK",
        partNumber: "am-5222",
        url: "https://andymark.com/products/locking-2-pin-connector-kits",
        builder: "buildMolexSl",
        material: "NYLON",
        color: "BLACK",
        // TODO: assumed, with its terminals
        mass: 0.001,
        terminals: [{ id: "wires", name: "CAN high and low", at: [0, 0, 11.7], out: [0, 0, 1] }]
    },
    lug("LUG_4_AWG_NO_10", "#10", "LBF410", "lbf410", "buildLug10"),
    lug("LUG_4_AWG_1_4", "1/4 in.", "LBF414", "lbf414-90-degree-long-barrel-compression-lug-4awg-1-4-stud", "buildLug14"),
    straightLug("STRAIGHT_LUG_4_AWG_NO_10", "#10", "LB410", 0.012, 35.5, "buildStraightLug10"),
    straightLug("STRAIGHT_LUG_4_AWG_1_4", "1/4 in.", "LB414", 0.011, 36.7, "buildStraightLug14")
];

export const SENSORS: Device[] = [
    {
        id: "LIMELIGHT_4",
        studio: "limelight4",
        tab: "Limelight 4",
        name: "Limelight 4 Camera",
        vendor: "ANDYMARK",
        partNumber: "am-3833_4",
        url: "https://andymark.com/products/limelight-5",
        builder: "buildLimelight4",
        // Its drawing
        material: "ALUMINUM",
        color: "BLACK",
        // TODO: weigh one: assumed
        mass: 0.2,
        // Its housing labels them
        terminals: [
            { id: "positive", name: "Power +", at: [40.1, 12.8, 13], out: [1, 0, 0] },
            { id: "negative", name: "Power -", at: [40.1, 9.3, 13], out: [1, 0, 0] }
        ],
        wireRoom: [
            { name: "power", from: [40.1, 6, 9], to: [40.1 + BEND, 16, 19] },
            { name: "Ethernet", from: [13, -24.1 - BEND, 9], to: [30, -24.1, 24] }
        ],
        holes: { spec: "CLEARANCE_HOLE_10", at: [[-36, -20], [36, -20], [-36, 20], [36, 20]], from: 0, length: 26 },
        decals: { name: { art: LIMELIGHT_4_NAME, on: 31 }, polarity: { art: LIMELIGHT_4_POLARITY, on: 26 } }
    },
    limelight3("3G", { material: "ALUMINUM", mass: 0.17, x: 40.1 }),
    limelight3("3", { material: "NYLON", mass: 0.12, x: 40.3 }),
    {
        id: "CANRANGE",
        studio: "canRange",
        tab: "CANrange",
        name: "CANrange Distance Sensor",
        vendor: "WCP",
        partNumber: "WCP-1699",
        url: "https://wcproducts.com/products/wcp-1699",
        builder: "buildCanRange",
        material: "POLYCARBONATE",
        color: "WHITE",
        // TODO: weigh one: CTRE's guide gives this without its enclosure or wires
        mass: 0.01701,
        role: "sensor",
        // CTRE's guide names them, but not their order
        terminals: [{ id: "wires", name: "CAN L, CAN H, V+ and V-", at: [0, -19.558, 6.5], out: [0, -1, 0] }],
        holes: { spec: clearance(3.302, "#4"), at: [[-12.7, 0], [12.7, 0]], from: 3.302, length: 11.938 },
        beam: { from: [0, 0, 16.634], along: [0, 0, 1], rangeMm: 3000, spreadDegrees: 27 },
        decals: { label: { art: CANRANGE_LABEL, on: 17.784, touching: [0, 9] } }
    },
    {
        id: "LASERCAN",
        studio: "laserCan",
        tab: "LaserCAN",
        name: "LaserCAN Distance Sensor",
        vendor: "GRAPPLE",
        partNumber: "lasercan",
        url: "https://grapplerobotics.au/product/lasercan/",
        builder: "buildLaserCan",
        material: "CIRCUIT_BOARD",
        color: "BLACK",
        // TODO: weigh one: Grapple's page says 50 g, more than a block of aluminum its size, so this is its volume as FR-4
        mass: 0.0019,
        role: "sensor",
        // Its board labels them, the same at each side
        terminals: [
            { id: "wires", name: "V+, GND, CANH and CANL", at: [-12.5, -3.3, 1.6], out: [-1, 0, 0] },
            { id: "wiresOn", name: "V+, GND, CANH and CANL, on to the next device", at: [12.5, 3.3, 1.6], out: [1, 0, 0] }
        ],
        holes: { spec: clearance(3.2, "M3"), at: [[-9, 9], [9, -9]], from: 0, length: 1.6 },
        // Its spread is from Grapple's announcement of it
        beam: { from: [0, 0, 3.2], along: [0, 0, 1], rangeMm: 4000, spreadDegrees: 27 }
    },
    {
        id: "ANDYMARK_LIDAR",
        studio: "andyMarkLidar",
        tab: "CAN Lidar Sensor",
        name: "CAN Lidar Distance Sensor",
        vendor: "ANDYMARK",
        partNumber: "am-5684",
        url: "https://andymark.com/products/lidar-distance-sensor-andymark-standard-sensors",
        builder: "buildAndyMarkLidar",
        // TODO: assumed
        material: "ABS",
        color: "BLACK",
        // TODO: weigh one: its volume at the Pigeon's density
        mass: 0.0097,
        role: "sensor",
        terminals: [{ id: "wires", name: "CAN and power, a 4-pin JST-PA plug", at: [-15.621, 0, 7.75], out: [-1, 0, 0] }],
        holes: { spec: "CLEARANCE_HOLE_10", at: [[-19.05, 0], [19.05, 0]], from: 0, length: 2.032 },
        beam: { from: [2.3, 0, 12.954], along: [0, 0, 1], rangeMm: 4000, spreadDegrees: 25 }
    },
    {
        id: "TIME_OF_FLIGHT",
        studio: "timeOfFlight",
        tab: "Time-of-Flight Sensor",
        name: "Time-of-Flight Distance Sensor (SEN-36005)",
        vendor: "PWF",
        partNumber: "SEN-36005",
        url: "https://www.playingwithfusion.com/productview.php?pdid=96",
        builder: "buildFusionTimeOfFlight",
        // TODO: assumed
        material: "ABS",
        color: "BLACK",
        // TODO: weigh one: its volume at the Pigeon's density
        mass: 0.0086,
        role: "sensor",
        // Its drawing gives them
        terminals: [{ id: "wires", name: "Red V+, black GND, yellow CANH and green CANL", at: [0, -8.945, 3], out: [0, -1, 0] }],
        // Scaled off its drawing, which gives only their spacing
        holes: { spec: clearance(3.3), at: [[-24.595, 0], [24.595, 0]], from: 0, length: 6.35 },
        beam: { from: [0, 0, 9.91], along: [0, 0, 1], rangeMm: 4000, spreadDegrees: 27 }
    },
    {
        id: "REV_DISTANCE_SENSOR",
        studio: "revDistanceSensor",
        tab: "2m Distance Sensor",
        name: "2m Distance Sensor",
        vendor: "REV",
        partNumber: "REV-31-1505",
        url: "https://www.revrobotics.com/rev-31-1505/",
        builder: "buildRevDistanceSensor",
        // TODO: assumed
        material: "ABS",
        color: "BLACK",
        // TODO: weigh one: its volume at the Pigeon's density
        mass: 0.0068,
        role: "sensor",
        terminals: [{ id: "wires", name: "I2C, a 4-pin JST PH plug", at: [11.05, 0, 9.5], out: [1, 0, 0] }],
        // TODO: assumed: their diameter is the Color Sensor V3's
        holes: { spec: clearance(3.6, "M3"), at: [[-16, 0], [16, 0]], from: 0, length: 3 },
        beam: { from: [2, 0, 16.5], along: [0, 0, 1], rangeMm: 2000, spreadDegrees: 25 }
    },
    {
        id: "COLOR_SENSOR",
        studio: "colorSensor",
        tab: "Color Sensor V3",
        name: "Color Sensor V3",
        vendor: "REV",
        partNumber: "REV-31-1557",
        url: "https://www.revrobotics.com/rev-31-1557/",
        builder: "buildColorSensor",
        // TODO: assumed
        material: "ABS",
        color: "BLACK",
        // TODO: weigh one: its volume at the Pigeon's density
        mass: 0.007,
        role: "sensor",
        terminals: [{ id: "wires", name: "I2C, a 4-pin JST PH plug", at: [11.05, 0, 9.5], out: [1, 0, 0] }],
        // Scaled off its drawing, which gives only their spacing
        holes: { spec: clearance(3.6, "M3"), at: [[-16, 0], [16, 0]], from: 0, length: 3 },
        beam: { from: [-2.45, -1.1, 16.8], along: [0, 0, 1], rangeMm: 100 }
    },
    {
        id: "RETROREFLECTIVE_SENSOR",
        studio: "retroreflectiveSensor",
        tab: "Retroreflective Sensor",
        name: "Banner Retroreflective Sensor (DQ12AB6LV)",
        vendor: "WCP",
        partNumber: "WCP-2565",
        url: "https://wcproducts.com/products/wcp-2565",
        builder: "buildRetroreflectiveSensor",
        // Banner's data sheet
        material: "NYLON",
        color: "BLACK",
        // TODO: weigh one: its volume at the Pigeon's density
        mass: 0.0026,
        role: "sensor",
        terminals: [{ id: "wires", name: "Cable", at: [-1.87, -14.5, 4], out: [0, -1, 0] }],
        holes: { spec: clearance(3, "M3"), at: [[2.8, -7.6], [2.8, 7.4]], from: 0, length: 8 },
        beam: { from: [6.2, -2.5, 4], along: [1, 0, 0], rangeMm: 3000, facing: "reflector" }
    },
    {
        id: "DIFFUSE_SENSOR",
        studio: "diffuseSensor",
        tab: "Diffuse Sensor",
        name: "Banner Diffuse Sensor (Q20ND)",
        vendor: "WCP",
        partNumber: "WCP-2566",
        url: "https://wcproducts.com/products/wcp-2566",
        builder: "buildDiffuseSensor",
        // Banner's data sheet
        material: "ABS",
        color: "BLACK",
        // TODO: weigh one: its volume at the Pigeon's density
        mass: 0.0089,
        role: "sensor",
        terminals: [{ id: "wires", name: "Cable", at: [-7.25, -13.25, 6], out: [-Math.SQRT1_2, -Math.SQRT1_2, 0] }],
        holes: { spec: "TAPPED_HOLE_M3", at: [[6.7, -12.7], [6.7, 12.7]], from: 0, length: 12 },
        // Between its emitter and receiver, which its data sheet doesn't tell apart
        beam: { from: [10, 0.55, 6], along: [1, 0, 0], rangeMm: 250 }
    },
    {
        id: "THROUGH_BORE_ENCODER",
        studio: "throughBoreEncoder",
        tab: "Through Bore Encoder",
        name: "Through Bore Encoder",
        vendor: "REV",
        partNumber: "REV-11-1271",
        url: "https://www.revrobotics.com/rev-11-1271/",
        builder: "buildThroughBoreEncoder",
        // TODO: assumed
        material: "ABS",
        color: "BLACK",
        // REV's product page
        mass: 0.023,
        terminals: [{ id: "wires", name: "6-pin JST PH plug", at: [0, -36.1, 8.5], out: [0, -1, 0] }],
        // Its ears' slots, at their far ends: 2 in apart, as its drawing gives
        holes: { spec: clearance(5, "#10"), at: [[19.73, 16], [-19.73, -16]], from: 0, length: 5 }
    },
    {
        id: "WCP_THROUGH_BORE_ENCODER",
        studio: "wcpThroughBoreEncoder",
        tab: "WCP ThroughBore",
        name: 'WCP ThroughBore Powered by CANcoder (1/2" Hex)',
        vendor: "WCP",
        partNumber: "WCP-1655",
        url: "https://wcproducts.com/products/wcp-1655",
        builder: "buildWcpThroughBoreEncoder",
        // TODO: assumed
        material: "ABS",
        color: "BLACK",
        // TODO: weigh one: its volume at the Pigeon's density
        mass: 0.0265,
        terminals: [{ id: "wires", name: "Power, and CAN in and out", at: [46.03, 0, 10.5], out: [1, 0, 0] }],
        // Between its hex pockets
        holes: { spec: clearance(4.978, "#10"), at: [[25.4, 0]], from: 4.763, length: 4.763 },
        decals: { label: { art: THROUGH_BORE_LABEL, on: { origin: [0, 12.7, 7.938], across: [-1, 0, 0], out: [0, 1, 0] } } }
    },
    {
        id: "CANCODER",
        studio: "canCoder",
        tab: "CANcoder",
        name: "CANcoder Magnetic Encoder",
        vendor: "WCP",
        partNumber: "WCP-1484",
        url: "https://wcproducts.com/products/wcp-1484",
        builder: "buildCanCoder",
        // CTRE's guide
        material: "ABS",
        color: "WHITE",
        // WCP's store, with its wires and magnet
        mass: 0.07 * POUND,
        terminals: [{ id: "wires", name: "Power, and CAN in and out", at: [0, -18.6, 4.9], out: [0, -1, 0] }],
        // Its screws' heads are inside it
        holes: { spec: clearance(2.642, "#3"), at: [[-6.452, -3.713], [6.452, 3.713]], from: 0, length: 3.2 },
        decals: { label: { art: CANCODER_LABEL, on: 12.87 } }
    },
    {
        id: "MAGNETIC_LIMIT_SWITCH",
        studio: "magneticLimitSwitch",
        tab: "Magnetic Limit Switch",
        name: "Magnetic Limit Switch",
        vendor: "REV",
        partNumber: "REV-31-1462",
        url: "https://www.revrobotics.com/rev-31-1462/",
        builder: "buildMagneticLimitSwitch",
        material: "ABS",
        color: "BLACK",
        // TODO: weigh one: the Color Sensor V3's, whose housing it shares
        mass: 0.007,
        terminals: [{ id: "plug", name: "Power, ground and signal", at: [11.05, 0, 9.5], out: [1, 0, 0] }],
        holes: { spec: clearance(3.4, "M3"), at: [[-16, 0], [16, 0]], from: 0, length: 3 }
    },
    {
        id: "LIMIT_SWITCH_MAGNET",
        studio: "limitSwitchMagnet",
        tab: "Limit Switch Magnet",
        name: "Magnetic Limit Switch Magnet",
        vendor: "REV",
        partNumber: "REV-31-1462",
        url: "https://www.revrobotics.com/rev-31-1462/",
        builder: "buildLimitSwitchMagnet",
        material: "ABS",
        color: "BLACK",
        // TODO: weigh one: estimated from its volume
        mass: 0.0014,
        holes: { spec: clearance(3.4, "M3"), at: [[-8, 0], [8, 0]], from: 0, length: 1.9 }
    },
    ...breakBeam(5, "2168", 500, 12.5),
    ...breakBeam(3, "2167", 250, 11.5),
    {
        id: "PIGEON",
        studio: "pigeon",
        tab: "Pigeon 2.0",
        name: "Pigeon 2.0 IMU",
        vendor: "WCP",
        partNumber: "WCP-1521",
        url: "https://wcproducts.com/products/wcp-1521",
        builder: "buildPigeon",
        // CTRE's product page
        material: "POLYCARBONATE",
        color: "WHITE",
        // CTRE's guide, with its wires
        mass: 0.03039,
        role: "imu",
        terminals: [{ id: "wires", name: "Power, and CAN in and out", at: [0, 24.6, 5.8], out: [0, 1, 0] }],
        holes: { spec: clearance(3.264, "#4"), at: [[-14.478, 14.478], [14.478, -14.478]], from: 0, length: 9.398 },
        decals: { label: { art: PIGEON_LABEL, on: { origin: [0, 0, 12.834], across: [-1, 0, 0], out: [0, 0, 1] }, touching: [5, -5] } }
    },
    {
        id: "ENCODER_MAGNET_LONG",
        studio: "encoderMagnetLong",
        tab: "Encoder Magnet 1/4 x 1/2 in",
        name: "Encoder Magnet (1/4 in OD x 1/2 in)",
        vendor: "WCP",
        partNumber: "WCP-0156",
        url: "https://wcproducts.com/products/wcp-0156",
        builder: "buildLongEncoderMagnet",
        material: "NEODYMIUM",
        color: "LIGHT_GRAY",
        // From its volume
        mass: 0.003
    },
    {
        id: "ENCODER_MAGNET_FLAT",
        studio: "encoderMagnetFlat",
        tab: "Encoder Magnet 6 x 2.5 mm",
        name: "Encoder Magnet (6 mm OD x 2.5 mm)",
        vendor: "WCP",
        partNumber: "WCP-0035",
        url: "https://wcproducts.com/products/wcp-0035",
        builder: "buildFlatEncoderMagnet",
        material: "NEODYMIUM",
        color: "LIGHT_GRAY",
        // From its volume
        mass: 0.00053
    },
    {
        id: "ENCODER_MAGNET_RING",
        studio: "encoderMagnetRing",
        tab: "Encoder Ring Magnet",
        name: "Encoder Ring Magnet (1/2 in OD x 1/8 in ID)",
        vendor: "WCP",
        partNumber: "WCP-0030",
        url: "https://wcproducts.com/products/wcp-0030",
        builder: "buildRingEncoderMagnet",
        material: "NEODYMIUM",
        color: "LIGHT_GRAY",
        // From its volume
        mass: 0.0045
    },
    {
        id: "USB_CAMERA_38",
        studio: "usbCamera38",
        tab: "USB Camera (38 mm)",
        name: "OV9281 USB Camera (38 mm Square)",
        vendor: "ARDUCAM",
        partNumber: "B0332",
        url: "https://www.arducam.com/product/arducam-100fps-global-shutter-usb-camera-board-1mp-720p-ov9281-uvc-webcam-module-with-low-distortion-m12-lens-without-microphones-for-computer-laptop-android-device-and-raspberry-pi/",
        builder: "buildUsbCamera38",
        material: "CIRCUIT_BOARD",
        color: "BLACK",
        // TODO: weigh one: estimated from its volume
        mass: 0.02,
        terminals: [{ id: "plug", name: "USB", at: [-7.15, -13.7, -4.5], out: [0, 0, -1] }],
        holes: { spec: clearance(2.8, "M2.5"), at: [[-14, -14], [14, -14], [-14, 14], [14, 14]], from: 0, length: 1.6 }
    },
    {
        id: "THRIFTY_CAM",
        studio: "thriftyCam",
        tab: "ThriftyCam",
        name: "ThriftyCam (80 Degree Lens)",
        vendor: "THRIFTYBOT",
        partNumber: "TTB-0241",
        url: "https://www.thethriftybot.com/products/thriftycam",
        builder: "buildThriftyCam",
        // Its page: it's machined, and weighs 0.128 lb with its case and lens cap
        material: "ALUMINUM",
        color: "BLACK",
        mass: 0.128 * POUND,
        terminals: [{ id: "usb", name: "USB-C", at: [-0.12, 14.8, 0.8], out: [0, 0, -1] }],
        holes: { spec: "TAPPED_HOLE_10_32", at: [[-25.4, -2.63], [25.4, -2.63]], from: 0, length: 15.37 }
    }
];

const DEVICES = [...CONTROL_DEVICES, ...SENSORS];

export const ElectronicDevice = new Enum(
    "ElectronicDevice",
    DEVICES.map(({ id }) => id),
    Object.fromEntries(DEVICES.map(({ id, name }) => [id, name]))
);

export function studiosOf(devices: Device[]): Record<string, ConfiguredStudio> {
    return Object.fromEntries(
        devices.map(({ id, studio, tab, name }) => [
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
}

export const STUDIOS = studiosOf(CONTROL_DEVICES);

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

export function recordsOf(devices: Device[]): Record<string, KeyMap<Key, Record_>> {
    return Object.fromEntries(
        devices.map((device) => [device.studio, new KeyMap(keyOf, [[[device.id], new Record_(device)] as [Key, Record_]])])
    );
}

export const RECORDS = recordsOf(CONTROL_DEVICES);

// Where the studios were last released: `fs release electronics` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

const vector = (point: Point) => `vector(${point.map(number).join(", ")})`;

const imageName = (studio: string, print: string) => capitalize(studio) + capitalize(print);

interface PlacedPrint {
    decal: Decal;
    on: { origin: Point; across: Point; out: Point };
    /** A point on its face. */
    at: Point;
    radius?: number;
}

const DECALS = new Map<ArtLayer[], Decal>();
const decalOf = ({ art, pixelsPerMm }: Print) => {
    const decal = DECALS.get(art) ?? new Decal(art, { pixelsPerMm });
    DECALS.set(art, decal);
    return decal;
};

function printsOf(prints: Record<string, Print>): Record<string, PlacedPrint> {
    return Object.fromEntries(
        Object.entries(prints).map(([name, print]) => {
            const { on, touching } = print;
            const decal = decalOf(print);
            if (typeof on !== "number" && "radius" in on) {
                const { height, radius } = on;
                const angle = decal.center[0] / radius - Math.PI / 2;
                const across = [Math.cos(angle), Math.sin(angle), 0].map((value) => Number(value.toFixed(9))) as Point;
                const middle = Number((height + decal.center[1]).toFixed(4));
                const at = [radius * across[0], radius * across[1], middle].map((value) => Number(value.toFixed(6))) as Point;
                return [name, { decal, on: { origin: [0, 0, middle], across, out: [0, 0, 1] }, at, radius }];
            }
            const place = typeof on === "number" ? { origin: [0, 0, on] as Point, across: [1, 0, 0] as Point, out: [0, 0, 1] as Point } : on;
            const [x, y] = touching ?? decal.center;
            const [ax, ay, az] = place.across;
            const [ox, oy, oz] = place.out;
            const up = [oy * az - oz * ay, oz * ax - ox * az, ox * ay - oy * ax];
            const at = place.origin.map((value, i) => Number((value + x * place.across[i]! + y * up[i]!).toFixed(4))) as Point;
            return [name, { decal, on: place, at }];
        })
    );
}

/** Each of the devices' decals' images, by its file's name. */
export function imagesOf(devices: Device[]): Record<string, () => Uint8Array> {
    return Object.fromEntries(
        devices.flatMap(({ studio, decals = {} }) =>
            Object.entries(decals).map(([name, print]) => [`${studio}${capitalize(name)}.png`, decalOf(print).png])
        )
    );
}

function deviceFields({ builder, name, vendor, partNumber, url, material, color, mass, terminals = [], holes, beam, ...device }: Device): string {
    return fsFields({
        builder: string(builder),
        name: string(name),
        vendor: string(ElectronicVendor.names![vendor]!),
        ...(partNumber !== undefined && { partNumber: string(partNumber) }),
        url: string(url),
        material,
        color,
        mass: `${number(Number(mass.toPrecision(6)))} * kilogram`,
        terminals: `[${terminals
            .map(({ id, at, out }) => fsFields({ id: string(id), at: `${vector(at)} * millimeter`, out: vector(out) }))
            .join(", ")}]`,
        ...(holes && {
            holes: fsFields({
                spec: holes.spec,
                at: `[${holes.at.map((center) => `[${center.map(number).join(", ")}]`).join(", ")}]`,
                from: number(holes.from),
                length: number(holes.length)
            })
        }),
        ...(device.decals && {
            decals: `[${Object.entries(printsOf(device.decals))
                .map(([name, { decal, at, on, radius }]) =>
                    fsFields({
                        image: `${imageName(device.studio, name)}::BLOB_DATA`,
                        size: decal.placement(),
                        on: `${vector(at)} * millimeter`,
                        system: `coordSystem(${vector(on.origin)} * millimeter, ${vector(on.across)}, ${vector(on.out)})`,
                        ...(radius !== undefined && { radius: `${number(radius)} * millimeter` })
                    })
                )
                .join(", ")}]`
        }),
        ...(beam && { beam: fsFields({ from: `${vector(beam.from)} * millimeter`, along: vector(beam.along) }) })
    });
}

export const CONTENTS = [
    new Import("color/colorTables.gen.fs"),
    new Import("core/robotProperties.fs"),
    new Import("core/tappedHole.fs"),
    ...DEVICES.flatMap(({ studio, decals = {} }) =>
        Object.keys(decals).map((name) => new Import(`electronics/${studio}${capitalize(name)}.png`, false, imageName(studio, name)))
    ),
    ElectronicDevice,
    new Code('const SLATE = STANDARD_COLORS[StandardColor.DARK_GREY];\nconst RED = STANDARD_COLORS[StandardColor.RED];\nconst CIRCUIT_BOARD = material("FR-4", 1.85 * gram / centimeter ^ 3);\nconst TINNED_COPPER = material("Tin-plated copper", 8.9 * gram / centimeter ^ 3);'),
    new Code(
        "/** What builds each device, and its properties. */\n" +
            `export const ELECTRONIC_DEVICES = ${nested(
                DEVICES.map((device): [Key, string] => [[device.id], deviceFields(device)]),
                [ElectronicDevice]
            )};`
    )
];

// FRCDesign's manifest

/** A part set's manifest, for FRCDesign: its studios and records, and its catalog. */
export function manifest(devices: Device[], locations: ReturnType<typeof readLocations>, source: string): Record<string, unknown> {
    return {
        source: `featurescripts/electronics/${source}`,
        studios: studiosManifest(studiosOf(devices), recordsOf(devices), locations),
        vendors: vendorsManifest(ElectronicVendor),
        electronics: devices.map(({ id, studio, vendor, partNumber, role, terminals, wireRoom, beam }) => ({
            device: id,
            studio,
            vendor,
            partNumber,
            role,
            terminals: terminals?.map(({ id, name }) => ({ id, name })),
            wireRoom,
            beam
        }))
    };
}

export const EXPORTS = { "electronics.gen.json": jsonDumps(manifest(CONTROL_DEVICES, LOCATIONS, "electronicTables.ts"), 2) + "\n", ...imagesOf(DEVICES) };
