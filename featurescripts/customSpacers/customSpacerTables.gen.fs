FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from customSpacerTables.ts by `fs gen` -- DO NOT EDIT */

export enum CustomSpacerBore
{
    annotation { "Name" : "1/2 in. hex" }
    HEX_1_2_IN,
    annotation { "Name" : "Round" }
    ROUND,
    annotation { "Name" : "3/8 in. hex" }
    HEX_3_8_IN,
    annotation { "Name" : "SplineXS" }
    SPLINE_XS,
    annotation { "Name" : "SplineXL" }
    SPLINE_XL,
    annotation { "Name" : "MAXSpline" }
    MAX_SPLINE,
    annotation { "Name" : "Falcon spline" }
    FALCON,
    annotation { "Name" : "Custom hex" }
    HEX_CUSTOM
}

export enum CustomSpacerMaterial
{
    annotation { "Name" : "PLA" }
    PLA,
    annotation { "Name" : "PETG" }
    PETG,
    annotation { "Name" : "ABS" }
    ABS,
    annotation { "Name" : "Onyx" }
    ONYX,
    annotation { "Name" : "Acetal" }
    ACETAL,
    annotation { "Name" : "Aluminum" }
    ALUMINUM
}

/** Each bore as a spacer's name says it. */
export const SPACER_BORE_NAMES = {
    CustomSpacerBore.HEX_1_2_IN : "1/2 in. hex bore",
    CustomSpacerBore.ROUND : "round bore",
    CustomSpacerBore.HEX_3_8_IN : "3/8 in. hex bore",
    CustomSpacerBore.SPLINE_XS : "SplineXS bore",
    CustomSpacerBore.SPLINE_XL : "SplineXL bore",
    CustomSpacerBore.MAX_SPLINE : "MAXSpline bore",
    CustomSpacerBore.FALCON : "Falcon spline bore",
    CustomSpacerBore.HEX_CUSTOM : "hex bore"
};

/** Each material as a spacer's name says it. */
export const SPACER_MATERIAL_NAMES = {
    CustomSpacerMaterial.PLA : "PLA",
    CustomSpacerMaterial.PETG : "PETG",
    CustomSpacerMaterial.ABS : "ABS",
    CustomSpacerMaterial.ONYX : "Onyx",
    CustomSpacerMaterial.ACETAL : "Acetal",
    CustomSpacerMaterial.ALUMINUM : "Aluminum"
};

/** Every custom spacer's vendor. */
export const CUSTOM_SPACER_VENDOR = "Custom";
