/**
 * Tables for Robot motor: the mounting faces of motors and gearboxes, and their block models.
 *
 * Named as FRCDesign names them, in order of how often teams use them there (`fs cots motor`, `fs cots motor -l ftc`).
 * Sources are in `motor/vendor/` (vendors' drawings) and noted beside each. Holes are as a face's drawing shows them,
 * looking at the face (its shaft toward you): angles go counterclockwise from the right, and positions are (right, up).
 *
 * A motor's block model is FRCDesign's Block Motor (its `blockMotor` option, turned `blockAngle` to line up with its
 * holes), or for motors that has none, an envelope of the motor's own (`bodyDiameter` and the rest).
 *
 * Each FRC entry declares the library's own motor or gearbox for Auto Assembly (`product`, see `fs/src/cli/library.ts`),
 * from the snapshot in `vendor/frcdesign-motors.json`, which `npx tsx featurescripts/motor/motorTables.ts fetch`
 * refreshes. FTC's come from ConfigLib, which FRCDesignApp doesn't load yet, so they declare nothing.
 */

import { definitionFiles, modulePath, scriptArguments } from "../../fs/src/cli/definitions.ts";
import * as library from "../../fs/src/cli/library.ts";
import { Node, Table, Value, inch, mm, string } from "../../fs/src/cli/tables.ts";
import { dirname, join } from "../../fs/src/util/path.ts";
import { pyFormatG } from "../../fs/src/util/pyformat.ts";

export const SNAPSHOT = join(dirname(modulePath(import.meta.url)), "vendor", "frcdesign-motors.json");
// The library parts the entries declare, as FRCDesign names them
export const LIBRARY_PARTS = [
    "Kraken X60 Brushless Motor",
    "Kraken X44 Brushless Motor",
    "Falcon 500 Brushless Motor (V1/2)",
    "Falcon 500 Brushless Motor (V3)",
    "NEO Brushless Motor",
    "NEO 2.0 Brushless Motor",
    "NEO Vortex Brushless Motor",
    "NEO 550 Brushless Motor",
    "CIM Motor",
    "Mini CIM Motor",
    "RS-775 Motor",
    "Minion Brushless Motor",
    "Thrifty Pulsar 775 Brushless Motor",
    "MAXPlanetary (REV)",
    "PlanetaryX (WCP)",
    "UltraPlanetary (REV)",
    "VersaPlanetary v2 (VEX)"
];

if (scriptArguments(import.meta.url)?.join(" ") === "fetch") {
    await library.fetch(SNAPSHOT, LIBRARY_PARTS);
    process.exit();
}

export const PARTS = library.load(definitionFiles(), SNAPSHOT);

/** The library's part an entry declares (see `fs/src/cli/library.ts`). */
export function product(name: string, options: Record<string, string> = {}): Record<string, string> {
    return { product: library.product(PARTS, name, options) };
}

/** Screws on a bolt circle at `angles`, or at `positions` (in millimeters) for holes on several circles. */
export class Holes {
    constructor(
        readonly screw: string,
        readonly boltCircle: string | null = null,
        readonly angles: number[] | null = null,
        readonly positions: [number, number][] | null = null
    ) {}

    values(): Record<string, string> {
        const values: Record<string, string> = { screw: string(this.screw) };
        if (this.positions !== null) {
            values.holePositions =
                "[" + this.positions.map(([x, y]) => `vector(${pyFormatG(x)}, ${pyFormatG(y)}) * millimeter`).join(", ") + "]";
        } else {
            values.boltCircleDiameter = this.boltCircle!;
            values.holeAngles = "[" + this.angles!.map((angle) => `${pyFormatG(angle)} * degree`).join(", ") + "]";
        }
        return values;
    }
}

/**
 * A block model of our own, for motors FRCDesign's Block Motor doesn't have: a cylinder behind the face, and the pilot
 * and shaft in front of it.
 */
export class Envelope {
    constructor(
        readonly diameter: string,
        readonly length: string,
        readonly pilotHeight: string,
        readonly shaftDiameter: string,
        readonly shaftLength: string
    ) {}

    values(): Record<string, string> {
        return {
            bodyDiameter: this.diameter,
            bodyLength: this.length,
            pilotHeight: this.pilotHeight,
            shaftDiameter: this.shaftDiameter,
            shaftLength: this.shaftLength
        };
    }
}

/**
 * FRCDesign's Block Motor, configured as `option` (its Motor list's option id), turned `angle` (counterclockwise,
 * looking at the face) to line up with the face's holes.
 */
export function blockMotor(option: string, angle = 0): Record<string, string> {
    return { blockMotor: string(option), blockAngle: `${pyFormatG(angle)} * degree` };
}

export function leaf(
    name: string,
    partName: string,
    holes: Holes,
    pilot: string,
    block: Record<string, string> | null = null,
    declared: Record<string, string> | null = null
): Value {
    return new Value(name, {
        partName: string(partName),
        ...holes.values(),
        pilotDiameter: pilot,
        ...(block ?? {}),
        ...(declared ?? {})
    });
}

/** A choice between a face's hole patterns, for faces with several. */
export function patterns(
    partName: string,
    pilot: string,
    options: [string, Holes][],
    block: Record<string, string> | null = null,
    declared: Record<string, string> | null = null
): Node {
    return new Node(
        "pattern",
        options.map(([name, holes]) => leaf(name, partName, holes, pilot, block, declared)),
        { displayName: "Hole pattern" }
    );
}

// Every 30°, but for the bump at 270° (WCP's drawing: docs.wcproducts.com, "Mounting Kraken X60"); WCP says they fit
// the Falcon's 6 holes and the CIM's 2
export const KRAKEN_ANGLES = Array.from({ length: 12 }, (_, i) => i * 30).filter((angle) => angle !== 270);
export const FALCON_ANGLES = [0, 60, 120, 180, 240, 300];
export const CIM_ANGLES = [0, 180];
// Every 45°, but for the flats at 90° and 270° (REV-21-1653-DR, REV-21-1652-REV-11-2159-DR)
export const FLATS_ANGLES = [0, 45, 135, 180, 225, 315];
// Motors which drop in for a CIM have a 3/4 in. pilot (WCP, "Physical Specifications")
export const CIM_PILOT = inch(0.75);
// FRCDesign's Block Motor has its Krakens' bumps at 0°, where ours are at 270°
export const KRAKEN_BLOCK_ANGLE = -90;

export function kraken(name: string, boltCircle: string, option: string, declared: Record<string, string>): Value {
    const options: [string, Holes][] = [
        ["All", new Holes("#10", boltCircle, KRAKEN_ANGLES)],
        ["Falcon 500", new Holes("#10", boltCircle, FALCON_ANGLES)],
        ["CIM", new Holes("#10", boltCircle, CIM_ANGLES)]
    ];
    if (boltCircle !== inch(2)) {
        // The X44's bolt circle is its own
        return leaf(name, name, options[0]![1], CIM_PILOT, blockMotor(option, KRAKEN_BLOCK_ANGLE), declared);
    }
    return new Value(name, {}, patterns(name, CIM_PILOT, options, blockMotor(option, KRAKEN_BLOCK_ANGLE), declared));
}

export const FALCON = new Holes("#10", inch(2), FALCON_ANGLES);
export const FALCON_VERSIONS = new Node("version", [
    leaf("V1/2", "Falcon 500", FALCON, CIM_PILOT, blockMotor("KrakenX60"), product("Falcon 500 Brushless Motor (V1/2)")),
    leaf("V3", "Falcon 500", FALCON, CIM_PILOT, blockMotor("Falcon_500_V3"), product("Falcon 500 Brushless Motor (V3)"))
]);

// REV-21-1650-DR: 4x #10-32, a 19.1 mm pilot (V1.0 and V1.1 alike)
export const NEO = new Holes("#10", inch(2), [0, 90, 180, 270]);
export const NEO_VERSIONS = new Node("version", [
    leaf("V1.1", "NEO", NEO, mm(19.1), blockMotor("NEO_V1_1"), product("NEO Brushless Motor", { Version: "V1.1" })),
    // REV-21-1653-DR: a 19 mm pilot, with holes but at its flats
    leaf(
        "V2.0",
        "NEO 2.0",
        new Holes("#10", inch(2), FLATS_ANGLES),
        mm(19),
        blockMotor("Copy_of_NEO_Vortex"),
        product("NEO 2.0 Brushless Motor")
    ),
    leaf("V1.0", "NEO", NEO, mm(19.1), blockMotor("NEO_V1_0"), product("NEO Brushless Motor", { Version: "V1.0" }))
]);

// CTRE's Minion.STEP (github.com/CrossTheRoadElec/Device-CADs): its holes are tapped for three screws; an 18.8 mm pilot
// 2 mm tall, a 38 mm body 49.5 mm long, and a SplineXS shaft 23 mm past the face
export const MINION = patterns(
    "Minion",
    mm(18.8),
    [
        // On a 1 in. bolt circle, every 60° but 90°
        ["#10-32", new Holes("#10", inch(1), [30, 150, 210, 270, 330])],
        ["550", new Holes("M3", mm(25), [0, 180])],
        // Two more M4 holes are on a 32 mm bolt circle, at 124.2° and 304.2°: which motor's they're for isn't known
        ["775", new Holes("M4", mm(29), [53.5, 233.5])]
    ],
    new Envelope(mm(38), mm(49.5), mm(2), mm(7.94), mm(23)).values(),
    product("Minion Brushless Motor")
);

// The Thrifty Bot's TTB-0350 drawing: #10-32 on a 1.375 in. bolt circle at 45°, M4 on a 29 mm one at 0°, a 19 mm pilot
export const PULSAR = patterns(
    "Thrifty Pulsar",
    mm(19),
    [
        ["#10-32", new Holes("#10", inch(1.375), [45, 135, 225, 315])],
        ["775", new Holes("M4", mm(29), [0, 90, 180, 270])]
    ],
    blockMotor("Copy_of_NEO_V1_1"),
    product("Thrifty Pulsar 775 Brushless Motor")
);

export const FRC_MOTORS = new Node("motor", [
    kraken("Kraken X60", inch(2), "Kraken_X60", product("Kraken X60 Brushless Motor")),
    new Value("Falcon 500", {}, FALCON_VERSIONS),
    kraken("Kraken X44", inch(1.375), "Kraken_X44", product("Kraken X44 Brushless Motor")),
    new Value("NEO", {}, NEO_VERSIONS),
    // REV-21-1652-REV-11-2159-DR. The SPARK Flex's face is flat, with no boss: 1.25 in. is a hole clearing its shafts
    // and the MAXPlanetary coupler (1 in.), measured from the drawing
    leaf(
        "NEO Vortex",
        "NEO Vortex",
        new Holes("#10", inch(2), FLATS_ANGLES),
        inch(1.25),
        blockMotor("NEO_Vortex"),
        product("NEO Vortex Brushless Motor")
    ),
    // REV-21-1651-DR: M3 on a 25 mm bolt circle, a 13 mm pilot
    leaf("NEO 550", "NEO 550", new Holes("M3", mm(25), [90, 270]), mm(13), blockMotor("NEO_550"), product("NEO 550 Brushless Motor")),
    leaf("CIM", "CIM", new Holes("#10", inch(2), CIM_ANGLES), CIM_PILOT, null, product("CIM Motor")),
    // 2x M4 (REV's MAXPlanetary 775 guide); 29 mm and 17.5 mm are from the previous version of Robot motor
    leaf("RS-775", "RS-775", new Holes("M4", mm(29), [0, 180]), mm(17.5), null, product("RS-775 Motor")),
    new Value("Minion", {}, MINION),
    leaf("Mini CIM", "Mini CIM", new Holes("#10", inch(2), CIM_ANGLES), CIM_PILOT, null, product("Mini CIM Motor")),
    new Value("Thrifty Pulsar", {}, PULSAR)
]);

export const FRC_GEARBOXES = new Node("gearbox", [
    // REV-21-2100-DR: 4x #10-32 on a 2 in. bolt circle, in two orientations; the output's boss isn't dimensioned:
    // 1.25 in. is measured from the drawing
    leaf("MAXPlanetary", "MAXPlanetary", new Holes("#10", inch(2), [0, 135, 180, 315]), inch(1.25), null, product("MAXPlanetary (REV)")),
    // WCP's "Basic Features": 6x #10-32 on a 2 in. bolt circle; the output's 1.5 in. is measured from its picture
    leaf("PlanetaryX", "PlanetaryX", new Holes("#10", inch(2), FLATS_ANGLES), inch(1.5), null, product("PlanetaryX (WCP)")),
    // REV-41-1600-DR: 6x M3 at the hex's corners on a 32 mm bolt circle, around a 22 mm boss
    leaf(
        "UltraPlanetary",
        "UltraPlanetary",
        new Holes("M3", mm(32), [30, 90, 150, 210, 270, 330]),
        mm(22),
        null,
        product("UltraPlanetary (REV)")
    ),
    // #10-32 on a 2 in. bolt circle (VEX); the pilot is from the previous version of Robot motor
    leaf(
        "VersaPlanetary",
        "VersaPlanetary",
        new Holes("#10", inch(2), [45, 135, 225, 315]),
        inch(0.75),
        null,
        product("VersaPlanetary v2 (VEX)")
    )
]);

// goBILDA's 5203 and 5103 spec sheets and STEP: M4 on their 16 mm square pattern, and two more 24 mm apart; their
// plates' 14 mm hole clears the pilot
export const GOBILDA_PILOT = mm(14);
export const GOBILDA_SQUARE: [number, number][] = [
    [8, 8],
    [-8, 8],
    [-8, -8],
    [8, -8]
];
export const GOBILDA_PATTERNS: [string, Holes][] = [
    ["16 mm square", new Holes("M4", null, null, GOBILDA_SQUARE)],
    [
        "All",
        new Holes("M4", null, null, [
            [12, 0],
            [8, 8],
            [-8, 8],
            [-12, 0],
            [-8, -8],
            [8, -8]
        ])
    ]
];
// Yellow Jackets, by their speed at 12 V: their ratio, and their gearbox's stages
export const YELLOW_JACKETS: [string, [string, number]][] = [
    ["6000 RPM", ["1:1", 1]],
    ["1620 RPM", ["3.7:1", 1]],
    ["1150 RPM", ["5.2:1", 1]],
    ["435 RPM", ["13.7:1", 2]],
    ["312 RPM", ["19.2:1", 2]],
    ["223 RPM", ["26.9:1", 2]],
    ["117 RPM", ["50.9:1", 3]],
    ["84 RPM", ["71.2:1", 3]],
    ["60 RPM", ["99.5:1", 3]],
    ["43 RPM", ["139:1", 3]],
    ["30 RPM", ["188:1", 4]]
];
// Their length behind the face, by stages: 107.5, 116.4, 125.1, and 134 mm long overall, less their 23.5 mm shafts;
// 37.5 mm across at the gearbox; an 8 mm REX shaft. The pilot's height isn't dimensioned.
export const YELLOW_JACKET_LENGTHS: Record<number, number> = { 1: 84.0, 2: 92.9, 3: 101.6, 4: 110.5 };

export function yellowJacket(speed: string, ratio: string, stages: number): Node {
    const envelope = new Envelope(mm(37.5), mm(YELLOW_JACKET_LENGTHS[stages]!), mm(2), mm(8), mm(23.5));
    return patterns(`5203 Series Yellow Jacket (${ratio}, ${speed})`, GOBILDA_PILOT, GOBILDA_PATTERNS, envelope.values());
}

export const FTC_MOTORS = new Node("motor", [
    new Value(
        "Yellow Jacket",
        {},
        new Node(
            "speed",
            YELLOW_JACKETS.map(([speed, [ratio, stages]]) => new Value(speed, {}, yellowJacket(speed, ratio, stages))),
            { default: "435 RPM" }
        )
    )
]);

export const FTC_GEARBOXES = new Node("gearbox", [
    new Value("goBILDA planetary", {}, patterns("5103 Series Planetary Gearbox", GOBILDA_PILOT, GOBILDA_PATTERNS)),
    leaf("UltraPlanetary", "UltraPlanetary", new Holes("M3", mm(32), [30, 90, 150, 210, 270, 330]), mm(22))
]);

export const CONTENTS = [
    new Table("frcMotorTable", FRC_MOTORS),
    new Table("frcGearboxTable", FRC_GEARBOXES),
    new Table("ftcMotorTable", FTC_MOTORS),
    new Table("ftcGearboxTable", FTC_GEARBOXES)
];
