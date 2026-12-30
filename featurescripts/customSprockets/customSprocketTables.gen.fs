FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from customSprocketTables.ts by `fs gen` -- DO NOT EDIT */

export enum CustomSprocketChain
{
    annotation { "Name" : "#25" }
    ANSI_25,
    annotation { "Name" : "#35" }
    ANSI_35
}

export enum CustomSprocketBore
{
    annotation { "Name" : "1/2 in. hex" }
    HEX_1_2_IN,
    annotation { "Name" : "3/8 in. hex" }
    HEX_3_8_IN,
    annotation { "Name" : "SplineXS" }
    SPLINE_XS,
    annotation { "Name" : "SplineXL" }
    SPLINE_XL,
    annotation { "Name" : "MAXSpline" }
    MAX_SPLINE,
    annotation { "Name" : "Round" }
    ROUND,
    annotation { "Name" : "Custom hex" }
    HEX_CUSTOM,
    annotation { "Name" : "None" }
    NONE
}

export enum CustomSprocketMaterial
{
    annotation { "Name" : "PLA" }
    PLA,
    annotation { "Name" : "PETG" }
    PETG,
    annotation { "Name" : "ABS" }
    ABS,
    annotation { "Name" : "Onyx" }
    ONYX,
    annotation { "Name" : "Aluminum" }
    ALUMINUM,
    annotation { "Name" : "Steel" }
    STEEL
}

/** How thick each chain's sprockets are. */
export const SPROCKET_THICKNESSES = {
    CustomSprocketChain.ANSI_25 : 0.11 * inch,
    CustomSprocketChain.ANSI_35 : 0.169 * inch
};

/** Each chain as a sprocket's name says it. */
export const SPROCKET_CHAIN_NAMES = {
    CustomSprocketChain.ANSI_25 : "#25",
    CustomSprocketChain.ANSI_35 : "#35"
};

/** Each bore as a sprocket's name says it. */
export const SPROCKET_BORE_NAMES = {
    CustomSprocketBore.HEX_1_2_IN : ", 1/2 in. hex bore",
    CustomSprocketBore.HEX_3_8_IN : ", 3/8 in. hex bore",
    CustomSprocketBore.SPLINE_XS : ", SplineXS bore",
    CustomSprocketBore.SPLINE_XL : ", SplineXL bore",
    CustomSprocketBore.MAX_SPLINE : ", MAXSpline bore",
    CustomSprocketBore.ROUND : ", round bore",
    CustomSprocketBore.HEX_CUSTOM : ", hex bore",
    CustomSprocketBore.NONE : ""
};

/** Each material as a sprocket's name says it. */
export const SPROCKET_MATERIAL_NAMES = {
    CustomSprocketMaterial.PLA : "PLA",
    CustomSprocketMaterial.PETG : "PETG",
    CustomSprocketMaterial.ABS : "ABS",
    CustomSprocketMaterial.ONYX : "Onyx",
    CustomSprocketMaterial.ALUMINUM : "Aluminum",
    CustomSprocketMaterial.STEEL : "Steel"
};

/** Every custom sprocket's vendor. */
export const CUSTOM_SPROCKET_VENDOR = "Custom";
