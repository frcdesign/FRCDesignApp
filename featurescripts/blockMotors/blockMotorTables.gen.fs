FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/tappedHole.fs", version : "");

/* Generated from blockMotorTables.ts by `fs gen` -- DO NOT EDIT */

export enum BlockMotorType
{
    annotation { "Name" : "Kraken X60" }
    KRAKEN_X60,
    annotation { "Name" : "Kraken X44" }
    KRAKEN_X44,
    annotation { "Name" : "NEO Vortex" }
    NEO_VORTEX,
    annotation { "Name" : "NEO V2.0" }
    NEO_2_0,
    annotation { "Name" : "Thrifty Pulsar" }
    THRIFTY_PULSAR,
    annotation { "Name" : "Falcon 500 V1/2" }
    FALCON_500_V1_V2,
    annotation { "Name" : "Falcon 500 V3" }
    FALCON_500_V3,
    annotation { "Name" : "NEO V1.1" }
    NEO,
    annotation { "Name" : "NEO V1.0" }
    NEO_1_0,
    annotation { "Name" : "NEO 550" }
    NEO_550,
    annotation { "Name" : "Minion" }
    MINION,
    annotation { "Name" : "775 RedLine" }
    RS_775,
    annotation { "Name" : "CIM" }
    CIM
}

/** Each motor's properties and dimensions: its mounting face's center is the origin, its shaft up. */
export const BLOCK_MOTORS = {
    BlockMotorType.KRAKEN_X60 : {
        "name" : "Kraken X60 Brushless Motor",
        "vendor" : "West Coast Products",
        "partNumber" : "WCP-0940",
        "url" : "https://wcproducts.com/products/wcp-0940",
        "mass" : 0.5443 * kilogram,
        "boardMass" : 0.01996 * kilogram,
        "frontDiameter" : 60 * millimeter,
        "frontLength" : 75 * millimeter,
        "bumpDistance" : 33.3375 * millimeter,
        "slantStart" : 7.33 * millimeter,
        "slantRise" : 10.264 * millimeter,
        "bossDiameter" : 19.05 * millimeter,
        "bossHeight" : 4.7625 * millimeter,
        "shaftDiameter" : 8 * millimeter,
        "shaftEnd" : 37.3625 * millimeter,
        "mountingHoles" : [{ "spec" : TAPPED_HOLE_10_32, "radius" : 25.4 * millimeter, "angles" : [30 * degree, 60 * degree, 90 * degree, 120 * degree, 150 * degree, 180 * degree, 210 * degree, 240 * degree, 270 * degree, 300 * degree, 330 * degree], "depth" : 6.35 * millimeter }]
    },
    BlockMotorType.KRAKEN_X44 : {
        "name" : "Kraken X44 Brushless Motor",
        "vendor" : "West Coast Products",
        "partNumber" : "WCP-0941",
        "url" : "https://wcproducts.com/products/wcp-0941",
        "mass" : 0.3402 * kilogram,
        "boardMass" : 0.0186 * kilogram,
        "frontDiameter" : 44 * millimeter,
        "frontLength" : 75 * millimeter,
        "bumpDistance" : 25.4 * millimeter,
        "slantStart" : 7.33 * millimeter,
        "slantRise" : 10.264 * millimeter,
        "bossDiameter" : 19.05 * millimeter,
        "bossHeight" : 4.7625 * millimeter,
        "shaftDiameter" : 8 * millimeter,
        "shaftEnd" : 37.3625 * millimeter,
        "mountingHoles" : [{ "spec" : TAPPED_HOLE_10_32, "radius" : 17.4625 * millimeter, "angles" : [30 * degree, 60 * degree, 90 * degree, 120 * degree, 150 * degree, 180 * degree, 210 * degree, 240 * degree, 270 * degree, 300 * degree, 330 * degree], "depth" : 6.35 * millimeter }]
    },
    BlockMotorType.NEO_VORTEX : {
        "name" : "NEO Vortex Brushless Motor",
        "vendor" : "REV Robotics",
        "partNumber" : "REV-21-1652",
        "url" : "https://www.revrobotics.com/rev-21-1652/",
        "mass" : 0.4445 * kilogram,
        "frontDiameter" : 60 * millimeter,
        "frontLength" : 37.582 * millimeter,
        "backDiameter" : 50 * millimeter,
        "backEndDiameter" : 50 * millimeter,
        "backLength" : 42.118 * millimeter,
        "flatDistance" : 25.4 * millimeter,
        "flatAngles" : [90 * degree, 270 * degree],
        "shaftDiameter" : 8 * millimeter,
        "shaftEnd" : 35.4 * millimeter,
        "mountingHoles" : [{ "spec" : TAPPED_HOLE_10_32, "radius" : 25.4 * millimeter, "angles" : [0 * degree, 45 * degree, 135 * degree, 180 * degree, 225 * degree, 315 * degree], "depth" : 6.3 * millimeter }]
    },
    BlockMotorType.NEO_2_0 : {
        "name" : "NEO 2.0 Brushless Motor",
        "vendor" : "REV Robotics",
        "partNumber" : "REV-21-1653",
        "url" : "https://www.revrobotics.com/rev-21-1653/",
        "mass" : 0.364 * kilogram,
        "frontDiameter" : 60 * millimeter,
        "frontLength" : 11.85 * millimeter,
        "backDiameter" : 50 * millimeter,
        "backEndDiameter" : 50 * millimeter,
        "backLength" : 36.15 * millimeter,
        "flatDistance" : 25.4 * millimeter,
        "flatAngles" : [90 * degree, 270 * degree],
        "bossDiameter" : 19.05 * millimeter,
        "bossHeight" : 3.5 * millimeter,
        "shaftDiameter" : 8 * millimeter,
        "shaftEnd" : 35 * millimeter,
        "mountingHoles" : [{ "spec" : TAPPED_HOLE_10_32, "radius" : 25.4 * millimeter, "angles" : [0 * degree, 45 * degree, 135 * degree, 180 * degree, 225 * degree, 315 * degree], "depth" : 9.5 * millimeter }]
    },
    BlockMotorType.THRIFTY_PULSAR : {
        "name" : "Thrifty Pulsar 775 Brushless Motor",
        "vendor" : "The Thrifty Bot",
        "partNumber" : "TTB-0350",
        "url" : "https://www.thethriftybot.com/products/pulsar-775",
        "mass" : 0.2948 * kilogram,
        "frontDiameter" : 42 * millimeter,
        "frontLength" : 48.365 * millimeter,
        "backDiameter" : 11 * millimeter,
        "backEndDiameter" : 11 * millimeter,
        "backLength" : 5.585 * millimeter,
        "bossDiameter" : 19.05 * millimeter,
        "bossHeight" : 3 * millimeter,
        "shaftDiameter" : 8 * millimeter,
        "shaftEnd" : 37.357 * millimeter,
        "mountingHoles" : [{ "spec" : TAPPED_HOLE_10_32, "radius" : 17.4625 * millimeter, "angles" : [45 * degree, 135 * degree, 225 * degree, 315 * degree], "depth" : 6.35 * millimeter }, { "spec" : TAPPED_HOLE_M4, "radius" : 14.5 * millimeter, "angles" : [0 * degree, 90 * degree, 180 * degree, 270 * degree], "depth" : 4.5 * millimeter }]
    },
    BlockMotorType.FALCON_500_V1_V2 : {
        "name" : "Falcon 500 Brushless Motor (V1/2)",
        "vendor" : "VEXpro",
        "partNumber" : "217-6515 (Discontinued)",
        "url" : "https://wcproducts.com/products/brushless-motors",
        "mass" : 0.499 * kilogram,
        "frontDiameter" : 60 * millimeter,
        "frontLength" : 55.4 * millimeter,
        "backDiameter" : 50 * millimeter,
        "backEndDiameter" : 50 * millimeter,
        "backLength" : 25.6 * millimeter,
        "flatDistance" : 29.275 * millimeter,
        "flatAngles" : [30 * degree, 150 * degree, 270 * degree],
        "bossDiameter" : 19.05 * millimeter,
        "bossHeight" : 4 * millimeter,
        "shaftDiameter" : 7.444 * millimeter,
        "shaftEnd" : 34.8 * millimeter,
        "mountingHoles" : [{ "spec" : TAPPED_HOLE_10_32, "radius" : 25.4 * millimeter, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree], "depth" : 6.35 * millimeter }]
    },
    BlockMotorType.FALCON_500_V3 : {
        "name" : "Falcon 500 Brushless Motor (V3)",
        "vendor" : "VEXpro",
        "partNumber" : "217-6515 (Discontinued)",
        "url" : "https://wcproducts.com/products/brushless-motors",
        "mass" : 0.567 * kilogram,
        "frontDiameter" : 60 * millimeter,
        "frontLength" : 64.25 * millimeter,
        "backDiameter" : 50 * millimeter,
        "backEndDiameter" : 50 * millimeter,
        "backLength" : 25.6 * millimeter,
        "flatDistance" : 29.275 * millimeter,
        "flatAngles" : [30 * degree, 150 * degree, 270 * degree],
        "bossDiameter" : 19.05 * millimeter,
        "bossHeight" : 4 * millimeter,
        "shaftDiameter" : 7.444 * millimeter,
        "shaftEnd" : 34.8 * millimeter,
        "mountingHoles" : [{ "spec" : TAPPED_HOLE_10_32, "radius" : 25.4 * millimeter, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree], "depth" : 6.35 * millimeter }]
    },
    BlockMotorType.NEO : {
        "name" : "NEO Brushless Motor V1.1",
        "vendor" : "REV Robotics",
        "partNumber" : "REV-21-1650 (Discontinued)",
        "url" : "https://www.revrobotics.com/rev-21-1650/",
        "mass" : 0.425 * kilogram,
        "frontDiameter" : 60 * millimeter,
        "frontLength" : 58.25 * millimeter,
        "bossDiameter" : 19.05 * millimeter,
        "bossHeight" : 3.5 * millimeter,
        "shaftDiameter" : 8 * millimeter,
        "shaftEnd" : 35 * millimeter,
        "mountingHoles" : [{ "spec" : TAPPED_HOLE_10_32, "radius" : 25.4 * millimeter, "angles" : [0 * degree, 90 * degree, 180 * degree, 270 * degree], "depth" : 5.5 * millimeter }]
    },
    BlockMotorType.NEO_1_0 : {
        "name" : "NEO Brushless Motor V1.0",
        "vendor" : "REV Robotics",
        "partNumber" : "REV-21-1650 (Discontinued)",
        "url" : "https://www.revrobotics.com/rev-21-1650/",
        "mass" : 0.425 * kilogram,
        "frontDiameter" : 60 * millimeter,
        "frontLength" : 58.25 * millimeter,
        "bossDiameter" : 19.05 * millimeter,
        "bossHeight" : 3.5 * millimeter,
        "shaftDiameter" : 8 * millimeter,
        "shaftEnd" : 35 * millimeter,
        "mountingHoles" : [{ "spec" : TAPPED_HOLE_10_32, "radius" : 25.4 * millimeter, "angles" : [0 * degree, 90 * degree, 180 * degree, 270 * degree], "depth" : 5.5 * millimeter }]
    },
    BlockMotorType.NEO_550 : {
        "name" : "NEO 550 Brushless Motor",
        "vendor" : "REV Robotics",
        "partNumber" : "REV-21-1651",
        "url" : "https://www.revrobotics.com/rev-21-1651/",
        "mass" : 0.142 * kilogram,
        "frontDiameter" : 35 * millimeter,
        "frontLength" : 35.95 * millimeter,
        "backDiameter" : 35 * millimeter,
        "backEndDiameter" : 21 * millimeter,
        "backLength" : 8.5 * millimeter,
        "bossDiameter" : 13 * millimeter,
        "bossHeight" : 4.5 * millimeter,
        "shaftDiameter" : 3.2 * millimeter,
        "shaftEnd" : 11.5 * millimeter,
        "mountingHoles" : [{ "spec" : TAPPED_HOLE_M3, "radius" : 12.5 * millimeter, "angles" : [0 * degree, 90 * degree, 180 * degree, 270 * degree], "depth" : 4.75 * millimeter }]
    },
    BlockMotorType.MINION : {
        "name" : "Minion Brushless Motor",
        "vendor" : "CTR Electronics",
        "partNumber" : "24-777378",
        "url" : "https://store.ctr-electronics.com/products/minion-brushless-motor",
        "mass" : 0.2948 * kilogram,
        "frontDiameter" : 38 * millimeter,
        "frontLength" : 49.5 * millimeter,
        "bossDiameter" : 18.8 * millimeter,
        "bossHeight" : 2 * millimeter,
        "shaftDiameter" : 8 * millimeter,
        "shaftEnd" : 23 * millimeter,
        "mountingHoles" : [{ "spec" : TAPPED_HOLE_10_32, "radius" : 12.7 * millimeter, "angles" : [60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree], "depth" : 5.5 * millimeter }, { "spec" : TAPPED_HOLE_M3, "radius" : 12.5 * millimeter, "angles" : [90 * degree, 270 * degree], "depth" : 5.5 * millimeter }, { "spec" : TAPPED_HOLE_M4, "radius" : 14.5 * millimeter, "angles" : [143.5 * degree, 323.5 * degree], "depth" : 5.5 * millimeter }]
    },
    BlockMotorType.RS_775 : {
        "name" : "775 RedLine Motor",
        "vendor" : "AndyMark",
        "partNumber" : "am-3775a",
        "url" : "https://andymark.com/products/andymark-775-redline-motor",
        "mass" : 0.3656 * kilogram,
        "frontDiameter" : 44.44 * millimeter,
        "frontLength" : 65.5 * millimeter,
        "backDiameter" : 17.5 * millimeter,
        "backEndDiameter" : 17.5 * millimeter,
        "backLength" : 4.58 * millimeter,
        "bossDiameter" : 17.44 * millimeter,
        "bossHeight" : 4.5 * millimeter,
        "shaftDiameter" : 5 * millimeter,
        "shaftEnd" : 12.8 * millimeter,
        "mountingHoles" : [{ "spec" : TAPPED_HOLE_M4, "radius" : 14.5 * millimeter, "angles" : [0 * degree, 180 * degree], "depth" : 4 * millimeter }]
    },
    BlockMotorType.CIM : {
        "name" : "CIM Motor",
        "vendor" : "AndyMark",
        "partNumber" : "am-0255",
        "url" : "https://andymark.com/products/2-5-in-cim-motor",
        "mass" : 1.2701 * kilogram,
        "frontDiameter" : 64 * millimeter,
        "frontLength" : 109.6 * millimeter,
        "backDiameter" : 30.08 * millimeter,
        "backEndDiameter" : 30.08 * millimeter,
        "backLength" : 5 * millimeter,
        "bossDiameter" : 19.05 * millimeter,
        "bossHeight" : 4 * millimeter,
        "shaftDiameter" : 8 * millimeter,
        "shaftEnd" : 35.6 * millimeter,
        "mountingHoles" : [{ "spec" : TAPPED_HOLE_10_32, "radius" : 25.4 * millimeter, "angles" : [0 * degree, 180 * degree], "depth" : 13.62 * millimeter }]
    }
};

/** The spacer on every motor's shaft, from its boss to its end, and the head of the screw holding it. */
export const MOTOR_SPACER = { "diameter" : 0.499 * inch, "headDiameter" : 0.312 * inch, "headHeight" : 0.1 * inch };

export const PINION_OFFSET_BOUNDS = { (inch) : [0, 0, 1], (millimeter) : 0 } as LengthBoundSpec;
export const PINION_TEETH_BOUNDS = { (unitless) : [8, 12, 60] } as IntegerBoundSpec;
export const PINION_LENGTH_BOUNDS = { (inch) : [0, 0.75, 1], (millimeter) : 19 } as LengthBoundSpec;
