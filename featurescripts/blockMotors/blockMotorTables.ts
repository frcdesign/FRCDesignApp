/**
 * FRCDesign's library block motors, generated for FRCDesignApp: low-detail models of FRC's motors, for block CAD and
 * for the block planetaries and swerves, each a few turned and extruded shapes built from the dimensions here.
 *
 * The dimensions are read from FRCDesignLib's Block Motor (document 5e3874e07384706ec3840340, version
 * 02eddefbbbe47c0aa22dae87), configured as each motor without its spacer and pinion.
 *
 * The studio asks Motor, then its options, as that Part Studio does. A motor has one vendor, so there's none to ask.
 */

import { ConfiguredStudio, Input, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code, Import } from "../../fs/src/cli/gen.ts";
import { Enum, inch, mm, string } from "../../fs/src/cli/tables.ts";
import { pyRound } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { listedPartNumber, productPage } from "../core/lib/pages.ts";

/** A motor's dimensions, in millimeters: its mounting face's center is the origin, its shaft up (+Z). */
export interface MotorShape {
    /** The body behind the mounting face, round but for its `flats` or `bump`. */
    frontDiameter: number;
    frontLength: number;
    /** What's behind that, tapering to `endDiameter` where it has one. */
    back?: { diameter: number; length: number; endDiameter?: number };
    /** Flats cut on the front, each `distance` from the axis, facing `angles` (degrees, from +X). */
    flats?: { distance: number; angles: number[] };
    /** A Kraken's bump, on +X: its flat end's distance from the axis. Its sides are tangent to the body. */
    bump?: number;
    /** A Kraken's back, opposite its bump, slants forward from `start` on -X to `rise` at the body's edge. */
    slant?: { start: number; rise: number };
    boss?: { diameter: number; height: number };
    /** Its end is measured from the mounting face. */
    shaft: { diameter: number; end: number };
    mountingHoles: MountingHoles[];
}

/** Tapped holes in the mounting face, `angles` in degrees from +X, seen from in front of it. */
interface MountingHoles {
    thread: "10_32" | "M3" | "M4";
    circleDiameter: number;
    angles: number[];
    /** How deep a screw goes in. */
    depth: number;
}

export interface Motor {
    /** As the Motor list shows it: Block Motor's name. */
    label: string;
    /** As FRCDesignLib names the full model (`motor/vendor/frcdesign-motors.json`). */
    name: string;
    vendor: string;
    partNumber: string;
    /** Its published weight, in kilograms. */
    mass: number;
    /** What its powerpole board adds: WCP-1380 on an X60, WCP-1904 on an X44. */
    boardMass?: number;
    shape: MotorShape;
}

const POUND = 0.45359237;
const WCP = "West Coast Products";
const REV = "REV Robotics";
const VEX = "VEXpro";
const TTB = "The Thrifty Bot";
const CTRE = "CTR Electronics";
const ANDYMARK = "AndyMark";
// WCP sells VEXpro's motors
const STORE_IDS: Record<string, string> = { [WCP]: "WCP", [VEX]: "WCP", [REV]: "REV", [TTB]: "TTB", [CTRE]: "CTRE", [ANDYMARK]: "ANDYMARK" };

const BOSS = { diameter: 19.05 };
const FALCON_FLATS = { distance: 29.275, angles: [30, 150, 270] };
const REV_FLATS = { distance: 25.4, angles: [90, 270] };

// Mounting holes, from each vendor's drawing or documentation
const INCH = 25.4;
const everyAngle = (step: number, start = 0): number[] => Array.from({ length: Math.ceil((360 - start) / step) }, (_, i) => start + i * step);
// WCP's "Mounting Kraken X60" and "Mounting Kraken X44": every 30 degrees, but for where the bump is
const krakenHoles = (circleDiameter: number): MountingHoles[] => [{ thread: "10_32", circleDiameter, angles: everyAngle(30, 30), depth: 0.25 * INCH }];
// The hexagon is Robot motor's (motorTables.ts). The depth is assumed: the longest screw said to be safe, as WCP's manuals tell
const FALCON_HOLES: MountingHoles[] = [{ thread: "10_32", circleDiameter: 2 * INCH, angles: everyAngle(60), depth: 0.25 * INCH }];
const revHoles = (depth: number): MountingHoles[] => [{ thread: "10_32", circleDiameter: 2 * INCH, angles: [0, 45, 135, 180, 225, 315], depth }];

const NEO: MotorShape = {
    frontDiameter: 60,
    frontLength: 58.25,
    boss: { ...BOSS, height: 3.5 },
    shaft: { diameter: 8, end: 35 },
    // REV-21-1650-DR
    mountingHoles: [{ thread: "10_32", circleDiameter: 2 * INCH, angles: everyAngle(90), depth: 5.5 }]
};

/** By `BlockMotorType`, in Block Motor's order. Ids are kept once released. */
export const MOTORS: Record<string, Motor> = {
    KRAKEN_X60: {
        label: "Kraken X60",
        name: "Kraken X60 Brushless Motor",
        vendor: WCP,
        partNumber: "WCP-0940",
        // FRCDesignLib's: WCP's and CTRE's store pages give none
        mass: 1.2 * POUND,
        boardMass: 0.01996,
        shape: {
            frontDiameter: 60,
            frontLength: 75,
            bump: 33.3375,
            slant: { start: 7.33, rise: 10.264 },
            boss: { ...BOSS, height: 4.7625 },
            shaft: { diameter: 8, end: 37.3625 },
            mountingHoles: krakenHoles(2 * INCH)
        }
    },
    KRAKEN_X44: {
        label: "Kraken X44",
        name: "Kraken X44 Brushless Motor",
        vendor: WCP,
        partNumber: "WCP-0941",
        // FRCDesignLib's, as the X60's
        mass: 0.75 * POUND,
        boardMass: 0.0186,
        shape: {
            frontDiameter: 44,
            frontLength: 75,
            bump: 25.4,
            slant: { start: 7.33, rise: 10.264 },
            boss: { ...BOSS, height: 4.7625 },
            shaft: { diameter: 8, end: 37.3625 },
            mountingHoles: krakenHoles(1.375 * INCH)
        }
    },
    NEO_VORTEX: {
        label: "NEO Vortex",
        name: "NEO Vortex Brushless Motor",
        vendor: REV,
        partNumber: "REV-21-1652",
        mass: 0.4445,
        shape: {
            frontDiameter: 60,
            frontLength: 37.582,
            back: { diameter: 50, length: 42.118 },
            flats: REV_FLATS,
            shaft: { diameter: 8, end: 35.4 },
            // REV-21-1652's drawing
            mountingHoles: revHoles(6.3)
        }
    },
    NEO_2_0: {
        label: "NEO V2.0",
        name: "NEO 2.0 Brushless Motor",
        vendor: REV,
        partNumber: "REV-21-1653",
        mass: 0.364,
        shape: {
            frontDiameter: 60,
            frontLength: 11.85,
            back: { diameter: 50, length: 36.15 },
            flats: REV_FLATS,
            boss: { ...BOSS, height: 3.5 },
            shaft: { diameter: 8, end: 35 },
            // REV-21-1653-DR
            mountingHoles: revHoles(9.5)
        }
    },
    THRIFTY_PULSAR: {
        label: "Thrifty Pulsar",
        name: "Thrifty Pulsar 775 Brushless Motor",
        vendor: TTB,
        partNumber: "TTB-0350",
        mass: 0.65 * POUND,
        shape: {
            frontDiameter: 42,
            frontLength: 48.365,
            back: { diameter: 11, length: 5.585 },
            boss: { ...BOSS, height: 3 },
            shaft: { diameter: 8, end: 37.357 },
            // TTB-0350-DR
            mountingHoles: [
                { thread: "10_32", circleDiameter: 1.375 * INCH, angles: everyAngle(90, 45), depth: 0.25 * INCH },
                { thread: "M4", circleDiameter: 29, angles: everyAngle(90), depth: 4.5 }
            ]
        }
    },
    FALCON_500_V1_V2: {
        label: "Falcon 500 V1/2",
        name: "Falcon 500 Brushless Motor (V1/2)",
        vendor: VEX,
        partNumber: "217-6515",
        // WCP's store's total, with a shaft
        mass: 1.1 * POUND,
        shape: {
            frontDiameter: 60,
            frontLength: 55.4,
            back: { diameter: 50, length: 25.6 },
            flats: FALCON_FLATS,
            boss: { ...BOSS, height: 4 },
            shaft: { diameter: 7.444, end: 34.8 },
            mountingHoles: FALCON_HOLES
        }
    },
    FALCON_500_V3: {
        label: "Falcon 500 V3",
        name: "Falcon 500 Brushless Motor (V3)",
        vendor: VEX,
        partNumber: "217-6515",
        // FRCDesignLib's
        mass: 1.25 * POUND,
        shape: {
            frontDiameter: 60,
            frontLength: 64.25,
            back: { diameter: 50, length: 25.6 },
            flats: FALCON_FLATS,
            boss: { ...BOSS, height: 4 },
            shaft: { diameter: 7.444, end: 34.8 },
            mountingHoles: FALCON_HOLES
        }
    },
    NEO: { label: "NEO V1.1", name: "NEO Brushless Motor V1.1", vendor: REV, partNumber: "REV-21-1650", mass: 0.425, shape: NEO },
    NEO_1_0: { label: "NEO V1.0", name: "NEO Brushless Motor V1.0", vendor: REV, partNumber: "REV-21-1650", mass: 0.425, shape: NEO },
    NEO_550: {
        label: "NEO 550",
        name: "NEO 550 Brushless Motor",
        vendor: REV,
        partNumber: "REV-21-1651",
        mass: 0.142,
        shape: {
            frontDiameter: 35,
            frontLength: 35.95,
            back: { diameter: 35, length: 8.5, endDiameter: 21 },
            boss: { diameter: 13, height: 4.5 },
            shaft: { diameter: 3.2, end: 11.5 },
            // REV-21-1651-DR
            mountingHoles: [{ thread: "M3", circleDiameter: 25, angles: everyAngle(90), depth: 4.75 }]
        }
    },
    MINION: {
        label: "Minion",
        name: "Minion Brushless Motor",
        vendor: CTRE,
        partNumber: "24-777378",
        mass: 0.65 * POUND,
        shape: {
            frontDiameter: 38,
            frontLength: 49.5,
            boss: { diameter: 18.8, height: 2 },
            shaft: { diameter: 8, end: 23 },
            // FRCDesignLib's CAD's. Two more M4 are on a circle whose motor isn't known
            mountingHoles: [
                { thread: "10_32", circleDiameter: INCH, angles: everyAngle(60, 60), depth: 5.5 },
                { thread: "M3", circleDiameter: 25, angles: [90, 270], depth: 5.5 },
                { thread: "M4", circleDiameter: 29, angles: [143.5, 323.5], depth: 5.5 }
            ]
        }
    },
    RS_775: {
        label: "775 RedLine",
        name: "775 RedLine Motor",
        vendor: ANDYMARK,
        partNumber: "am-3775a",
        // Two of its sellers'
        mass: 0.806 * POUND,
        shape: {
            frontDiameter: 44.44,
            frontLength: 65.5,
            back: { diameter: 17.5, length: 4.58 },
            boss: { diameter: 17.44, height: 4.5 },
            shaft: { diameter: 5, end: 12.8 },
            // am-3775's drawing. The depth is assumed: its face's is thinner
            mountingHoles: [{ thread: "M4", circleDiameter: 29, angles: [0, 180], depth: 4 }]
        }
    },
    CIM: {
        label: "CIM",
        name: "CIM Motor",
        vendor: ANDYMARK,
        partNumber: "am-0255",
        // AndyMark's
        mass: 2.8 * POUND,
        shape: {
            frontDiameter: 64,
            frontLength: 109.6,
            back: { diameter: 30.08, length: 5 },
            boss: { ...BOSS, height: 4 },
            shaft: { diameter: 8, end: 35.6 },
            // FRCDesignLib's CAD's
            mountingHoles: [{ thread: "10_32", circleDiameter: 2 * INCH, angles: [0, 180], depth: 13.62 }]
        }
    }
};
const IDS = Object.keys(MOTORS);

export const BlockMotorType = new Enum(
    "BlockMotorType",
    IDS,
    Object.fromEntries(IDS.map((id) => [id, MOTORS[id]!.label]))
);

/** The pinion's ranges and defaults: lengths in inches. */
export const PINION = {
    offset: { min: 0, max: 1, default: 0 },
    teeth: { min: 8, max: 60, default: 12 },
    length: { min: 0, max: 1, default: 0.75 }
};

export const SEAT_MATE_CONNECTOR = "mateConnector";

const lengthInput = (id: string, name: string, range: { min: number; max: number; default: number }): Input =>
    new Input({ id, name, parameter: id, kind: "quantity", unit: "in", min: range.min, max: range.max, default: `${range.default} in` });

export const STUDIOS = {
    blockMotor: new ConfiguredStudio({
        name: "blockMotor",
        feature: "blockMotor",
        inputs: [
            new Input({
                id: "motor",
                name: "Motor",
                parameter: "motor",
                enumName: BlockMotorType.name,
                options: IDS.map((id) => new Option({ id, name: MOTORS[id]!.label, value: id })),
                default: "KRAKEN_X60"
            }),
            new Input({
                id: "powerpoleBoard",
                name: "Powerpole board",
                parameter: "powerpoleBoard",
                kind: "boolean",
                default: "false",
                shownWhen: IDS.filter((id) => MOTORS[id]!.shape.bump !== undefined).map((motor) => ({ motor }))
            }),
            new Input({ id: "spacer", name: "Spacer", parameter: "spacer", kind: "boolean", default: "true" }),
            new Input({ id: "hasPinion", name: "Pinion", parameter: "hasPinion", kind: "boolean", default: "true" }),
            lengthInput("pinionOffset", "Pinion offset", PINION.offset),
            new Input({
                id: "pinionTeeth",
                name: "Pinion effective teeth",
                parameter: "pinionTeeth",
                kind: "variable",
                min: PINION.teeth.min,
                max: PINION.teeth.max,
                default: String(PINION.teeth.default)
            }),
            lengthInput("pinionLength", "Pinion length", PINION.length)
        ],
        tab: "Block Motor",
        mateConnector: SEAT_MATE_CONNECTOR
    })
};

// Where the studio was last released: `fs release blockMotors` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

function fields(values: Record<string, string | undefined>, indent: string): string {
    const entries = Object.entries(values).filter(([, value]) => value !== undefined);
    return "{\n" + entries.map(([key, value]) => `${indent}    ${string(key)} : ${value}`).join(",\n") + `\n${indent}}`;
}

const storeOf = ({ vendor }: Motor): string => STORE_IDS[vendor] ?? vendor;

const holeFields = ({ thread, circleDiameter, angles, depth }: MountingHoles): string =>
    `{ "spec" : TAPPED_HOLE_${thread}, "radius" : ${mm(circleDiameter / 2)}, "angles" : [${angles.map((angle) => `${angle} * degree`).join(", ")}], "depth" : ${mm(depth)} }`;

function motorFields(motor: Motor): string {
    const { name, vendor, partNumber, mass, boardMass, shape } = motor;
    const url = productPage(storeOf(motor), partNumber);
    const { back, flats, bump, slant, boss, shaft } = shape;
    return fields(
        {
            name: string(name),
            vendor: string(vendor),
            partNumber: string(listedPartNumber(storeOf(motor), partNumber)),
            url: url && string(url),
            mass: `${pyRound(mass, 4)} * kilogram`,
            boardMass: boardMass === undefined ? undefined : `${boardMass} * kilogram`,
            frontDiameter: mm(shape.frontDiameter),
            frontLength: mm(shape.frontLength),
            backDiameter: back && mm(back.diameter),
            backEndDiameter: back && mm(back.endDiameter ?? back.diameter),
            backLength: back && mm(back.length),
            flatDistance: flats && mm(flats.distance),
            flatAngles: flats && `[${flats.angles.map((angle) => `${angle} * degree`).join(", ")}]`,
            bumpDistance: bump === undefined ? undefined : mm(bump),
            slantStart: slant && mm(slant.start),
            slantRise: slant && mm(slant.rise),
            bossDiameter: boss && mm(boss.diameter),
            bossHeight: boss && mm(boss.height),
            shaftDiameter: mm(shaft.diameter),
            shaftEnd: mm(shaft.end),
            mountingHoles: `[${shape.mountingHoles.map(holeFields).join(", ")}]`
        },
        "    "
    );
}

/** Bounds whose default in millimeters is a round number, as teams' Part Studios are in either. */
const lengthBounds = ({ min, max, default: fallback }: { min: number; max: number; default: number }): string =>
    `{ (inch) : [${min}, ${fallback}, ${max}], (millimeter) : ${Math.round(fallback * 25.4)} } as LengthBoundSpec`;

export const CONTENTS = [
    new Import("core/tappedHole.fs"),
    BlockMotorType,
    new Code(
        "/** Each motor's properties and dimensions: its mounting face's center is the origin, its shaft up. */\n" +
            "export const BLOCK_MOTORS = {\n" +
            IDS.map((id) => `    ${BlockMotorType.get(id)} : ${motorFields(MOTORS[id]!)}`).join(",\n") +
            "\n};"
    ),
    new Code(
        "/** The spacer on every motor's shaft, from its boss to its end, and the head of the screw holding it. */\n" +
            `export const MOTOR_SPACER = { "diameter" : ${inch(0.499)}, "headDiameter" : ${inch(0.312)}, "headHeight" : ${inch(0.1)} };`
    ),
    new Code(
        [
            `export const PINION_OFFSET_BOUNDS = ${lengthBounds(PINION.offset)};`,
            `export const PINION_TEETH_BOUNDS = { (unitless) : [${PINION.teeth.min}, ${PINION.teeth.default}, ${PINION.teeth.max}] } as IntegerBoundSpec;`,
            `export const PINION_LENGTH_BOUNDS = ${lengthBounds(PINION.length)};`
        ].join("\n")
    )
];

/** What reads the set outside Onshape: its studio and a record per motor, holding any of its options. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/blockMotors/blockMotorTables.ts",
        studios: Object.fromEntries(
            Object.entries(STUDIOS).map(([name, studio]) => [
                name,
                {
                    ...studio.manifest(),
                    location: LOCATIONS[name] ?? null,
                    records: IDS.map((id) => ({
                        values: { motor: id },
                        name: MOTORS[id]!.name,
                        vendor: MOTORS[id]!.vendor,
                        partNumber: listedPartNumber(storeOf(MOTORS[id]!), MOTORS[id]!.partNumber),
                        url: productPage(storeOf(MOTORS[id]!), MOTORS[id]!.partNumber)
                    }))
                }
            ])
        )
    };
}

export const EXPORTS = { "blockMotors.gen.json": jsonDumps(manifest(), 2) + "\n" };
