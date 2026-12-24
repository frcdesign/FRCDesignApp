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

export enum PulleyBeltWidth
{
    annotation { "Name" : "6 mm" }
    _6_MM,
    annotation { "Name" : "9 mm" }
    _9_MM,
    annotation { "Name" : "15 mm" }
    _15_MM,
    annotation { "Name" : "18 mm" }
    _18_MM,
    annotation { "Name" : "1/2 in." }
    _1_2_IN,
    annotation { "Name" : "Custom" }
    CUSTOM
}

export enum PulleyFlangeSize
{
    annotation { "Name" : "Small" }
    SMALL,
    annotation { "Name" : "Medium" }
    MEDIUM,
    annotation { "Name" : "Large" }
    LARGE,
    annotation { "Name" : "Custom" }
    CUSTOM
}

export enum PulleyBore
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
    HEX_CUSTOM
}

/** Robot belt's type for each, whose teeth a pulley fits. */
export const BELT_TYPES = {
    PulleyBeltType._2_MM_GT2 : BeltType._2_MM_GT2,
    PulleyBeltType._3_MM_GT2 : BeltType._3_MM_GT2,
    PulleyBeltType._3_MM_HTD : BeltType._3_MM_HTD,
    PulleyBeltType._5_MM_HTD : BeltType._5_MM_HTD,
    PulleyBeltType.RT25 : BeltType.RT25
};

/** Each standard belt's width. */
export const BELT_WIDTHS = {
    PulleyBeltWidth._6_MM : 6 * millimeter,
    PulleyBeltWidth._9_MM : 9 * millimeter,
    PulleyBeltWidth._15_MM : 15 * millimeter,
    PulleyBeltWidth._18_MM : 18 * millimeter,
    PulleyBeltWidth._1_2_IN : 0.5 * inch
};

/** Each bore as a pulley's name says it. */
export const BORE_NAMES = {
    PulleyBore.HEX_1_2_IN : "1/2 in. hex bore",
    PulleyBore.HEX_3_8_IN : "3/8 in. hex bore",
    PulleyBore.SPLINE_XS : "SplineXS bore",
    PulleyBore.SPLINE_XL : "SplineXL bore",
    PulleyBore.MAX_SPLINE : "MAXSpline bore",
    PulleyBore.ROUND : "round bore",
    PulleyBore.HEX_CUSTOM : "hex bore"
};

/** Every custom pulley's vendor. */
export const CUSTOM_PULLEY_VENDOR = "Custom";
