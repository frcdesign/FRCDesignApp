FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from blockElectronicTables.ts by `fs gen` -- DO NOT EDIT */

export enum BlockElectronicDevice
{
    annotation { "Name" : "Power Distribution Hub (PDH)" }
    POWER_DISTRIBUTION_HUB,
    annotation { "Name" : "Power Distribution Panel (PDP) 2.0" }
    POWER_DISTRIBUTION_PANEL_2_0,
    annotation { "Name" : "AndyMark Power Distribution (AMPD)" }
    ANDYMARK_POWER_DISTRIBUTION,
    annotation { "Name" : "Mini Power Module (MPM)" }
    MINI_POWER_MODULE,
    annotation { "Name" : "Main Breaker" }
    MAIN_BREAKER,
    annotation { "Name" : "RoboRio 1.0/2.0" }
    ROBORIO,
    annotation { "Name" : "SystemCore" }
    SYSTEM_CORE,
    annotation { "Name" : "Robot Radio (VH-109 V2) 2.0" }
    RADIO_2_0,
    annotation { "Name" : "Robot Radio (VH-109) 1.0" }
    RADIO_1_0,
    annotation { "Name" : "Pigeon 2.0" }
    PIGEON_2_0,
    annotation { "Name" : "CANandGyro" }
    CANANDGYRO,
    annotation { "Name" : "CANivore" }
    CANIVORE,
    annotation { "Name" : "SparkMax" }
    SPARK_MAX,
    annotation { "Name" : "Talon FXS" }
    TALON_FXS,
    annotation { "Name" : "Nova" }
    NOVA
}

/** Each device's size, its top centered on the origin, its mounting holes along Z, and its properties. */
export const BLOCK_ELECTRONICS = {
    BlockElectronicDevice.POWER_DISTRIBUTION_HUB : { "size" : vector(8.875, 4.375, 1.5625) * inch, "holes" : { "diameter" : 0.19685 * inch, "at" : [vector(-4.25, -2) * inch, vector(4.25, -2) * inch, vector(4.25, 2) * inch, vector(-4.25, 2) * inch], "screw" : "#10" }, "properties" : { "name" : "Power Distribution Hub (PDH)", "vendor" : "REV Robotics", "partNumber" : "REV-11-1850", "url" : "https://www.revrobotics.com/rev-11-1850/", "housing" : "plastic", "mass" : 0.517 * kilogram } },
    BlockElectronicDevice.POWER_DISTRIBUTION_PANEL_2_0 : { "size" : vector(9.25, 4.12, 1.44) * inch, "holes" : { "diameter" : 0.196 * inch, "at" : [vector(-4.375, -1.81) * inch, vector(4.375, -1.81) * inch, vector(4.375, 1.81) * inch, vector(-4.375, 1.81) * inch] }, "properties" : { "name" : "Power Distribution Panel (PDP) 2.0", "vendor" : "West Coast Products", "partNumber" : "WCP-1690", "url" : "https://wcproducts.com/products/wcp-1690", "housing" : "plastic", "mass" : 0.544311 * kilogram } },
    BlockElectronicDevice.ANDYMARK_POWER_DISTRIBUTION : { "size" : vector(9.271, 4.021, 1.57) * inch, "holes" : { "diameter" : 0.196 * inch, "at" : [vector(-3.7232, -1.75) * inch, vector(4.2768, -1.75) * inch, vector(4.2768, 1.75) * inch, vector(-3.7232, 1.75) * inch], "screw" : "#10" }, "properties" : { "name" : "AndyMark Power Distribution (AMPD)", "vendor" : "AndyMark", "partNumber" : "am-5754", "url" : "https://andymark.com/products/ampd-andymark-power-distribution", "housing" : "plastic", "mass" : 0.56699 * kilogram } },
    BlockElectronicDevice.MINI_POWER_MODULE : { "size" : vector(3.375, 1.875, 1.161) * inch, "holes" : { "diameter" : 0.19685 * inch, "at" : [vector(-1.5, -0.75) * inch, vector(1.5, -0.75) * inch, vector(1.5, 0.75) * inch, vector(-1.5, 0.75) * inch], "screw" : "#10" }, "properties" : { "name" : "Mini Power Module (MPM)", "vendor" : "REV Robotics", "partNumber" : "REV-11-1956", "url" : "https://www.revrobotics.com/rev-11-1956/", "housing" : "plastic", "mass" : 0.057 * kilogram } },
    BlockElectronicDevice.MAIN_BREAKER : { "size" : vector(1.9, 2.89, 1.74) * inch, "holes" : { "diameter" : 0.26 * inch, "at" : [vector(-0.525, 1.115) * inch, vector(0.525, -1.115) * inch] }, "properties" : { "name" : "Main Breaker", "vendor" : "AndyMark", "partNumber" : "am-0282a", "url" : "https://andymark.com/products/surface-mount-120-amp-breaker-by-eaton-bussmann", "housing" : "plastic", "mass" : 0.108862 * kilogram } },
    BlockElectronicDevice.ROBORIO : { "size" : vector(5.637, 5.754, 1.3665) * inch, "holes" : { "diameter" : 0.089 * inch, "at" : [vector(-2.5, -2) * inch, vector(2.5, -2) * inch, vector(2.5, 2) * inch, vector(-2.5, 2) * inch], "screw" : "#4", "tappedDepth" : 0.157 * inch }, "properties" : { "name" : "RoboRio 1.0/2.0", "vendor" : "AndyMark", "partNumber" : "am-3000a (Discontinued)", "url" : "https://andymark.com/products/ni-roborio-2-0", "housing" : "plastic", "mass" : 0.335 * kilogram } },
    BlockElectronicDevice.SYSTEM_CORE : { "size" : vector(2.815, 5.33465, 1.1) * inch, "holes" : { "diameter" : 0.1772 * inch, "at" : [vector(-1.2598, -2.5197) * inch, vector(1.2598, -2.5197) * inch, vector(1.2598, 2.5197) * inch, vector(-1.2598, 2.5197) * inch] }, "properties" : { "name" : "SystemCore", "vendor" : "AndyMark", "partNumber" : "am-6000", "url" : "https://andymark.com/products/limelight-systemcore", "housing" : "plastic", "mass" : 0.215 * kilogram } },
    BlockElectronicDevice.RADIO_2_0 : { "size" : vector(2.126, 1.181, 4.525) * inch, "properties" : { "name" : "Robot Radio (VH-109 V2) 2.0", "vendor" : "AndyMark", "partNumber" : "am-5583b", "url" : "https://andymark.com/products/vivid-hosting-vh-109-frc-radio-v2", "housing" : "plastic", "mass" : 0.194 * kilogram } },
    BlockElectronicDevice.RADIO_1_0 : { "size" : vector(2.05, 1.26, 4.69) * inch, "properties" : { "name" : "Robot Radio (VH-109) 1.0", "vendor" : "West Coast Products", "partNumber" : "WCP-1538", "url" : "https://wcproducts.com/products/frc-radio", "housing" : "plastic", "mass" : 0.181437 * kilogram } },
    BlockElectronicDevice.PIGEON_2_0 : { "size" : vector(1.77, 1.77, 0.5) * inch, "holes" : { "diameter" : 0.1285 * inch, "at" : [vector(-0.569, -0.569) * inch, vector(0.569, 0.569) * inch], "screw" : "#4" }, "properties" : { "name" : "Pigeon 2.0", "vendor" : "West Coast Products", "partNumber" : "WCP-1521", "url" : "https://wcproducts.com/products/wcp-1521", "housing" : "polycarbonate", "mass" : 0.03039 * kilogram } },
    BlockElectronicDevice.CANANDGYRO : { "size" : vector(1.45669, 1.3937, 0.70472) * inch, "holes" : { "diameter" : 0.1695 * inch, "at" : [vector(-0.5, -0.5) * inch, vector(0.5, 0.5) * inch] }, "properties" : { "name" : "CANandGyro", "vendor" : "Redux Robotics", "partNumber" : "boron-canandgyro", "url" : "https://shop.reduxrobotics.com/products/boron-canandgyro", "housing" : "plastic", "mass" : 0.017 * kilogram } },
    BlockElectronicDevice.CANIVORE : { "size" : vector(2.2548, 1.55, 0.75) * inch, "holes" : { "diameter" : 0.1285 * inch, "at" : [vector(-0.8, -0.45) * inch, vector(0.8, -0.45) * inch, vector(0.8, 0.45) * inch, vector(-0.8, 0.45) * inch] }, "properties" : { "name" : "CANivore", "vendor" : "West Coast Products", "partNumber" : "WCP-1522", "url" : "https://wcproducts.com/products/wcp-1522", "housing" : "plastic", "mass" : 0.03289 * kilogram } },
    BlockElectronicDevice.SPARK_MAX : { "size" : vector(2.72638, 1.35827, 0.98228) * inch, "properties" : { "name" : "SparkMax", "vendor" : "REV Robotics", "partNumber" : "REV-11-2158", "url" : "https://www.revrobotics.com/rev-11-2158/", "housing" : "whitePlastic", "mass" : 0.1133 * kilogram } },
    BlockElectronicDevice.TALON_FXS : { "size" : vector(4.5, 1.43, 1.025) * inch, "holes" : { "diameter" : 0.21 * inch, "at" : [vector(-2, 0) * inch, vector(2, 0) * inch], "screw" : "#10" }, "properties" : { "name" : "Talon FXS", "vendor" : "West Coast Products", "partNumber" : "WCP-1692", "url" : "https://wcproducts.com/products/wcp-1692", "housing" : "aluminum", "mass" : 0.136078 * kilogram } },
    BlockElectronicDevice.NOVA : { "size" : vector(2.17924, 2.147, 0.7607) * inch, "holes" : { "diameter" : 0.1065 * inch, "at" : [vector(0, -0.9449) * inch, vector(0, 0.9449) * inch] }, "properties" : { "name" : "Nova", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0100", "url" : "https://www.thethriftybot.com/products/thrifty-nova", "housing" : "plastic", "mass" : 0.0952544 * kilogram } }
};
