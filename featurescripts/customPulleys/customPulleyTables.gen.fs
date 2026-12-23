FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "released/belt/robotBeltTables.gen.fs", version : "");

/* Generated from customPulleyTables.ts by `fs gen` -- DO NOT EDIT */

export enum PulleyBeltType
{
    annotation { "Name" : "2mm GT2" }
    _2_MM_GT2,
    annotation { "Name" : "3mm GT2" }
    _3_MM_GT2,
    annotation { "Name" : "3mm HTD" }
    _3_MM_HTD,
    annotation { "Name" : "5mm HTD" }
    _5_MM_HTD,
    annotation { "Name" : "RT25" }
    RT25
}

export enum PulleyBore
{
    annotation { "Name" : "None" }
    NONE,
    annotation { "Name" : "Round" }
    ROUND,
    annotation { "Name" : "Hex" }
    HEX,
    annotation { "Name" : "SplineXS" }
    SPLINE_XS,
    annotation { "Name" : "SplineXL" }
    SPLINE_XL,
    annotation { "Name" : "MAXSpline" }
    MAX_SPLINE
}

/** Robot belt's type for each, whose teeth a pulley fits. */
export const BELT_TYPES = {
    PulleyBeltType._2_MM_GT2 : BeltType._2_MM_GT2,
    PulleyBeltType._3_MM_GT2 : BeltType._3_MM_GT2,
    PulleyBeltType._3_MM_HTD : BeltType._3_MM_HTD,
    PulleyBeltType._5_MM_HTD : BeltType._5_MM_HTD,
    PulleyBeltType.RT25 : BeltType.RT25
};

/** Each bore as a pulley's name says it. */
export const BORE_NAMES = {
    PulleyBore.ROUND : "round bore",
    PulleyBore.HEX : "hex bore",
    PulleyBore.SPLINE_XS : "SplineXS bore",
    PulleyBore.SPLINE_XL : "SplineXL bore",
    PulleyBore.MAX_SPLINE : "MAXSpline bore"
};

/** Every custom pulley's vendor. */
export const CUSTOM_PULLEY_VENDOR = "Custom";
