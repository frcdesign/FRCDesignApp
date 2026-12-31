FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "blockMotors/blockMotorTables.gen.fs", version : "");

/* Generated from libraryMotorTables.ts by `fs gen` -- DO NOT EDIT */

export enum LibraryMotor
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
    CIM,
    annotation { "Name" : "None" }
    NONE
}

export enum MotorWiring
{
    annotation { "Name" : "Powerpole board" }
    POWERPOLE_BOARD,
    annotation { "Name" : "Ring terminals" }
    RING_TERMINALS
}

/** Each motor's block motor: its low-detail model, whose weight it has. */
export const BLOCK_MOTOR_TYPES = {
    LibraryMotor.KRAKEN_X60 : BlockMotorType.KRAKEN_X60,
    LibraryMotor.KRAKEN_X44 : BlockMotorType.KRAKEN_X44,
    LibraryMotor.NEO_VORTEX : BlockMotorType.NEO_VORTEX,
    LibraryMotor.NEO_2_0 : BlockMotorType.NEO_2_0,
    LibraryMotor.THRIFTY_PULSAR : BlockMotorType.THRIFTY_PULSAR,
    LibraryMotor.FALCON_500_V1_V2 : BlockMotorType.FALCON_500_V1_V2,
    LibraryMotor.FALCON_500_V3 : BlockMotorType.FALCON_500_V3,
    LibraryMotor.NEO : BlockMotorType.NEO,
    LibraryMotor.NEO_1_0 : BlockMotorType.NEO_1_0,
    LibraryMotor.NEO_550 : BlockMotorType.NEO_550,
    LibraryMotor.MINION : BlockMotorType.MINION,
    LibraryMotor.RS_775 : BlockMotorType.RS_775,
    LibraryMotor.CIM : BlockMotorType.CIM
};

/** The properties of each in full detail. */
export const LIBRARY_MOTORS = {
    LibraryMotor.KRAKEN_X60 : { "name" : "Kraken X60 Brushless Motor", "vendor" : "West Coast Products", "partNumber" : "WCP-0940", "url" : "https://wcproducts.com/products/wcp-0940" },
    LibraryMotor.KRAKEN_X44 : { "name" : "Kraken X44 Brushless Motor", "vendor" : "West Coast Products", "partNumber" : "WCP-0941", "url" : "https://wcproducts.com/products/wcp-0941" },
    LibraryMotor.NEO_VORTEX : { "name" : "NEO Vortex Brushless Motor", "vendor" : "REV Robotics", "partNumber" : "REV-21-1652", "url" : "https://www.revrobotics.com/rev-21-1652/" },
    LibraryMotor.NEO_2_0 : { "name" : "NEO 2.0 Brushless Motor", "vendor" : "REV Robotics", "partNumber" : "REV-21-1653", "url" : "https://www.revrobotics.com/rev-21-1653/" },
    LibraryMotor.NEO : { "name" : "NEO Brushless Motor V1.1", "vendor" : "REV Robotics", "partNumber" : "REV-21-1650 (Discontinued)", "url" : "https://www.revrobotics.com/rev-21-1650/" },
    LibraryMotor.NEO_550 : { "name" : "NEO 550 Brushless Motor", "vendor" : "REV Robotics", "partNumber" : "REV-21-1651", "url" : "https://www.revrobotics.com/rev-21-1651/" },
    LibraryMotor.FALCON_500_V3 : { "name" : "Falcon 500 Brushless Motor (V3)", "vendor" : "VEXpro", "partNumber" : "217-6515 (Discontinued)", "url" : "https://wcproducts.com/products/brushless-motors" },
    LibraryMotor.FALCON_500_V1_V2 : { "name" : "Falcon 500 Brushless Motor (V1/2)", "vendor" : "VEXpro", "partNumber" : "217-6515 (Discontinued)", "url" : "https://wcproducts.com/products/brushless-motors" },
    LibraryMotor.MINION : { "name" : "Minion Brushless Motor", "vendor" : "CTR Electronics", "partNumber" : "24-777378", "url" : "https://store.ctr-electronics.com/products/minion-brushless-motor" },
    LibraryMotor.THRIFTY_PULSAR : { "name" : "Thrifty Pulsar 775 Brushless Motor", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0350", "url" : "https://www.thethriftybot.com/products/pulsar-775" },
    LibraryMotor.RS_775 : { "name" : "775 RedLine Motor", "vendor" : "AndyMark", "partNumber" : "am-3775a", "url" : "https://andymark.com/products/andymark-775-redline-motor" },
    LibraryMotor.CIM : { "name" : "CIM Motor", "vendor" : "AndyMark", "partNumber" : "am-0255", "url" : "https://andymark.com/products/2-5-in-cim-motor" }
};

/** Each decal's size, and its middle: across then up as it's read, from the shaft and the mounting face. */
export const KRAKEN_X60_DECALS = {
    "logo" : { "width" : 32.35 * millimeter, "height" : 46.6 * millimeter, "center" : vector(-3.315, -33.85) * millimeter },
    "label" : { "width" : 11.35 * millimeter, "height" : 44.65 * millimeter, "center" : vector(0.155, -28.145) * millimeter },
    "talon" : { "width" : 50.55 * millimeter, "height" : 4.9 * millimeter, "center" : vector(-0.005, -0.45) * millimeter },
    "board" : { "width" : 30.4 * millimeter, "height" : 32.45 * millimeter, "center" : vector(0.12, 0.415) * millimeter },
    "cover" : { "width" : 20.35 * millimeter, "height" : 7.8 * millimeter, "center" : vector(0.525, -13.34) * millimeter }
};

/** Each decal's size, and its middle: across then up as it's read, from the shaft and the mounting face. */
export const KRAKEN_X44_DECALS = {
    "logo" : { "width" : 33.55 * millimeter, "height" : 46.6 * millimeter, "center" : vector(-3.815, -34.28) * millimeter },
    "label" : { "width" : 8.35 * millimeter, "height" : 36.15 * millimeter, "center" : vector(0.015, -23.965) * millimeter },
    "talon" : { "width" : 36.95 * millimeter, "height" : 3.65 * millimeter, "center" : vector(0.005, 3.445) * millimeter },
    "board" : { "width" : 38.55 * millimeter, "height" : 17.4 * millimeter, "center" : vector(-0.325, -18.99) * millimeter },
    "cover" : { "width" : 20.35 * millimeter, "height" : 7.8 * millimeter, "center" : vector(0.015, -6.76) * millimeter }
};

/** Each decal's size, and its middle: across then up as it's read, from the shaft and the mounting face. */
export const NEO_DECALS = {
    "side" : { "width" : 20.65 * millimeter, "height" : 11.15 * millimeter, "center" : vector(0.0092, 29.165) * millimeter },
    "back" : { "width" : 30.9 * millimeter, "height" : 27.2 * millimeter, "center" : vector(0, -0.02) * millimeter }
};

/** Each decal's size, and its middle: across then up as it's read, from the shaft and the mounting face. */
export const NEO_550_DECALS = {
    "side" : { "width" : 19.4 * millimeter, "height" : 17 * millimeter, "center" : vector(0.0021, -22.05) * millimeter }
};

/** Each decal's size, and its middle: across then up as it's read, from the shaft and the mounting face. */
export const NEO_2_0_DECALS = {
    "side" : { "width" : 21.35 * millimeter, "height" : 22.6 * millimeter, "center" : vector(0.075, 28.02) * millimeter },
    "plate" : { "width" : 20.7 * millimeter, "height" : 3.35 * millimeter, "center" : vector(0, 5.075) * millimeter }
};

/** Each decal's size, and its middle: across then up as it's read, from the shaft and the mounting face. */
export const NEO_VORTEX_DECALS = {
    "side" : { "width" : 25.1 * millimeter, "height" : 31.25 * millimeter, "center" : vector(6.42, 55.865) * millimeter }
};

/** Each decal's size, and its middle: across then up as it's read, from the shaft and the mounting face. */
export const MINION_DECALS = {
    "side" : { "width" : 19.8 * millimeter, "height" : 5.2 * millimeter, "center" : vector(0.1143, 5.42) * millimeter },
    "back" : { "width" : 34.4 * millimeter, "height" : 34.4 * millimeter, "center" : vector(0.01, -0.01) * millimeter }
};

/** Each decal's size, and its middle: across then up as it's read, from the shaft and the mounting face. */
export const FALCON_500_DECALS = {
    "talon" : { "width" : 40.45 * millimeter, "height" : 3.95 * millimeter, "center" : vector(-0.245, 0.325) * millimeter },
    "cover" : { "width" : 10.6 * millimeter, "height" : 3.05 * millimeter, "center" : vector(0.01, 9.955) * millimeter }
};
