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
    annotation { "Name" : "Continuous belt tensioner" }
    BELT_TENSIONER,
    annotation { "Name" : "Tube roller insert (hex end)" }
    ROLLER_INSERT,
    annotation { "Name" : "Bumper mounting stud" }
    BUMPER_STUD,
    annotation { "Name" : "Bumper mounting nut" }
    BUMPER_NUT,
    annotation { "Name" : "Zip tie" }
    ZIP_TIE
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
        SmallPartType.ROLLER_INSERT : { "builder" : "buildRollerInsert", "material" : "STEEL", "color" : "ZINC_COATED_STEEL", "name" : "Tube Roller Insert (Hex End)", "url" : "https://andymark.com/products/tube-roller-inserts", "vendor" : "AndyMark", "partNumber" : "am-4594" }
    },
    SmallPartVendor.SWYFT : {
        SmallPartType.NANO : { "builder" : "buildNanoServo", "material" : "ALUMINUM", "color" : "BLACK", "mass" : 20 * gram, "name" : "SWYFT Nano Servo", "url" : "https://swyftrobotics.com/products/swyft-mini-servos", "vendor" : "SWYFT Robotics" }
    },
    SmallPartVendor.REV : {
        SmallPartType.SERVO_HORN : { "builder" : "buildServoHorn", "material" : "ALUMINUM", "color" : "REV_ORANGE", "name" : "Aluminum Servo Horn V2", "url" : "https://www.revrobotics.com/rev-41-1828/", "vendor" : "REV Robotics", "partNumber" : "REV-41-1828" },
        SmallPartType.DOUBLE_SERVO_ARM : { "builder" : "buildDoubleServoArm", "material" : "ALUMINUM", "color" : "REV_ORANGE", "name" : "Aluminum Double Servo Arm", "url" : "https://www.revrobotics.com/rev-41-1820/", "vendor" : "REV Robotics", "partNumber" : "REV-41-1820" },
        SmallPartType.HEX_ADAPTER_ALUMINUM : { "builder" : "buildAluminumHexAdapter", "material" : "ALUMINUM", "color" : "REV_ORANGE", "name" : "Aluminum Servo Shaft Adapter", "url" : "https://www.revrobotics.com/rev-41-1558/", "vendor" : "REV Robotics", "partNumber" : "REV-41-1558" },
        SmallPartType.HEX_ADAPTER_ACETAL : { "builder" : "buildAcetalHexAdapter", "material" : "ACETAL", "color" : "BLACK", "name" : "Servo Shaft Adapter", "url" : "https://www.revrobotics.com/rev-41-1328-pk4/", "vendor" : "REV Robotics", "partNumber" : "REV-41-1328" },
        SmallPartType.SERVO_GEAR : { "builder" : "buildServoGear", "material" : "ACETAL", "color" : "BLACK", "name" : "Servo Gear Adapter", "url" : "https://www.revrobotics.com/rev-41-1364-pk4/", "vendor" : "REV Robotics", "partNumber" : "REV-41-1364" }
    },
    SmallPartVendor.WCP : {
        SmallPartType.RATCHET_GEAR : { "builder" : "buildRatchetGear", "material" : "STEEL", "color" : "BLACK", "name" : "Ratchet Gear (1/2\" Hex Bore)", "url" : "https://wcproducts.com/products/wcp-0405", "vendor" : "West Coast Products", "partNumber" : "WCP-0405-001" },
        SmallPartType.PAWL : { "builder" : "buildPawl", "material" : "STEEL", "color" : "BLACK", "name" : "Pawl (0.375\" ID)", "url" : "https://wcproducts.com/products/wcp-0405", "vendor" : "West Coast Products", "partNumber" : "WCP-0405-002" },
        SmallPartType.CHAIN_BRACKET_LEFT : { "builder" : "buildLeftChainBracket", "material" : "ALUMINUM", "color" : "BLACK", "name" : "#25 Chain Attachment Bracket (Left)", "url" : "https://wcproducts.com/products/wcp-0583", "vendor" : "West Coast Products", "partNumber" : "WCP-0583-025" },
        SmallPartType.CHAIN_BRACKET_RIGHT : { "builder" : "buildRightChainBracket", "material" : "ALUMINUM", "color" : "BLACK", "name" : "#25 Chain Attachment Bracket (Right)", "url" : "https://wcproducts.com/products/wcp-0583", "vendor" : "West Coast Products", "partNumber" : "WCP-0583-026" }
    },
    SmallPartVendor.LAI : {
        SmallPartType.BELT_TENSIONER : { "builder" : "buildBeltTensioner", "material" : "ALUMINUM", "color" : "BLACK", "name" : "Continuous Belt Tensioner", "url" : "https://lastanvil.com/products/continuous-belt-tensioner", "vendor" : "Last Anvil Innovations", "partNumber" : "240333" }
    },
    SmallPartVendor.MCMASTER : {
        SmallPartType.BUMPER_STUD : { "builder" : "buildBumperStud", "material" : "STEEL", "color" : "ZINC_COATED_STEEL", "name" : "Bumper Mounting Stud", "vendor" : "McMaster-Carr" },
        SmallPartType.BUMPER_NUT : { "builder" : "buildBumperNut", "material" : "STEEL", "color" : "ZINC_COATED_STEEL", "name" : "Bumper Mounting Nut", "vendor" : "McMaster-Carr" }
    },
    SmallPartVendor.UNBRANDED : {
        SmallPartType.ZIP_TIE : { "builder" : "buildZipTie", "material" : "NYLON", "color" : "BLACK", "name" : "Zip Tie" }
    }
};
