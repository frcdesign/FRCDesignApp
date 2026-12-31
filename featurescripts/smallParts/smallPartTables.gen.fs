FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from smallPartTables.ts by `fs gen` -- DO NOT EDIT */

export enum SmallPartVendor
{
    annotation { "Name" : "AndyMark" }
    ANDYMARK,
    annotation { "Name" : "Swyft" }
    SWYFT,
    annotation { "Name" : "REV" }
    REV,
    annotation { "Name" : "WCP" }
    WCP,
    annotation { "Name" : "LAI" }
    LAI,
    annotation { "Name" : "McMaster-Carr" }
    MCMASTER,
    annotation { "Name" : "Any brand" }
    UNBRANDED
}

export enum SmallPartType
{
    annotation { "Name" : "High torque, 1 turn, analog feedback" }
    HIGH_TORQUE_1_TURN_FEEDBACK,
    annotation { "Name" : "High torque, 5 turns, analog feedback" }
    HIGH_TORQUE_5_TURN_FEEDBACK,
    annotation { "Name" : "High torque, 5 turns" }
    HIGH_TORQUE_5_TURN,
    annotation { "Name" : "High speed, 1 turn, analog feedback" }
    HIGH_SPEED_1_TURN_FEEDBACK,
    annotation { "Name" : "High speed, 5 turns, analog feedback" }
    HIGH_SPEED_5_TURN_FEEDBACK,
    annotation { "Name" : "High speed, 5 turns" }
    HIGH_SPEED_5_TURN,
    annotation { "Name" : "Nano" }
    NANO,
    annotation { "Name" : "Horn" }
    SERVO_HORN,
    annotation { "Name" : "Double arm" }
    DOUBLE_SERVO_ARM,
    annotation { "Name" : "1/2 in rounded hex shaft" }
    HEX_SHAFT,
    annotation { "Name" : "5 mm hex adapter (aluminum)" }
    HEX_ADAPTER_ALUMINUM,
    annotation { "Name" : "5 mm hex adapter (acetal)" }
    HEX_ADAPTER_ACETAL,
    annotation { "Name" : "15t gear (0.75 module)" }
    SERVO_GEAR,
    annotation { "Name" : "Ratchet gear (1/2 in hex)" }
    RATCHET_GEAR,
    annotation { "Name" : "Pawl" }
    PAWL,
    annotation { "Name" : "Left" }
    CHAIN_BRACKET_LEFT,
    annotation { "Name" : "Right" }
    CHAIN_BRACKET_RIGHT,
    annotation { "Name" : "#25 chain idler (12t)" }
    CHAIN_IDLER,
    annotation { "Name" : "Continuous belt tensioner" }
    BELT_TENSIONER,
    annotation { "Name" : "Open loop tensioner (9 mm belt)" }
    OPEN_LOOP_TENSIONER_9,
    annotation { "Name" : "Open loop tensioner (18 mm belt)" }
    OPEN_LOOP_TENSIONER_18,
    annotation { "Name" : "Belt clamping block (9 mm belt)" }
    BELT_CLAMP_9,
    annotation { "Name" : "Belt clamping block (18 mm belt)" }
    BELT_CLAMP_18,
    annotation { "Name" : "Smooth" }
    BELT_IDLER_SMOOTH,
    annotation { "Name" : "14t HTD 5 mm" }
    BELT_IDLER_14T,
    annotation { "Name" : "1.625 in" }
    ROPE_PULLEY_1625,
    annotation { "Name" : "2 in" }
    ROPE_PULLEY_2,
    annotation { "Name" : "Tube roller insert (hex end)" }
    ROLLER_INSERT,
    annotation { "Name" : "Bumper mounting stud" }
    BUMPER_STUD,
    annotation { "Name" : "Bumper mounting nut" }
    BUMPER_NUT,
    annotation { "Name" : "Zip tie" }
    ZIP_TIE,
    annotation { "Name" : "Snap latch" }
    SNAP_LATCH,
    annotation { "Name" : "Screwed on" }
    BREAKER_SHROUD,
    annotation { "Name" : "#10 heat set inserts" }
    BREAKER_SHROUD_INSERTS_10,
    annotation { "Name" : "1/4 in heat set inserts" }
    BREAKER_SHROUD_INSERTS_14,
    annotation { "Name" : "Zip tied on" }
    BREAKER_SHROUD_ZIP_TIE,
    annotation { "Name" : "50 mm stroke, 35:1" }
    ACTUATOR_50_FAST,
    annotation { "Name" : "100 mm stroke, 35:1" }
    ACTUATOR_100_FAST,
    annotation { "Name" : "140 mm stroke, 35:1" }
    ACTUATOR_140_FAST,
    annotation { "Name" : "50 mm stroke, 63:1" }
    ACTUATOR_50_MEDIUM,
    annotation { "Name" : "100 mm stroke, 63:1" }
    ACTUATOR_100_MEDIUM,
    annotation { "Name" : "140 mm stroke, 63:1" }
    ACTUATOR_140_MEDIUM,
    annotation { "Name" : "50 mm stroke, 150:1" }
    ACTUATOR_50_STRONG,
    annotation { "Name" : "100 mm stroke, 150:1" }
    ACTUATOR_100_STRONG,
    annotation { "Name" : "140 mm stroke, 150:1" }
    ACTUATOR_140_STRONG,
    annotation { "Name" : "1/2 in stroke" }
    AIR_CYLINDER_05,
    annotation { "Name" : "2 in stroke" }
    AIR_CYLINDER_2,
    annotation { "Name" : "4 in stroke" }
    AIR_CYLINDER_4,
    annotation { "Name" : "6 in stroke" }
    AIR_CYLINDER_6,
    annotation { "Name" : "7 in stroke" }
    AIR_CYLINDER_7,
    annotation { "Name" : "Air tank (574 mL)" }
    AIR_TANK,
    annotation { "Name" : "Viair 90C" }
    COMPRESSOR
}

/** What each vendor sells, by vendor and type: what builds it (smallParts.fs) and its properties. */
export const SMALL_PARTS = {
    SmallPartVendor.ANDYMARK : {
        SmallPartType.HIGH_TORQUE_1_TURN_FEEDBACK : { "builder" : "buildProgrammableServo", "material" : "NYLON", "color" : "BLACK", "mass" : 68 * gram, "name" : "Programmable Servo (High Torque, 1 Turn, Analog Feedback)", "url" : "https://andymark.com/products/programmable-servos", "vendor" : "AndyMark", "partNumber" : "am-4954a" },
        SmallPartType.HIGH_TORQUE_5_TURN_FEEDBACK : { "builder" : "buildProgrammableServo", "material" : "NYLON", "color" : "BLACK", "mass" : 68 * gram, "name" : "Programmable Servo (High Torque, 5 Turns, Analog Feedback)", "url" : "https://andymark.com/products/programmable-servos", "vendor" : "AndyMark", "partNumber" : "am-5216a" },
        SmallPartType.HIGH_TORQUE_5_TURN : { "builder" : "buildProgrammableServo", "material" : "NYLON", "color" : "BLACK", "mass" : 68 * gram, "name" : "Programmable Servo (High Torque, 5 Turns)", "url" : "https://andymark.com/products/programmable-servos", "vendor" : "AndyMark", "partNumber" : "am-5216" },
        SmallPartType.HIGH_SPEED_1_TURN_FEEDBACK : { "builder" : "buildProgrammableServo", "material" : "NYLON", "color" : "BLACK", "mass" : 68 * gram, "name" : "Programmable Servo (High Speed, 1 Turn, Analog Feedback)", "url" : "https://andymark.com/products/programmable-servos", "vendor" : "AndyMark", "partNumber" : "am-4955a" },
        SmallPartType.HIGH_SPEED_5_TURN_FEEDBACK : { "builder" : "buildProgrammableServo", "material" : "NYLON", "color" : "BLACK", "mass" : 68 * gram, "name" : "Programmable Servo (High Speed, 5 Turns, Analog Feedback)", "url" : "https://andymark.com/products/programmable-servos", "vendor" : "AndyMark", "partNumber" : "am-5217a" },
        SmallPartType.HIGH_SPEED_5_TURN : { "builder" : "buildProgrammableServo", "material" : "NYLON", "color" : "BLACK", "mass" : 68 * gram, "name" : "Programmable Servo (High Speed, 5 Turns)", "url" : "https://andymark.com/products/programmable-servos", "vendor" : "AndyMark", "partNumber" : "am-5217" },
        SmallPartType.ROLLER_INSERT : { "builder" : "buildRollerInsert", "material" : "STEEL", "color" : "ZINC_COATED_STEEL", "name" : "Tube Roller Insert (Hex End)", "url" : "https://andymark.com/products/tube-roller-inserts", "vendor" : "AndyMark", "partNumber" : "am-4594" },
        SmallPartType.SNAP_LATCH : { "builder" : "buildSnapLatch", "material" : "STEEL", "color" : "ZINC_COATED_STEEL", "name" : "Snap Latch", "url" : "https://andymark.com/products/snap-latch-a", "vendor" : "AndyMark", "partNumber" : "am-5286a" },
        SmallPartType.AIR_CYLINDER_05 : { "builder" : "buildAirCylinder05", "material" : "STEEL", "color" : "ZINC_COATED_STEEL", "mass" : 110 * gram, "name" : "Double Acting Air Cylinder (3/4\" Bore, 1/2\" Stroke)", "url" : "https://andymark.com/products/double-acting-3-4-in-bore-air-cylinders-different-lengths", "vendor" : "AndyMark", "partNumber" : "am-2034_05" },
        SmallPartType.AIR_CYLINDER_2 : { "builder" : "buildAirCylinder2", "material" : "STEEL", "color" : "ZINC_COATED_STEEL", "mass" : 146 * gram, "name" : "Double Acting Air Cylinder (3/4\" Bore, 2\" Stroke)", "url" : "https://andymark.com/products/double-acting-3-4-in-bore-air-cylinders-different-lengths", "vendor" : "AndyMark", "partNumber" : "am-2034_2" },
        SmallPartType.AIR_CYLINDER_4 : { "builder" : "buildAirCylinder4", "material" : "STEEL", "color" : "ZINC_COATED_STEEL", "mass" : 194 * gram, "name" : "Double Acting Air Cylinder (3/4\" Bore, 4\" Stroke)", "url" : "https://andymark.com/products/double-acting-3-4-in-bore-air-cylinders-different-lengths", "vendor" : "AndyMark", "partNumber" : "am-2034_4" },
        SmallPartType.AIR_CYLINDER_6 : { "builder" : "buildAirCylinder6", "material" : "STEEL", "color" : "ZINC_COATED_STEEL", "mass" : 242 * gram, "name" : "Double Acting Air Cylinder (3/4\" Bore, 6\" Stroke)", "url" : "https://andymark.com/products/double-acting-3-4-in-bore-air-cylinders-different-lengths", "vendor" : "AndyMark", "partNumber" : "am-2034_6" },
        SmallPartType.AIR_CYLINDER_7 : { "builder" : "buildAirCylinder7", "material" : "STEEL", "color" : "ZINC_COATED_STEEL", "mass" : 266 * gram, "name" : "Double Acting Air Cylinder (3/4\" Bore, 7\" Stroke)", "url" : "https://andymark.com/products/double-acting-3-4-in-bore-air-cylinders-different-lengths", "vendor" : "AndyMark", "partNumber" : "am-2034_7" },
        SmallPartType.AIR_TANK : { "builder" : "buildAirTank", "material" : "NYLON", "color" : "BLACK", "name" : "574 mL Air Reservoir", "url" : "https://andymark.com/products/574-ml-air-reservoir-with-push-connect-fittings", "vendor" : "AndyMark", "partNumber" : "am-2649" },
        SmallPartType.COMPRESSOR : { "builder" : "buildCompressor", "material" : "STEEL", "color" : "ZINC_COATED_STEEL", "mass" : 1088.6 * gram, "name" : "Viair 90C Air Compressor", "url" : "https://andymark.com/products/viair-90c-air-compressor", "vendor" : "AndyMark", "partNumber" : "am-2005" }
    },
    SmallPartVendor.SWYFT : {
        SmallPartType.NANO : { "builder" : "buildNanoServo", "material" : "ALUMINUM", "color" : "BLACK", "mass" : 20 * gram, "name" : "SWYFT Nano Servo", "url" : "https://swyftrobotics.com/products/swyft-mini-servos", "vendor" : "SWYFT Robotics" }
    },
    SmallPartVendor.REV : {
        SmallPartType.SERVO_HORN : { "builder" : "buildServoHorn", "material" : "ALUMINUM", "color" : "REV_ORANGE", "name" : "Aluminum Servo Horn V2", "url" : "https://www.revrobotics.com/rev-41-1828/", "vendor" : "REV Robotics", "partNumber" : "REV-41-1828" },
        SmallPartType.DOUBLE_SERVO_ARM : { "builder" : "buildDoubleServoArm", "material" : "ALUMINUM", "color" : "REV_ORANGE", "name" : "Aluminum Double Servo Arm", "url" : "https://www.revrobotics.com/rev-41-1820/", "vendor" : "REV Robotics", "partNumber" : "REV-41-1820" },
        SmallPartType.HEX_SHAFT : { "builder" : "buildRoundedHexServoShaft", "material" : "ALUMINUM", "color" : "BLACK", "name" : "1/2\" Rounded Hex Servo Shaft", "url" : "https://www.revrobotics.com/ion-servo-accessories/", "vendor" : "REV Robotics", "partNumber" : "REV-21-2892" },
        SmallPartType.HEX_ADAPTER_ALUMINUM : { "builder" : "buildAluminumHexAdapter", "material" : "ALUMINUM", "color" : "REV_ORANGE", "name" : "Aluminum Servo Shaft Adapter", "url" : "https://www.revrobotics.com/rev-41-1558/", "vendor" : "REV Robotics", "partNumber" : "REV-41-1558" },
        SmallPartType.HEX_ADAPTER_ACETAL : { "builder" : "buildAcetalHexAdapter", "material" : "ACETAL", "color" : "BLACK", "name" : "Servo Shaft Adapter", "url" : "https://www.revrobotics.com/rev-41-1328-pk4/", "vendor" : "REV Robotics", "partNumber" : "REV-41-1328" },
        SmallPartType.SERVO_GEAR : { "builder" : "buildServoGear", "material" : "ACETAL", "color" : "BLACK", "name" : "Servo Gear Adapter", "url" : "https://www.revrobotics.com/rev-41-1364-pk4/", "vendor" : "REV Robotics", "partNumber" : "REV-41-1364" }
    },
    SmallPartVendor.WCP : {
        SmallPartType.RATCHET_GEAR : { "builder" : "buildRatchetGear", "material" : "STEEL", "color" : "BLACK", "name" : "Ratchet Gear (1/2\" Hex Bore)", "url" : "https://wcproducts.com/products/wcp-0405", "vendor" : "West Coast Products", "partNumber" : "WCP-0405-001" },
        SmallPartType.PAWL : { "builder" : "buildPawl", "material" : "STEEL", "color" : "BLACK", "name" : "Pawl (0.375\" ID)", "url" : "https://wcproducts.com/products/wcp-0405", "vendor" : "West Coast Products", "partNumber" : "WCP-0405-002" },
        SmallPartType.CHAIN_BRACKET_LEFT : { "builder" : "buildLeftChainBracket", "material" : "ALUMINUM", "color" : "BLACK", "name" : "#25 Chain Attachment Bracket (Left)", "url" : "https://wcproducts.com/products/wcp-0583", "vendor" : "West Coast Products", "partNumber" : "WCP-0583-025" },
        SmallPartType.CHAIN_BRACKET_RIGHT : { "builder" : "buildRightChainBracket", "material" : "ALUMINUM", "color" : "BLACK", "name" : "#25 Chain Attachment Bracket (Right)", "url" : "https://wcproducts.com/products/wcp-0583", "vendor" : "West Coast Products", "partNumber" : "WCP-0583-026" },
        SmallPartType.ROPE_PULLEY_1625 : { "builder" : "buildRopePulley1625", "material" : "NYLON", "color" : "BLACK", "name" : "1.625\" Pulley (1/4\" Groove, Single)", "url" : "https://wcproducts.com/products/wcp-0096", "vendor" : "West Coast Products", "partNumber" : "WCP-0096" },
        SmallPartType.ROPE_PULLEY_2 : { "builder" : "buildRopePulley2", "material" : "NYLON", "color" : "BLACK", "name" : "2\" Pulley (1/4\" Groove, Single)", "url" : "https://wcproducts.com/products/wcp-0358", "vendor" : "West Coast Products", "partNumber" : "WCP-0358" },
        SmallPartType.ACTUATOR_50_FAST : { "builder" : "buildLinearActuator50", "material" : "NYLON", "color" : "BLACK", "mass" : 56 * gram, "name" : "Miniature Linear Servo Actuator (50 mm Stroke, 35:1)", "url" : "https://wcproducts.com/products/wcp-0407", "vendor" : "West Coast Products", "partNumber" : "WCP-0407" },
        SmallPartType.ACTUATOR_100_FAST : { "builder" : "buildLinearActuator100", "material" : "NYLON", "color" : "BLACK", "mass" : 74 * gram, "name" : "Miniature Linear Servo Actuator (100 mm Stroke, 35:1)", "url" : "https://wcproducts.com/products/wcp-0408", "vendor" : "West Coast Products", "partNumber" : "WCP-0408" },
        SmallPartType.ACTUATOR_140_FAST : { "builder" : "buildLinearActuator140", "material" : "NYLON", "color" : "BLACK", "mass" : 84 * gram, "name" : "Miniature Linear Servo Actuator (140 mm Stroke, 35:1)", "url" : "https://wcproducts.com/products/wcp-0409", "vendor" : "West Coast Products", "partNumber" : "WCP-0409" },
        SmallPartType.ACTUATOR_50_MEDIUM : { "builder" : "buildLinearActuator50", "material" : "NYLON", "color" : "BLACK", "mass" : 56 * gram, "name" : "Miniature Linear Servo Actuator (50 mm Stroke, 63:1)", "url" : "https://wcproducts.com/products/wcp-0410", "vendor" : "West Coast Products", "partNumber" : "WCP-0410" },
        SmallPartType.ACTUATOR_100_MEDIUM : { "builder" : "buildLinearActuator100", "material" : "NYLON", "color" : "BLACK", "mass" : 74 * gram, "name" : "Miniature Linear Servo Actuator (100 mm Stroke, 63:1)", "url" : "https://wcproducts.com/products/wcp-0411", "vendor" : "West Coast Products", "partNumber" : "WCP-0411" },
        SmallPartType.ACTUATOR_140_MEDIUM : { "builder" : "buildLinearActuator140", "material" : "NYLON", "color" : "BLACK", "mass" : 84 * gram, "name" : "Miniature Linear Servo Actuator (140 mm Stroke, 63:1)", "url" : "https://wcproducts.com/products/wcp-0412", "vendor" : "West Coast Products", "partNumber" : "WCP-0412" },
        SmallPartType.ACTUATOR_50_STRONG : { "builder" : "buildLinearActuator50", "material" : "NYLON", "color" : "BLACK", "mass" : 56 * gram, "name" : "Miniature Linear Servo Actuator (50 mm Stroke, 150:1)", "url" : "https://wcproducts.com/products/wcp-0413", "vendor" : "West Coast Products", "partNumber" : "WCP-0413" },
        SmallPartType.ACTUATOR_100_STRONG : { "builder" : "buildLinearActuator100", "material" : "NYLON", "color" : "BLACK", "mass" : 74 * gram, "name" : "Miniature Linear Servo Actuator (100 mm Stroke, 150:1)", "url" : "https://wcproducts.com/products/wcp-0414", "vendor" : "West Coast Products", "partNumber" : "WCP-0414" },
        SmallPartType.ACTUATOR_140_STRONG : { "builder" : "buildLinearActuator140", "material" : "NYLON", "color" : "BLACK", "mass" : 84 * gram, "name" : "Miniature Linear Servo Actuator (140 mm Stroke, 150:1)", "url" : "https://wcproducts.com/products/wcp-0415", "vendor" : "West Coast Products", "partNumber" : "WCP-0415" }
    },
    SmallPartVendor.LAI : {
        SmallPartType.CHAIN_IDLER : { "builder" : "buildChainIdler", "material" : "ALUMINUM", "color" : "BLACK", "name" : "Idler Sprocket (#25, 12t)", "url" : "https://lastanvil.com/products/idler-sprocket", "vendor" : "Last Anvil Innovations", "partNumber" : "250161" },
        SmallPartType.BELT_TENSIONER : { "builder" : "buildBeltTensioner", "material" : "ALUMINUM", "color" : "BLACK", "name" : "Continuous Belt Tensioner", "url" : "https://lastanvil.com/products/continuous-belt-tensioner", "vendor" : "Last Anvil Innovations", "partNumber" : "240333" },
        SmallPartType.OPEN_LOOP_TENSIONER_9 : { "builder" : "buildOpenLoopTensioner9", "material" : "ALUMINUM", "color" : "BLACK", "mass" : 62.1 * gram, "name" : "Open Loop Belt Tensioner (9 mm Belt)", "url" : "https://lastanvil.com/products/reinforced-compact-open-loop-belt-tensioner", "vendor" : "Last Anvil Innovations", "partNumber" : "240350" },
        SmallPartType.OPEN_LOOP_TENSIONER_18 : { "builder" : "buildOpenLoopTensioner18", "material" : "ALUMINUM", "color" : "BLACK", "mass" : 70 * gram, "name" : "Open Loop Belt Tensioner (18 mm Belt)", "url" : "https://lastanvil.com/products/reinforced-compact-open-loop-belt-tensioner", "vendor" : "Last Anvil Innovations", "partNumber" : "240351" },
        SmallPartType.BELT_CLAMP_9 : { "builder" : "buildBeltClampingBlock9", "material" : "ALUMINUM", "color" : "BLACK", "mass" : 58.1 * gram, "name" : "Belt Clamping Block (9 mm Belt)", "url" : "https://lastanvil.com/products/belt-clamping-blocks", "vendor" : "Last Anvil Innovations", "partNumber" : "250155" },
        SmallPartType.BELT_CLAMP_18 : { "builder" : "buildBeltClampingBlock18", "material" : "ALUMINUM", "color" : "BLACK", "mass" : 64.1 * gram, "name" : "Belt Clamping Block (18 mm Belt)", "url" : "https://lastanvil.com/products/belt-clamping-blocks", "vendor" : "Last Anvil Innovations", "partNumber" : "250156" },
        SmallPartType.BELT_IDLER_SMOOTH : { "builder" : "buildSmoothBeltIdler", "material" : "ALUMINUM", "color" : "BLACK", "name" : "Idler Pulley (Smooth)", "url" : "https://lastanvil.com/products/idler-pulley", "vendor" : "Last Anvil Innovations", "partNumber" : "250160" },
        SmallPartType.BELT_IDLER_14T : { "builder" : "buildToothedBeltIdler", "material" : "ALUMINUM", "color" : "BLACK", "name" : "Idler Pulley (14t HTD 5 mm)", "url" : "https://lastanvil.com/products/idler-pulley", "vendor" : "Last Anvil Innovations", "partNumber" : "250162" }
    },
    SmallPartVendor.MCMASTER : {
        SmallPartType.BUMPER_STUD : { "builder" : "buildBumperStud", "material" : "STEEL", "color" : "ZINC_COATED_STEEL", "name" : "Bumper Mounting Stud", "vendor" : "McMaster-Carr" },
        SmallPartType.BUMPER_NUT : { "builder" : "buildBumperNut", "material" : "STEEL", "color" : "ZINC_COATED_STEEL", "name" : "Bumper Mounting Nut", "vendor" : "McMaster-Carr" }
    },
    SmallPartVendor.UNBRANDED : {
        SmallPartType.ZIP_TIE : { "builder" : "buildZipTie", "material" : "NYLON", "color" : "BLACK", "name" : "Zip Tie" },
        SmallPartType.BREAKER_SHROUD : { "builder" : "buildBreakerShroud", "material" : "PLASTIC", "color" : "PRINTED_GREEN", "name" : "Breaker Shroud (Screwed On)" },
        SmallPartType.BREAKER_SHROUD_INSERTS_10 : { "builder" : "buildBreakerShroudInserts10", "material" : "PLASTIC", "color" : "PRINTED_GREEN", "name" : "Breaker Shroud (#10 Heat Set Inserts)" },
        SmallPartType.BREAKER_SHROUD_INSERTS_14 : { "builder" : "buildBreakerShroudInserts14", "material" : "PLASTIC", "color" : "PRINTED_GREEN", "name" : "Breaker Shroud (1/4\" Heat Set Inserts)" },
        SmallPartType.BREAKER_SHROUD_ZIP_TIE : { "builder" : "buildBreakerShroudZipTie", "material" : "PLASTIC", "color" : "PRINTED_GREEN", "name" : "Breaker Shroud (Zip Tied On)" }
    }
};
