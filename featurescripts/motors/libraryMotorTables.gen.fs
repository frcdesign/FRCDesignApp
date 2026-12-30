FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from libraryMotorTables.ts by `fs gen` -- DO NOT EDIT */

export enum LibraryMotor
{
    annotation { "Name" : "Kraken X60" }
    KRAKEN_X60,
    annotation { "Name" : "Kraken X44" }
    KRAKEN_X44
}

/** Each motor's properties. */
export const LIBRARY_MOTORS = {
    LibraryMotor.KRAKEN_X60 : { "name" : "Kraken X60 Brushless Motor", "vendor" : "West Coast Products", "partNumber" : "WCP-0940", "url" : "https://wcproducts.com/products/wcp-0940", "mass" : 0.5443 * kilogram, "boardMass" : 0.02 * kilogram },
    LibraryMotor.KRAKEN_X44 : { "name" : "Kraken X44 Brushless Motor", "vendor" : "West Coast Products", "partNumber" : "WCP-0941", "url" : "https://wcproducts.com/products/wcp-0941", "mass" : 0.3402 * kilogram, "boardMass" : 0.0186 * kilogram }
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
