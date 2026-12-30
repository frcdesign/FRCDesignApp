FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from libraryMotorTables.ts by `fs gen` -- DO NOT EDIT */

export enum LibraryMotor
{
    annotation { "Name" : "Kraken X60" }
    KRAKEN_X60
}

/** Each motor's properties. */
export const LIBRARY_MOTORS = {
    LibraryMotor.KRAKEN_X60 : { "name" : "Kraken X60 Brushless Motor", "vendor" : "West Coast Products", "partNumber" : "WCP-0940", "url" : "https://wcproducts.com/products/wcp-0940", "mass" : 0.5643 * kilogram }
};

/** Each decal's size, and its middle: across then up as it's read, from the shaft and the mounting face. */
export const KRAKEN_DECALS = {
    "logo" : { "width" : 32.35 * millimeter, "height" : 46.6 * millimeter, "center" : vector(-3.315, -34.16) * millimeter },
    "label" : { "width" : 11.35 * millimeter, "height" : 44.65 * millimeter, "center" : vector(0.155, -28.455) * millimeter },
    "talonFx" : { "width" : 50.55 * millimeter, "height" : 4.9 * millimeter, "center" : vector(-0.005, -0.45) * millimeter },
    "powerpoleBoard" : { "width" : 30.4 * millimeter, "height" : 32.45 * millimeter, "center" : vector(0.12, 0.415) * millimeter }
};
