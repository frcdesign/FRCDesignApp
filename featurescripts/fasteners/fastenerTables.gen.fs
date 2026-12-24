FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/robotProperties.fs", version : "");

/* Generated from fastenerTables.ts by `fs gen` -- DO NOT EDIT */

export enum FastenerVendor
{
    annotation { "Name" : "Generic" }
    GENERIC,
    annotation { "Name" : "McMaster-Carr" }
    MCMASTER,
    annotation { "Name" : "goBILDA" }
    GOBILDA,
    annotation { "Name" : "REV" }
    REV,
    annotation { "Name" : "WCP" }
    WCP,
    annotation { "Name" : "AndyMark" }
    ANDYMARK
}

export enum FastenerSize
{
    annotation { "Name" : "#4-40" }
    NO_4_40,
    annotation { "Name" : "#6-32" }
    NO_6_32,
    annotation { "Name" : "#8-32" }
    NO_8_32,
    annotation { "Name" : "#10-32" }
    NO_10_32,
    annotation { "Name" : "1/4-20" }
    QUARTER_20,
    annotation { "Name" : "M3 x 0.5" }
    M3,
    annotation { "Name" : "M4 x 0.7" }
    M4
}

export enum ScrewHead
{
    annotation { "Name" : "Socket head" }
    SOCKET,
    annotation { "Name" : "Button head" }
    BUTTON,
    annotation { "Name" : "Flat head" }
    FLAT,
    annotation { "Name" : "Hex head" }
    HEX,
    annotation { "Name" : "Ultra low profile head" }
    ULTRA_LOW
}

export enum ScrewLength
{
    annotation { "Name" : "3/32 in" }
    IN_0_09375,
    annotation { "Name" : "1/8 in" }
    IN_0_125,
    annotation { "Name" : "5/32 in" }
    IN_0_15625,
    annotation { "Name" : "3/16 in" }
    IN_0_1875,
    annotation { "Name" : "1/4 in" }
    IN_0_25,
    annotation { "Name" : "5/16 in" }
    IN_0_3125,
    annotation { "Name" : "3/8 in" }
    IN_0_375,
    annotation { "Name" : "7/16 in" }
    IN_0_4375,
    annotation { "Name" : "1/2 in" }
    IN_0_5,
    annotation { "Name" : "9/16 in" }
    IN_0_5625,
    annotation { "Name" : "5/8 in" }
    IN_0_625,
    annotation { "Name" : "11/16 in" }
    IN_0_6875,
    annotation { "Name" : "3/4 in" }
    IN_0_75,
    annotation { "Name" : "7/8 in" }
    IN_0_875,
    annotation { "Name" : "1 in" }
    IN_1,
    annotation { "Name" : "1-1/8 in" }
    IN_1_125,
    annotation { "Name" : "1-1/4 in" }
    IN_1_25,
    annotation { "Name" : "1-3/8 in" }
    IN_1_375,
    annotation { "Name" : "1-1/2 in" }
    IN_1_5,
    annotation { "Name" : "1-5/8 in" }
    IN_1_625,
    annotation { "Name" : "1-3/4 in" }
    IN_1_75,
    annotation { "Name" : "1-7/8 in" }
    IN_1_875,
    annotation { "Name" : "2 in" }
    IN_2,
    annotation { "Name" : "2-1/8 in" }
    IN_2_125,
    annotation { "Name" : "2-1/4 in" }
    IN_2_25,
    annotation { "Name" : "2-3/8 in" }
    IN_2_375,
    annotation { "Name" : "2-1/2 in" }
    IN_2_5,
    annotation { "Name" : "2-5/8 in" }
    IN_2_625,
    annotation { "Name" : "2-3/4 in" }
    IN_2_75,
    annotation { "Name" : "3 in" }
    IN_3,
    annotation { "Name" : "3-1/4 in" }
    IN_3_25,
    annotation { "Name" : "3-1/2 in" }
    IN_3_5,
    annotation { "Name" : "3-3/4 in" }
    IN_3_75,
    annotation { "Name" : "4 in" }
    IN_4,
    annotation { "Name" : "4-1/4 in" }
    IN_4_25,
    annotation { "Name" : "4-1/2 in" }
    IN_4_5,
    annotation { "Name" : "4-3/4 in" }
    IN_4_75,
    annotation { "Name" : "5 in" }
    IN_5,
    annotation { "Name" : "5-1/4 in" }
    IN_5_25,
    annotation { "Name" : "5-1/2 in" }
    IN_5_5,
    annotation { "Name" : "5-3/4 in" }
    IN_5_75,
    annotation { "Name" : "6 in" }
    IN_6,
    annotation { "Name" : "6-1/4 in" }
    IN_6_25,
    annotation { "Name" : "6-1/2 in" }
    IN_6_5,
    annotation { "Name" : "7 in" }
    IN_7,
    annotation { "Name" : "7-1/2 in" }
    IN_7_5,
    annotation { "Name" : "8 in" }
    IN_8,
    annotation { "Name" : "8-1/2 in" }
    IN_8_5,
    annotation { "Name" : "9 in" }
    IN_9,
    annotation { "Name" : "10 in" }
    IN_10,
    annotation { "Name" : "3 mm" }
    MM_3,
    annotation { "Name" : "4 mm" }
    MM_4,
    annotation { "Name" : "5 mm" }
    MM_5,
    annotation { "Name" : "6 mm" }
    MM_6,
    annotation { "Name" : "7 mm" }
    MM_7,
    annotation { "Name" : "8 mm" }
    MM_8,
    annotation { "Name" : "9 mm" }
    MM_9,
    annotation { "Name" : "10 mm" }
    MM_10,
    annotation { "Name" : "11 mm" }
    MM_11,
    annotation { "Name" : "12 mm" }
    MM_12,
    annotation { "Name" : "14 mm" }
    MM_14,
    annotation { "Name" : "15 mm" }
    MM_15,
    annotation { "Name" : "16 mm" }
    MM_16,
    annotation { "Name" : "18 mm" }
    MM_18,
    annotation { "Name" : "20 mm" }
    MM_20,
    annotation { "Name" : "22 mm" }
    MM_22,
    annotation { "Name" : "25 mm" }
    MM_25,
    annotation { "Name" : "30 mm" }
    MM_30,
    annotation { "Name" : "35 mm" }
    MM_35,
    annotation { "Name" : "40 mm" }
    MM_40,
    annotation { "Name" : "45 mm" }
    MM_45,
    annotation { "Name" : "50 mm" }
    MM_50,
    annotation { "Name" : "55 mm" }
    MM_55,
    annotation { "Name" : "60 mm" }
    MM_60,
    annotation { "Name" : "65 mm" }
    MM_65,
    annotation { "Name" : "70 mm" }
    MM_70,
    annotation { "Name" : "75 mm" }
    MM_75,
    annotation { "Name" : "80 mm" }
    MM_80,
    annotation { "Name" : "85 mm" }
    MM_85,
    annotation { "Name" : "90 mm" }
    MM_90,
    annotation { "Name" : "100 mm" }
    MM_100,
    annotation { "Name" : "110 mm" }
    MM_110
}

export enum ScrewFinish
{
    annotation { "Name" : "Black" }
    BLACK,
    annotation { "Name" : "Zinc plated" }
    ZINC_PLATED,
    annotation { "Name" : "Aluminum" }
    ALUMINUM,
    annotation { "Name" : "Stainless steel" }
    STAINLESS
}

export enum WasherFinish
{
    annotation { "Name" : "Black" }
    BLACK,
    annotation { "Name" : "Zinc plated" }
    ZINC_PLATED,
    annotation { "Name" : "Stainless steel" }
    STAINLESS
}

export enum NutFinish
{
    annotation { "Name" : "Zinc plated" }
    ZINC_PLATED,
    annotation { "Name" : "Stainless steel" }
    STAINLESS,
    annotation { "Name" : "Black" }
    BLACK
}

export enum NutType
{
    annotation { "Name" : "Nylock" }
    NYLOCK,
    annotation { "Name" : "Thin nylock" }
    THIN_NYLOCK,
    annotation { "Name" : "Hex" }
    HEX,
    annotation { "Name" : "Thin hex" }
    THIN_HEX,
    annotation { "Name" : "Square" }
    SQUARE
}

export enum WasherType
{
    annotation { "Name" : "5/16 in OD x 0.03 in" }
    OD_5_16_X_0_03,
    annotation { "Name" : "5/16 in OD x 0.032 in" }
    OD_5_16_X_0_032,
    annotation { "Name" : "3/8 in OD x 0.012 in" }
    OD_3_8_X_0_012,
    annotation { "Name" : "3/8 in OD x 0.03 in" }
    OD_3_8_X_0_03,
    annotation { "Name" : "3/8 in OD x 0.031 in" }
    OD_3_8_X_0_031,
    annotation { "Name" : "3/8 in OD x 0.049 in" }
    OD_3_8_X_0_049,
    annotation { "Name" : "7/16 in OD x 0.03 in" }
    OD_7_16_X_0_03,
    annotation { "Name" : "7/16 in OD x 0.049 in" }
    OD_7_16_X_0_049,
    annotation { "Name" : "1/2 in OD x 0.04 in" }
    OD_1_2_X_0_04,
    annotation { "Name" : "1/2 in OD x 0.049 in" }
    OD_1_2_X_0_049,
    annotation { "Name" : "5/8 in OD x 0.031 in" }
    OD_5_8_X_0_031,
    annotation { "Name" : "5/8 in OD x 0.05 in" }
    OD_5_8_X_0_05,
    annotation { "Name" : "5/8 in OD x 0.063 in" }
    OD_5_8_X_0_063,
    annotation { "Name" : "5/8 in OD x 0.065 in" }
    OD_5_8_X_0_065,
    annotation { "Name" : "3/4 in OD x 0.062 in" }
    OD_3_4_X_0_062,
    annotation { "Name" : "1 in OD x 0.062 in" }
    OD_1_X_0_062,
    annotation { "Name" : "3 in OD x 0.06 in" }
    OD_3_X_0_06,
    annotation { "Name" : "7 mm OD x 0.5 mm" }
    MM_7_X_0_5,
    annotation { "Name" : "8 mm OD x 1 mm" }
    MM_8_X_1,
    annotation { "Name" : "9 mm OD x 0.8 mm" }
    MM_9_X_0_8,
    annotation { "Name" : "9 mm OD x 0.9 mm" }
    MM_9_X_0_9,
    annotation { "Name" : "10.9 mm OD x 1.5 mm" }
    MM_10_9_X_1_5
}

export enum RetainerType
{
    annotation { "Name" : "E-clip" }
    E_CLIP,
    annotation { "Name" : "Retaining ring" }
    RETAINING_RING
}

export enum RetainerVendor
{
    annotation { "Name" : "Generic" }
    GENERIC,
    annotation { "Name" : "McMaster-Carr" }
    MCMASTER,
    annotation { "Name" : "goBILDA" }
    GOBILDA,
    annotation { "Name" : "WCP" }
    WCP,
    annotation { "Name" : "AndyMark" }
    ANDYMARK
}

export enum RetainerSize
{
    annotation { "Name" : "2 mm" }
    MM_2,
    annotation { "Name" : "3/16 in" }
    IN_3_16,
    annotation { "Name" : "3/8 in" }
    IN_3_8,
    annotation { "Name" : "1/2 in" }
    IN_1_2,
    annotation { "Name" : "8 mm" }
    MM_8,
    annotation { "Name" : "12 mm" }
    MM_12
}

export enum RivetVendor
{
    annotation { "Name" : "Generic" }
    GENERIC,
    annotation { "Name" : "McMaster-Carr" }
    MCMASTER,
    annotation { "Name" : "REV" }
    REV,
    annotation { "Name" : "WCP" }
    WCP,
    annotation { "Name" : "AndyMark" }
    ANDYMARK
}

export enum RivetSize
{
    annotation { "Name" : "1/8 in (#4)" }
    IN_1_8,
    annotation { "Name" : "5/32 in (#8)" }
    IN_5_32,
    annotation { "Name" : "3/16 in (#10)" }
    IN_3_16
}

export enum RivetHead
{
    annotation { "Name" : "Dome" }
    DOME,
    annotation { "Name" : "Countersunk" }
    COUNTERSUNK
}

export enum RivetMaterial
{
    annotation { "Name" : "Aluminum" }
    ALUMINUM,
    annotation { "Name" : "Steel" }
    STEEL
}

export enum RivetGrip
{
    annotation { "Name" : "0.032 to 0.062 in" }
    GRIP_032_062,
    annotation { "Name" : "0.030 to 0.125 in" }
    GRIP_030_125,
    annotation { "Name" : "1/32 to 1/8 in" }
    GRIP_1_8,
    annotation { "Name" : "0.062 to 0.125 in" }
    GRIP_062_125,
    annotation { "Name" : "0.063 to 0.125 in" }
    GRIP_063_125,
    annotation { "Name" : "0.092 to 0.125 in" }
    GRIP_092_125,
    annotation { "Name" : "0.090 to 0.159 in" }
    GRIP_090_159,
    annotation { "Name" : "0.126 to 0.187 in" }
    GRIP_126_187,
    annotation { "Name" : "1/8 to 3/16 in" }
    GRIP_3_16,
    annotation { "Name" : "0.125 to 0.188 in" }
    GRIP_125_188,
    annotation { "Name" : "0.125 to 0.250 in" }
    GRIP_125_250,
    annotation { "Name" : "0.126 to 0.250 in" }
    GRIP_126_250,
    annotation { "Name" : "0.159 to 0.250 in" }
    GRIP_159_250,
    annotation { "Name" : "3/16 to 1/4 in" }
    GRIP_1_4,
    annotation { "Name" : "0.188 to 0.250 in" }
    GRIP_188_250,
    annotation { "Name" : "0.251 to 0.312 in" }
    GRIP_251_312,
    annotation { "Name" : "1/4 to 3/8 in" }
    GRIP_3_8,
    annotation { "Name" : "0.251 to 0.375 in" }
    GRIP_251_375,
    annotation { "Name" : "0.313 to 0.375 in" }
    GRIP_313_375,
    annotation { "Name" : "0.250 to 0.438 in" }
    GRIP_250_438,
    annotation { "Name" : "3/8 to 1/2 in" }
    GRIP_1_2,
    annotation { "Name" : "0.375 to 0.500 in" }
    GRIP_375_500,
    annotation { "Name" : "0.376 to 0.500 in" }
    GRIP_376_500,
    annotation { "Name" : "1/2 to 5/8 in" }
    GRIP_5_8,
    annotation { "Name" : "0.501 to 0.625 in" }
    GRIP_501_625,
    annotation { "Name" : "5/8 to 3/4 in" }
    GRIP_3_4,
    annotation { "Name" : "0.626 to 0.750 in" }
    GRIP_626_750,
    annotation { "Name" : "3/4 to 7/8 in" }
    GRIP_7_8,
    annotation { "Name" : "0.751 to 0.875 in" }
    GRIP_751_875,
    annotation { "Name" : "7/8 to 1 in" }
    GRIP_1_1,
    annotation { "Name" : "0.876 to 1.000 in" }
    GRIP_876_1000,
    annotation { "Name" : "1 to 1-1/8 in" }
    GRIP_9_8,
    annotation { "Name" : "1.001 to 1.125 in" }
    GRIP_1001_1125,
    annotation { "Name" : "1-1/8 to 1-1/4 in" }
    GRIP_5_4,
    annotation { "Name" : "1.126 to 1.250 in" }
    GRIP_1126_1250
}

export enum ShoulderScrewVendor
{
    annotation { "Name" : "McMaster-Carr" }
    MCMASTER,
    annotation { "Name" : "REV" }
    REV,
    annotation { "Name" : "WCP" }
    WCP,
    annotation { "Name" : "AndyMark" }
    ANDYMARK
}

export enum ShoulderDiameter
{
    annotation { "Name" : "6 mm" }
    MM_6,
    annotation { "Name" : "1/4 in" }
    IN_1_4,
    annotation { "Name" : "5/16 in" }
    IN_5_16,
    annotation { "Name" : "3/8 in" }
    IN_3_8
}

export enum HeadProfile
{
    annotation { "Name" : "Standard" }
    STANDARD,
    annotation { "Name" : "Low" }
    LOW,
    annotation { "Name" : "Ultra low" }
    ULTRA_LOW
}

export enum ShoulderThread
{
    annotation { "Name" : "#8-32" }
    NO_8_32,
    annotation { "Name" : "#10-24" }
    NO_10_24,
    annotation { "Name" : "#10-32" }
    NO_10_32,
    annotation { "Name" : "1/4-20" }
    QUARTER_20,
    annotation { "Name" : "5/16-18" }
    IN_5_16_18,
    annotation { "Name" : "5/16-24" }
    IN_5_16_24
}

export enum ShoulderLength
{
    annotation { "Name" : "1/8 in" }
    IN_0_125,
    annotation { "Name" : "4 mm" }
    MM_4,
    annotation { "Name" : "3/16 in" }
    IN_0_1875,
    annotation { "Name" : "1/4 in" }
    IN_0_25,
    annotation { "Name" : "5/16 in" }
    IN_0_3125,
    annotation { "Name" : "3/8 in" }
    IN_0_375,
    annotation { "Name" : "7/16 in" }
    IN_0_4375,
    annotation { "Name" : "1/2 in" }
    IN_0_5,
    annotation { "Name" : "9/16 in" }
    IN_0_5625,
    annotation { "Name" : "5/8 in" }
    IN_0_625,
    annotation { "Name" : "21/32 in" }
    IN_0_65625,
    annotation { "Name" : "11/16 in" }
    IN_0_6875,
    annotation { "Name" : "23/32 in" }
    IN_0_71875,
    annotation { "Name" : "3/4 in" }
    IN_0_75,
    annotation { "Name" : "13/16 in" }
    IN_0_8125,
    annotation { "Name" : "7/8 in" }
    IN_0_875,
    annotation { "Name" : "15/16 in" }
    IN_0_9375,
    annotation { "Name" : "1 in" }
    IN_1,
    annotation { "Name" : "1-1/8 in" }
    IN_1_125,
    annotation { "Name" : "1-1/4 in" }
    IN_1_25,
    annotation { "Name" : "1-3/8 in" }
    IN_1_375,
    annotation { "Name" : "1-1/2 in" }
    IN_1_5,
    annotation { "Name" : "1-5/8 in" }
    IN_1_625,
    annotation { "Name" : "1-3/4 in" }
    IN_1_75,
    annotation { "Name" : "1-7/8 in" }
    IN_1_875,
    annotation { "Name" : "2 in" }
    IN_2,
    annotation { "Name" : "2-1/8 in" }
    IN_2_125,
    annotation { "Name" : "2-1/4 in" }
    IN_2_25,
    annotation { "Name" : "2-1/2 in" }
    IN_2_5,
    annotation { "Name" : "2-3/4 in" }
    IN_2_75,
    annotation { "Name" : "3 in" }
    IN_3,
    annotation { "Name" : "3-1/4 in" }
    IN_3_25,
    annotation { "Name" : "3-1/2 in" }
    IN_3_5,
    annotation { "Name" : "3-3/4 in" }
    IN_3_75,
    annotation { "Name" : "4 in" }
    IN_4,
    annotation { "Name" : "4-1/4 in" }
    IN_4_25,
    annotation { "Name" : "4-1/2 in" }
    IN_4_5,
    annotation { "Name" : "4-3/4 in" }
    IN_4_75,
    annotation { "Name" : "5 in" }
    IN_5,
    annotation { "Name" : "5-1/2 in" }
    IN_5_5,
    annotation { "Name" : "6 in" }
    IN_6,
    annotation { "Name" : "6-1/2 in" }
    IN_6_5,
    annotation { "Name" : "7 in" }
    IN_7
}

export const FASTENER_SIZES = {
            FastenerSize.NO_4_40 : { "name" : "#4-40", "size" : "#4", "pitch" : "40 tpi", "threadPitch" : inch / 40, "majorDiameter" : 0.112 * inch, "minorDiameter" : 0.0814 * inch, "tapDrillDiameter" : 0.089 * inch, "closeClearanceDiameter" : 0.116 * inch, "freeClearanceDiameter" : 0.1285 * inch, "threadAllowance" : 0.5 * inch, "metric" : false },
            FastenerSize.NO_6_32 : { "name" : "#6-32", "size" : "#6", "pitch" : "32 tpi", "threadPitch" : inch / 32, "majorDiameter" : 0.138 * inch, "minorDiameter" : 0.1 * inch, "tapDrillDiameter" : 0.1065 * inch, "closeClearanceDiameter" : 0.144 * inch, "freeClearanceDiameter" : 0.1495 * inch, "threadAllowance" : 0.5 * inch, "metric" : false },
            FastenerSize.NO_8_32 : { "name" : "#8-32", "size" : "#8", "pitch" : "32 tpi", "threadPitch" : inch / 32, "majorDiameter" : 0.164 * inch, "minorDiameter" : 0.1259 * inch, "tapDrillDiameter" : 0.136 * inch, "closeClearanceDiameter" : 0.1695 * inch, "freeClearanceDiameter" : 0.177 * inch, "threadAllowance" : 0.5 * inch, "metric" : false },
            FastenerSize.NO_10_32 : { "name" : "#10-32", "size" : "#10", "pitch" : "32 tpi", "threadPitch" : inch / 32, "majorDiameter" : 0.19 * inch, "minorDiameter" : 0.1528 * inch, "tapDrillDiameter" : 0.159 * inch, "closeClearanceDiameter" : 0.196 * inch, "freeClearanceDiameter" : 0.201 * inch, "threadAllowance" : 0.5 * inch, "metric" : false },
            FastenerSize.QUARTER_20 : { "name" : "1/4-20", "size" : "1/4", "pitch" : "20 tpi", "threadPitch" : inch / 20, "majorDiameter" : 0.25 * inch, "minorDiameter" : 0.1894 * inch, "tapDrillDiameter" : 0.201 * inch, "closeClearanceDiameter" : 0.257 * inch, "freeClearanceDiameter" : 0.266 * inch, "threadAllowance" : 0.5 * inch, "metric" : false },
            FastenerSize.M3 : { "name" : "M3 x 0.5", "size" : "M3", "pitch" : "0.5 mm", "threadPitch" : 0.5 * millimeter, "majorDiameter" : 3 * millimeter, "minorDiameter" : 2.459 * millimeter, "tapDrillDiameter" : 2.5 * millimeter, "closeClearanceDiameter" : 3.2 * millimeter, "freeClearanceDiameter" : 3.4 * millimeter, "threadAllowance" : 12 * millimeter, "metric" : true },
            FastenerSize.M4 : { "name" : "M4 x 0.7", "size" : "M4", "pitch" : "0.7 mm", "threadPitch" : 0.7 * millimeter, "majorDiameter" : 4 * millimeter, "minorDiameter" : 3.242 * millimeter, "tapDrillDiameter" : 3.3 * millimeter, "closeClearanceDiameter" : 4.3 * millimeter, "freeClearanceDiameter" : 4.5 * millimeter, "threadAllowance" : 12 * millimeter, "metric" : true }
        };

export const SCREW_HEADS = {
            FastenerSize.NO_4_40 : {
                ScrewHead.SOCKET : { "headDiameter" : 0.183 * inch, "headHeight" : 0.112 * inch, "socketSize" : 0.09375 * inch },
                ScrewHead.BUTTON : { "headDiameter" : 0.213 * inch, "headHeight" : 0.059 * inch, "socketSize" : 0.078125 * inch },
                ScrewHead.FLAT : { "headDiameter" : 0.255 * inch, "headHeight" : 0.083 * inch, "socketSize" : 0.0625 * inch, "countersinkAngle" : 82 * degree }
            },
            FastenerSize.NO_6_32 : {
                ScrewHead.SOCKET : { "headDiameter" : 0.226 * inch, "headHeight" : 0.138 * inch, "socketSize" : 0.109375 * inch },
                ScrewHead.BUTTON : { "headDiameter" : 0.262 * inch, "headHeight" : 0.074 * inch, "socketSize" : 0.078125 * inch },
                ScrewHead.FLAT : { "headDiameter" : 0.307 * inch, "headHeight" : 0.097 * inch, "socketSize" : 0.078125 * inch, "countersinkAngle" : 82 * degree }
            },
            FastenerSize.NO_8_32 : {
                ScrewHead.SOCKET : { "headDiameter" : 0.27 * inch, "headHeight" : 0.164 * inch, "socketSize" : 0.140625 * inch },
                ScrewHead.BUTTON : { "headDiameter" : 0.312 * inch, "headHeight" : 0.087 * inch, "socketSize" : 0.09375 * inch },
                ScrewHead.FLAT : { "headDiameter" : 0.359 * inch, "headHeight" : 0.115 * inch, "socketSize" : 0.09375 * inch, "countersinkAngle" : 82 * degree }
            },
            FastenerSize.NO_10_32 : {
                ScrewHead.SOCKET : { "headDiameter" : 0.312 * inch, "headHeight" : 0.19 * inch, "socketSize" : 0.15625 * inch },
                ScrewHead.BUTTON : { "headDiameter" : 0.375 * inch, "headHeight" : 0.102 * inch, "socketSize" : 0.125 * inch },
                ScrewHead.FLAT : { "headDiameter" : 0.411 * inch, "headHeight" : 0.132 * inch, "socketSize" : 0.125 * inch, "countersinkAngle" : 82 * degree },
                ScrewHead.ULTRA_LOW : { "headDiameter" : 0.333 * inch, "headHeight" : 0.0625 * inch, "socketSize" : 0.09375 * inch, "socketDepth" : 0.07 * inch }
            },
            FastenerSize.QUARTER_20 : {
                ScrewHead.SOCKET : { "headDiameter" : 0.375 * inch, "headHeight" : 0.25 * inch, "socketSize" : 0.1875 * inch },
                ScrewHead.BUTTON : { "headDiameter" : 0.437 * inch, "headHeight" : 0.132 * inch, "socketSize" : 0.15625 * inch },
                ScrewHead.FLAT : { "headDiameter" : 0.531 * inch, "headHeight" : 0.153 * inch, "socketSize" : 0.15625 * inch, "countersinkAngle" : 82 * degree }
            },
            FastenerSize.M3 : {
                ScrewHead.SOCKET : { "headDiameter" : 5.5 * millimeter, "headHeight" : 3 * millimeter, "socketSize" : 2.5 * millimeter },
                ScrewHead.BUTTON : { "headDiameter" : 5.7 * millimeter, "headHeight" : 1.65 * millimeter, "socketSize" : 2 * millimeter },
                ScrewHead.FLAT : { "headDiameter" : 6 * millimeter, "headHeight" : 1.7 * millimeter, "socketSize" : 2 * millimeter, "countersinkAngle" : 90 * degree },
                ScrewHead.HEX : { "headDiameter" : 6.3509 * millimeter, "headHeight" : 2 * millimeter, "acrossFlats" : 5.5 * millimeter }
            },
            FastenerSize.M4 : {
                ScrewHead.SOCKET : { "headDiameter" : 7 * millimeter, "headHeight" : 4 * millimeter, "socketSize" : 3 * millimeter },
                ScrewHead.BUTTON : { "headDiameter" : 7.6 * millimeter, "headHeight" : 2.2 * millimeter, "socketSize" : 2.5 * millimeter },
                ScrewHead.FLAT : { "headDiameter" : 8 * millimeter, "headHeight" : 2.3 * millimeter, "socketSize" : 2.5 * millimeter, "countersinkAngle" : 90 * degree },
                ScrewHead.HEX : { "headDiameter" : 8.0829 * millimeter, "headHeight" : 2.8 * millimeter, "acrossFlats" : 7 * millimeter }
            }
        };

export const SCREW_LENGTHS = {
            ScrewLength.IN_0_09375 : { "length" : 0.09375 * inch, "name" : "3/32 in" },
            ScrewLength.IN_0_125 : { "length" : 0.125 * inch, "name" : "1/8 in" },
            ScrewLength.IN_0_15625 : { "length" : 0.15625 * inch, "name" : "5/32 in" },
            ScrewLength.IN_0_1875 : { "length" : 0.1875 * inch, "name" : "3/16 in" },
            ScrewLength.IN_0_25 : { "length" : 0.25 * inch, "name" : "1/4 in" },
            ScrewLength.IN_0_3125 : { "length" : 0.3125 * inch, "name" : "5/16 in" },
            ScrewLength.IN_0_375 : { "length" : 0.375 * inch, "name" : "3/8 in" },
            ScrewLength.IN_0_4375 : { "length" : 0.4375 * inch, "name" : "7/16 in" },
            ScrewLength.IN_0_5 : { "length" : 0.5 * inch, "name" : "1/2 in" },
            ScrewLength.IN_0_5625 : { "length" : 0.5625 * inch, "name" : "9/16 in" },
            ScrewLength.IN_0_625 : { "length" : 0.625 * inch, "name" : "5/8 in" },
            ScrewLength.IN_0_6875 : { "length" : 0.6875 * inch, "name" : "11/16 in" },
            ScrewLength.IN_0_75 : { "length" : 0.75 * inch, "name" : "3/4 in" },
            ScrewLength.IN_0_875 : { "length" : 0.875 * inch, "name" : "7/8 in" },
            ScrewLength.IN_1 : { "length" : 1 * inch, "name" : "1 in" },
            ScrewLength.IN_1_125 : { "length" : 1.125 * inch, "name" : "1-1/8 in" },
            ScrewLength.IN_1_25 : { "length" : 1.25 * inch, "name" : "1-1/4 in" },
            ScrewLength.IN_1_375 : { "length" : 1.375 * inch, "name" : "1-3/8 in" },
            ScrewLength.IN_1_5 : { "length" : 1.5 * inch, "name" : "1-1/2 in" },
            ScrewLength.IN_1_625 : { "length" : 1.625 * inch, "name" : "1-5/8 in" },
            ScrewLength.IN_1_75 : { "length" : 1.75 * inch, "name" : "1-3/4 in" },
            ScrewLength.IN_1_875 : { "length" : 1.875 * inch, "name" : "1-7/8 in" },
            ScrewLength.IN_2 : { "length" : 2 * inch, "name" : "2 in" },
            ScrewLength.IN_2_125 : { "length" : 2.125 * inch, "name" : "2-1/8 in" },
            ScrewLength.IN_2_25 : { "length" : 2.25 * inch, "name" : "2-1/4 in" },
            ScrewLength.IN_2_375 : { "length" : 2.375 * inch, "name" : "2-3/8 in" },
            ScrewLength.IN_2_5 : { "length" : 2.5 * inch, "name" : "2-1/2 in" },
            ScrewLength.IN_2_625 : { "length" : 2.625 * inch, "name" : "2-5/8 in" },
            ScrewLength.IN_2_75 : { "length" : 2.75 * inch, "name" : "2-3/4 in" },
            ScrewLength.IN_3 : { "length" : 3 * inch, "name" : "3 in" },
            ScrewLength.IN_3_25 : { "length" : 3.25 * inch, "name" : "3-1/4 in" },
            ScrewLength.IN_3_5 : { "length" : 3.5 * inch, "name" : "3-1/2 in" },
            ScrewLength.IN_3_75 : { "length" : 3.75 * inch, "name" : "3-3/4 in" },
            ScrewLength.IN_4 : { "length" : 4 * inch, "name" : "4 in" },
            ScrewLength.IN_4_25 : { "length" : 4.25 * inch, "name" : "4-1/4 in" },
            ScrewLength.IN_4_5 : { "length" : 4.5 * inch, "name" : "4-1/2 in" },
            ScrewLength.IN_4_75 : { "length" : 4.75 * inch, "name" : "4-3/4 in" },
            ScrewLength.IN_5 : { "length" : 5 * inch, "name" : "5 in" },
            ScrewLength.IN_5_25 : { "length" : 5.25 * inch, "name" : "5-1/4 in" },
            ScrewLength.IN_5_5 : { "length" : 5.5 * inch, "name" : "5-1/2 in" },
            ScrewLength.IN_5_75 : { "length" : 5.75 * inch, "name" : "5-3/4 in" },
            ScrewLength.IN_6 : { "length" : 6 * inch, "name" : "6 in" },
            ScrewLength.IN_6_25 : { "length" : 6.25 * inch, "name" : "6-1/4 in" },
            ScrewLength.IN_6_5 : { "length" : 6.5 * inch, "name" : "6-1/2 in" },
            ScrewLength.IN_7 : { "length" : 7 * inch, "name" : "7 in" },
            ScrewLength.IN_7_5 : { "length" : 7.5 * inch, "name" : "7-1/2 in" },
            ScrewLength.IN_8 : { "length" : 8 * inch, "name" : "8 in" },
            ScrewLength.IN_8_5 : { "length" : 8.5 * inch, "name" : "8-1/2 in" },
            ScrewLength.IN_9 : { "length" : 9 * inch, "name" : "9 in" },
            ScrewLength.IN_10 : { "length" : 10 * inch, "name" : "10 in" },
            ScrewLength.MM_3 : { "length" : 3 * millimeter, "name" : "3 mm" },
            ScrewLength.MM_4 : { "length" : 4 * millimeter, "name" : "4 mm" },
            ScrewLength.MM_5 : { "length" : 5 * millimeter, "name" : "5 mm" },
            ScrewLength.MM_6 : { "length" : 6 * millimeter, "name" : "6 mm" },
            ScrewLength.MM_7 : { "length" : 7 * millimeter, "name" : "7 mm" },
            ScrewLength.MM_8 : { "length" : 8 * millimeter, "name" : "8 mm" },
            ScrewLength.MM_9 : { "length" : 9 * millimeter, "name" : "9 mm" },
            ScrewLength.MM_10 : { "length" : 10 * millimeter, "name" : "10 mm" },
            ScrewLength.MM_11 : { "length" : 11 * millimeter, "name" : "11 mm" },
            ScrewLength.MM_12 : { "length" : 12 * millimeter, "name" : "12 mm" },
            ScrewLength.MM_14 : { "length" : 14 * millimeter, "name" : "14 mm" },
            ScrewLength.MM_15 : { "length" : 15 * millimeter, "name" : "15 mm" },
            ScrewLength.MM_16 : { "length" : 16 * millimeter, "name" : "16 mm" },
            ScrewLength.MM_18 : { "length" : 18 * millimeter, "name" : "18 mm" },
            ScrewLength.MM_20 : { "length" : 20 * millimeter, "name" : "20 mm" },
            ScrewLength.MM_22 : { "length" : 22 * millimeter, "name" : "22 mm" },
            ScrewLength.MM_25 : { "length" : 25 * millimeter, "name" : "25 mm" },
            ScrewLength.MM_30 : { "length" : 30 * millimeter, "name" : "30 mm" },
            ScrewLength.MM_35 : { "length" : 35 * millimeter, "name" : "35 mm" },
            ScrewLength.MM_40 : { "length" : 40 * millimeter, "name" : "40 mm" },
            ScrewLength.MM_45 : { "length" : 45 * millimeter, "name" : "45 mm" },
            ScrewLength.MM_50 : { "length" : 50 * millimeter, "name" : "50 mm" },
            ScrewLength.MM_55 : { "length" : 55 * millimeter, "name" : "55 mm" },
            ScrewLength.MM_60 : { "length" : 60 * millimeter, "name" : "60 mm" },
            ScrewLength.MM_65 : { "length" : 65 * millimeter, "name" : "65 mm" },
            ScrewLength.MM_70 : { "length" : 70 * millimeter, "name" : "70 mm" },
            ScrewLength.MM_75 : { "length" : 75 * millimeter, "name" : "75 mm" },
            ScrewLength.MM_80 : { "length" : 80 * millimeter, "name" : "80 mm" },
            ScrewLength.MM_85 : { "length" : 85 * millimeter, "name" : "85 mm" },
            ScrewLength.MM_90 : { "length" : 90 * millimeter, "name" : "90 mm" },
            ScrewLength.MM_100 : { "length" : 100 * millimeter, "name" : "100 mm" },
            ScrewLength.MM_110 : { "length" : 110 * millimeter, "name" : "110 mm" }
        };

/** What each vendor makes, by vendor, size, head, finish, and length: each screw's properties, partly threaded (`standard`) and, where it's sold so too, fully threaded (`fullThread`). */
export const SCREWS = {
        FastenerVendor.GENERIC : {
            FastenerSize.NO_4_40 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_09375 : { "standard" : { "name" : "#4-40 x 3/32 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#4-40 x 1/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#4-40 x 5/32 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#4-40 x 3/16 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#4-40 x 1/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#4-40 x 5/16 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#4-40 x 3/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#4-40 x 7/16 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#4-40 x 1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#4-40 x 9/16 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#4-40 x 5/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#4-40 x 3/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#4-40 x 7/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#4-40 x 1 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#4-40 x 1 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#4-40 x 1-1/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#4-40 x 1-1/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#4-40 x 1-3/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#4-40 x 1-1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#4-40 x 1-5/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#4-40 x 1-3/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#4-40 x 2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#4-40 x 2-1/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#4-40 x 2-1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#4-40 x 2-3/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#4-40 x 3 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#4-40 x 3-1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#4-40 x 4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_09375 : { "standard" : { "name" : "#4-40 x 3/32 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#4-40 x 1/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#4-40 x 5/32 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#4-40 x 3/16 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#4-40 x 1/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#4-40 x 5/16 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#4-40 x 3/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#4-40 x 7/16 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#4-40 x 1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#4-40 x 9/16 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#4-40 x 5/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#4-40 x 3/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#4-40 x 7/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#4-40 x 1 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#4-40 x 1-1/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#4-40 x 1-1/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#4-40 x 1-3/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#4-40 x 1-1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#4-40 x 1-5/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#4-40 x 1-3/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#4-40 x 2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#4-40 x 2-1/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#4-40 x 2-1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#4-40 x 2-3/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#4-40 x 3 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#4-40 x 3-1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#4-40 x 4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.STAINLESS : {
                        ScrewLength.IN_0_09375 : { "standard" : { "name" : "#4-40 x 3/32 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#4-40 x 1/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#4-40 x 5/32 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#4-40 x 3/16 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#4-40 x 1/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#4-40 x 5/16 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#4-40 x 3/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#4-40 x 7/16 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#4-40 x 1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#4-40 x 9/16 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#4-40 x 5/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#4-40 x 3/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#4-40 x 7/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#4-40 x 1 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#4-40 x 1-1/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#4-40 x 1-1/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#4-40 x 1-3/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#4-40 x 1-1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#4-40 x 1-5/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#4-40 x 1-3/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#4-40 x 2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#4-40 x 2-1/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#4-40 x 2-1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#4-40 x 2-3/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#4-40 x 3 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#4-40 x 3-1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#4-40 x 4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    }
                },
                ScrewHead.BUTTON : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#4-40 x 1/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#4-40 x 3/16 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#4-40 x 1/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#4-40 x 5/16 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#4-40 x 3/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#4-40 x 7/16 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#4-40 x 1/2 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#4-40 x 9/16 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#4-40 x 5/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#4-40 x 3/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#4-40 x 7/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#4-40 x 1 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#4-40 x 1-1/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#4-40 x 1-1/2 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#4-40 x 2 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#4-40 x 1/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#4-40 x 3/16 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#4-40 x 1/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#4-40 x 5/16 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#4-40 x 3/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#4-40 x 7/16 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#4-40 x 1/2 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#4-40 x 9/16 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#4-40 x 5/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#4-40 x 3/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#4-40 x 7/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#4-40 x 1 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#4-40 x 1-1/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#4-40 x 1-1/2 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#4-40 x 2 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.STAINLESS : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#4-40 x 1/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#4-40 x 3/16 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#4-40 x 1/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#4-40 x 5/16 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#4-40 x 3/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#4-40 x 7/16 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#4-40 x 1/2 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#4-40 x 9/16 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#4-40 x 5/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#4-40 x 3/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#4-40 x 7/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#4-40 x 1 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#4-40 x 1-1/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#4-40 x 1-1/2 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#4-40 x 2 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    }
                },
                ScrewHead.FLAT : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#4-40 x 1/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#4-40 x 5/32 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#4-40 x 3/16 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#4-40 x 1/4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#4-40 x 5/16 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#4-40 x 3/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#4-40 x 7/16 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#4-40 x 1/2 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#4-40 x 9/16 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#4-40 x 5/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#4-40 x 3/4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#4-40 x 7/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#4-40 x 1 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#4-40 x 1-1/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#4-40 x 1-1/4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#4-40 x 1-1/2 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#4-40 x 1/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#4-40 x 5/32 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#4-40 x 3/16 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#4-40 x 1/4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#4-40 x 5/16 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#4-40 x 3/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#4-40 x 7/16 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#4-40 x 1/2 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#4-40 x 9/16 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#4-40 x 5/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#4-40 x 3/4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#4-40 x 7/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#4-40 x 1 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#4-40 x 1-1/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#4-40 x 1-1/4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#4-40 x 1-1/2 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.STAINLESS : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#4-40 x 1/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#4-40 x 5/32 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#4-40 x 3/16 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#4-40 x 1/4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#4-40 x 5/16 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#4-40 x 3/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#4-40 x 7/16 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#4-40 x 1/2 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#4-40 x 9/16 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#4-40 x 5/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#4-40 x 3/4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#4-40 x 7/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#4-40 x 1 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#4-40 x 1-1/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#4-40 x 1-1/4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#4-40 x 1-1/2 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    }
                }
            },
            FastenerSize.NO_6_32 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_09375 : { "standard" : { "name" : "#6-32 x 3/32 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#6-32 x 1/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#6-32 x 5/32 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#6-32 x 3/16 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#6-32 x 1/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#6-32 x 5/16 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#6-32 x 3/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#6-32 x 7/16 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#6-32 x 1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#6-32 x 9/16 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#6-32 x 5/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#6-32 x 3/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#6-32 x 7/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#6-32 x 1 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#6-32 x 1-1/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#6-32 x 1-1/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#6-32 x 1-1/4 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#6-32 x 1-3/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#6-32 x 1-1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#6-32 x 1-5/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#6-32 x 1-3/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_875 : { "standard" : { "name" : "#6-32 x 1-7/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#6-32 x 2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_125 : { "standard" : { "name" : "#6-32 x 2-1/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#6-32 x 2-1/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#6-32 x 2-1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#6-32 x 2-3/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#6-32 x 3 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#6-32 x 3-1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#6-32 x 4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_09375 : { "standard" : { "name" : "#6-32 x 3/32 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#6-32 x 1/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#6-32 x 5/32 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#6-32 x 3/16 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#6-32 x 1/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#6-32 x 5/16 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#6-32 x 3/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#6-32 x 7/16 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#6-32 x 1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#6-32 x 9/16 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#6-32 x 5/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#6-32 x 3/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#6-32 x 7/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#6-32 x 1 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#6-32 x 1-1/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#6-32 x 1-1/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#6-32 x 1-3/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#6-32 x 1-1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#6-32 x 1-5/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#6-32 x 1-3/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_875 : { "standard" : { "name" : "#6-32 x 1-7/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#6-32 x 2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_125 : { "standard" : { "name" : "#6-32 x 2-1/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#6-32 x 2-1/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#6-32 x 2-1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#6-32 x 2-3/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#6-32 x 3 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#6-32 x 3-1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#6-32 x 4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.STAINLESS : {
                        ScrewLength.IN_0_09375 : { "standard" : { "name" : "#6-32 x 3/32 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#6-32 x 1/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#6-32 x 5/32 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#6-32 x 3/16 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#6-32 x 1/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#6-32 x 5/16 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#6-32 x 3/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#6-32 x 7/16 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#6-32 x 1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#6-32 x 9/16 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#6-32 x 5/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#6-32 x 3/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#6-32 x 7/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#6-32 x 1 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#6-32 x 1-1/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#6-32 x 1-1/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#6-32 x 1-3/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#6-32 x 1-1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#6-32 x 1-5/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#6-32 x 1-3/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_875 : { "standard" : { "name" : "#6-32 x 1-7/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#6-32 x 2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_125 : { "standard" : { "name" : "#6-32 x 2-1/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#6-32 x 2-1/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#6-32 x 2-1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#6-32 x 2-3/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#6-32 x 3 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#6-32 x 3-1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#6-32 x 4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    }
                },
                ScrewHead.BUTTON : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#6-32 x 1/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#6-32 x 3/16 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#6-32 x 1/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#6-32 x 5/16 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#6-32 x 3/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#6-32 x 7/16 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#6-32 x 1/2 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#6-32 x 9/16 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#6-32 x 5/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#6-32 x 3/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#6-32 x 7/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#6-32 x 1 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#6-32 x 1-1/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#6-32 x 1-1/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#6-32 x 1-1/2 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#6-32 x 1-3/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#6-32 x 2 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#6-32 x 3 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#6-32 x 1/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#6-32 x 3/16 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#6-32 x 1/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#6-32 x 5/16 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#6-32 x 3/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#6-32 x 7/16 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#6-32 x 1/2 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#6-32 x 9/16 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#6-32 x 5/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#6-32 x 3/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#6-32 x 7/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#6-32 x 1 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#6-32 x 1-1/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#6-32 x 1-1/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#6-32 x 1-1/2 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#6-32 x 1-3/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#6-32 x 2 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#6-32 x 3 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.STAINLESS : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#6-32 x 1/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#6-32 x 3/16 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#6-32 x 1/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#6-32 x 5/16 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#6-32 x 3/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#6-32 x 7/16 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#6-32 x 1/2 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#6-32 x 9/16 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#6-32 x 5/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#6-32 x 3/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#6-32 x 7/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#6-32 x 1 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#6-32 x 1-1/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#6-32 x 1-1/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#6-32 x 1-1/2 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#6-32 x 1-3/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#6-32 x 2 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#6-32 x 3 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    }
                },
                ScrewHead.FLAT : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#6-32 x 1/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#6-32 x 5/32 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#6-32 x 3/16 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#6-32 x 1/4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#6-32 x 5/16 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#6-32 x 3/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#6-32 x 7/16 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#6-32 x 1/2 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#6-32 x 9/16 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#6-32 x 5/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#6-32 x 3/4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#6-32 x 7/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#6-32 x 1 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#6-32 x 1-1/4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#6-32 x 1-1/2 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#6-32 x 1-3/4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#6-32 x 2 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#6-32 x 2-1/2 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#6-32 x 3 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#6-32 x 1/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#6-32 x 5/32 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#6-32 x 3/16 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#6-32 x 1/4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#6-32 x 5/16 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#6-32 x 3/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#6-32 x 7/16 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#6-32 x 1/2 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#6-32 x 9/16 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#6-32 x 5/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#6-32 x 3/4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#6-32 x 7/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#6-32 x 1 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#6-32 x 1-1/4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#6-32 x 1-1/2 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#6-32 x 1-3/4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#6-32 x 2 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#6-32 x 2-1/2 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#6-32 x 3 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.STAINLESS : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#6-32 x 1/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#6-32 x 5/32 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#6-32 x 3/16 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#6-32 x 1/4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#6-32 x 5/16 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#6-32 x 3/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#6-32 x 7/16 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#6-32 x 1/2 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#6-32 x 9/16 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#6-32 x 5/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#6-32 x 3/4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#6-32 x 7/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#6-32 x 1 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#6-32 x 1-1/4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#6-32 x 1-1/2 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#6-32 x 1-3/4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#6-32 x 2 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#6-32 x 2-1/2 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#6-32 x 3 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    }
                }
            },
            FastenerSize.NO_8_32 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_09375 : { "standard" : { "name" : "#8-32 x 3/32 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#8-32 x 1/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#8-32 x 5/32 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#8-32 x 3/16 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#8-32 x 1/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#8-32 x 5/16 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#8-32 x 3/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#8-32 x 7/16 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#8-32 x 1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#8-32 x 9/16 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#8-32 x 5/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_6875 : { "standard" : { "name" : "#8-32 x 11/16 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#8-32 x 3/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#8-32 x 7/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#8-32 x 1 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#8-32 x 1-1/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#8-32 x 1-1/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#8-32 x 1-3/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#8-32 x 1-1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#8-32 x 1-1/2 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#8-32 x 1-5/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#8-32 x 1-3/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#8-32 x 1-3/4 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_875 : { "standard" : { "name" : "#8-32 x 1-7/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#8-32 x 2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#8-32 x 2 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#8-32 x 2-1/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#8-32 x 2-1/4 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#8-32 x 2-1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#8-32 x 2-1/2 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#8-32 x 2-3/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#8-32 x 2-3/4 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#8-32 x 3 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#8-32 x 3 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_3_25 : { "standard" : { "name" : "#8-32 x 3-1/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#8-32 x 3-1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3_75 : { "standard" : { "name" : "#8-32 x 3-3/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#8-32 x 4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4_5 : { "standard" : { "name" : "#8-32 x 4-1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_5 : { "standard" : { "name" : "#8-32 x 5 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_09375 : { "standard" : { "name" : "#8-32 x 3/32 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#8-32 x 1/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#8-32 x 5/32 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#8-32 x 3/16 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#8-32 x 1/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#8-32 x 5/16 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#8-32 x 3/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#8-32 x 7/16 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#8-32 x 1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#8-32 x 9/16 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#8-32 x 5/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_6875 : { "standard" : { "name" : "#8-32 x 11/16 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#8-32 x 3/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#8-32 x 7/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#8-32 x 1 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#8-32 x 1-1/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#8-32 x 1-1/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#8-32 x 1-3/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#8-32 x 1-1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#8-32 x 1-5/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#8-32 x 1-3/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_875 : { "standard" : { "name" : "#8-32 x 1-7/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#8-32 x 2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#8-32 x 2-1/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#8-32 x 2-1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#8-32 x 2-3/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#8-32 x 3 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3_25 : { "standard" : { "name" : "#8-32 x 3-1/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#8-32 x 3-1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3_75 : { "standard" : { "name" : "#8-32 x 3-3/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#8-32 x 4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_4_5 : { "standard" : { "name" : "#8-32 x 4-1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_5 : { "standard" : { "name" : "#8-32 x 5 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.STAINLESS : {
                        ScrewLength.IN_0_09375 : { "standard" : { "name" : "#8-32 x 3/32 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#8-32 x 1/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#8-32 x 5/32 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#8-32 x 3/16 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#8-32 x 1/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#8-32 x 5/16 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#8-32 x 3/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#8-32 x 7/16 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#8-32 x 1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#8-32 x 9/16 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#8-32 x 5/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_6875 : { "standard" : { "name" : "#8-32 x 11/16 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#8-32 x 3/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#8-32 x 7/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#8-32 x 1 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#8-32 x 1-1/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#8-32 x 1-1/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#8-32 x 1-3/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#8-32 x 1-1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#8-32 x 1-5/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#8-32 x 1-3/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_875 : { "standard" : { "name" : "#8-32 x 1-7/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#8-32 x 2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#8-32 x 2-1/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#8-32 x 2-1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#8-32 x 2-3/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#8-32 x 3 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3_25 : { "standard" : { "name" : "#8-32 x 3-1/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#8-32 x 3-1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3_75 : { "standard" : { "name" : "#8-32 x 3-3/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#8-32 x 4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_4_5 : { "standard" : { "name" : "#8-32 x 4-1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_5 : { "standard" : { "name" : "#8-32 x 5 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    }
                },
                ScrewHead.BUTTON : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#8-32 x 1/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#8-32 x 5/32 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#8-32 x 3/16 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#8-32 x 1/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#8-32 x 5/16 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#8-32 x 3/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#8-32 x 7/16 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#8-32 x 1/2 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#8-32 x 9/16 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#8-32 x 5/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#8-32 x 3/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#8-32 x 7/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#8-32 x 1 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#8-32 x 1-1/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#8-32 x 1-1/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#8-32 x 1-3/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#8-32 x 1-1/2 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#8-32 x 1-3/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#8-32 x 2 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#8-32 x 2-1/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#8-32 x 2-1/2 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#8-32 x 3 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#8-32 x 1/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#8-32 x 5/32 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#8-32 x 3/16 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#8-32 x 1/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#8-32 x 5/16 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#8-32 x 3/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#8-32 x 7/16 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#8-32 x 1/2 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#8-32 x 9/16 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#8-32 x 5/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#8-32 x 3/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#8-32 x 7/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#8-32 x 1 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#8-32 x 1-1/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#8-32 x 1-1/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#8-32 x 1-3/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#8-32 x 1-1/2 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#8-32 x 1-3/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#8-32 x 2 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#8-32 x 2-1/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#8-32 x 2-1/2 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#8-32 x 3 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.STAINLESS : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#8-32 x 1/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#8-32 x 5/32 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#8-32 x 3/16 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#8-32 x 1/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#8-32 x 5/16 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#8-32 x 3/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#8-32 x 7/16 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#8-32 x 1/2 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#8-32 x 9/16 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#8-32 x 5/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#8-32 x 3/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#8-32 x 7/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#8-32 x 1 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#8-32 x 1-1/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#8-32 x 1-1/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#8-32 x 1-3/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#8-32 x 1-1/2 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#8-32 x 1-3/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#8-32 x 2 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#8-32 x 2-1/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#8-32 x 2-1/2 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#8-32 x 3 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    }
                },
                ScrewHead.FLAT : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#8-32 x 5/32 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#8-32 x 3/16 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#8-32 x 1/4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#8-32 x 5/16 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#8-32 x 3/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#8-32 x 7/16 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#8-32 x 1/2 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#8-32 x 9/16 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#8-32 x 5/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#8-32 x 3/4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#8-32 x 7/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#8-32 x 1 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#8-32 x 1-1/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#8-32 x 1-1/4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#8-32 x 1-3/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#8-32 x 1-1/2 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#8-32 x 1-5/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#8-32 x 1-3/4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#8-32 x 2 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#8-32 x 2-1/4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#8-32 x 2-1/2 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#8-32 x 3 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#8-32 x 5/32 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#8-32 x 3/16 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#8-32 x 1/4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#8-32 x 5/16 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#8-32 x 3/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#8-32 x 7/16 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#8-32 x 1/2 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#8-32 x 9/16 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#8-32 x 5/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#8-32 x 3/4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#8-32 x 7/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#8-32 x 1 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#8-32 x 1-1/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#8-32 x 1-1/4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#8-32 x 1-3/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#8-32 x 1-1/2 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#8-32 x 1-5/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#8-32 x 1-3/4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#8-32 x 2 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#8-32 x 2-1/4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#8-32 x 2-1/2 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#8-32 x 3 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.STAINLESS : {
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#8-32 x 5/32 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#8-32 x 3/16 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#8-32 x 1/4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#8-32 x 5/16 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#8-32 x 3/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#8-32 x 7/16 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#8-32 x 1/2 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#8-32 x 9/16 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#8-32 x 5/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#8-32 x 3/4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#8-32 x 7/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#8-32 x 1 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#8-32 x 1-1/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#8-32 x 1-1/4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#8-32 x 1-3/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#8-32 x 1-1/2 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#8-32 x 1-5/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#8-32 x 1-3/4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#8-32 x 2 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#8-32 x 2-1/4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#8-32 x 2-1/2 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#8-32 x 3 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    }
                }
            },
            FastenerSize.NO_10_32 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#10-32 x 5/32 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#10-32 x 3/16 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#10-32 x 1/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#10-32 x 5/16 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#10-32 x 7/16 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#10-32 x 9/16 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#10-32 x 5/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_6875 : { "standard" : { "name" : "#10-32 x 11/16 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#10-32 x 3/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#10-32 x 7/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#10-32 x 1 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#10-32 x 1-1/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#10-32 x 1-1/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#10-32 x 1-3/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#10-32 x 1-1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#10-32 x 1-1/2 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#10-32 x 1-5/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#10-32 x 1-3/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#10-32 x 1-3/4 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_875 : { "standard" : { "name" : "#10-32 x 1-7/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#10-32 x 2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#10-32 x 2 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#10-32 x 2-1/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#10-32 x 2-1/4 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#10-32 x 2-1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#10-32 x 2-1/2 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#10-32 x 2-3/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#10-32 x 2-3/4 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#10-32 x 3 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#10-32 x 3 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_3_25 : { "standard" : { "name" : "#10-32 x 3-1/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#10-32 x 3-1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#10-32 x 3-1/2 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_3_75 : { "standard" : { "name" : "#10-32 x 3-3/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#10-32 x 4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4_5 : { "standard" : { "name" : "#10-32 x 4-1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_5 : { "standard" : { "name" : "#10-32 x 5 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_5_5 : { "standard" : { "name" : "#10-32 x 5-1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_6 : { "standard" : { "name" : "#10-32 x 6 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_6_5 : { "standard" : { "name" : "#10-32 x 6-1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_7 : { "standard" : { "name" : "#10-32 x 7 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#10-32 x 5/32 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#10-32 x 3/16 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#10-32 x 1/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#10-32 x 5/16 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#10-32 x 7/16 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#10-32 x 9/16 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#10-32 x 5/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_6875 : { "standard" : { "name" : "#10-32 x 11/16 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#10-32 x 3/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#10-32 x 7/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#10-32 x 1 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#10-32 x 1-1/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#10-32 x 1-1/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#10-32 x 1-3/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#10-32 x 1-1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#10-32 x 1-5/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#10-32 x 1-3/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_875 : { "standard" : { "name" : "#10-32 x 1-7/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#10-32 x 2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#10-32 x 2-1/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#10-32 x 2-1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#10-32 x 2-3/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#10-32 x 3 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3_25 : { "standard" : { "name" : "#10-32 x 3-1/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#10-32 x 3-1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3_75 : { "standard" : { "name" : "#10-32 x 3-3/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#10-32 x 4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_4_5 : { "standard" : { "name" : "#10-32 x 4-1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_5 : { "standard" : { "name" : "#10-32 x 5 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_5_5 : { "standard" : { "name" : "#10-32 x 5-1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_6 : { "standard" : { "name" : "#10-32 x 6 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_6_5 : { "standard" : { "name" : "#10-32 x 6-1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_7 : { "standard" : { "name" : "#10-32 x 7 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.STAINLESS : {
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#10-32 x 5/32 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#10-32 x 3/16 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#10-32 x 1/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#10-32 x 5/16 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#10-32 x 7/16 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#10-32 x 9/16 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#10-32 x 5/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_6875 : { "standard" : { "name" : "#10-32 x 11/16 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#10-32 x 3/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#10-32 x 7/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#10-32 x 1 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#10-32 x 1-1/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#10-32 x 1-1/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#10-32 x 1-3/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#10-32 x 1-1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#10-32 x 1-5/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#10-32 x 1-3/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_875 : { "standard" : { "name" : "#10-32 x 1-7/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#10-32 x 2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#10-32 x 2-1/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#10-32 x 2-1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#10-32 x 2-3/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#10-32 x 3 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3_25 : { "standard" : { "name" : "#10-32 x 3-1/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#10-32 x 3-1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3_75 : { "standard" : { "name" : "#10-32 x 3-3/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#10-32 x 4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_4_5 : { "standard" : { "name" : "#10-32 x 4-1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_5 : { "standard" : { "name" : "#10-32 x 5 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_5_5 : { "standard" : { "name" : "#10-32 x 5-1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_6 : { "standard" : { "name" : "#10-32 x 6 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_6_5 : { "standard" : { "name" : "#10-32 x 6-1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_7 : { "standard" : { "name" : "#10-32 x 7 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    }
                },
                ScrewHead.BUTTON : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#10-32 x 1/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#10-32 x 3/16 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#10-32 x 1/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#10-32 x 5/16 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#10-32 x 7/16 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#10-32 x 9/16 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#10-32 x 5/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#10-32 x 3/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#10-32 x 7/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#10-32 x 1 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#10-32 x 1-1/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#10-32 x 1-1/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#10-32 x 1-3/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#10-32 x 1-1/2 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#10-32 x 1-5/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#10-32 x 1-3/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_875 : { "standard" : { "name" : "#10-32 x 1-7/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#10-32 x 2 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#10-32 x 2-1/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#10-32 x 2-1/2 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#10-32 x 2-3/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#10-32 x 3 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#10-32 x 3-1/2 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#10-32 x 4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4_75 : { "standard" : { "name" : "#10-32 x 4-3/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#10-32 x 1/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#10-32 x 3/16 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#10-32 x 1/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#10-32 x 5/16 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#10-32 x 7/16 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#10-32 x 9/16 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#10-32 x 5/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#10-32 x 3/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#10-32 x 7/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#10-32 x 1 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#10-32 x 1-1/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#10-32 x 1-1/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#10-32 x 1-3/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#10-32 x 1-1/2 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#10-32 x 1-5/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#10-32 x 1-3/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_875 : { "standard" : { "name" : "#10-32 x 1-7/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#10-32 x 2 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#10-32 x 2-1/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#10-32 x 2-1/2 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#10-32 x 2-3/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#10-32 x 3 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#10-32 x 3-1/2 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#10-32 x 4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_4_75 : { "standard" : { "name" : "#10-32 x 4-3/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.STAINLESS : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#10-32 x 1/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#10-32 x 3/16 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#10-32 x 1/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#10-32 x 5/16 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#10-32 x 7/16 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#10-32 x 9/16 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#10-32 x 5/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#10-32 x 3/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#10-32 x 7/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#10-32 x 1 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#10-32 x 1-1/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#10-32 x 1-1/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#10-32 x 1-3/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#10-32 x 1-1/2 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#10-32 x 1-5/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#10-32 x 1-3/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_875 : { "standard" : { "name" : "#10-32 x 1-7/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#10-32 x 2 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#10-32 x 2-1/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#10-32 x 2-1/2 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#10-32 x 2-3/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#10-32 x 3 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#10-32 x 3-1/2 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#10-32 x 4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_4_75 : { "standard" : { "name" : "#10-32 x 4-3/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    },
                    ScrewFinish.ALUMINUM : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#10-32 x 1/8 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#10-32 x 3/16 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#10-32 x 1/4 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#10-32 x 5/16 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#10-32 x 7/16 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#10-32 x 9/16 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#10-32 x 5/8 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#10-32 x 3/4 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#10-32 x 7/8 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#10-32 x 1 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#10-32 x 1-1/8 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#10-32 x 1-1/4 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#10-32 x 1-3/8 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#10-32 x 1-1/2 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#10-32 x 1-5/8 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#10-32 x 1-3/4 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_875 : { "standard" : { "name" : "#10-32 x 1-7/8 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#10-32 x 2 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#10-32 x 2-1/4 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#10-32 x 2-1/2 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#10-32 x 2-3/4 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#10-32 x 3 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#10-32 x 3-1/2 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#10-32 x 4 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_4_75 : { "standard" : { "name" : "#10-32 x 4-3/4 in Button Head Screw (Aluminum)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } }
                    }
                },
                ScrewHead.FLAT : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#10-32 x 3/16 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#10-32 x 1/4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#10-32 x 5/16 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#10-32 x 7/16 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#10-32 x 9/16 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#10-32 x 5/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#10-32 x 3/4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#10-32 x 7/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#10-32 x 1 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#10-32 x 1-1/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#10-32 x 1-1/4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#10-32 x 1-3/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#10-32 x 1-1/2 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#10-32 x 1-5/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#10-32 x 1-3/4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#10-32 x 2 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#10-32 x 2-1/4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#10-32 x 2-1/2 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#10-32 x 3 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#10-32 x 3-1/2 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#10-32 x 4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#10-32 x 3/16 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#10-32 x 1/4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#10-32 x 5/16 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#10-32 x 7/16 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#10-32 x 9/16 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#10-32 x 5/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#10-32 x 3/4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#10-32 x 7/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#10-32 x 1 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#10-32 x 1-1/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#10-32 x 1-1/4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#10-32 x 1-3/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#10-32 x 1-1/2 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#10-32 x 1-5/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#10-32 x 1-3/4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#10-32 x 2 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#10-32 x 2-1/4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#10-32 x 2-1/2 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#10-32 x 3 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#10-32 x 3-1/2 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#10-32 x 4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.STAINLESS : {
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#10-32 x 3/16 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#10-32 x 1/4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#10-32 x 5/16 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#10-32 x 7/16 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#10-32 x 9/16 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#10-32 x 5/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#10-32 x 3/4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#10-32 x 7/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#10-32 x 1 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#10-32 x 1-1/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#10-32 x 1-1/4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#10-32 x 1-3/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#10-32 x 1-1/2 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#10-32 x 1-5/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#10-32 x 1-3/4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#10-32 x 2 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#10-32 x 2-1/4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#10-32 x 2-1/2 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#10-32 x 3 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#10-32 x 3-1/2 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#10-32 x 4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    }
                },
                ScrewHead.ULTRA_LOW : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Ultra Low Profile Head Screw", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.STAINLESS : {
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Ultra Low Profile Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    }
                }
            },
            FastenerSize.QUARTER_20 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "1/4-20 x 1/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "1/4-20 x 5/16 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "1/4-20 x 3/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "1/4-20 x 7/16 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "1/4-20 x 1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "1/4-20 x 9/16 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "1/4-20 x 5/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_6875 : { "standard" : { "name" : "1/4-20 x 11/16 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "1/4-20 x 3/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "1/4-20 x 7/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "1/4-20 x 1 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "1/4-20 x 1-1/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "1/4-20 x 1-1/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "1/4-20 x 1-3/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "1/4-20 x 1-1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "1/4-20 x 1-1/2 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "1/4-20 x 1-5/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "1/4-20 x 1-3/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "1/4-20 x 1-3/4 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_875 : { "standard" : { "name" : "1/4-20 x 1-7/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "1/4-20 x 2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "1/4-20 x 2 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "1/4-20 x 2-1/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "1/4-20 x 2-1/4 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2_375 : { "standard" : { "name" : "1/4-20 x 2-3/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "1/4-20 x 2-1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "1/4-20 x 2-1/2 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2_625 : { "standard" : { "name" : "1/4-20 x 2-5/8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "1/4-20 x 2-3/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "1/4-20 x 2-3/4 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "1/4-20 x 3 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "1/4-20 x 3 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_3_25 : { "standard" : { "name" : "1/4-20 x 3-1/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "1/4-20 x 3-1/4 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "1/4-20 x 3-1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "1/4-20 x 3-1/2 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_3_75 : { "standard" : { "name" : "1/4-20 x 3-3/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "1/4-20 x 3-3/4 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "1/4-20 x 4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "1/4-20 x 4 in Socket Head Screw (Fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_4_25 : { "standard" : { "name" : "1/4-20 x 4-1/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4_5 : { "standard" : { "name" : "1/4-20 x 4-1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_5 : { "standard" : { "name" : "1/4-20 x 5 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_5_25 : { "standard" : { "name" : "1/4-20 x 5-1/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_5_5 : { "standard" : { "name" : "1/4-20 x 5-1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_5_75 : { "standard" : { "name" : "1/4-20 x 5-3/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_6 : { "standard" : { "name" : "1/4-20 x 6 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_6_25 : { "standard" : { "name" : "1/4-20 x 6-1/4 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_6_5 : { "standard" : { "name" : "1/4-20 x 6-1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_7 : { "standard" : { "name" : "1/4-20 x 7 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_7_5 : { "standard" : { "name" : "1/4-20 x 7-1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_8 : { "standard" : { "name" : "1/4-20 x 8 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_8_5 : { "standard" : { "name" : "1/4-20 x 8-1/2 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_9 : { "standard" : { "name" : "1/4-20 x 9 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_10 : { "standard" : { "name" : "1/4-20 x 10 in Socket Head Screw", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "1/4-20 x 1/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "1/4-20 x 5/16 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "1/4-20 x 3/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "1/4-20 x 7/16 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "1/4-20 x 1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "1/4-20 x 9/16 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "1/4-20 x 5/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_6875 : { "standard" : { "name" : "1/4-20 x 11/16 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "1/4-20 x 3/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "1/4-20 x 7/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "1/4-20 x 1 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "1/4-20 x 1-1/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "1/4-20 x 1-1/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "1/4-20 x 1-3/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "1/4-20 x 1-1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "1/4-20 x 1-5/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "1/4-20 x 1-3/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_875 : { "standard" : { "name" : "1/4-20 x 1-7/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "1/4-20 x 2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "1/4-20 x 2-1/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_375 : { "standard" : { "name" : "1/4-20 x 2-3/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "1/4-20 x 2-1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_625 : { "standard" : { "name" : "1/4-20 x 2-5/8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "1/4-20 x 2-3/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "1/4-20 x 3 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3_25 : { "standard" : { "name" : "1/4-20 x 3-1/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "1/4-20 x 3-1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3_75 : { "standard" : { "name" : "1/4-20 x 3-3/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "1/4-20 x 4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_4_25 : { "standard" : { "name" : "1/4-20 x 4-1/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_4_5 : { "standard" : { "name" : "1/4-20 x 4-1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_5 : { "standard" : { "name" : "1/4-20 x 5 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_5_25 : { "standard" : { "name" : "1/4-20 x 5-1/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_5_5 : { "standard" : { "name" : "1/4-20 x 5-1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_5_75 : { "standard" : { "name" : "1/4-20 x 5-3/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_6 : { "standard" : { "name" : "1/4-20 x 6 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_6_25 : { "standard" : { "name" : "1/4-20 x 6-1/4 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_6_5 : { "standard" : { "name" : "1/4-20 x 6-1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_7 : { "standard" : { "name" : "1/4-20 x 7 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_7_5 : { "standard" : { "name" : "1/4-20 x 7-1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_8 : { "standard" : { "name" : "1/4-20 x 8 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_8_5 : { "standard" : { "name" : "1/4-20 x 8-1/2 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_9 : { "standard" : { "name" : "1/4-20 x 9 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_10 : { "standard" : { "name" : "1/4-20 x 10 in Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.STAINLESS : {
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "1/4-20 x 1/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "1/4-20 x 5/16 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "1/4-20 x 3/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "1/4-20 x 7/16 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "1/4-20 x 1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "1/4-20 x 9/16 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "1/4-20 x 5/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_6875 : { "standard" : { "name" : "1/4-20 x 11/16 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "1/4-20 x 3/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "1/4-20 x 7/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "1/4-20 x 1 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "1/4-20 x 1-1/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "1/4-20 x 1-1/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "1/4-20 x 1-3/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "1/4-20 x 1-1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "1/4-20 x 1-5/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "1/4-20 x 1-3/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_875 : { "standard" : { "name" : "1/4-20 x 1-7/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "1/4-20 x 2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "1/4-20 x 2-1/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_375 : { "standard" : { "name" : "1/4-20 x 2-3/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "1/4-20 x 2-1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_625 : { "standard" : { "name" : "1/4-20 x 2-5/8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "1/4-20 x 2-3/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "1/4-20 x 3 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3_25 : { "standard" : { "name" : "1/4-20 x 3-1/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "1/4-20 x 3-1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3_75 : { "standard" : { "name" : "1/4-20 x 3-3/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "1/4-20 x 4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_4_25 : { "standard" : { "name" : "1/4-20 x 4-1/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_4_5 : { "standard" : { "name" : "1/4-20 x 4-1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_5 : { "standard" : { "name" : "1/4-20 x 5 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_5_25 : { "standard" : { "name" : "1/4-20 x 5-1/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_5_5 : { "standard" : { "name" : "1/4-20 x 5-1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_5_75 : { "standard" : { "name" : "1/4-20 x 5-3/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_6 : { "standard" : { "name" : "1/4-20 x 6 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_6_25 : { "standard" : { "name" : "1/4-20 x 6-1/4 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_6_5 : { "standard" : { "name" : "1/4-20 x 6-1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_7 : { "standard" : { "name" : "1/4-20 x 7 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_7_5 : { "standard" : { "name" : "1/4-20 x 7-1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_8 : { "standard" : { "name" : "1/4-20 x 8 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_8_5 : { "standard" : { "name" : "1/4-20 x 8-1/2 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_9 : { "standard" : { "name" : "1/4-20 x 9 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_10 : { "standard" : { "name" : "1/4-20 x 10 in Socket Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    }
                },
                ScrewHead.BUTTON : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "1/4-20 x 3/16 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "1/4-20 x 1/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "1/4-20 x 5/16 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "1/4-20 x 3/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "1/4-20 x 7/16 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "1/4-20 x 1/2 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "1/4-20 x 9/16 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "1/4-20 x 5/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "1/4-20 x 3/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "1/4-20 x 7/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "1/4-20 x 1 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "1/4-20 x 1-1/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "1/4-20 x 1-1/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "1/4-20 x 1-3/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "1/4-20 x 1-1/2 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "1/4-20 x 1-5/8 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "1/4-20 x 1-3/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "1/4-20 x 2 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "1/4-20 x 2-1/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "1/4-20 x 2-1/2 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "1/4-20 x 2-3/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "1/4-20 x 3 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3_25 : { "standard" : { "name" : "1/4-20 x 3-1/4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "1/4-20 x 3-1/2 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "1/4-20 x 4 in Button Head Screw", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "1/4-20 x 3/16 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "1/4-20 x 1/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "1/4-20 x 5/16 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "1/4-20 x 3/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "1/4-20 x 7/16 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "1/4-20 x 1/2 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "1/4-20 x 9/16 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "1/4-20 x 5/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "1/4-20 x 3/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "1/4-20 x 7/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "1/4-20 x 1 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "1/4-20 x 1-1/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "1/4-20 x 1-1/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "1/4-20 x 1-3/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "1/4-20 x 1-1/2 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "1/4-20 x 1-5/8 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "1/4-20 x 1-3/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "1/4-20 x 2 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "1/4-20 x 2-1/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "1/4-20 x 2-1/2 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "1/4-20 x 2-3/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "1/4-20 x 3 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3_25 : { "standard" : { "name" : "1/4-20 x 3-1/4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "1/4-20 x 3-1/2 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "1/4-20 x 4 in Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.STAINLESS : {
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "1/4-20 x 3/16 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "1/4-20 x 1/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "1/4-20 x 5/16 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "1/4-20 x 3/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "1/4-20 x 7/16 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "1/4-20 x 1/2 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "1/4-20 x 9/16 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "1/4-20 x 5/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "1/4-20 x 3/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "1/4-20 x 7/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "1/4-20 x 1 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "1/4-20 x 1-1/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "1/4-20 x 1-1/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "1/4-20 x 1-3/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "1/4-20 x 1-1/2 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "1/4-20 x 1-5/8 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "1/4-20 x 1-3/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "1/4-20 x 2 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "1/4-20 x 2-1/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "1/4-20 x 2-1/2 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "1/4-20 x 2-3/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "1/4-20 x 3 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3_25 : { "standard" : { "name" : "1/4-20 x 3-1/4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "1/4-20 x 3-1/2 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "1/4-20 x 4 in Button Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    }
                },
                ScrewHead.FLAT : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "1/4-20 x 1/4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "1/4-20 x 3/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "1/4-20 x 7/16 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "1/4-20 x 1/2 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "1/4-20 x 9/16 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "1/4-20 x 5/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "1/4-20 x 3/4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "1/4-20 x 7/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "1/4-20 x 1 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "1/4-20 x 1-1/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "1/4-20 x 1-1/4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "1/4-20 x 1-3/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "1/4-20 x 1-1/2 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "1/4-20 x 1-5/8 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "1/4-20 x 1-3/4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "1/4-20 x 2 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "1/4-20 x 2-1/4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "1/4-20 x 2-1/2 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "1/4-20 x 2-3/4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "1/4-20 x 3 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3_25 : { "standard" : { "name" : "1/4-20 x 3-1/4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "1/4-20 x 3-1/2 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "1/4-20 x 4 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_5 : { "standard" : { "name" : "1/4-20 x 5 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_6 : { "standard" : { "name" : "1/4-20 x 6 in Flat Head Screw", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "1/4-20 x 1/4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "1/4-20 x 3/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "1/4-20 x 7/16 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "1/4-20 x 1/2 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "1/4-20 x 9/16 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "1/4-20 x 5/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "1/4-20 x 3/4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "1/4-20 x 7/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "1/4-20 x 1 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "1/4-20 x 1-1/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "1/4-20 x 1-1/4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "1/4-20 x 1-3/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "1/4-20 x 1-1/2 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "1/4-20 x 1-5/8 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "1/4-20 x 1-3/4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "1/4-20 x 2 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "1/4-20 x 2-1/4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "1/4-20 x 2-1/2 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "1/4-20 x 2-3/4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "1/4-20 x 3 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3_25 : { "standard" : { "name" : "1/4-20 x 3-1/4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "1/4-20 x 3-1/2 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "1/4-20 x 4 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_5 : { "standard" : { "name" : "1/4-20 x 5 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_6 : { "standard" : { "name" : "1/4-20 x 6 in Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.STAINLESS : {
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "1/4-20 x 1/4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "1/4-20 x 3/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "1/4-20 x 7/16 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "1/4-20 x 1/2 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "1/4-20 x 9/16 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "1/4-20 x 5/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "1/4-20 x 3/4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "1/4-20 x 7/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "1/4-20 x 1 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "1/4-20 x 1-1/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "1/4-20 x 1-1/4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "1/4-20 x 1-3/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "1/4-20 x 1-1/2 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "1/4-20 x 1-5/8 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "1/4-20 x 1-3/4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "1/4-20 x 2 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "1/4-20 x 2-1/4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "1/4-20 x 2-1/2 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "1/4-20 x 2-3/4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "1/4-20 x 3 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3_25 : { "standard" : { "name" : "1/4-20 x 3-1/4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "1/4-20 x 3-1/2 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "1/4-20 x 4 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_5 : { "standard" : { "name" : "1/4-20 x 5 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.IN_6 : { "standard" : { "name" : "1/4-20 x 6 in Flat Head Screw (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    }
                }
            },
            FastenerSize.M3 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.STAINLESS : {
                        ScrewLength.MM_3 : { "standard" : { "name" : "M3 x 3 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_4 : { "standard" : { "name" : "M3 x 4 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_5 : { "standard" : { "name" : "M3 x 5 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M3 x 6 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M3 x 8 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M3 x 10 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M3 x 12 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M3 x 14 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M3 x 15 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M3 x 16 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M3 x 18 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M3 x 20 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M3 x 22 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M3 x 25 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M3 x 30 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M3 x 35 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M3 x 40 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M3 x 45 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M3 x 50 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M3 x 55 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_60 : { "standard" : { "name" : "M3 x 60 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_65 : { "standard" : { "name" : "M3 x 65 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_70 : { "standard" : { "name" : "M3 x 70 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.MM_3 : { "standard" : { "name" : "M3 x 3 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_4 : { "standard" : { "name" : "M3 x 4 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_5 : { "standard" : { "name" : "M3 x 5 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M3 x 6 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M3 x 8 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M3 x 10 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M3 x 12 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M3 x 14 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M3 x 15 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M3 x 16 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M3 x 18 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M3 x 20 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M3 x 22 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M3 x 25 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M3 x 30 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M3 x 35 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M3 x 40 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M3 x 45 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M3 x 50 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M3 x 55 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_60 : { "standard" : { "name" : "M3 x 60 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_65 : { "standard" : { "name" : "M3 x 65 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_70 : { "standard" : { "name" : "M3 x 70 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.BLACK : {
                        ScrewLength.MM_3 : { "standard" : { "name" : "M3 x 3 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_4 : { "standard" : { "name" : "M3 x 4 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_5 : { "standard" : { "name" : "M3 x 5 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M3 x 6 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M3 x 8 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M3 x 10 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M3 x 12 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M3 x 14 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M3 x 15 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M3 x 16 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M3 x 18 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M3 x 20 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M3 x 22 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M3 x 25 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M3 x 30 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "M3 x 30 mm Socket Head Screw (Black, fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M3 x 35 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M3 x 40 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M3 x 45 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M3 x 50 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M3 x 55 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_60 : { "standard" : { "name" : "M3 x 60 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_65 : { "standard" : { "name" : "M3 x 65 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_70 : { "standard" : { "name" : "M3 x 70 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } }
                    }
                },
                ScrewHead.BUTTON : {
                    ScrewFinish.STAINLESS : {
                        ScrewLength.MM_3 : { "standard" : { "name" : "M3 x 3 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_4 : { "standard" : { "name" : "M3 x 4 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_5 : { "standard" : { "name" : "M3 x 5 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M3 x 6 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M3 x 8 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M3 x 10 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M3 x 12 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M3 x 14 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M3 x 15 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M3 x 16 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M3 x 18 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M3 x 20 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M3 x 22 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M3 x 25 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M3 x 30 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M3 x 35 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M3 x 40 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M3 x 45 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M3 x 50 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M3 x 55 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.MM_3 : { "standard" : { "name" : "M3 x 3 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_4 : { "standard" : { "name" : "M3 x 4 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_5 : { "standard" : { "name" : "M3 x 5 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M3 x 6 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M3 x 8 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M3 x 10 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M3 x 12 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M3 x 14 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M3 x 15 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M3 x 16 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M3 x 18 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M3 x 20 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M3 x 22 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M3 x 25 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M3 x 30 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M3 x 35 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M3 x 40 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M3 x 45 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M3 x 50 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M3 x 55 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.BLACK : {
                        ScrewLength.MM_3 : { "standard" : { "name" : "M3 x 3 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_4 : { "standard" : { "name" : "M3 x 4 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_5 : { "standard" : { "name" : "M3 x 5 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M3 x 6 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M3 x 8 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M3 x 10 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M3 x 12 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M3 x 14 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M3 x 15 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M3 x 16 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M3 x 18 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M3 x 20 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M3 x 22 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M3 x 25 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M3 x 30 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M3 x 35 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M3 x 40 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M3 x 45 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M3 x 50 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M3 x 55 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } }
                    }
                },
                ScrewHead.FLAT : {
                    ScrewFinish.STAINLESS : {
                        ScrewLength.MM_4 : { "standard" : { "name" : "M3 x 4 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_5 : { "standard" : { "name" : "M3 x 5 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M3 x 6 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M3 x 8 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M3 x 10 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M3 x 12 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M3 x 14 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M3 x 15 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M3 x 16 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M3 x 18 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M3 x 20 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M3 x 22 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M3 x 25 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M3 x 30 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M3 x 35 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M3 x 40 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M3 x 45 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M3 x 50 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.MM_4 : { "standard" : { "name" : "M3 x 4 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_5 : { "standard" : { "name" : "M3 x 5 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M3 x 6 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M3 x 8 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M3 x 10 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M3 x 12 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M3 x 14 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M3 x 15 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M3 x 16 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M3 x 18 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M3 x 20 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M3 x 22 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M3 x 25 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M3 x 30 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M3 x 35 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M3 x 40 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M3 x 45 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M3 x 50 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.BLACK : {
                        ScrewLength.MM_4 : { "standard" : { "name" : "M3 x 4 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_5 : { "standard" : { "name" : "M3 x 5 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M3 x 6 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M3 x 8 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M3 x 10 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M3 x 12 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M3 x 14 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M3 x 15 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M3 x 16 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M3 x 18 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M3 x 20 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M3 x 22 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M3 x 25 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M3 x 30 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M3 x 35 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M3 x 40 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M3 x 45 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M3 x 50 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } }
                    }
                },
                ScrewHead.HEX : {
                    ScrewFinish.STAINLESS : {
                        ScrewLength.MM_6 : { "standard" : { "name" : "M3 x 6 mm Hex Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M3 x 8 mm Hex Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M3 x 10 mm Hex Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M3 x 16 mm Hex Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M3 x 20 mm Hex Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M3 x 25 mm Hex Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M3 x 35 mm Hex Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.MM_6 : { "standard" : { "name" : "M3 x 6 mm Hex Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M3 x 8 mm Hex Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M3 x 10 mm Hex Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M3 x 16 mm Hex Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M3 x 20 mm Hex Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M3 x 25 mm Hex Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M3 x 35 mm Hex Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.BLACK : {
                        ScrewLength.MM_6 : { "standard" : { "name" : "M3 x 6 mm Hex Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M3 x 8 mm Hex Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M3 x 10 mm Hex Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M3 x 16 mm Hex Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M3 x 20 mm Hex Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M3 x 25 mm Hex Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M3 x 35 mm Hex Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } }
                    }
                }
            },
            FastenerSize.M4 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.STAINLESS : {
                        ScrewLength.MM_4 : { "standard" : { "name" : "M4 x 4 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_5 : { "standard" : { "name" : "M4 x 5 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M4 x 6 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_7 : { "standard" : { "name" : "M4 x 7 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M4 x 8 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_9 : { "standard" : { "name" : "M4 x 9 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_11 : { "standard" : { "name" : "M4 x 11 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M4 x 12 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M4 x 14 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M4 x 15 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M4 x 16 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M4 x 18 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M4 x 20 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M4 x 22 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M4 x 25 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M4 x 30 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M4 x 35 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M4 x 40 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M4 x 45 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M4 x 50 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M4 x 55 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_60 : { "standard" : { "name" : "M4 x 60 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_65 : { "standard" : { "name" : "M4 x 65 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_70 : { "standard" : { "name" : "M4 x 70 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_75 : { "standard" : { "name" : "M4 x 75 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_80 : { "standard" : { "name" : "M4 x 80 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_85 : { "standard" : { "name" : "M4 x 85 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_90 : { "standard" : { "name" : "M4 x 90 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_100 : { "standard" : { "name" : "M4 x 100 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_110 : { "standard" : { "name" : "M4 x 110 mm Socket Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.MM_4 : { "standard" : { "name" : "M4 x 4 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_5 : { "standard" : { "name" : "M4 x 5 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M4 x 6 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_7 : { "standard" : { "name" : "M4 x 7 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M4 x 8 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_9 : { "standard" : { "name" : "M4 x 9 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_11 : { "standard" : { "name" : "M4 x 11 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M4 x 12 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M4 x 14 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M4 x 15 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M4 x 16 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M4 x 18 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M4 x 20 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M4 x 22 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M4 x 25 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M4 x 30 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M4 x 35 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M4 x 40 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M4 x 45 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M4 x 50 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M4 x 55 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_60 : { "standard" : { "name" : "M4 x 60 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_65 : { "standard" : { "name" : "M4 x 65 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_70 : { "standard" : { "name" : "M4 x 70 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_75 : { "standard" : { "name" : "M4 x 75 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_80 : { "standard" : { "name" : "M4 x 80 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_85 : { "standard" : { "name" : "M4 x 85 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_90 : { "standard" : { "name" : "M4 x 90 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_100 : { "standard" : { "name" : "M4 x 100 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_110 : { "standard" : { "name" : "M4 x 110 mm Socket Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.BLACK : {
                        ScrewLength.MM_4 : { "standard" : { "name" : "M4 x 4 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_5 : { "standard" : { "name" : "M4 x 5 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M4 x 6 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_7 : { "standard" : { "name" : "M4 x 7 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M4 x 8 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_9 : { "standard" : { "name" : "M4 x 9 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_11 : { "standard" : { "name" : "M4 x 11 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M4 x 12 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M4 x 14 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M4 x 15 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M4 x 16 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M4 x 18 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M4 x 20 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M4 x 22 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M4 x 25 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M4 x 30 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "M4 x 30 mm Socket Head Screw (Black, fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M4 x 35 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "M4 x 35 mm Socket Head Screw (Black, fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M4 x 40 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "M4 x 40 mm Socket Head Screw (Black, fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M4 x 45 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "M4 x 45 mm Socket Head Screw (Black, fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M4 x 50 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "M4 x 50 mm Socket Head Screw (Black, fully threaded)", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M4 x 55 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_60 : { "standard" : { "name" : "M4 x 60 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_65 : { "standard" : { "name" : "M4 x 65 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_70 : { "standard" : { "name" : "M4 x 70 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_75 : { "standard" : { "name" : "M4 x 75 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_80 : { "standard" : { "name" : "M4 x 80 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_85 : { "standard" : { "name" : "M4 x 85 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_90 : { "standard" : { "name" : "M4 x 90 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_100 : { "standard" : { "name" : "M4 x 100 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_110 : { "standard" : { "name" : "M4 x 110 mm Socket Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } }
                    }
                },
                ScrewHead.BUTTON : {
                    ScrewFinish.STAINLESS : {
                        ScrewLength.MM_4 : { "standard" : { "name" : "M4 x 4 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_5 : { "standard" : { "name" : "M4 x 5 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M4 x 6 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M4 x 8 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M4 x 12 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M4 x 14 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M4 x 15 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M4 x 16 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M4 x 18 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M4 x 20 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M4 x 22 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M4 x 25 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M4 x 30 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M4 x 35 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M4 x 40 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M4 x 45 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M4 x 50 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M4 x 55 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_60 : { "standard" : { "name" : "M4 x 60 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_65 : { "standard" : { "name" : "M4 x 65 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_70 : { "standard" : { "name" : "M4 x 70 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_80 : { "standard" : { "name" : "M4 x 80 mm Button Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.MM_4 : { "standard" : { "name" : "M4 x 4 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_5 : { "standard" : { "name" : "M4 x 5 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M4 x 6 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M4 x 8 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M4 x 12 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M4 x 14 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M4 x 15 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M4 x 16 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M4 x 18 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M4 x 20 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M4 x 22 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M4 x 25 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M4 x 30 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M4 x 35 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M4 x 40 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M4 x 45 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M4 x 50 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M4 x 55 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_60 : { "standard" : { "name" : "M4 x 60 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_65 : { "standard" : { "name" : "M4 x 65 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_70 : { "standard" : { "name" : "M4 x 70 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_80 : { "standard" : { "name" : "M4 x 80 mm Button Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.BLACK : {
                        ScrewLength.MM_4 : { "standard" : { "name" : "M4 x 4 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_5 : { "standard" : { "name" : "M4 x 5 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M4 x 6 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M4 x 8 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M4 x 12 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M4 x 14 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M4 x 15 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M4 x 16 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M4 x 18 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M4 x 20 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M4 x 22 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M4 x 25 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M4 x 30 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M4 x 35 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M4 x 40 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M4 x 45 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M4 x 50 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M4 x 55 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_60 : { "standard" : { "name" : "M4 x 60 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_65 : { "standard" : { "name" : "M4 x 65 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_70 : { "standard" : { "name" : "M4 x 70 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_80 : { "standard" : { "name" : "M4 x 80 mm Button Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } }
                    }
                },
                ScrewHead.FLAT : {
                    ScrewFinish.STAINLESS : {
                        ScrewLength.MM_5 : { "standard" : { "name" : "M4 x 5 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M4 x 6 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M4 x 8 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M4 x 12 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M4 x 14 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M4 x 15 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M4 x 16 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M4 x 18 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M4 x 20 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M4 x 22 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M4 x 25 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M4 x 30 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M4 x 35 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M4 x 40 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M4 x 45 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M4 x 50 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M4 x 55 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_60 : { "standard" : { "name" : "M4 x 60 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_65 : { "standard" : { "name" : "M4 x 65 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_70 : { "standard" : { "name" : "M4 x 70 mm Flat Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.MM_5 : { "standard" : { "name" : "M4 x 5 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M4 x 6 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M4 x 8 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M4 x 12 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M4 x 14 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M4 x 15 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M4 x 16 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M4 x 18 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M4 x 20 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M4 x 22 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M4 x 25 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M4 x 30 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M4 x 35 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M4 x 40 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M4 x 45 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M4 x 50 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M4 x 55 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_60 : { "standard" : { "name" : "M4 x 60 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_65 : { "standard" : { "name" : "M4 x 65 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_70 : { "standard" : { "name" : "M4 x 70 mm Flat Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.BLACK : {
                        ScrewLength.MM_5 : { "standard" : { "name" : "M4 x 5 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M4 x 6 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M4 x 8 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M4 x 12 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M4 x 14 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M4 x 15 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M4 x 16 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M4 x 18 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M4 x 20 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M4 x 22 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M4 x 25 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M4 x 30 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M4 x 35 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M4 x 40 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M4 x 45 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M4 x 50 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M4 x 55 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_60 : { "standard" : { "name" : "M4 x 60 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_65 : { "standard" : { "name" : "M4 x 65 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_70 : { "standard" : { "name" : "M4 x 70 mm Flat Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } }
                    }
                },
                ScrewHead.HEX : {
                    ScrewFinish.STAINLESS : {
                        ScrewLength.MM_8 : { "standard" : { "name" : "M4 x 8 mm Hex Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Hex Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M4 x 12 mm Hex Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M4 x 16 mm Hex Head Screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.MM_8 : { "standard" : { "name" : "M4 x 8 mm Hex Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Hex Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M4 x 12 mm Hex Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M4 x 16 mm Hex Head Screw (Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.BLACK : {
                        ScrewLength.MM_8 : { "standard" : { "name" : "M4 x 8 mm Hex Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Hex Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M4 x 12 mm Hex Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M4 x 16 mm Hex Head Screw (Black)", "material" : STEEL, "appearance" : BLACK } }
                    }
                }
            }
        },
        FastenerVendor.MCMASTER : {
            FastenerSize.NO_4_40 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_09375 : { "standard" : { "name" : "#4-40 x 3/32 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A231", "url" : "https://www.mcmaster.com/91251A231/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#4-40 x 1/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91864A018", "url" : "https://www.mcmaster.com/91864A018/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#4-40 x 5/32 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A232", "url" : "https://www.mcmaster.com/91251A232/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#4-40 x 3/16 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A105", "url" : "https://www.mcmaster.com/91251A105/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#4-40 x 1/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A106", "url" : "https://www.mcmaster.com/91251A106/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#4-40 x 5/16 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A107", "url" : "https://www.mcmaster.com/91251A107/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#4-40 x 3/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A108", "url" : "https://www.mcmaster.com/91251A108/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#4-40 x 7/16 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91864A081", "url" : "https://www.mcmaster.com/91864A081/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#4-40 x 1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A110", "url" : "https://www.mcmaster.com/91251A110/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#4-40 x 9/16 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91864A028", "url" : "https://www.mcmaster.com/91864A028/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#4-40 x 5/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A112", "url" : "https://www.mcmaster.com/91251A112/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#4-40 x 3/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A113", "url" : "https://www.mcmaster.com/91251A113/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#4-40 x 7/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A114", "url" : "https://www.mcmaster.com/91251A114/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#4-40 x 1 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A115", "url" : "https://www.mcmaster.com/91251A115/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#4-40 x 1 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A111", "url" : "https://www.mcmaster.com/90044A111/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#4-40 x 1-1/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91864A029", "url" : "https://www.mcmaster.com/91864A029/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#4-40 x 1-1/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A078", "url" : "https://www.mcmaster.com/91251A078/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#4-40 x 1-3/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A210", "url" : "https://www.mcmaster.com/91251A210/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#4-40 x 1-1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A149", "url" : "https://www.mcmaster.com/91251A149/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#4-40 x 1-5/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A233", "url" : "https://www.mcmaster.com/91251A233/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#4-40 x 1-3/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A160", "url" : "https://www.mcmaster.com/91251A160/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#4-40 x 2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A162", "url" : "https://www.mcmaster.com/91251A162/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#4-40 x 2-1/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A211", "url" : "https://www.mcmaster.com/91251A211/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#4-40 x 2-1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A834", "url" : "https://www.mcmaster.com/91251A834/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#4-40 x 2-3/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A513", "url" : "https://www.mcmaster.com/91251A513/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#4-40 x 3 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A212", "url" : "https://www.mcmaster.com/91251A212/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#4-40 x 3-1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "90044A291", "url" : "https://www.mcmaster.com/90044A291/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#4-40 x 4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "90044A292", "url" : "https://www.mcmaster.com/90044A292/", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#4-40 x 1/8 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A102", "url" : "https://www.mcmaster.com/90128A102/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#4-40 x 3/16 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A105", "url" : "https://www.mcmaster.com/90128A105/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#4-40 x 1/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A106", "url" : "https://www.mcmaster.com/90128A106/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#4-40 x 5/16 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A107", "url" : "https://www.mcmaster.com/90128A107/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#4-40 x 3/8 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A108", "url" : "https://www.mcmaster.com/90128A108/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#4-40 x 7/16 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A311", "url" : "https://www.mcmaster.com/90128A311/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#4-40 x 1/2 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A110", "url" : "https://www.mcmaster.com/90128A110/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#4-40 x 5/8 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A112", "url" : "https://www.mcmaster.com/90128A112/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#4-40 x 3/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A113", "url" : "https://www.mcmaster.com/90128A113/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#4-40 x 7/8 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A114", "url" : "https://www.mcmaster.com/90128A114/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#4-40 x 1 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A115", "url" : "https://www.mcmaster.com/90128A115/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#4-40 x 1-1/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A119", "url" : "https://www.mcmaster.com/90128A119/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#4-40 x 1-1/2 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A123", "url" : "https://www.mcmaster.com/90128A123/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#4-40 x 2 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A103", "url" : "https://www.mcmaster.com/90128A103/", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    }
                },
                ScrewHead.BUTTON : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#4-40 x 1/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A103", "url" : "https://www.mcmaster.com/91255A103/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#4-40 x 3/16 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A105", "url" : "https://www.mcmaster.com/91255A105/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#4-40 x 1/4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A106", "url" : "https://www.mcmaster.com/91255A106/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#4-40 x 5/16 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A107", "url" : "https://www.mcmaster.com/91255A107/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#4-40 x 3/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A108", "url" : "https://www.mcmaster.com/91255A108/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#4-40 x 7/16 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A021", "url" : "https://www.mcmaster.com/91255A021/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#4-40 x 1/2 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A110", "url" : "https://www.mcmaster.com/91255A110/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#4-40 x 9/16 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A022", "url" : "https://www.mcmaster.com/91255A022/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#4-40 x 5/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A112", "url" : "https://www.mcmaster.com/91255A112/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#4-40 x 3/4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A113", "url" : "https://www.mcmaster.com/91255A113/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#4-40 x 7/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A115", "url" : "https://www.mcmaster.com/91255A115/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#4-40 x 1 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A116", "url" : "https://www.mcmaster.com/91255A116/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#4-40 x 1-1/4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A117", "url" : "https://www.mcmaster.com/91255A117/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#4-40 x 1-1/2 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A023", "url" : "https://www.mcmaster.com/91255A023/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#4-40 x 2 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A118", "url" : "https://www.mcmaster.com/91255A118/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#4-40 x 1/8 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A253", "url" : "https://www.mcmaster.com/91306A253/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#4-40 x 3/16 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A711", "url" : "https://www.mcmaster.com/91306A711/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#4-40 x 1/4 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A311", "url" : "https://www.mcmaster.com/91306A311/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#4-40 x 3/8 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A315", "url" : "https://www.mcmaster.com/91306A315/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#4-40 x 1/2 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A318", "url" : "https://www.mcmaster.com/91306A318/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#4-40 x 5/8 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A254", "url" : "https://www.mcmaster.com/91306A254/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#4-40 x 3/4 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A255", "url" : "https://www.mcmaster.com/91306A255/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } }
                    }
                },
                ScrewHead.FLAT : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#4-40 x 1/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A102", "url" : "https://www.mcmaster.com/91253A102/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#4-40 x 5/32 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A111", "url" : "https://www.mcmaster.com/91253A111/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#4-40 x 3/16 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A104", "url" : "https://www.mcmaster.com/91253A104/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#4-40 x 1/4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A106", "url" : "https://www.mcmaster.com/91253A106/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#4-40 x 5/16 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A107", "url" : "https://www.mcmaster.com/91253A107/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#4-40 x 3/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A108", "url" : "https://www.mcmaster.com/91253A108/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#4-40 x 7/16 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A109", "url" : "https://www.mcmaster.com/91253A109/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#4-40 x 1/2 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A110", "url" : "https://www.mcmaster.com/91253A110/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#4-40 x 9/16 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A116", "url" : "https://www.mcmaster.com/91253A116/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#4-40 x 5/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A112", "url" : "https://www.mcmaster.com/91253A112/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#4-40 x 3/4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A113", "url" : "https://www.mcmaster.com/91253A113/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#4-40 x 7/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A114", "url" : "https://www.mcmaster.com/91253A114/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#4-40 x 1 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A115", "url" : "https://www.mcmaster.com/91253A115/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#4-40 x 1-1/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A118", "url" : "https://www.mcmaster.com/91253A118/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#4-40 x 1-1/4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A117", "url" : "https://www.mcmaster.com/91253A117/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#4-40 x 1-1/2 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A119", "url" : "https://www.mcmaster.com/91253A119/", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#4-40 x 3/16 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A375", "url" : "https://www.mcmaster.com/91263A375/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#4-40 x 1/4 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A376", "url" : "https://www.mcmaster.com/91263A376/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#4-40 x 5/16 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A136", "url" : "https://www.mcmaster.com/91263A136/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#4-40 x 3/8 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A501", "url" : "https://www.mcmaster.com/91263A501/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#4-40 x 1/2 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A503", "url" : "https://www.mcmaster.com/91263A503/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#4-40 x 5/8 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A961", "url" : "https://www.mcmaster.com/91263A961/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#4-40 x 3/4 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A962", "url" : "https://www.mcmaster.com/91263A962/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } }
                    }
                }
            },
            FastenerSize.NO_6_32 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_09375 : { "standard" : { "name" : "#6-32 x 3/32 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A268", "url" : "https://www.mcmaster.com/91251A268/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#6-32 x 1/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91864A084", "url" : "https://www.mcmaster.com/91864A084/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#6-32 x 5/32 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A269", "url" : "https://www.mcmaster.com/91251A269/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#6-32 x 3/16 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91864A085", "url" : "https://www.mcmaster.com/91864A085/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#6-32 x 1/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A144", "url" : "https://www.mcmaster.com/91251A144/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#6-32 x 5/16 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91864A019", "url" : "https://www.mcmaster.com/91864A019/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#6-32 x 3/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A146", "url" : "https://www.mcmaster.com/91251A146/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#6-32 x 7/16 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91864A023", "url" : "https://www.mcmaster.com/91864A023/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#6-32 x 1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A148", "url" : "https://www.mcmaster.com/91251A148/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#6-32 x 9/16 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91864A086", "url" : "https://www.mcmaster.com/91864A086/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#6-32 x 5/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A150", "url" : "https://www.mcmaster.com/91251A150/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#6-32 x 3/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A151", "url" : "https://www.mcmaster.com/91251A151/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#6-32 x 7/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A152", "url" : "https://www.mcmaster.com/91251A152/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#6-32 x 1 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A153", "url" : "https://www.mcmaster.com/91251A153/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#6-32 x 1-1/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A870", "url" : "https://www.mcmaster.com/91251A870/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#6-32 x 1-1/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A155", "url" : "https://www.mcmaster.com/91251A155/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#6-32 x 1-1/4 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A112", "url" : "https://www.mcmaster.com/90044A112/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#6-32 x 1-3/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A874", "url" : "https://www.mcmaster.com/91251A874/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#6-32 x 1-1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A157", "url" : "https://www.mcmaster.com/91251A157/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#6-32 x 1-5/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A875", "url" : "https://www.mcmaster.com/91251A875/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#6-32 x 1-3/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A158", "url" : "https://www.mcmaster.com/91251A158/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_875 : { "standard" : { "name" : "#6-32 x 1-7/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A270", "url" : "https://www.mcmaster.com/91251A270/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#6-32 x 2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A159", "url" : "https://www.mcmaster.com/91251A159/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#6-32 x 2-1/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A876", "url" : "https://www.mcmaster.com/91251A876/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#6-32 x 2-1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A871", "url" : "https://www.mcmaster.com/91251A871/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#6-32 x 2-3/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A872", "url" : "https://www.mcmaster.com/91251A872/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#6-32 x 3 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A873", "url" : "https://www.mcmaster.com/91251A873/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#6-32 x 3-1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "90044A295", "url" : "https://www.mcmaster.com/90044A295/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#6-32 x 4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "90044A296", "url" : "https://www.mcmaster.com/90044A296/", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#6-32 x 1/8 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A118", "url" : "https://www.mcmaster.com/90128A118/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#6-32 x 3/16 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A121", "url" : "https://www.mcmaster.com/90128A121/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#6-32 x 1/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A144", "url" : "https://www.mcmaster.com/90128A144/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#6-32 x 5/16 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A145", "url" : "https://www.mcmaster.com/90128A145/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#6-32 x 3/8 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A146", "url" : "https://www.mcmaster.com/90128A146/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#6-32 x 7/16 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A312", "url" : "https://www.mcmaster.com/90128A312/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#6-32 x 1/2 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A148", "url" : "https://www.mcmaster.com/90128A148/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#6-32 x 5/8 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A150", "url" : "https://www.mcmaster.com/90128A150/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#6-32 x 3/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A151", "url" : "https://www.mcmaster.com/90128A151/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#6-32 x 7/8 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A152", "url" : "https://www.mcmaster.com/90128A152/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#6-32 x 1 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A153", "url" : "https://www.mcmaster.com/90128A153/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#6-32 x 1-1/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A160", "url" : "https://www.mcmaster.com/90128A160/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#6-32 x 1-1/2 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A164", "url" : "https://www.mcmaster.com/90128A164/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#6-32 x 1-3/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A168", "url" : "https://www.mcmaster.com/90128A168/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#6-32 x 2 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A172", "url" : "https://www.mcmaster.com/90128A172/", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    }
                },
                ScrewHead.BUTTON : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#6-32 x 1/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A140", "url" : "https://www.mcmaster.com/91255A140/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#6-32 x 3/16 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A142", "url" : "https://www.mcmaster.com/91255A142/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#6-32 x 1/4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A144", "url" : "https://www.mcmaster.com/91255A144/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#6-32 x 5/16 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A145", "url" : "https://www.mcmaster.com/91255A145/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#6-32 x 3/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A146", "url" : "https://www.mcmaster.com/91255A146/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#6-32 x 7/16 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A133", "url" : "https://www.mcmaster.com/91255A133/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#6-32 x 1/2 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A148", "url" : "https://www.mcmaster.com/91255A148/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#6-32 x 9/16 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A134", "url" : "https://www.mcmaster.com/91255A134/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#6-32 x 5/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A150", "url" : "https://www.mcmaster.com/91255A150/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#6-32 x 3/4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A151", "url" : "https://www.mcmaster.com/91255A151/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#6-32 x 7/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A152", "url" : "https://www.mcmaster.com/91255A152/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#6-32 x 1 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A153", "url" : "https://www.mcmaster.com/91255A153/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#6-32 x 1-1/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A135", "url" : "https://www.mcmaster.com/91255A135/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#6-32 x 1-1/4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A155", "url" : "https://www.mcmaster.com/91255A155/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#6-32 x 1-1/2 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A157", "url" : "https://www.mcmaster.com/91255A157/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#6-32 x 1-3/4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A136", "url" : "https://www.mcmaster.com/91255A136/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#6-32 x 2 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A137", "url" : "https://www.mcmaster.com/91255A137/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#6-32 x 3 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A228", "url" : "https://www.mcmaster.com/91255A228/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#6-32 x 1/8 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A259", "url" : "https://www.mcmaster.com/91306A259/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#6-32 x 3/16 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A260", "url" : "https://www.mcmaster.com/91306A260/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#6-32 x 1/4 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A320", "url" : "https://www.mcmaster.com/91306A320/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#6-32 x 5/16 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A261", "url" : "https://www.mcmaster.com/91306A261/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#6-32 x 3/8 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A322", "url" : "https://www.mcmaster.com/91306A322/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#6-32 x 7/16 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A262", "url" : "https://www.mcmaster.com/91306A262/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#6-32 x 1/2 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A324", "url" : "https://www.mcmaster.com/91306A324/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#6-32 x 5/8 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A327", "url" : "https://www.mcmaster.com/91306A327/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#6-32 x 3/4 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A263", "url" : "https://www.mcmaster.com/91306A263/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#6-32 x 1 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A712", "url" : "https://www.mcmaster.com/91306A712/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } }
                    }
                },
                ScrewHead.FLAT : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#6-32 x 1/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A163", "url" : "https://www.mcmaster.com/91253A163/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#6-32 x 5/32 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A164", "url" : "https://www.mcmaster.com/91253A164/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#6-32 x 3/16 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A165", "url" : "https://www.mcmaster.com/91253A165/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#6-32 x 1/4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A144", "url" : "https://www.mcmaster.com/91253A144/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#6-32 x 5/16 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A145", "url" : "https://www.mcmaster.com/91253A145/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#6-32 x 3/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A146", "url" : "https://www.mcmaster.com/91253A146/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#6-32 x 7/16 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A147", "url" : "https://www.mcmaster.com/91253A147/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#6-32 x 1/2 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A148", "url" : "https://www.mcmaster.com/91253A148/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#6-32 x 9/16 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A166", "url" : "https://www.mcmaster.com/91253A166/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#6-32 x 5/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A150", "url" : "https://www.mcmaster.com/91253A150/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#6-32 x 3/4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A151", "url" : "https://www.mcmaster.com/91253A151/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#6-32 x 7/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A152", "url" : "https://www.mcmaster.com/91253A152/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#6-32 x 1 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A153", "url" : "https://www.mcmaster.com/91253A153/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#6-32 x 1-1/4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A155", "url" : "https://www.mcmaster.com/91253A155/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#6-32 x 1-1/2 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A157", "url" : "https://www.mcmaster.com/91253A157/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#6-32 x 1-3/4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A158", "url" : "https://www.mcmaster.com/91253A158/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#6-32 x 2 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A159", "url" : "https://www.mcmaster.com/91253A159/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#6-32 x 2-1/2 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A167", "url" : "https://www.mcmaster.com/91253A167/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#6-32 x 3 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A168", "url" : "https://www.mcmaster.com/91253A168/", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#6-32 x 3/16 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A505", "url" : "https://www.mcmaster.com/91263A505/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#6-32 x 1/4 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A512", "url" : "https://www.mcmaster.com/91263A512/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#6-32 x 5/16 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A506", "url" : "https://www.mcmaster.com/91263A506/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#6-32 x 3/8 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A514", "url" : "https://www.mcmaster.com/91263A514/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#6-32 x 1/2 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A516", "url" : "https://www.mcmaster.com/91263A516/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#6-32 x 5/8 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A507", "url" : "https://www.mcmaster.com/91263A507/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#6-32 x 3/4 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A518", "url" : "https://www.mcmaster.com/91263A518/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#6-32 x 1 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A520", "url" : "https://www.mcmaster.com/91263A520/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } }
                    }
                }
            },
            FastenerSize.NO_8_32 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_09375 : { "standard" : { "name" : "#8-32 x 3/32 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A271", "url" : "https://www.mcmaster.com/91251A271/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#8-32 x 1/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A179", "url" : "https://www.mcmaster.com/91251A179/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#8-32 x 5/32 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A272", "url" : "https://www.mcmaster.com/91251A272/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#8-32 x 3/16 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A180", "url" : "https://www.mcmaster.com/91251A180/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#8-32 x 1/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A190", "url" : "https://www.mcmaster.com/91251A190/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#8-32 x 5/16 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A191", "url" : "https://www.mcmaster.com/91251A191/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#8-32 x 3/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A192", "url" : "https://www.mcmaster.com/91251A192/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#8-32 x 7/16 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91864A024", "url" : "https://www.mcmaster.com/91864A024/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#8-32 x 1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A194", "url" : "https://www.mcmaster.com/91251A194/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#8-32 x 9/16 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91864A033", "url" : "https://www.mcmaster.com/91864A033/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#8-32 x 5/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A196", "url" : "https://www.mcmaster.com/91251A196/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_6875 : { "standard" : { "name" : "#8-32 x 11/16 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "90044A421", "url" : "https://www.mcmaster.com/90044A421/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#8-32 x 3/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A197", "url" : "https://www.mcmaster.com/91251A197/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#8-32 x 7/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A198", "url" : "https://www.mcmaster.com/91251A198/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#8-32 x 1 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A199", "url" : "https://www.mcmaster.com/91251A199/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#8-32 x 1-1/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91864A025", "url" : "https://www.mcmaster.com/91864A025/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#8-32 x 1-1/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A201", "url" : "https://www.mcmaster.com/91251A201/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#8-32 x 1-3/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91864A026", "url" : "https://www.mcmaster.com/91864A026/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#8-32 x 1-1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A203", "url" : "https://www.mcmaster.com/91251A203/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#8-32 x 1-1/2 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A511", "url" : "https://www.mcmaster.com/90044A511/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#8-32 x 1-5/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91864A027", "url" : "https://www.mcmaster.com/91864A027/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#8-32 x 1-3/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A082", "url" : "https://www.mcmaster.com/91251A082/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#8-32 x 1-3/4 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A512", "url" : "https://www.mcmaster.com/90044A512/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_875 : { "standard" : { "name" : "#8-32 x 1-7/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A188", "url" : "https://www.mcmaster.com/91251A188/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#8-32 x 2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A205", "url" : "https://www.mcmaster.com/91251A205/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#8-32 x 2 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A113", "url" : "https://www.mcmaster.com/90044A113/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#8-32 x 2-1/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A184", "url" : "https://www.mcmaster.com/91251A184/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#8-32 x 2-1/4 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A513", "url" : "https://www.mcmaster.com/90044A513/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#8-32 x 2-1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A207", "url" : "https://www.mcmaster.com/91251A207/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#8-32 x 2-1/2 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A514", "url" : "https://www.mcmaster.com/90044A514/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#8-32 x 2-3/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A827", "url" : "https://www.mcmaster.com/91251A827/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#8-32 x 2-3/4 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A515", "url" : "https://www.mcmaster.com/90044A515/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#8-32 x 3 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A086", "url" : "https://www.mcmaster.com/91251A086/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#8-32 x 3 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A516", "url" : "https://www.mcmaster.com/90044A516/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_3_25 : { "standard" : { "name" : "#8-32 x 3-1/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A189", "url" : "https://www.mcmaster.com/91251A189/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#8-32 x 3-1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A186", "url" : "https://www.mcmaster.com/91251A186/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3_75 : { "standard" : { "name" : "#8-32 x 3-3/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A285", "url" : "https://www.mcmaster.com/91251A285/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#8-32 x 4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A193", "url" : "https://www.mcmaster.com/91251A193/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4_5 : { "standard" : { "name" : "#8-32 x 4-1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "90044A297", "url" : "https://www.mcmaster.com/90044A297/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_5 : { "standard" : { "name" : "#8-32 x 5 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "90044A298", "url" : "https://www.mcmaster.com/90044A298/", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#8-32 x 1/8 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A122", "url" : "https://www.mcmaster.com/90128A122/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#8-32 x 3/16 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A124", "url" : "https://www.mcmaster.com/90128A124/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#8-32 x 1/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A191", "url" : "https://www.mcmaster.com/90128A191/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#8-32 x 5/16 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A125", "url" : "https://www.mcmaster.com/90128A125/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#8-32 x 3/8 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A192", "url" : "https://www.mcmaster.com/90128A192/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#8-32 x 7/16 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A313", "url" : "https://www.mcmaster.com/90128A313/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#8-32 x 1/2 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A194", "url" : "https://www.mcmaster.com/90128A194/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#8-32 x 9/16 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A314", "url" : "https://www.mcmaster.com/90128A314/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#8-32 x 5/8 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A196", "url" : "https://www.mcmaster.com/90128A196/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#8-32 x 3/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A197", "url" : "https://www.mcmaster.com/90128A197/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#8-32 x 7/8 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A198", "url" : "https://www.mcmaster.com/90128A198/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#8-32 x 1 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A199", "url" : "https://www.mcmaster.com/90128A199/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#8-32 x 1-1/8 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A126", "url" : "https://www.mcmaster.com/90128A126/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#8-32 x 1-1/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A201", "url" : "https://www.mcmaster.com/90128A201/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#8-32 x 1-1/2 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A203", "url" : "https://www.mcmaster.com/90128A203/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#8-32 x 1-3/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A206", "url" : "https://www.mcmaster.com/90128A206/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#8-32 x 2 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A209", "url" : "https://www.mcmaster.com/90128A209/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#8-32 x 2-1/2 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A213", "url" : "https://www.mcmaster.com/90128A213/", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    }
                },
                ScrewHead.BUTTON : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#8-32 x 1/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A162", "url" : "https://www.mcmaster.com/91255A162/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#8-32 x 5/32 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A163", "url" : "https://www.mcmaster.com/91255A163/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#8-32 x 3/16 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A189", "url" : "https://www.mcmaster.com/91255A189/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#8-32 x 1/4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A190", "url" : "https://www.mcmaster.com/91255A190/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#8-32 x 5/16 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A191", "url" : "https://www.mcmaster.com/91255A191/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#8-32 x 3/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A192", "url" : "https://www.mcmaster.com/91255A192/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#8-32 x 7/16 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A164", "url" : "https://www.mcmaster.com/91255A164/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#8-32 x 1/2 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A194", "url" : "https://www.mcmaster.com/91255A194/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#8-32 x 9/16 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A165", "url" : "https://www.mcmaster.com/91255A165/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#8-32 x 5/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A196", "url" : "https://www.mcmaster.com/91255A196/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#8-32 x 3/4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A197", "url" : "https://www.mcmaster.com/91255A197/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#8-32 x 7/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A166", "url" : "https://www.mcmaster.com/91255A166/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#8-32 x 1 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A199", "url" : "https://www.mcmaster.com/91255A199/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#8-32 x 1-1/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A167", "url" : "https://www.mcmaster.com/91255A167/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#8-32 x 1-1/4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A201", "url" : "https://www.mcmaster.com/91255A201/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#8-32 x 1-3/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A168", "url" : "https://www.mcmaster.com/91255A168/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#8-32 x 1-1/2 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A203", "url" : "https://www.mcmaster.com/91255A203/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#8-32 x 1-3/4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A169", "url" : "https://www.mcmaster.com/91255A169/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#8-32 x 2 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A205", "url" : "https://www.mcmaster.com/91255A205/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#8-32 x 2-1/4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A206", "url" : "https://www.mcmaster.com/91255A206/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#8-32 x 2-1/2 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A811", "url" : "https://www.mcmaster.com/91255A811/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#8-32 x 3 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A812", "url" : "https://www.mcmaster.com/91255A812/", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#8-32 x 3/16 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A264", "url" : "https://www.mcmaster.com/91306A264/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#8-32 x 1/4 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A333", "url" : "https://www.mcmaster.com/91306A333/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#8-32 x 5/16 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A265", "url" : "https://www.mcmaster.com/91306A265/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#8-32 x 3/8 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A335", "url" : "https://www.mcmaster.com/91306A335/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#8-32 x 7/16 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A266", "url" : "https://www.mcmaster.com/91306A266/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#8-32 x 1/2 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A337", "url" : "https://www.mcmaster.com/91306A337/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#8-32 x 5/8 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A338", "url" : "https://www.mcmaster.com/91306A338/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#8-32 x 3/4 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A339", "url" : "https://www.mcmaster.com/91306A339/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#8-32 x 7/8 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A267", "url" : "https://www.mcmaster.com/91306A267/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#8-32 x 1 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A340", "url" : "https://www.mcmaster.com/91306A340/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#8-32 x 1-1/2 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A268", "url" : "https://www.mcmaster.com/91306A268/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } }
                    }
                },
                ScrewHead.FLAT : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#8-32 x 5/32 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A185", "url" : "https://www.mcmaster.com/91253A185/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#8-32 x 3/16 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A186", "url" : "https://www.mcmaster.com/91253A186/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#8-32 x 1/4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A189", "url" : "https://www.mcmaster.com/91253A189/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#8-32 x 5/16 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A190", "url" : "https://www.mcmaster.com/91253A190/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#8-32 x 3/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A192", "url" : "https://www.mcmaster.com/91253A192/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#8-32 x 7/16 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A193", "url" : "https://www.mcmaster.com/91253A193/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#8-32 x 1/2 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A194", "url" : "https://www.mcmaster.com/91253A194/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#8-32 x 9/16 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A187", "url" : "https://www.mcmaster.com/91253A187/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#8-32 x 5/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A196", "url" : "https://www.mcmaster.com/91253A196/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#8-32 x 3/4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A197", "url" : "https://www.mcmaster.com/91253A197/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#8-32 x 7/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A198", "url" : "https://www.mcmaster.com/91253A198/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#8-32 x 1 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A199", "url" : "https://www.mcmaster.com/91253A199/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#8-32 x 1-1/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A188", "url" : "https://www.mcmaster.com/91253A188/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#8-32 x 1-1/4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A201", "url" : "https://www.mcmaster.com/91253A201/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#8-32 x 1-3/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A202", "url" : "https://www.mcmaster.com/91253A202/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#8-32 x 1-1/2 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A204", "url" : "https://www.mcmaster.com/91253A204/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#8-32 x 1-5/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A203", "url" : "https://www.mcmaster.com/91253A203/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#8-32 x 1-3/4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A206", "url" : "https://www.mcmaster.com/91253A206/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#8-32 x 2 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A209", "url" : "https://www.mcmaster.com/91253A209/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#8-32 x 2-1/4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A211", "url" : "https://www.mcmaster.com/91253A211/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#8-32 x 2-1/2 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A213", "url" : "https://www.mcmaster.com/91253A213/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#8-32 x 3 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A217", "url" : "https://www.mcmaster.com/91253A217/", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#8-32 x 1/4 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A521", "url" : "https://www.mcmaster.com/91263A521/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#8-32 x 5/16 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A523", "url" : "https://www.mcmaster.com/91263A523/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#8-32 x 3/8 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A522", "url" : "https://www.mcmaster.com/91263A522/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#8-32 x 1/2 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A524", "url" : "https://www.mcmaster.com/91263A524/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#8-32 x 5/8 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A525", "url" : "https://www.mcmaster.com/91263A525/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#8-32 x 3/4 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A526", "url" : "https://www.mcmaster.com/91263A526/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#8-32 x 7/8 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A527", "url" : "https://www.mcmaster.com/91263A527/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#8-32 x 1 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A528", "url" : "https://www.mcmaster.com/91263A528/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#8-32 x 1-1/4 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A142", "url" : "https://www.mcmaster.com/91263A142/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#8-32 x 1-1/2 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A145", "url" : "https://www.mcmaster.com/91263A145/", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    }
                }
            },
            FastenerSize.NO_10_32 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_15625 : { "standard" : { "name" : "#10-32 x 5/32 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A518", "url" : "https://www.mcmaster.com/91251A518/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#10-32 x 3/16 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A901", "url" : "https://www.mcmaster.com/91251A901/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#10-32 x 1/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A338", "url" : "https://www.mcmaster.com/91251A338/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#10-32 x 5/16 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A337", "url" : "https://www.mcmaster.com/91251A337/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A340", "url" : "https://www.mcmaster.com/91251A340/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#10-32 x 7/16 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A350", "url" : "https://www.mcmaster.com/91251A350/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A342", "url" : "https://www.mcmaster.com/91251A342/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#10-32 x 9/16 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A356", "url" : "https://www.mcmaster.com/91251A356/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#10-32 x 5/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A344", "url" : "https://www.mcmaster.com/91251A344/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_6875 : { "standard" : { "name" : "#10-32 x 11/16 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "90044A201", "url" : "https://www.mcmaster.com/90044A201/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#10-32 x 3/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A345", "url" : "https://www.mcmaster.com/91251A345/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#10-32 x 7/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A346", "url" : "https://www.mcmaster.com/91251A346/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#10-32 x 1 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A347", "url" : "https://www.mcmaster.com/91251A347/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#10-32 x 1-1/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A348", "url" : "https://www.mcmaster.com/91251A348/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#10-32 x 1-1/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A349", "url" : "https://www.mcmaster.com/91251A349/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#10-32 x 1-3/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "90044A202", "url" : "https://www.mcmaster.com/90044A202/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#10-32 x 1-1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A351", "url" : "https://www.mcmaster.com/91251A351/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#10-32 x 1-1/2 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A118", "url" : "https://www.mcmaster.com/90044A118/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#10-32 x 1-5/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A287", "url" : "https://www.mcmaster.com/91251A287/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#10-32 x 1-3/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A352", "url" : "https://www.mcmaster.com/91251A352/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#10-32 x 1-3/4 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A119", "url" : "https://www.mcmaster.com/90044A119/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_875 : { "standard" : { "name" : "#10-32 x 1-7/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A288", "url" : "https://www.mcmaster.com/91251A288/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#10-32 x 2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A353", "url" : "https://www.mcmaster.com/91251A353/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#10-32 x 2 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A120", "url" : "https://www.mcmaster.com/90044A120/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#10-32 x 2-1/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A354", "url" : "https://www.mcmaster.com/91251A354/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#10-32 x 2-1/4 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A523", "url" : "https://www.mcmaster.com/90044A523/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#10-32 x 2-1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A355", "url" : "https://www.mcmaster.com/91251A355/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#10-32 x 2-1/2 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A121", "url" : "https://www.mcmaster.com/90044A121/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#10-32 x 2-3/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A359", "url" : "https://www.mcmaster.com/91251A359/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#10-32 x 2-3/4 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A524", "url" : "https://www.mcmaster.com/90044A524/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#10-32 x 3 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A360", "url" : "https://www.mcmaster.com/91251A360/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#10-32 x 3 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A122", "url" : "https://www.mcmaster.com/90044A122/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#10-32 x 3-1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A361", "url" : "https://www.mcmaster.com/91251A361/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "#10-32 x 3-1/2 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A525", "url" : "https://www.mcmaster.com/90044A525/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_3_75 : { "standard" : { "name" : "#10-32 x 3-3/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A289", "url" : "https://www.mcmaster.com/91251A289/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#10-32 x 4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A364", "url" : "https://www.mcmaster.com/91251A364/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4_5 : { "standard" : { "name" : "#10-32 x 4-1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A357", "url" : "https://www.mcmaster.com/91251A357/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_5 : { "standard" : { "name" : "#10-32 x 5 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A358", "url" : "https://www.mcmaster.com/91251A358/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_5_5 : { "standard" : { "name" : "#10-32 x 5-1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A906", "url" : "https://www.mcmaster.com/91251A906/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_6 : { "standard" : { "name" : "#10-32 x 6 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A907", "url" : "https://www.mcmaster.com/91251A907/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_6_5 : { "standard" : { "name" : "#10-32 x 6-1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "90044A262", "url" : "https://www.mcmaster.com/90044A262/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_7 : { "standard" : { "name" : "#10-32 x 7 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "90044A263", "url" : "https://www.mcmaster.com/90044A263/", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#10-32 x 3/16 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A129", "url" : "https://www.mcmaster.com/90128A129/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#10-32 x 1/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A932", "url" : "https://www.mcmaster.com/90128A932/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#10-32 x 5/16 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A131", "url" : "https://www.mcmaster.com/90128A131/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A940", "url" : "https://www.mcmaster.com/90128A940/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#10-32 x 7/16 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A315", "url" : "https://www.mcmaster.com/90128A315/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A942", "url" : "https://www.mcmaster.com/90128A942/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#10-32 x 9/16 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A316", "url" : "https://www.mcmaster.com/90128A316/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#10-32 x 5/8 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A944", "url" : "https://www.mcmaster.com/90128A944/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#10-32 x 3/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A945", "url" : "https://www.mcmaster.com/90128A945/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#10-32 x 7/8 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A946", "url" : "https://www.mcmaster.com/90128A946/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#10-32 x 1 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A947", "url" : "https://www.mcmaster.com/90128A947/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#10-32 x 1-1/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A948", "url" : "https://www.mcmaster.com/90128A948/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#10-32 x 1-3/8 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A132", "url" : "https://www.mcmaster.com/90128A132/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#10-32 x 1-1/2 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A951", "url" : "https://www.mcmaster.com/90128A951/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#10-32 x 1-3/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A953", "url" : "https://www.mcmaster.com/90128A953/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#10-32 x 2 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A955", "url" : "https://www.mcmaster.com/90128A955/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#10-32 x 2-1/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A957", "url" : "https://www.mcmaster.com/90128A957/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#10-32 x 2-1/2 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A961", "url" : "https://www.mcmaster.com/90128A961/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#10-32 x 2-3/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A965", "url" : "https://www.mcmaster.com/90128A965/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#10-32 x 3 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A969", "url" : "https://www.mcmaster.com/90128A969/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#10-32 x 3-1/2 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A973", "url" : "https://www.mcmaster.com/90128A973/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#10-32 x 4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A977", "url" : "https://www.mcmaster.com/90128A977/", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    }
                },
                ScrewHead.BUTTON : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#10-32 x 1/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A024", "url" : "https://www.mcmaster.com/91255A024/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#10-32 x 3/16 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A025", "url" : "https://www.mcmaster.com/91255A025/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#10-32 x 1/4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A261", "url" : "https://www.mcmaster.com/91255A261/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#10-32 x 5/16 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A262", "url" : "https://www.mcmaster.com/91255A262/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A263", "url" : "https://www.mcmaster.com/91255A263/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#10-32 x 7/16 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A026", "url" : "https://www.mcmaster.com/91255A026/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A265", "url" : "https://www.mcmaster.com/91255A265/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#10-32 x 9/16 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A027", "url" : "https://www.mcmaster.com/91255A027/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#10-32 x 5/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A267", "url" : "https://www.mcmaster.com/91255A267/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#10-32 x 3/4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A269", "url" : "https://www.mcmaster.com/91255A269/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#10-32 x 7/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A271", "url" : "https://www.mcmaster.com/91255A271/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#10-32 x 1 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A273", "url" : "https://www.mcmaster.com/91255A273/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#10-32 x 1-1/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A028", "url" : "https://www.mcmaster.com/91255A028/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#10-32 x 1-1/4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A274", "url" : "https://www.mcmaster.com/91255A274/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#10-32 x 1-3/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A272", "url" : "https://www.mcmaster.com/91255A272/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#10-32 x 1-1/2 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A275", "url" : "https://www.mcmaster.com/91255A275/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#10-32 x 1-5/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A277", "url" : "https://www.mcmaster.com/91255A277/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#10-32 x 1-3/4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A276", "url" : "https://www.mcmaster.com/91255A276/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#10-32 x 2 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A278", "url" : "https://www.mcmaster.com/91255A278/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#10-32 x 2-1/4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A815", "url" : "https://www.mcmaster.com/91255A815/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#10-32 x 2-1/2 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A029", "url" : "https://www.mcmaster.com/91255A029/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#10-32 x 3 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A030", "url" : "https://www.mcmaster.com/91255A030/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } }
                    },
                    ScrewFinish.STAINLESS : {
                        ScrewLength.IN_0_125 : { "standard" : { "name" : "#10-32 x 1/8 in Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92949A432", "url" : "https://www.mcmaster.com/92949A432/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#10-32 x 3/16 in Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92949A259", "url" : "https://www.mcmaster.com/92949A259/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#10-32 x 1/4 in Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92949A261", "url" : "https://www.mcmaster.com/92949A261/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#10-32 x 5/16 in Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92949A262", "url" : "https://www.mcmaster.com/92949A262/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92949A263", "url" : "https://www.mcmaster.com/92949A263/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#10-32 x 7/16 in Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92949A264", "url" : "https://www.mcmaster.com/92949A264/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92949A265", "url" : "https://www.mcmaster.com/92949A265/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#10-32 x 5/8 in Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92949A267", "url" : "https://www.mcmaster.com/92949A267/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#10-32 x 3/4 in Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92949A269", "url" : "https://www.mcmaster.com/92949A269/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#10-32 x 7/8 in Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92949A270", "url" : "https://www.mcmaster.com/92949A270/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#10-32 x 1 in Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92949A271", "url" : "https://www.mcmaster.com/92949A271/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#10-32 x 1-1/8 in Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92949A826", "url" : "https://www.mcmaster.com/92949A826/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#10-32 x 1-1/4 in Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92949A272", "url" : "https://www.mcmaster.com/92949A272/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#10-32 x 1-3/8 in Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92949A827", "url" : "https://www.mcmaster.com/92949A827/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#10-32 x 1-1/2 in Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92949A273", "url" : "https://www.mcmaster.com/92949A273/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#10-32 x 1-5/8 in Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92949A828", "url" : "https://www.mcmaster.com/92949A828/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#10-32 x 1-3/4 in Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92949A274", "url" : "https://www.mcmaster.com/92949A274/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#10-32 x 2 in Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92949A275", "url" : "https://www.mcmaster.com/92949A275/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#10-32 x 2-1/4 in Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92949A829", "url" : "https://www.mcmaster.com/92949A829/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#10-32 x 2-1/2 in Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92949A277", "url" : "https://www.mcmaster.com/92949A277/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#10-32 x 3 in Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92949A279", "url" : "https://www.mcmaster.com/92949A279/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#10-32 x 3-1/2 in Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92949A830", "url" : "https://www.mcmaster.com/92949A830/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#10-32 x 4 in Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92949A831", "url" : "https://www.mcmaster.com/92949A831/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#10-32 x 1/4 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A352", "url" : "https://www.mcmaster.com/91306A352/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#10-32 x 5/16 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A272", "url" : "https://www.mcmaster.com/91306A272/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A354", "url" : "https://www.mcmaster.com/91306A354/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#10-32 x 7/16 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A273", "url" : "https://www.mcmaster.com/91306A273/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A356", "url" : "https://www.mcmaster.com/91306A356/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#10-32 x 5/8 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A274", "url" : "https://www.mcmaster.com/91306A274/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#10-32 x 3/4 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A358", "url" : "https://www.mcmaster.com/91306A358/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#10-32 x 7/8 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A275", "url" : "https://www.mcmaster.com/91306A275/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#10-32 x 1 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A276", "url" : "https://www.mcmaster.com/91306A276/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#10-32 x 1-1/4 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A714", "url" : "https://www.mcmaster.com/91306A714/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#10-32 x 1-1/2 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A277", "url" : "https://www.mcmaster.com/91306A277/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#10-32 x 2 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A715", "url" : "https://www.mcmaster.com/91306A715/", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    }
                },
                ScrewHead.FLAT : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "#10-32 x 3/16 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A265", "url" : "https://www.mcmaster.com/91253A265/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#10-32 x 1/4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A002", "url" : "https://www.mcmaster.com/91253A002/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#10-32 x 5/16 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A025", "url" : "https://www.mcmaster.com/91253A025/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A001", "url" : "https://www.mcmaster.com/91253A001/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "#10-32 x 7/16 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A266", "url" : "https://www.mcmaster.com/91253A266/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A003", "url" : "https://www.mcmaster.com/91253A003/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "#10-32 x 9/16 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A267", "url" : "https://www.mcmaster.com/91253A267/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#10-32 x 5/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A006", "url" : "https://www.mcmaster.com/91253A006/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#10-32 x 3/4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A008", "url" : "https://www.mcmaster.com/91253A008/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#10-32 x 7/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A009", "url" : "https://www.mcmaster.com/91253A009/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#10-32 x 1 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A010", "url" : "https://www.mcmaster.com/91253A010/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#10-32 x 1-1/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A268", "url" : "https://www.mcmaster.com/91253A268/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#10-32 x 1-1/4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A012", "url" : "https://www.mcmaster.com/91253A012/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#10-32 x 1-3/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A269", "url" : "https://www.mcmaster.com/91253A269/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#10-32 x 1-1/2 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A014", "url" : "https://www.mcmaster.com/91253A014/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#10-32 x 1-5/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A271", "url" : "https://www.mcmaster.com/91253A271/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#10-32 x 1-3/4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A016", "url" : "https://www.mcmaster.com/91253A016/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#10-32 x 2 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A018", "url" : "https://www.mcmaster.com/91253A018/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#10-32 x 2-1/4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A020", "url" : "https://www.mcmaster.com/91253A020/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#10-32 x 2-1/2 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A022", "url" : "https://www.mcmaster.com/91253A022/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#10-32 x 3 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A024", "url" : "https://www.mcmaster.com/91253A024/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#10-32 x 3-1/2 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A471", "url" : "https://www.mcmaster.com/91253A471/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#10-32 x 4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A474", "url" : "https://www.mcmaster.com/91253A474/", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#10-32 x 1/4 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A540", "url" : "https://www.mcmaster.com/91263A540/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#10-32 x 5/16 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A157", "url" : "https://www.mcmaster.com/91263A157/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A542", "url" : "https://www.mcmaster.com/91263A542/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A544", "url" : "https://www.mcmaster.com/91263A544/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#10-32 x 5/8 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A543", "url" : "https://www.mcmaster.com/91263A543/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#10-32 x 3/4 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A546", "url" : "https://www.mcmaster.com/91263A546/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#10-32 x 7/8 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A547", "url" : "https://www.mcmaster.com/91263A547/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#10-32 x 1 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A548", "url" : "https://www.mcmaster.com/91263A548/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#10-32 x 1-1/4 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A160", "url" : "https://www.mcmaster.com/91263A160/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#10-32 x 1-1/2 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A550", "url" : "https://www.mcmaster.com/91263A550/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#10-32 x 2 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A163", "url" : "https://www.mcmaster.com/91263A163/", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    }
                }
            },
            FastenerSize.QUARTER_20 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "1/4-20 x 1/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A533", "url" : "https://www.mcmaster.com/91251A533/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "1/4-20 x 5/16 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91864A061", "url" : "https://www.mcmaster.com/91864A061/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "1/4-20 x 3/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A535", "url" : "https://www.mcmaster.com/91251A535/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "1/4-20 x 7/16 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91864A062", "url" : "https://www.mcmaster.com/91864A062/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "1/4-20 x 1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A537", "url" : "https://www.mcmaster.com/91251A537/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "1/4-20 x 9/16 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A538", "url" : "https://www.mcmaster.com/91251A538/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "1/4-20 x 5/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A539", "url" : "https://www.mcmaster.com/91251A539/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_6875 : { "standard" : { "name" : "1/4-20 x 11/16 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "90044A423", "url" : "https://www.mcmaster.com/90044A423/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "1/4-20 x 3/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A540", "url" : "https://www.mcmaster.com/91251A540/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "1/4-20 x 7/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A541", "url" : "https://www.mcmaster.com/91251A541/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "1/4-20 x 1 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A542", "url" : "https://www.mcmaster.com/91251A542/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "1/4-20 x 1-1/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A560", "url" : "https://www.mcmaster.com/91251A560/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "1/4-20 x 1-1/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A544", "url" : "https://www.mcmaster.com/91251A544/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "1/4-20 x 1-3/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A543", "url" : "https://www.mcmaster.com/91251A543/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "1/4-20 x 1-1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A546", "url" : "https://www.mcmaster.com/91251A546/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "1/4-20 x 1-1/2 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A123", "url" : "https://www.mcmaster.com/90044A123/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "1/4-20 x 1-5/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A527", "url" : "https://www.mcmaster.com/91251A527/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "1/4-20 x 1-3/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A548", "url" : "https://www.mcmaster.com/91251A548/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "1/4-20 x 1-3/4 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A124", "url" : "https://www.mcmaster.com/90044A124/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_875 : { "standard" : { "name" : "1/4-20 x 1-7/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "90044A424", "url" : "https://www.mcmaster.com/90044A424/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "1/4-20 x 2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A550", "url" : "https://www.mcmaster.com/91251A550/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "1/4-20 x 2 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A125", "url" : "https://www.mcmaster.com/90044A125/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "1/4-20 x 2-1/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A551", "url" : "https://www.mcmaster.com/91251A551/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "1/4-20 x 2-1/4 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A126", "url" : "https://www.mcmaster.com/90044A126/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2_375 : { "standard" : { "name" : "1/4-20 x 2-3/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "90044A425", "url" : "https://www.mcmaster.com/90044A425/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "1/4-20 x 2-1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A552", "url" : "https://www.mcmaster.com/91251A552/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "1/4-20 x 2-1/2 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A127", "url" : "https://www.mcmaster.com/90044A127/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2_625 : { "standard" : { "name" : "1/4-20 x 2-5/8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "90044A426", "url" : "https://www.mcmaster.com/90044A426/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "1/4-20 x 2-3/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A553", "url" : "https://www.mcmaster.com/91251A553/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "1/4-20 x 2-3/4 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A128", "url" : "https://www.mcmaster.com/90044A128/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "1/4-20 x 3 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A554", "url" : "https://www.mcmaster.com/91251A554/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "1/4-20 x 3 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A129", "url" : "https://www.mcmaster.com/90044A129/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_3_25 : { "standard" : { "name" : "1/4-20 x 3-1/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A555", "url" : "https://www.mcmaster.com/91251A555/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "1/4-20 x 3-1/4 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A526", "url" : "https://www.mcmaster.com/90044A526/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "1/4-20 x 3-1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A556", "url" : "https://www.mcmaster.com/91251A556/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "1/4-20 x 3-1/2 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A316", "url" : "https://www.mcmaster.com/90044A316/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_3_75 : { "standard" : { "name" : "1/4-20 x 3-3/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A087", "url" : "https://www.mcmaster.com/91251A087/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "1/4-20 x 3-3/4 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A527", "url" : "https://www.mcmaster.com/90044A527/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "1/4-20 x 4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A558", "url" : "https://www.mcmaster.com/91251A558/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "1/4-20 x 4 in Socket Head Screw (Fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "90044A131", "url" : "https://www.mcmaster.com/90044A131/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_4_25 : { "standard" : { "name" : "1/4-20 x 4-1/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A559", "url" : "https://www.mcmaster.com/91251A559/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4_5 : { "standard" : { "name" : "1/4-20 x 4-1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A089", "url" : "https://www.mcmaster.com/91251A089/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_5 : { "standard" : { "name" : "1/4-20 x 5 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A090", "url" : "https://www.mcmaster.com/91251A090/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_5_25 : { "standard" : { "name" : "1/4-20 x 5-1/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A293", "url" : "https://www.mcmaster.com/91251A293/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_5_5 : { "standard" : { "name" : "1/4-20 x 5-1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A093", "url" : "https://www.mcmaster.com/91251A093/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_5_75 : { "standard" : { "name" : "1/4-20 x 5-3/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A294", "url" : "https://www.mcmaster.com/91251A294/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_6 : { "standard" : { "name" : "1/4-20 x 6 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A095", "url" : "https://www.mcmaster.com/91251A095/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_6_25 : { "standard" : { "name" : "1/4-20 x 6-1/4 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A562", "url" : "https://www.mcmaster.com/91251A562/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_6_5 : { "standard" : { "name" : "1/4-20 x 6-1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A563", "url" : "https://www.mcmaster.com/91251A563/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_7 : { "standard" : { "name" : "1/4-20 x 7 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A908", "url" : "https://www.mcmaster.com/91251A908/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_7_5 : { "standard" : { "name" : "1/4-20 x 7-1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A923", "url" : "https://www.mcmaster.com/91251A923/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_8 : { "standard" : { "name" : "1/4-20 x 8 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91251A566", "url" : "https://www.mcmaster.com/91251A566/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_8_5 : { "standard" : { "name" : "1/4-20 x 8-1/2 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "90044A299", "url" : "https://www.mcmaster.com/90044A299/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_9 : { "standard" : { "name" : "1/4-20 x 9 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "90044A311", "url" : "https://www.mcmaster.com/90044A311/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_10 : { "standard" : { "name" : "1/4-20 x 10 in Socket Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "90044A312", "url" : "https://www.mcmaster.com/90044A312/", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "1/4-20 x 1/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A239", "url" : "https://www.mcmaster.com/90128A239/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "1/4-20 x 3/8 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A241", "url" : "https://www.mcmaster.com/90128A241/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "1/4-20 x 7/16 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A317", "url" : "https://www.mcmaster.com/90128A317/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "1/4-20 x 1/2 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A242", "url" : "https://www.mcmaster.com/90128A242/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "1/4-20 x 9/16 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A318", "url" : "https://www.mcmaster.com/90128A318/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "1/4-20 x 5/8 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A243", "url" : "https://www.mcmaster.com/90128A243/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "1/4-20 x 3/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A245", "url" : "https://www.mcmaster.com/90128A245/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "1/4-20 x 7/8 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A246", "url" : "https://www.mcmaster.com/90128A246/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "1/4-20 x 1 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A247", "url" : "https://www.mcmaster.com/90128A247/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "1/4-20 x 1-1/8 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A133", "url" : "https://www.mcmaster.com/90128A133/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "1/4-20 x 1-1/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A250", "url" : "https://www.mcmaster.com/90128A250/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "1/4-20 x 1-3/8 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A301", "url" : "https://www.mcmaster.com/90128A301/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "1/4-20 x 1-1/2 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A251", "url" : "https://www.mcmaster.com/90128A251/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "1/4-20 x 1-5/8 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A319", "url" : "https://www.mcmaster.com/90128A319/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "1/4-20 x 1-3/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A252", "url" : "https://www.mcmaster.com/90128A252/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "1/4-20 x 2 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A253", "url" : "https://www.mcmaster.com/90128A253/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "1/4-20 x 2-1/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A254", "url" : "https://www.mcmaster.com/90128A254/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "1/4-20 x 2-1/2 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A255", "url" : "https://www.mcmaster.com/90128A255/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "1/4-20 x 2-3/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A259", "url" : "https://www.mcmaster.com/90128A259/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "1/4-20 x 3 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A554", "url" : "https://www.mcmaster.com/90128A554/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3_25 : { "standard" : { "name" : "1/4-20 x 3-1/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A557", "url" : "https://www.mcmaster.com/90128A557/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "1/4-20 x 3-1/2 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A560", "url" : "https://www.mcmaster.com/90128A560/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3_75 : { "standard" : { "name" : "1/4-20 x 3-3/4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A563", "url" : "https://www.mcmaster.com/90128A563/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "1/4-20 x 4 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A566", "url" : "https://www.mcmaster.com/90128A566/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_4_5 : { "standard" : { "name" : "1/4-20 x 4-1/2 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A569", "url" : "https://www.mcmaster.com/90128A569/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_5 : { "standard" : { "name" : "1/4-20 x 5 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A572", "url" : "https://www.mcmaster.com/90128A572/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_5_5 : { "standard" : { "name" : "1/4-20 x 5-1/2 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A575", "url" : "https://www.mcmaster.com/90128A575/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_6 : { "standard" : { "name" : "1/4-20 x 6 in Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A577", "url" : "https://www.mcmaster.com/90128A577/", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    }
                },
                ScrewHead.BUTTON : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_1875 : { "standard" : { "name" : "1/4-20 x 3/16 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A521", "url" : "https://www.mcmaster.com/91255A521/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "1/4-20 x 1/4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A533", "url" : "https://www.mcmaster.com/91255A533/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "1/4-20 x 5/16 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A522", "url" : "https://www.mcmaster.com/91255A522/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "1/4-20 x 3/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A535", "url" : "https://www.mcmaster.com/91255A535/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "1/4-20 x 7/16 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A523", "url" : "https://www.mcmaster.com/91255A523/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "1/4-20 x 1/2 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A537", "url" : "https://www.mcmaster.com/91255A537/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "1/4-20 x 9/16 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A524", "url" : "https://www.mcmaster.com/91255A524/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "1/4-20 x 5/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A539", "url" : "https://www.mcmaster.com/91255A539/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "1/4-20 x 3/4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A540", "url" : "https://www.mcmaster.com/91255A540/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "1/4-20 x 7/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A541", "url" : "https://www.mcmaster.com/91255A541/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "1/4-20 x 1 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A542", "url" : "https://www.mcmaster.com/91255A542/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "1/4-20 x 1-1/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A525", "url" : "https://www.mcmaster.com/91255A525/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "1/4-20 x 1-1/4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A544", "url" : "https://www.mcmaster.com/91255A544/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "1/4-20 x 1-3/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A526", "url" : "https://www.mcmaster.com/91255A526/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "1/4-20 x 1-1/2 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A546", "url" : "https://www.mcmaster.com/91255A546/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "1/4-20 x 1-5/8 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A527", "url" : "https://www.mcmaster.com/91255A527/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "1/4-20 x 1-3/4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A548", "url" : "https://www.mcmaster.com/91255A548/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "1/4-20 x 2 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A545", "url" : "https://www.mcmaster.com/91255A545/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "1/4-20 x 2-1/4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A528", "url" : "https://www.mcmaster.com/91255A528/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "1/4-20 x 2-1/2 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A547", "url" : "https://www.mcmaster.com/91255A547/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "1/4-20 x 2-3/4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A529", "url" : "https://www.mcmaster.com/91255A529/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "1/4-20 x 3 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A549", "url" : "https://www.mcmaster.com/91255A549/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3_25 : { "standard" : { "name" : "1/4-20 x 3-1/4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A819", "url" : "https://www.mcmaster.com/91255A819/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "1/4-20 x 3-1/2 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A531", "url" : "https://www.mcmaster.com/91255A531/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "1/4-20 x 4 in Button Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91255A532", "url" : "https://www.mcmaster.com/91255A532/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "1/4-20 x 1/4 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A371", "url" : "https://www.mcmaster.com/91306A371/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "1/4-20 x 5/16 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A278", "url" : "https://www.mcmaster.com/91306A278/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "1/4-20 x 3/8 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A373", "url" : "https://www.mcmaster.com/91306A373/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "1/4-20 x 1/2 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A375", "url" : "https://www.mcmaster.com/91306A375/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "1/4-20 x 5/8 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A377", "url" : "https://www.mcmaster.com/91306A377/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "1/4-20 x 3/4 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A379", "url" : "https://www.mcmaster.com/91306A379/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "1/4-20 x 7/8 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A279", "url" : "https://www.mcmaster.com/91306A279/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "1/4-20 x 1 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A383", "url" : "https://www.mcmaster.com/91306A383/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "1/4-20 x 1-1/4 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A280", "url" : "https://www.mcmaster.com/91306A280/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "1/4-20 x 1-1/2 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A384", "url" : "https://www.mcmaster.com/91306A384/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "1/4-20 x 1-3/4 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A281", "url" : "https://www.mcmaster.com/91306A281/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "1/4-20 x 2 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A282", "url" : "https://www.mcmaster.com/91306A282/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "1/4-20 x 2-1/2 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A716", "url" : "https://www.mcmaster.com/91306A716/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "1/4-20 x 3 in Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A717", "url" : "https://www.mcmaster.com/91306A717/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } }
                    }
                },
                ScrewHead.FLAT : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "1/4-20 x 1/4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A533", "url" : "https://www.mcmaster.com/91253A533/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "1/4-20 x 3/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A535", "url" : "https://www.mcmaster.com/91253A535/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_4375 : { "standard" : { "name" : "1/4-20 x 7/16 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A288", "url" : "https://www.mcmaster.com/91253A288/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "1/4-20 x 1/2 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A537", "url" : "https://www.mcmaster.com/91253A537/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5625 : { "standard" : { "name" : "1/4-20 x 9/16 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A289", "url" : "https://www.mcmaster.com/91253A289/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "1/4-20 x 5/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A539", "url" : "https://www.mcmaster.com/91253A539/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "1/4-20 x 3/4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A540", "url" : "https://www.mcmaster.com/91253A540/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "1/4-20 x 7/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A536", "url" : "https://www.mcmaster.com/91253A536/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "1/4-20 x 1 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A542", "url" : "https://www.mcmaster.com/91253A542/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "1/4-20 x 1-1/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A291", "url" : "https://www.mcmaster.com/91253A291/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "1/4-20 x 1-1/4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A544", "url" : "https://www.mcmaster.com/91253A544/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "1/4-20 x 1-3/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A545", "url" : "https://www.mcmaster.com/91253A545/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "1/4-20 x 1-1/2 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A546", "url" : "https://www.mcmaster.com/91253A546/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "1/4-20 x 1-5/8 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A292", "url" : "https://www.mcmaster.com/91253A292/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "1/4-20 x 1-3/4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A548", "url" : "https://www.mcmaster.com/91253A548/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "1/4-20 x 2 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A550", "url" : "https://www.mcmaster.com/91253A550/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "1/4-20 x 2-1/4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A554", "url" : "https://www.mcmaster.com/91253A554/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "1/4-20 x 2-1/2 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A556", "url" : "https://www.mcmaster.com/91253A556/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "1/4-20 x 2-3/4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A558", "url" : "https://www.mcmaster.com/91253A558/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "1/4-20 x 3 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A560", "url" : "https://www.mcmaster.com/91253A560/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3_25 : { "standard" : { "name" : "1/4-20 x 3-1/4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A562", "url" : "https://www.mcmaster.com/91253A562/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "1/4-20 x 3-1/2 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A564", "url" : "https://www.mcmaster.com/91253A564/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "1/4-20 x 4 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A566", "url" : "https://www.mcmaster.com/91253A566/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_5 : { "standard" : { "name" : "1/4-20 x 5 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A477", "url" : "https://www.mcmaster.com/91253A477/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_6 : { "standard" : { "name" : "1/4-20 x 6 in Flat Head Screw", "vendor" : "McMaster-Carr", "partNumber" : "91253A480", "url" : "https://www.mcmaster.com/91253A480/", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "1/4-20 x 3/8 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A551", "url" : "https://www.mcmaster.com/91263A551/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "1/4-20 x 1/2 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A553", "url" : "https://www.mcmaster.com/91263A553/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "1/4-20 x 5/8 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A556", "url" : "https://www.mcmaster.com/91263A556/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "1/4-20 x 3/4 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A559", "url" : "https://www.mcmaster.com/91263A559/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "1/4-20 x 7/8 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A560", "url" : "https://www.mcmaster.com/91263A560/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "1/4-20 x 1 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A562", "url" : "https://www.mcmaster.com/91263A562/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "1/4-20 x 1-1/8 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A166", "url" : "https://www.mcmaster.com/91263A166/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "1/4-20 x 1-1/4 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A563", "url" : "https://www.mcmaster.com/91263A563/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "1/4-20 x 1-1/2 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A564", "url" : "https://www.mcmaster.com/91263A564/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "1/4-20 x 1-3/4 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A565", "url" : "https://www.mcmaster.com/91263A565/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "1/4-20 x 2 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A566", "url" : "https://www.mcmaster.com/91263A566/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "1/4-20 x 2-1/4 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A567", "url" : "https://www.mcmaster.com/91263A567/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "1/4-20 x 2-1/2 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A568", "url" : "https://www.mcmaster.com/91263A568/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "1/4-20 x 2-3/4 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A569", "url" : "https://www.mcmaster.com/91263A569/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "1/4-20 x 3 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A570", "url" : "https://www.mcmaster.com/91263A570/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "1/4-20 x 3-1/2 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A169", "url" : "https://www.mcmaster.com/91263A169/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "1/4-20 x 4 in Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A172", "url" : "https://www.mcmaster.com/91263A172/", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    }
                }
            },
            FastenerSize.M3 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.STAINLESS : {
                        ScrewLength.MM_3 : { "standard" : { "name" : "M3 x 3 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "90751A173", "url" : "https://www.mcmaster.com/90751A173/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_4 : { "standard" : { "name" : "M3 x 4 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A109", "url" : "https://www.mcmaster.com/91292A109/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_5 : { "standard" : { "name" : "M3 x 5 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A110", "url" : "https://www.mcmaster.com/91292A110/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M3 x 6 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A111", "url" : "https://www.mcmaster.com/91292A111/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M3 x 8 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A112", "url" : "https://www.mcmaster.com/91292A112/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M3 x 10 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A113", "url" : "https://www.mcmaster.com/91292A113/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M3 x 12 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A114", "url" : "https://www.mcmaster.com/91292A114/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M3 x 14 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A027", "url" : "https://www.mcmaster.com/91292A027/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M3 x 15 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A346", "url" : "https://www.mcmaster.com/91292A346/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M3 x 16 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A115", "url" : "https://www.mcmaster.com/91292A115/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M3 x 18 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A029", "url" : "https://www.mcmaster.com/91292A029/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M3 x 20 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A123", "url" : "https://www.mcmaster.com/91292A123/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M3 x 22 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A801", "url" : "https://www.mcmaster.com/91292A801/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M3 x 25 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A020", "url" : "https://www.mcmaster.com/91292A020/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M3 x 30 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A022", "url" : "https://www.mcmaster.com/91292A022/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M3 x 35 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A033", "url" : "https://www.mcmaster.com/91292A033/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M3 x 40 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A024", "url" : "https://www.mcmaster.com/91292A024/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M3 x 45 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A025", "url" : "https://www.mcmaster.com/91292A025/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M3 x 50 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A026", "url" : "https://www.mcmaster.com/91292A026/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M3 x 55 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A314", "url" : "https://www.mcmaster.com/91292A314/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_60 : { "standard" : { "name" : "M3 x 60 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A267", "url" : "https://www.mcmaster.com/91292A267/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_65 : { "standard" : { "name" : "M3 x 65 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A315", "url" : "https://www.mcmaster.com/91292A315/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_70 : { "standard" : { "name" : "M3 x 70 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A316", "url" : "https://www.mcmaster.com/91292A316/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    },
                    ScrewFinish.BLACK : {
                        ScrewLength.MM_4 : { "standard" : { "name" : "M3 x 4 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A109", "url" : "https://www.mcmaster.com/91290A109/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_5 : { "standard" : { "name" : "M3 x 5 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A110", "url" : "https://www.mcmaster.com/91290A110/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M3 x 6 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A111", "url" : "https://www.mcmaster.com/91290A111/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M3 x 8 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A400", "url" : "https://www.mcmaster.com/91290A400/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M3 x 10 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A115", "url" : "https://www.mcmaster.com/91290A115/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M3 x 12 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A500", "url" : "https://www.mcmaster.com/91290A500/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M3 x 14 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A600", "url" : "https://www.mcmaster.com/91290A600/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M3 x 15 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A572", "url" : "https://www.mcmaster.com/91290A572/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M3 x 16 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A120", "url" : "https://www.mcmaster.com/91290A120/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M3 x 18 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A121", "url" : "https://www.mcmaster.com/91290A121/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M3 x 20 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A123", "url" : "https://www.mcmaster.com/91290A123/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M3 x 22 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A124", "url" : "https://www.mcmaster.com/91290A124/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M3 x 25 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A125", "url" : "https://www.mcmaster.com/91290A125/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M3 x 30 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A130", "url" : "https://www.mcmaster.com/91290A130/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "M3 x 30 mm Socket Head Screw (Black, fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "91290A171", "url" : "https://www.mcmaster.com/91290A171/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M3 x 35 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A135", "url" : "https://www.mcmaster.com/91290A135/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M3 x 40 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A136", "url" : "https://www.mcmaster.com/91290A136/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M3 x 45 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A079", "url" : "https://www.mcmaster.com/91290A079/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M3 x 50 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A137", "url" : "https://www.mcmaster.com/91290A137/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M3 x 55 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A573", "url" : "https://www.mcmaster.com/91290A573/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_60 : { "standard" : { "name" : "M3 x 60 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A181", "url" : "https://www.mcmaster.com/91290A181/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_70 : { "standard" : { "name" : "M3 x 70 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A297", "url" : "https://www.mcmaster.com/91290A297/", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.MM_5 : { "standard" : { "name" : "M3 x 5 mm Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A187", "url" : "https://www.mcmaster.com/90128A187/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M3 x 10 mm Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "95263A134", "url" : "https://www.mcmaster.com/95263A134/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M3 x 12 mm Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "95263A146", "url" : "https://www.mcmaster.com/95263A146/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M3 x 15 mm Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A331", "url" : "https://www.mcmaster.com/90128A331/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M3 x 16 mm Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "95263A158", "url" : "https://www.mcmaster.com/95263A158/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M3 x 20 mm Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A204", "url" : "https://www.mcmaster.com/90128A204/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M3 x 25 mm Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A205", "url" : "https://www.mcmaster.com/90128A205/", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    }
                },
                ScrewHead.BUTTON : {
                    ScrewFinish.STAINLESS : {
                        ScrewLength.MM_3 : { "standard" : { "name" : "M3 x 3 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A287", "url" : "https://www.mcmaster.com/92095A287/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_4 : { "standard" : { "name" : "M3 x 4 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A471", "url" : "https://www.mcmaster.com/92095A471/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_5 : { "standard" : { "name" : "M3 x 5 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A177", "url" : "https://www.mcmaster.com/92095A177/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M3 x 6 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A179", "url" : "https://www.mcmaster.com/92095A179/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M3 x 8 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A181", "url" : "https://www.mcmaster.com/92095A181/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M3 x 10 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A182", "url" : "https://www.mcmaster.com/92095A182/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M3 x 12 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A183", "url" : "https://www.mcmaster.com/92095A183/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M3 x 14 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A168", "url" : "https://www.mcmaster.com/92095A168/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M3 x 15 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A119", "url" : "https://www.mcmaster.com/92095A119/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M3 x 16 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A184", "url" : "https://www.mcmaster.com/92095A184/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M3 x 18 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A472", "url" : "https://www.mcmaster.com/92095A472/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M3 x 20 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A185", "url" : "https://www.mcmaster.com/92095A185/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M3 x 22 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A473", "url" : "https://www.mcmaster.com/92095A473/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M3 x 25 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A186", "url" : "https://www.mcmaster.com/92095A186/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M3 x 30 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A187", "url" : "https://www.mcmaster.com/92095A187/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M3 x 35 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A201", "url" : "https://www.mcmaster.com/92095A201/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M3 x 40 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A203", "url" : "https://www.mcmaster.com/92095A203/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M3 x 45 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A474", "url" : "https://www.mcmaster.com/92095A474/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M3 x 50 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A475", "url" : "https://www.mcmaster.com/92095A475/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M3 x 55 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A120", "url" : "https://www.mcmaster.com/92095A120/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.MM_4 : { "standard" : { "name" : "M3 x 4 mm Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A721", "url" : "https://www.mcmaster.com/91306A721/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_5 : { "standard" : { "name" : "M3 x 5 mm Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A655", "url" : "https://www.mcmaster.com/91306A655/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M3 x 6 mm Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A656", "url" : "https://www.mcmaster.com/91306A656/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M3 x 8 mm Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A657", "url" : "https://www.mcmaster.com/91306A657/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M3 x 10 mm Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A722", "url" : "https://www.mcmaster.com/91306A722/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M3 x 12 mm Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A658", "url" : "https://www.mcmaster.com/91306A658/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M3 x 14 mm Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A723", "url" : "https://www.mcmaster.com/91306A723/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M3 x 16 mm Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A724", "url" : "https://www.mcmaster.com/91306A724/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M3 x 30 mm Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A725", "url" : "https://www.mcmaster.com/91306A725/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } }
                    },
                    ScrewFinish.BLACK : {
                        ScrewLength.MM_4 : { "standard" : { "name" : "M3 x 4 mm Button Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91239A109", "url" : "https://www.mcmaster.com/91239A109/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_5 : { "standard" : { "name" : "M3 x 5 mm Button Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91239A110", "url" : "https://www.mcmaster.com/91239A110/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M3 x 12 mm Button Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91239A117", "url" : "https://www.mcmaster.com/91239A117/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M3 x 14 mm Button Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91239A118", "url" : "https://www.mcmaster.com/91239A118/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M3 x 15 mm Button Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91239A811", "url" : "https://www.mcmaster.com/91239A811/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M3 x 16 mm Button Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91239A120", "url" : "https://www.mcmaster.com/91239A120/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M3 x 18 mm Button Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91239A121", "url" : "https://www.mcmaster.com/91239A121/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M3 x 25 mm Button Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91239A126", "url" : "https://www.mcmaster.com/91239A126/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M3 x 30 mm Button Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91239A127", "url" : "https://www.mcmaster.com/91239A127/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M3 x 35 mm Button Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91239A128", "url" : "https://www.mcmaster.com/91239A128/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } }
                    }
                },
                ScrewHead.FLAT : {
                    ScrewFinish.STAINLESS : {
                        ScrewLength.MM_4 : { "standard" : { "name" : "M3 x 4 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A127", "url" : "https://www.mcmaster.com/92125A127/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_5 : { "standard" : { "name" : "M3 x 5 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A125", "url" : "https://www.mcmaster.com/92125A125/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M3 x 6 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A126", "url" : "https://www.mcmaster.com/92125A126/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M3 x 8 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A128", "url" : "https://www.mcmaster.com/92125A128/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M3 x 10 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A130", "url" : "https://www.mcmaster.com/92125A130/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M3 x 12 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A132", "url" : "https://www.mcmaster.com/92125A132/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M3 x 14 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A133", "url" : "https://www.mcmaster.com/92125A133/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M3 x 15 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A103", "url" : "https://www.mcmaster.com/92125A103/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M3 x 16 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A134", "url" : "https://www.mcmaster.com/92125A134/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M3 x 18 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A135", "url" : "https://www.mcmaster.com/92125A135/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M3 x 20 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A136", "url" : "https://www.mcmaster.com/92125A136/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M3 x 22 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A371", "url" : "https://www.mcmaster.com/92125A371/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M3 x 25 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A138", "url" : "https://www.mcmaster.com/92125A138/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M3 x 30 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A140", "url" : "https://www.mcmaster.com/92125A140/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M3 x 35 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A141", "url" : "https://www.mcmaster.com/92125A141/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M3 x 40 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A150", "url" : "https://www.mcmaster.com/92125A150/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M3 x 45 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A372", "url" : "https://www.mcmaster.com/92125A372/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M3 x 50 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A151", "url" : "https://www.mcmaster.com/92125A151/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.MM_5 : { "standard" : { "name" : "M3 x 5 mm Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A821", "url" : "https://www.mcmaster.com/91263A821/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M3 x 6 mm Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A822", "url" : "https://www.mcmaster.com/91263A822/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M3 x 8 mm Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A823", "url" : "https://www.mcmaster.com/91263A823/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M3 x 10 mm Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A824", "url" : "https://www.mcmaster.com/91263A824/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M3 x 12 mm Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A825", "url" : "https://www.mcmaster.com/91263A825/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M3 x 14 mm Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A863", "url" : "https://www.mcmaster.com/91263A863/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M3 x 16 mm Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A864", "url" : "https://www.mcmaster.com/91263A864/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M3 x 18 mm Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A865", "url" : "https://www.mcmaster.com/91263A865/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M3 x 20 mm Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A866", "url" : "https://www.mcmaster.com/91263A866/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M3 x 22 mm Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A867", "url" : "https://www.mcmaster.com/91263A867/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M3 x 25 mm Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A868", "url" : "https://www.mcmaster.com/91263A868/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } }
                    },
                    ScrewFinish.BLACK : {
                        ScrewLength.MM_5 : { "standard" : { "name" : "M3 x 5 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A125", "url" : "https://www.mcmaster.com/91294A125/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M3 x 6 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A126", "url" : "https://www.mcmaster.com/91294A126/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M3 x 8 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A128", "url" : "https://www.mcmaster.com/91294A128/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M3 x 10 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A130", "url" : "https://www.mcmaster.com/91294A130/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M3 x 12 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A132", "url" : "https://www.mcmaster.com/91294A132/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M3 x 14 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A133", "url" : "https://www.mcmaster.com/91294A133/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M3 x 16 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A134", "url" : "https://www.mcmaster.com/91294A134/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M3 x 18 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A135", "url" : "https://www.mcmaster.com/91294A135/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M3 x 20 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A136", "url" : "https://www.mcmaster.com/91294A136/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M3 x 22 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A137", "url" : "https://www.mcmaster.com/91294A137/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M3 x 25 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A138", "url" : "https://www.mcmaster.com/91294A138/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M3 x 30 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A141", "url" : "https://www.mcmaster.com/91294A141/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M3 x 35 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A536", "url" : "https://www.mcmaster.com/91294A536/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } }
                    }
                }
            },
            FastenerSize.M4 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.STAINLESS : {
                        ScrewLength.MM_4 : { "standard" : { "name" : "M4 x 4 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A023", "url" : "https://www.mcmaster.com/91292A023/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_5 : { "standard" : { "name" : "M4 x 5 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A105", "url" : "https://www.mcmaster.com/91292A105/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M4 x 6 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A107", "url" : "https://www.mcmaster.com/91292A107/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M4 x 8 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A108", "url" : "https://www.mcmaster.com/91292A108/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A116", "url" : "https://www.mcmaster.com/91292A116/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M4 x 12 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A117", "url" : "https://www.mcmaster.com/91292A117/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M4 x 14 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A038", "url" : "https://www.mcmaster.com/91292A038/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M4 x 15 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "90751A177", "url" : "https://www.mcmaster.com/90751A177/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M4 x 16 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A118", "url" : "https://www.mcmaster.com/91292A118/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M4 x 18 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A043", "url" : "https://www.mcmaster.com/91292A043/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M4 x 20 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A121", "url" : "https://www.mcmaster.com/91292A121/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M4 x 22 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A806", "url" : "https://www.mcmaster.com/91292A806/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M4 x 25 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A122", "url" : "https://www.mcmaster.com/91292A122/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M4 x 30 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A130", "url" : "https://www.mcmaster.com/91292A130/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M4 x 35 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A131", "url" : "https://www.mcmaster.com/91292A131/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M4 x 40 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A132", "url" : "https://www.mcmaster.com/91292A132/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M4 x 45 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A133", "url" : "https://www.mcmaster.com/91292A133/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M4 x 50 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A140", "url" : "https://www.mcmaster.com/91292A140/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M4 x 55 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A268", "url" : "https://www.mcmaster.com/91292A268/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_60 : { "standard" : { "name" : "M4 x 60 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A048", "url" : "https://www.mcmaster.com/91292A048/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_65 : { "standard" : { "name" : "M4 x 65 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A317", "url" : "https://www.mcmaster.com/91292A317/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_70 : { "standard" : { "name" : "M4 x 70 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A269", "url" : "https://www.mcmaster.com/91292A269/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_75 : { "standard" : { "name" : "M4 x 75 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A318", "url" : "https://www.mcmaster.com/91292A318/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_80 : { "standard" : { "name" : "M4 x 80 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A271", "url" : "https://www.mcmaster.com/91292A271/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_85 : { "standard" : { "name" : "M4 x 85 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A838", "url" : "https://www.mcmaster.com/91292A838/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_90 : { "standard" : { "name" : "M4 x 90 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A319", "url" : "https://www.mcmaster.com/91292A319/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_100 : { "standard" : { "name" : "M4 x 100 mm Socket Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91292A039", "url" : "https://www.mcmaster.com/91292A039/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.MM_5 : { "standard" : { "name" : "M4 x 5 mm Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A207", "url" : "https://www.mcmaster.com/90128A207/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M4 x 6 mm Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A208", "url" : "https://www.mcmaster.com/90128A208/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M4 x 8 mm Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A211", "url" : "https://www.mcmaster.com/90128A211/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A212", "url" : "https://www.mcmaster.com/90128A212/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M4 x 12 mm Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A214", "url" : "https://www.mcmaster.com/90128A214/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M4 x 15 mm Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A332", "url" : "https://www.mcmaster.com/90128A332/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M4 x 16 mm Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A215", "url" : "https://www.mcmaster.com/90128A215/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M4 x 20 mm Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A216", "url" : "https://www.mcmaster.com/90128A216/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M4 x 22 mm Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A333", "url" : "https://www.mcmaster.com/90128A333/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M4 x 25 mm Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A217", "url" : "https://www.mcmaster.com/90128A217/", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M4 x 30 mm Socket Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "90128A219", "url" : "https://www.mcmaster.com/90128A219/", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.BLACK : {
                        ScrewLength.MM_5 : { "standard" : { "name" : "M4 x 5 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A138", "url" : "https://www.mcmaster.com/91290A138/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M4 x 6 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A139", "url" : "https://www.mcmaster.com/91290A139/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M4 x 8 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A140", "url" : "https://www.mcmaster.com/91290A140/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A144", "url" : "https://www.mcmaster.com/91290A144/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M4 x 12 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A148", "url" : "https://www.mcmaster.com/91290A148/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M4 x 14 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A150", "url" : "https://www.mcmaster.com/91290A150/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M4 x 15 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A306", "url" : "https://www.mcmaster.com/91290A306/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M4 x 16 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A154", "url" : "https://www.mcmaster.com/91290A154/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M4 x 18 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A164", "url" : "https://www.mcmaster.com/91290A164/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M4 x 20 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A168", "url" : "https://www.mcmaster.com/91290A168/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M4 x 22 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A631", "url" : "https://www.mcmaster.com/91290A631/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M4 x 25 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A637", "url" : "https://www.mcmaster.com/91290A637/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M4 x 30 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A639", "url" : "https://www.mcmaster.com/91290A639/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "M4 x 30 mm Socket Head Screw (Black, fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "91290A172", "url" : "https://www.mcmaster.com/91290A172/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M4 x 35 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A641", "url" : "https://www.mcmaster.com/91290A641/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "M4 x 35 mm Socket Head Screw (Black, fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "91290A173", "url" : "https://www.mcmaster.com/91290A173/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M4 x 40 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A184", "url" : "https://www.mcmaster.com/91290A184/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "M4 x 40 mm Socket Head Screw (Black, fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "91290A174", "url" : "https://www.mcmaster.com/91290A174/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M4 x 45 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A145", "url" : "https://www.mcmaster.com/91290A145/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "M4 x 45 mm Socket Head Screw (Black, fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "91290A175", "url" : "https://www.mcmaster.com/91290A175/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M4 x 50 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A186", "url" : "https://www.mcmaster.com/91290A186/", "material" : STEEL, "appearance" : BLACK }, "fullThread" : { "name" : "M4 x 50 mm Socket Head Screw (Black, fully threaded)", "vendor" : "McMaster-Carr", "partNumber" : "91290A193", "url" : "https://www.mcmaster.com/91290A193/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M4 x 55 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A645", "url" : "https://www.mcmaster.com/91290A645/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_60 : { "standard" : { "name" : "M4 x 60 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A647", "url" : "https://www.mcmaster.com/91290A647/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_65 : { "standard" : { "name" : "M4 x 65 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A083", "url" : "https://www.mcmaster.com/91290A083/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_70 : { "standard" : { "name" : "M4 x 70 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A651", "url" : "https://www.mcmaster.com/91290A651/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_75 : { "standard" : { "name" : "M4 x 75 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A085", "url" : "https://www.mcmaster.com/91290A085/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_80 : { "standard" : { "name" : "M4 x 80 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A653", "url" : "https://www.mcmaster.com/91290A653/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_85 : { "standard" : { "name" : "M4 x 85 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A574", "url" : "https://www.mcmaster.com/91290A574/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_90 : { "standard" : { "name" : "M4 x 90 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A183", "url" : "https://www.mcmaster.com/91290A183/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_100 : { "standard" : { "name" : "M4 x 100 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A185", "url" : "https://www.mcmaster.com/91290A185/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.MM_110 : { "standard" : { "name" : "M4 x 110 mm Socket Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91290A575", "url" : "https://www.mcmaster.com/91290A575/", "material" : STEEL, "appearance" : BLACK } }
                    }
                },
                ScrewHead.BUTTON : {
                    ScrewFinish.STAINLESS : {
                        ScrewLength.MM_4 : { "standard" : { "name" : "M4 x 4 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A476", "url" : "https://www.mcmaster.com/92095A476/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_5 : { "standard" : { "name" : "M4 x 5 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A477", "url" : "https://www.mcmaster.com/92095A477/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M4 x 6 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A188", "url" : "https://www.mcmaster.com/92095A188/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M4 x 8 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A189", "url" : "https://www.mcmaster.com/92095A189/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A190", "url" : "https://www.mcmaster.com/92095A190/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M4 x 12 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A192", "url" : "https://www.mcmaster.com/92095A192/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M4 x 14 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A193", "url" : "https://www.mcmaster.com/92095A193/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M4 x 15 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A125", "url" : "https://www.mcmaster.com/92095A125/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M4 x 16 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A194", "url" : "https://www.mcmaster.com/92095A194/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M4 x 18 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A478", "url" : "https://www.mcmaster.com/92095A478/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M4 x 20 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A196", "url" : "https://www.mcmaster.com/92095A196/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M4 x 22 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A479", "url" : "https://www.mcmaster.com/92095A479/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M4 x 25 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A197", "url" : "https://www.mcmaster.com/92095A197/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M4 x 30 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A198", "url" : "https://www.mcmaster.com/92095A198/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M4 x 35 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A199", "url" : "https://www.mcmaster.com/92095A199/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M4 x 40 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A200", "url" : "https://www.mcmaster.com/92095A200/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M4 x 45 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A205", "url" : "https://www.mcmaster.com/92095A205/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M4 x 50 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A209", "url" : "https://www.mcmaster.com/92095A209/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M4 x 55 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A330", "url" : "https://www.mcmaster.com/92095A330/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_60 : { "standard" : { "name" : "M4 x 60 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A480", "url" : "https://www.mcmaster.com/92095A480/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_65 : { "standard" : { "name" : "M4 x 65 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A126", "url" : "https://www.mcmaster.com/92095A126/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_70 : { "standard" : { "name" : "M4 x 70 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A172", "url" : "https://www.mcmaster.com/92095A172/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_80 : { "standard" : { "name" : "M4 x 80 mm Button Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92095A173", "url" : "https://www.mcmaster.com/92095A173/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.MM_5 : { "standard" : { "name" : "M4 x 5 mm Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A726", "url" : "https://www.mcmaster.com/91306A726/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M4 x 6 mm Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A659", "url" : "https://www.mcmaster.com/91306A659/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M4 x 8 mm Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A660", "url" : "https://www.mcmaster.com/91306A660/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A727", "url" : "https://www.mcmaster.com/91306A727/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M4 x 12 mm Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A661", "url" : "https://www.mcmaster.com/91306A661/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M4 x 14 mm Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A728", "url" : "https://www.mcmaster.com/91306A728/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M4 x 16 mm Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A662", "url" : "https://www.mcmaster.com/91306A662/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M4 x 20 mm Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A663", "url" : "https://www.mcmaster.com/91306A663/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M4 x 30 mm Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A729", "url" : "https://www.mcmaster.com/91306A729/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M4 x 35 mm Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A731", "url" : "https://www.mcmaster.com/91306A731/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M4 x 50 mm Button Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91306A732", "url" : "https://www.mcmaster.com/91306A732/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } }
                    },
                    ScrewFinish.BLACK : {
                        ScrewLength.MM_5 : { "standard" : { "name" : "M4 x 5 mm Button Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91239A136", "url" : "https://www.mcmaster.com/91239A136/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M4 x 8 mm Button Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91239A140", "url" : "https://www.mcmaster.com/91239A140/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Button Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91239A144", "url" : "https://www.mcmaster.com/91239A144/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M4 x 12 mm Button Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91239A148", "url" : "https://www.mcmaster.com/91239A148/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M4 x 14 mm Button Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91239A149", "url" : "https://www.mcmaster.com/91239A149/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M4 x 16 mm Button Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91239A150", "url" : "https://www.mcmaster.com/91239A150/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M4 x 18 mm Button Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91239A151", "url" : "https://www.mcmaster.com/91239A151/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M4 x 20 mm Button Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91239A152", "url" : "https://www.mcmaster.com/91239A152/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M4 x 25 mm Button Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91239A154", "url" : "https://www.mcmaster.com/91239A154/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M4 x 30 mm Button Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91239A156", "url" : "https://www.mcmaster.com/91239A156/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M4 x 35 mm Button Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91239A158", "url" : "https://www.mcmaster.com/91239A158/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M4 x 40 mm Button Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91239A160", "url" : "https://www.mcmaster.com/91239A160/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } }
                    }
                },
                ScrewHead.FLAT : {
                    ScrewFinish.STAINLESS : {
                        ScrewLength.MM_5 : { "standard" : { "name" : "M4 x 5 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A185", "url" : "https://www.mcmaster.com/92125A185/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M4 x 6 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A186", "url" : "https://www.mcmaster.com/92125A186/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M4 x 8 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A188", "url" : "https://www.mcmaster.com/92125A188/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A190", "url" : "https://www.mcmaster.com/92125A190/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M4 x 12 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A192", "url" : "https://www.mcmaster.com/92125A192/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M4 x 14 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A193", "url" : "https://www.mcmaster.com/92125A193/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_15 : { "standard" : { "name" : "M4 x 15 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A104", "url" : "https://www.mcmaster.com/92125A104/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M4 x 16 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A194", "url" : "https://www.mcmaster.com/92125A194/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M4 x 18 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A196", "url" : "https://www.mcmaster.com/92125A196/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M4 x 20 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A198", "url" : "https://www.mcmaster.com/92125A198/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M4 x 22 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A201", "url" : "https://www.mcmaster.com/92125A201/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M4 x 25 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A202", "url" : "https://www.mcmaster.com/92125A202/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M4 x 30 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A203", "url" : "https://www.mcmaster.com/92125A203/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M4 x 35 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A204", "url" : "https://www.mcmaster.com/92125A204/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M4 x 40 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A205", "url" : "https://www.mcmaster.com/92125A205/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M4 x 45 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A207", "url" : "https://www.mcmaster.com/92125A207/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M4 x 50 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A209", "url" : "https://www.mcmaster.com/92125A209/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M4 x 55 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A373", "url" : "https://www.mcmaster.com/92125A373/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_60 : { "standard" : { "name" : "M4 x 60 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A221", "url" : "https://www.mcmaster.com/92125A221/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_65 : { "standard" : { "name" : "M4 x 65 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A105", "url" : "https://www.mcmaster.com/92125A105/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_70 : { "standard" : { "name" : "M4 x 70 mm Flat Head Screw (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92125A106", "url" : "https://www.mcmaster.com/92125A106/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY, "fullyThreaded" : true } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.MM_6 : { "standard" : { "name" : "M4 x 6 mm Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A826", "url" : "https://www.mcmaster.com/91263A826/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M4 x 8 mm Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A827", "url" : "https://www.mcmaster.com/91263A827/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A828", "url" : "https://www.mcmaster.com/91263A828/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M4 x 12 mm Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A829", "url" : "https://www.mcmaster.com/91263A829/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M4 x 16 mm Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A830", "url" : "https://www.mcmaster.com/91263A830/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M4 x 18 mm Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A869", "url" : "https://www.mcmaster.com/91263A869/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M4 x 20 mm Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A871", "url" : "https://www.mcmaster.com/91263A871/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M4 x 25 mm Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A872", "url" : "https://www.mcmaster.com/91263A872/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M4 x 30 mm Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A873", "url" : "https://www.mcmaster.com/91263A873/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M4 x 35 mm Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A874", "url" : "https://www.mcmaster.com/91263A874/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M4 x 40 mm Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A875", "url" : "https://www.mcmaster.com/91263A875/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M4 x 45 mm Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A876", "url" : "https://www.mcmaster.com/91263A876/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M4 x 50 mm Flat Head Screw (Zinc plated)", "vendor" : "McMaster-Carr", "partNumber" : "91263A877", "url" : "https://www.mcmaster.com/91263A877/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } }
                    },
                    ScrewFinish.BLACK : {
                        ScrewLength.MM_6 : { "standard" : { "name" : "M4 x 6 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A186", "url" : "https://www.mcmaster.com/91294A186/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M4 x 8 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A188", "url" : "https://www.mcmaster.com/91294A188/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A190", "url" : "https://www.mcmaster.com/91294A190/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M4 x 12 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A192", "url" : "https://www.mcmaster.com/91294A192/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M4 x 14 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A193", "url" : "https://www.mcmaster.com/91294A193/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M4 x 16 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A194", "url" : "https://www.mcmaster.com/91294A194/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M4 x 18 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A195", "url" : "https://www.mcmaster.com/91294A195/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M4 x 20 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A196", "url" : "https://www.mcmaster.com/91294A196/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M4 x 22 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A197", "url" : "https://www.mcmaster.com/91294A197/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M4 x 25 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A198", "url" : "https://www.mcmaster.com/91294A198/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M4 x 30 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A200", "url" : "https://www.mcmaster.com/91294A200/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M4 x 35 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A202", "url" : "https://www.mcmaster.com/91294A202/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M4 x 40 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A204", "url" : "https://www.mcmaster.com/91294A204/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M4 x 45 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A484", "url" : "https://www.mcmaster.com/91294A484/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M4 x 50 mm Flat Head Screw (Black)", "vendor" : "McMaster-Carr", "partNumber" : "91294A537", "url" : "https://www.mcmaster.com/91294A537/", "material" : STEEL, "appearance" : BLACK, "fullyThreaded" : true } }
                    }
                }
            }
        },
        FastenerVendor.REV : {
            FastenerSize.NO_10_32 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#10-32 x 1/4 in Socket Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2910-PK50", "url" : "https://www.revrobotics.com/10-32-Socket-Head-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#10-32 x 5/16 in Socket Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2911-PK50", "url" : "https://www.revrobotics.com/10-32-Socket-Head-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Socket Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2912-PK50", "url" : "https://www.revrobotics.com/10-32-Socket-Head-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Socket Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2914-PK50", "url" : "https://www.revrobotics.com/10-32-Socket-Head-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#10-32 x 5/8 in Socket Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2916-PK50", "url" : "https://www.revrobotics.com/10-32-Socket-Head-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#10-32 x 3/4 in Socket Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2918-PK50", "url" : "https://www.revrobotics.com/10-32-Socket-Head-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#10-32 x 1 in Socket Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2922-PK50", "url" : "https://www.revrobotics.com/10-32-Socket-Head-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#10-32 x 1-1/4 in Socket Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2924-PK50", "url" : "https://www.revrobotics.com/10-32-Socket-Head-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#10-32 x 1-1/2 in Socket Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2926-PK50", "url" : "https://www.revrobotics.com/10-32-Socket-Head-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#10-32 x 1-3/4 in Socket Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2928-PK25", "url" : "https://www.revrobotics.com/10-32-Socket-Head-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#10-32 x 2 in Socket Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2930-PK25", "url" : "https://www.revrobotics.com/10-32-Socket-Head-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#10-32 x 2-1/4 in Socket Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2931-PK25", "url" : "https://www.revrobotics.com/10-32-Socket-Head-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#10-32 x 2-1/2 in Socket Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2932-PK25", "url" : "https://www.revrobotics.com/10-32-Socket-Head-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#10-32 x 2-3/4 in Socket Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2933-PK25", "url" : "https://www.revrobotics.com/10-32-Socket-Head-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#10-32 x 3 in Socket Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2934-PK25", "url" : "https://www.revrobotics.com/10-32-Socket-Head-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#10-32 x 3-1/2 in Socket Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2936-PK25", "url" : "https://www.revrobotics.com/10-32-Socket-Head-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#10-32 x 4 in Socket Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2938-PK25", "url" : "https://www.revrobotics.com/10-32-Socket-Head-Screws/", "material" : STEEL, "appearance" : BLACK } }
                    }
                },
                ScrewHead.BUTTON : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#10-32 x 1/4 in Button Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2939-PK50", "url" : "https://www.revrobotics.com/10-32-Button-Head-Hex-Drive-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#10-32 x 5/16 in Button Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2940-PK50", "url" : "https://www.revrobotics.com/10-32-Button-Head-Hex-Drive-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Button Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2941-PK50", "url" : "https://www.revrobotics.com/10-32-Button-Head-Hex-Drive-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Button Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2943-PK50", "url" : "https://www.revrobotics.com/10-32-Button-Head-Hex-Drive-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#10-32 x 5/8 in Button Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2945-PK50", "url" : "https://www.revrobotics.com/10-32-Button-Head-Hex-Drive-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#10-32 x 3/4 in Button Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2947-PK50", "url" : "https://www.revrobotics.com/10-32-Button-Head-Hex-Drive-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#10-32 x 1 in Button Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2951-PK50", "url" : "https://www.revrobotics.com/10-32-Button-Head-Hex-Drive-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#10-32 x 1-1/4 in Button Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2953-PK50", "url" : "https://www.revrobotics.com/10-32-Button-Head-Hex-Drive-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#10-32 x 1-1/2 in Button Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2955-PK50", "url" : "https://www.revrobotics.com/10-32-Button-Head-Hex-Drive-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#10-32 x 1-5/8 in Button Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2956-PK25", "url" : "https://www.revrobotics.com/10-32-Button-Head-Hex-Drive-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#10-32 x 1-3/4 in Button Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2957-PK25", "url" : "https://www.revrobotics.com/10-32-Button-Head-Hex-Drive-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#10-32 x 2 in Button Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2959-PK25", "url" : "https://www.revrobotics.com/10-32-Button-Head-Hex-Drive-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#10-32 x 2-1/4 in Button Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2960-PK25", "url" : "https://www.revrobotics.com/10-32-Button-Head-Hex-Drive-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#10-32 x 2-1/2 in Button Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2961-PK25", "url" : "https://www.revrobotics.com/10-32-Button-Head-Hex-Drive-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#10-32 x 2-3/4 in Button Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2962-PK25", "url" : "https://www.revrobotics.com/10-32-Button-Head-Hex-Drive-Screws/", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#10-32 x 3 in Button Head Screw", "vendor" : "REV", "partNumber" : "REV-29-2963-PK25", "url" : "https://www.revrobotics.com/10-32-Button-Head-Hex-Drive-Screws/", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Button Head Screw (Zinc plated)", "vendor" : "REV", "partNumber" : "REV-29-1221-PK100", "url" : "https://www.revrobotics.com/search.php?search_query=REV-29-1221-PK100&section=product", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Button Head Screw (Zinc plated)", "vendor" : "REV", "partNumber" : "REV-29-1222-PK100", "url" : "https://www.revrobotics.com/10-32-Button-head-socket-cap-screws/", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    }
                },
                ScrewHead.FLAT : {
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Flat Head Screw (Zinc plated)", "vendor" : "REV", "partNumber" : "REV-29-1223-PK25", "url" : "https://www.revrobotics.com/rev-29-1223/", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    }
                }
            },
            FastenerSize.M3 : {
                ScrewHead.HEX : {
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.MM_6 : { "standard" : { "name" : "M3 x 6 mm Hex Head Screw (Zinc plated)", "vendor" : "REV", "partNumber" : "REV-41-1713", "url" : "https://www.revrobotics.com/M3-Hex-Cap-Screws/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M3 x 8 mm Hex Head Screw (Zinc plated)", "vendor" : "REV", "partNumber" : "REV-41-1359", "url" : "https://www.revrobotics.com/M3-Hex-Cap-Screws/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M3 x 10 mm Hex Head Screw (Zinc plated)", "vendor" : "REV", "partNumber" : "REV-41-1123", "url" : "https://www.revrobotics.com/M3-Hex-Cap-Screws/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M3 x 16 mm Hex Head Screw (Zinc plated)", "vendor" : "REV", "partNumber" : "REV-41-1360", "url" : "https://www.revrobotics.com/M3-Hex-Cap-Screws/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M3 x 20 mm Hex Head Screw (Zinc plated)", "vendor" : "REV", "partNumber" : "REV-41-1124", "url" : "https://www.revrobotics.com/M3-Hex-Cap-Screws/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M3 x 25 mm Hex Head Screw (Zinc plated)", "vendor" : "REV", "partNumber" : "REV-41-1715", "url" : "https://www.revrobotics.com/M3-Hex-Cap-Screws/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M3 x 35 mm Hex Head Screw (Zinc plated)", "vendor" : "REV", "partNumber" : "REV-41-1125", "url" : "https://www.revrobotics.com/M3-Hex-Cap-Screws/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } }
                    }
                }
            }
        },
        FastenerVendor.WCP : {
            FastenerSize.NO_8_32 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_1 : { "standard" : { "name" : "#8-32 x 1 in Socket Head Screw", "vendor" : "WCP", "partNumber" : "WCP-2249", "url" : "https://wcproducts.com/products/wcp-2249", "material" : STEEL, "appearance" : BLACK } }
                    }
                },
                ScrewHead.BUTTON : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#8-32 x 1/4 in Button Head Screw", "vendor" : "WCP", "partNumber" : "WCP-1548", "url" : "https://wcproducts.com/products/wcp-1548", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#8-32 x 1/2 in Button Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0250", "url" : "https://wcproducts.com/products/wcp-0250", "material" : STEEL, "appearance" : BLACK } }
                    }
                }
            },
            FastenerSize.NO_10_32 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#10-32 x 1/4 in Socket Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0264", "url" : "https://wcproducts.com/products/wcp-0264", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Socket Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0265", "url" : "https://wcproducts.com/products/wcp-0265", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Socket Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0266", "url" : "https://wcproducts.com/products/wcp-0266", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#10-32 x 5/8 in Socket Head Screw", "vendor" : "WCP", "partNumber" : "WCP-2241", "url" : "https://wcproducts.com/products/wcp-2241", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#10-32 x 7/8 in Socket Head Screw", "vendor" : "WCP", "partNumber" : "WCP-2242", "url" : "https://wcproducts.com/products/wcp-2242", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#10-32 x 1 in Socket Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0267", "url" : "https://wcproducts.com/products/wcp-0267", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#10-32 x 1-1/8 in Socket Head Screw", "vendor" : "WCP", "partNumber" : "WCP-2077", "url" : "https://wcproducts.com/products/wcp-2077", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#10-32 x 1-1/4 in Socket Head Screw", "vendor" : "WCP", "partNumber" : "WCP-2243", "url" : "https://wcproducts.com/products/wcp-2243", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#10-32 x 1-3/8 in Socket Head Screw", "vendor" : "WCP", "partNumber" : "WCP-2244", "url" : "https://wcproducts.com/products/wcp-2244", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#10-32 x 1-1/2 in Socket Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0268", "url" : "https://wcproducts.com/products/wcp-0268", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#10-32 x 1-5/8 in Socket Head Screw", "vendor" : "WCP", "partNumber" : "WCP-2245", "url" : "https://wcproducts.com/products/wcp-2245", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#10-32 x 1-3/4 in Socket Head Screw", "vendor" : "WCP", "partNumber" : "WCP-1549", "url" : "https://wcproducts.com/products/wcp-1549", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_875 : { "standard" : { "name" : "#10-32 x 1-7/8 in Socket Head Screw", "vendor" : "WCP", "partNumber" : "WCP-2246", "url" : "https://wcproducts.com/products/wcp-2246", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#10-32 x 2 in Socket Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0269", "url" : "https://wcproducts.com/products/wcp-0269", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#10-32 x 2-1/4 in Socket Head Screw", "vendor" : "WCP", "partNumber" : "WCP-2247", "url" : "https://wcproducts.com/products/wcp-2247", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#10-32 x 2-1/2 in Socket Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0270", "url" : "https://wcproducts.com/products/wcp-0270", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#10-32 x 2-3/4 in Socket Head Screw", "vendor" : "WCP", "partNumber" : "WCP-2248", "url" : "https://wcproducts.com/products/wcp-2248", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#10-32 x 3 in Socket Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0271", "url" : "https://wcproducts.com/products/wcp-0271", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#10-32 x 3-1/2 in Socket Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0272", "url" : "https://wcproducts.com/products/wcp-0272", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4 : { "standard" : { "name" : "#10-32 x 4 in Socket Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0273", "url" : "https://wcproducts.com/products/wcp-0273", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4_5 : { "standard" : { "name" : "#10-32 x 4-1/2 in Socket Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0274", "url" : "https://wcproducts.com/products/wcp-0274", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_5 : { "standard" : { "name" : "#10-32 x 5 in Socket Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0275", "url" : "https://wcproducts.com/products/wcp-0275", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_6 : { "standard" : { "name" : "#10-32 x 6 in Socket Head Screw", "vendor" : "WCP", "partNumber" : "WCP-1381", "url" : "https://wcproducts.com/products/wcp-1381", "material" : STEEL, "appearance" : BLACK } }
                    }
                },
                ScrewHead.BUTTON : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#10-32 x 1/4 in Button Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0251", "url" : "https://wcproducts.com/products/wcp-0251", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_3125 : { "standard" : { "name" : "#10-32 x 5/16 in Button Head Screw", "vendor" : "WCP", "partNumber" : "WCP-1632", "url" : "https://wcproducts.com/products/wcp-1632", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Button Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0252", "url" : "https://wcproducts.com/products/wcp-0252", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Button Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0253", "url" : "https://wcproducts.com/products/wcp-0253", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#10-32 x 5/8 in Button Head Screw", "vendor" : "WCP", "partNumber" : "WCP-1631", "url" : "https://wcproducts.com/products/wcp-1631", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#10-32 x 3/4 in Button Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0135", "url" : "https://wcproducts.com/products/wcp-0135", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#10-32 x 7/8 in Button Head Screw", "vendor" : "WCP", "partNumber" : "WCP-1463", "url" : "https://wcproducts.com/products/wcp-1463", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#10-32 x 1 in Button Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0255", "url" : "https://wcproducts.com/products/wcp-0255", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#10-32 x 1-1/8 in Button Head Screw", "vendor" : "WCP", "partNumber" : "WCP-2237", "url" : "https://wcproducts.com/products/wcp-2237", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#10-32 x 1-1/4 in Button Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0256", "url" : "https://wcproducts.com/products/wcp-0256", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#10-32 x 1-3/8 in Button Head Screw", "vendor" : "WCP", "partNumber" : "WCP-2238", "url" : "https://wcproducts.com/products/wcp-2238", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#10-32 x 1-1/2 in Button Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0257", "url" : "https://wcproducts.com/products/wcp-0257", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_625 : { "standard" : { "name" : "#10-32 x 1-5/8 in Button Head Screw", "vendor" : "WCP", "partNumber" : "WCP-2239", "url" : "https://wcproducts.com/products/wcp-2239", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#10-32 x 1-3/4 in Button Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0258", "url" : "https://wcproducts.com/products/wcp-0258", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_875 : { "standard" : { "name" : "#10-32 x 1-7/8 in Button Head Screw", "vendor" : "WCP", "partNumber" : "WCP-2240", "url" : "https://wcproducts.com/products/wcp-2240", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#10-32 x 2 in Button Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0259", "url" : "https://wcproducts.com/products/wcp-0259", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#10-32 x 2-1/4 in Button Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0260", "url" : "https://wcproducts.com/products/wcp-0260", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#10-32 x 2-1/2 in Button Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0261", "url" : "https://wcproducts.com/products/wcp-0261", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#10-32 x 2-3/4 in Button Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0262", "url" : "https://wcproducts.com/products/wcp-0262", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#10-32 x 3 in Button Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0263", "url" : "https://wcproducts.com/products/wcp-0263", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_4_75 : { "standard" : { "name" : "#10-32 x 4-3/4 in Button Head Screw", "vendor" : "WCP", "partNumber" : "WCP-1656", "url" : "https://wcproducts.com/products/wcp-1656", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ALUMINUM : {
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#10-32 x 1/4 in Button Head Screw (Aluminum)", "vendor" : "WCP", "partNumber" : "WCP-2110", "url" : "https://wcproducts.com/products/wcp-2110", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Button Head Screw (Aluminum)", "vendor" : "WCP", "partNumber" : "WCP-2111", "url" : "https://wcproducts.com/products/wcp-2111", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Button Head Screw (Aluminum)", "vendor" : "WCP", "partNumber" : "WCP-2112", "url" : "https://wcproducts.com/products/wcp-2112", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY } }
                    }
                },
                ScrewHead.ULTRA_LOW : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Ultra Low Profile Head Screw", "vendor" : "WCP", "partNumber" : "WCP-0034", "url" : "https://wcproducts.com/products/wcp-0034", "material" : STEEL, "appearance" : BLACK } }
                    }
                }
            }
        },
        FastenerVendor.ANDYMARK : {
            FastenerSize.NO_4_40 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#4-40 x 3/8 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1032", "url" : "https://andymark.com/products/4-40-x-0-375-in-socket-head-cap-screw-1", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#4-40 x 1/2 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1136", "url" : "https://andymark.com/products/4-40-x-0-5-in-socket-head-cap-screw", "material" : STEEL, "appearance" : BLACK } }
                    }
                },
                ScrewHead.BUTTON : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#4-40 x 1/4 in Button Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1679", "url" : "https://andymark.com/products/4-40-x-0-25-in-button-head-cap-screw-with-nylon-patch", "material" : STEEL, "appearance" : BLACK } }
                    }
                },
                ScrewHead.FLAT : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#4-40 x 3/8 in Flat Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1586", "url" : "https://andymark.com/products/4-40-x-0-375-in-flat-head-cap-screw-with-nylon-patch", "material" : STEEL, "appearance" : BLACK } }
                    }
                }
            },
            FastenerSize.NO_6_32 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_2_125 : { "standard" : { "name" : "#6-32 x 2-1/8 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1657", "url" : "https://andymark.com/products/6-32-x-2-125-in-socket-head-cap-screw", "material" : STEEL, "appearance" : BLACK } }
                    }
                },
                ScrewHead.FLAT : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#6-32 x 5/8 in Flat Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1570", "url" : "https://andymark.com/products/6-32-x-0-625-in-flat-head-socket-cap-screw", "material" : STEEL, "appearance" : BLACK } }
                    }
                }
            },
            FastenerSize.NO_8_32 : {
                ScrewHead.BUTTON : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#8-32 x 1/2 in Button Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1691", "url" : "https://andymark.com/products/8-32-x-0-5-in-button-head-cap-screw-with-nylon-patch", "material" : STEEL, "appearance" : BLACK } }
                    }
                }
            },
            FastenerSize.NO_10_32 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_25 : { "standard" : { "name" : "#10-32 x 1/4 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1771", "url" : "https://andymark.com/products/10-32-x-250-in-socket-head-cap-screw-with-nylon-thread-lock-patch", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1359", "url" : "https://andymark.com/products/10-32-x-0-375-in-socket-head-cap-screw-1", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1002", "url" : "https://andymark.com/products/10-32-x-0-5-in-socket-head-cap-screw-1", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#10-32 x 5/8 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1007", "url" : "https://andymark.com/products/10-32-x-0-625-in-socket-head-cap-screw-1", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#10-32 x 3/4 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1047", "url" : "https://andymark.com/products/10-32-x-0-75-in-socket-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_875 : { "standard" : { "name" : "#10-32 x 7/8 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1753", "url" : "https://andymark.com/products/10-32-x-0-875-in-socket-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#10-32 x 1 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1056", "url" : "https://andymark.com/products/10-32-x-1-in-socket-head-cap-screw-1", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_125 : { "standard" : { "name" : "#10-32 x 1-1/8 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1013", "url" : "https://andymark.com/products/10-32-x-1-125-in-socket-head-cap-screw-1", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#10-32 x 1-1/4 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1041", "url" : "https://andymark.com/products/10-32-x-1-25-in-socket-head-cap-screw-1", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_375 : { "standard" : { "name" : "#10-32 x 1-3/8 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1154", "url" : "https://andymark.com/products/10-32-x-1-375-in-socket-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#10-32 x 1-1/2 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1014", "url" : "https://andymark.com/products/10-32-x-1-5-in-socket-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#10-32 x 1-3/4 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1048", "url" : "https://andymark.com/products/10-32-x-1-75-in-socket-head-cap-screw-1", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#10-32 x 2 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1049", "url" : "https://andymark.com/products/10-32-x-2-in-socket-head-cap-screw-1", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_25 : { "standard" : { "name" : "#10-32 x 2-1/4 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1156", "url" : "https://andymark.com/products/10-32-x-2-25-in-socket-head-cap-screw-2", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "#10-32 x 2-1/2 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1024", "url" : "https://andymark.com/products/10-32-x-2-5-in-socket-head-cap-screw-1", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_75 : { "standard" : { "name" : "#10-32 x 2-3/4 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1397", "url" : "https://andymark.com/products/10-32-x-2-75-in-socket-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "#10-32 x 3 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1522", "url" : "https://andymark.com/products/10-32-x-3-in-socket-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3_25 : { "standard" : { "name" : "#10-32 x 3-1/4 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1258", "url" : "https://andymark.com/products/10-32-x-3-25-in-socket-head-cap-screw-1", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3_5 : { "standard" : { "name" : "#10-32 x 3-1/2 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1402", "url" : "https://andymark.com/products/10-32-x-3-5-in-socket-head-cap-screw", "material" : STEEL, "appearance" : BLACK } }
                    }
                },
                ScrewHead.BUTTON : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Button Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1588", "url" : "https://andymark.com/products/10-32-x-3-8-in-button-head-cap-screw-with-nylon-patch", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Button Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1512", "url" : "https://andymark.com/products/10-32-x-0-5-in-button-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#10-32 x 5/8 in Button Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1549", "url" : "https://andymark.com/products/10-32-x-0-625-in-button-head-cap-screw-with-nylon-patch", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#10-32 x 3/4 in Button Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1524", "url" : "https://andymark.com/products/10-32-x-0-75-in-hex-drive-button-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#10-32 x 1 in Button Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1396", "url" : "https://andymark.com/products/10-32-x-1-in-button-head-cap-screw-1", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#10-32 x 1-1/4 in Button Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1260", "url" : "https://andymark.com/products/10-32-x-1-25-in-button-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#10-32 x 1-1/2 in Button Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1730", "url" : "https://andymark.com/products/10-32-x-1-5-in-button-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "#10-32 x 1-3/4 in Button Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1584", "url" : "https://andymark.com/products/10-32-x-1-75-in-button-head-cap-screw", "material" : STEEL, "appearance" : BLACK } }
                    }
                },
                ScrewHead.FLAT : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "#10-32 x 3/8 in Flat Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1798", "url" : "https://andymark.com/products/10-32-x-0375-in-hex-drive-flat-head-cap-screw-with-nylon-patch", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "#10-32 x 1/2 in Flat Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1404", "url" : "https://andymark.com/products/10-32-x-0-5-in-flat-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "#10-32 x 5/8 in Flat Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1252", "url" : "https://andymark.com/products/10-32-x-0-625-in-flat-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "#10-32 x 3/4 in Flat Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1170", "url" : "https://andymark.com/products/10-32-x-0-75-in-flat-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "#10-32 x 1 in Flat Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1324", "url" : "https://andymark.com/products/10-32-x-1-in-flat-head-cap-screw-1", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "#10-32 x 1-1/4 in Flat Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1790", "url" : "https://andymark.com/products/10-32-x-125-in-flat-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "#10-32 x 1-1/2 in Flat Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1756", "url" : "https://andymark.com/products/10-32-x-1-500-in-flat-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "#10-32 x 2 in Flat Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1383", "url" : "https://andymark.com/products/10-32-x-2-in-flat-head-cap-screw-black-oxide", "material" : STEEL, "appearance" : BLACK } }
                    }
                }
            },
            FastenerSize.QUARTER_20 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "1/4-20 x 5/8 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1053", "url" : "https://andymark.com/products/1-4-20-x-0-625-in-hex-drive-socket-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "1/4-20 x 1 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1341", "url" : "https://andymark.com/products/1-4-20-x-1-in-socket-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "1/4-20 x 1-1/2 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1131", "url" : "https://andymark.com/products/1-4-20-x-1-5-in-socket-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "1/4-20 x 1-3/4 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1058", "url" : "https://andymark.com/products/1-4-20-x-1-75-in-hex-drive-socket-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "1/4-20 x 2 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1012", "url" : "https://andymark.com/products/1-4-20-x-2-in-socket-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "1/4-20 x 2-1/2 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1031", "url" : "https://andymark.com/products/1-4-20-x-2-5-in-hex-drive-socket-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3 : { "standard" : { "name" : "1/4-20 x 3 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1030", "url" : "https://andymark.com/products/1-4-20-x-3-in-socket-head-cap-screw-1", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_3_25 : { "standard" : { "name" : "1/4-20 x 3-1/4 in Socket Head Screw", "vendor" : "AndyMark", "partNumber" : "am-3338", "url" : "https://andymark.com/products/1-4-20-x-3-25-in-socket-head-cap-screw", "material" : STEEL, "appearance" : BLACK } }
                    }
                },
                ScrewHead.BUTTON : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_375 : { "standard" : { "name" : "1/4-20 x 3/8 in Button Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1520", "url" : "https://andymark.com/products/1-4-20-x-0-375-in-button-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_5 : { "standard" : { "name" : "1/4-20 x 1/2 in Button Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1039", "url" : "https://andymark.com/products/1-4-20-x-0-5-in-button-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_0_625 : { "standard" : { "name" : "1/4-20 x 5/8 in Button Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1681", "url" : "https://andymark.com/products/1-4-20-x-0-625-in-button-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1 : { "standard" : { "name" : "1/4-20 x 1 in Button Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1525", "url" : "https://andymark.com/products/1-4-20-x-1-in-button-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_25 : { "standard" : { "name" : "1/4-20 x 1-1/4 in Button Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1183", "url" : "https://andymark.com/products/1-4-20-x-1-25-in-button-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_5 : { "standard" : { "name" : "1/4-20 x 1-1/2 in Button Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1118", "url" : "https://andymark.com/products/1-4-20-x-1-5-in-button-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_1_75 : { "standard" : { "name" : "1/4-20 x 1-3/4 in Button Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1420", "url" : "https://andymark.com/products/1-4-20-x-1-75-in-button-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "1/4-20 x 2 in Button Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1655", "url" : "https://andymark.com/products/1-4-20-x-2-in-button-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2_5 : { "standard" : { "name" : "1/4-20 x 2-1/2 in Button Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1695", "url" : "https://andymark.com/products/1-4-20-x-2-5-in-button-head-cap-screw", "material" : STEEL, "appearance" : BLACK } }
                    },
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "1/4-20 x 3/4 in Button Head Screw (Zinc plated)", "vendor" : "AndyMark", "partNumber" : "am-1754", "url" : "https://andymark.com/products/screw-bhcs-1-4-20-x-750-zinc", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    }
                },
                ScrewHead.FLAT : {
                    ScrewFinish.BLACK : {
                        ScrewLength.IN_0_75 : { "standard" : { "name" : "1/4-20 x 3/4 in Flat Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1672", "url" : "https://andymark.com/products/1-4-20-x-0-75-in-flat-head-cap-screw", "material" : STEEL, "appearance" : BLACK } },
                        ScrewLength.IN_2 : { "standard" : { "name" : "1/4-20 x 2 in Flat Head Screw", "vendor" : "AndyMark", "partNumber" : "am-1707", "url" : "https://andymark.com/products/1-4-20-x-2-in-flat-head-cap-screw", "material" : STEEL, "appearance" : BLACK } }
                    }
                }
            },
            FastenerSize.M3 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.MM_5 : { "standard" : { "name" : "M3 x 5 mm Socket Head Screw (Zinc plated)", "vendor" : "AndyMark", "partNumber" : "am-1675", "url" : "https://andymark.com/products/m3-0-5-x-5-mm-socket-head-cap-screw-with-nylon-patch", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M3 x 6 mm Socket Head Screw (Zinc plated)", "vendor" : "AndyMark", "partNumber" : "am-1254", "url" : "https://andymark.com/products/m3-0-5-x-6-mm-socket-head-cap-screw", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M3 x 8 mm Socket Head Screw (Zinc plated)", "vendor" : "AndyMark", "partNumber" : "am-1500", "url" : "https://andymark.com/products/m3-0-5-x-8-mm-socket-head-cap-screw-with-thread-patch", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M3 x 10 mm Socket Head Screw (Zinc plated)", "vendor" : "AndyMark", "partNumber" : "am-1021", "url" : "https://andymark.com/products/m3-0-5-x-10-mm-socket-head-cap-screw", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M3 x 12 mm Socket Head Screw (Zinc plated)", "vendor" : "AndyMark", "partNumber" : "am-1706", "url" : "https://andymark.com/products/m3-0-5-x-12-mm-socket-head-cap-screw-with-nylon-patch", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M3 x 14 mm Socket Head Screw (Zinc plated)", "vendor" : "AndyMark", "partNumber" : "am-1367", "url" : "https://andymark.com/products/m3-0-5-x-14-mm-socket-head-cap-screw", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M3 x 30 mm Socket Head Screw (Zinc plated)", "vendor" : "AndyMark", "partNumber" : "am-1578", "url" : "https://andymark.com/products/m3-0-5-x-30-mm-socket-head-cap-screw", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M3 x 35 mm Socket Head Screw (Zinc plated)", "vendor" : "AndyMark", "partNumber" : "am-1671", "url" : "https://andymark.com/products/m3-0-5-x-35-mm-socket-head-cap-screw", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.STAINLESS : {
                        ScrewLength.MM_45 : { "standard" : { "name" : "M3 x 45 mm Socket Head Screw (Stainless steel)", "vendor" : "AndyMark", "partNumber" : "am-1659", "url" : "https://andymark.com/products/m3-0-5-x-45-mm-socket-head-cap-screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M3 x 55 mm Socket Head Screw (Stainless steel)", "vendor" : "AndyMark", "partNumber" : "am-1379", "url" : "https://andymark.com/products/m3-0-5-x-55-mm-socket-head-cap-screw", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY } }
                    }
                },
                ScrewHead.FLAT : {
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.MM_5 : { "standard" : { "name" : "M3 x 5 mm Flat Head Screw (Zinc plated)", "vendor" : "AndyMark", "partNumber" : "am-1724", "url" : "https://andymark.com/products/m3-0-5-x-5-mm-zinc-flat-head-cap-screw-with-nylon-patch", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M3 x 8 mm Flat Head Screw (Zinc plated)", "vendor" : "AndyMark", "partNumber" : "am-1723", "url" : "https://andymark.com/products/m3-0-5-x-8mm-flat-head-cap-screw", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M3 x 12 mm Flat Head Screw (Zinc plated)", "vendor" : "AndyMark", "partNumber" : "am-1765", "url" : "https://andymark.com/products/hardware-screw-fhsc-m3-0-5-x-12mm-steel-zinc-plated", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    }
                }
            },
            FastenerSize.M4 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.MM_5 : { "standard" : { "name" : "M4 x 5 mm Socket Head Screw (Zinc plated)", "vendor" : "AndyMark", "partNumber" : "am-1343", "url" : "https://andymark.com/products/m4-0-7-x-5-mm-socket-head-cap-screw", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Socket Head Screw (Zinc plated)", "vendor" : "AndyMark", "partNumber" : "am-1264", "url" : "https://andymark.com/products/m4-0-7-x-10-mm-socket-head-cap-screw-1", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M4 x 25 mm Socket Head Screw (Zinc plated)", "vendor" : "AndyMark", "partNumber" : "am-1532", "url" : "https://andymark.com/products/m4-0-7-x-25-mm-socket-head-cap-screw", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M4 x 30 mm Socket Head Screw (Zinc plated)", "vendor" : "AndyMark", "partNumber" : "am-1533", "url" : "https://andymark.com/products/m4-0-7-x-30-mm-socket-head-cap-screw", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M4 x 40 mm Socket Head Screw (Zinc plated)", "vendor" : "AndyMark", "partNumber" : "am-1422", "url" : "https://andymark.com/products/m4-0-7-x-40-mm-socket-head-cap-screw", "material" : STEEL, "appearance" : MEDIUM_GRAY } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M4 x 50 mm Socket Head Screw (Zinc plated)", "vendor" : "AndyMark", "partNumber" : "am-1401", "url" : "https://andymark.com/products/m4-0-7-x-50-mm-socket-head-cap-screw", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    },
                    ScrewFinish.BLACK : {
                        ScrewLength.MM_55 : { "standard" : { "name" : "M4 x 55 mm Socket Head Screw (Black)", "vendor" : "AndyMark", "partNumber" : "am-1251", "url" : "https://andymark.com/products/m4-0-7-x-55-mm-socket-head-cap-screw", "material" : STEEL, "appearance" : BLACK } }
                    }
                },
                ScrewHead.BUTTON : {
                    ScrewFinish.BLACK : {
                        ScrewLength.MM_35 : { "standard" : { "name" : "M4 x 35 mm Button Head Screw (Black)", "vendor" : "AndyMark", "partNumber" : "am-1441", "url" : "https://andymark.com/products/m4-0-7-x-35-mm-black-oxide-button-head-cap-screw-1", "material" : STEEL, "appearance" : BLACK } }
                    }
                }
            }
        },
        FastenerVendor.GOBILDA : {
            FastenerSize.M3 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.MM_6 : { "standard" : { "name" : "M3 x 6 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0003-0006", "url" : "https://www.gobilda.com/zinc-plated-steel-socket-head-screw-m3-x-0-5mm-6mm-length-6-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M3 x 8 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0003-0008", "url" : "https://www.gobilda.com/zinc-plated-steel-socket-head-screw-m3-x-0-5mm-8mm-length-6-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M3 x 10 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0003-0010", "url" : "https://www.gobilda.com/zinc-plated-steel-socket-head-screw-m3-x-0-5mm-10mm-length-6-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M3 x 12 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0003-0012", "url" : "https://www.gobilda.com/zinc-plated-steel-socket-head-screw-m3-x-0-5mm-12mm-length-6-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } }
                    }
                }
            },
            FastenerSize.M4 : {
                ScrewHead.SOCKET : {
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.MM_5 : { "standard" : { "name" : "M4 x 5 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0004-0005", "url" : "https://www.gobilda.com/2800-series-zinc-plated-steel-socket-head-screw-m4-x-0-7mm-5mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M4 x 6 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0004-0006", "url" : "https://www.gobilda.com/m4-x-0-7mm-zinc-plated-socket-head-screw-6mm-length/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_7 : { "standard" : { "name" : "M4 x 7 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0004-0007", "url" : "https://www.gobilda.com/m4-x-0-7mm-zinc-plated-socket-head-screw-7mm-length/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M4 x 8 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0004-0008", "url" : "https://www.gobilda.com/m4-x-0-7mm-zinc-plated-socket-head-screw-8mm-length/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_9 : { "standard" : { "name" : "M4 x 9 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0004-0009", "url" : "https://www.gobilda.com/m4-x-0-7mm-zinc-plated-socket-head-screw-9mm-length/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0004-0010", "url" : "https://www.gobilda.com/m4-x-0-7mm-zinc-plated-socket-head-screw-10mm-length/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_11 : { "standard" : { "name" : "M4 x 11 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0004-0011", "url" : "https://www.gobilda.com/m4-x-0-7mm-zinc-plated-socket-head-screw-11mm-length/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M4 x 12 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0004-0012", "url" : "https://www.gobilda.com/m4-x-0-7mm-zinc-plated-socket-head-screw-12mm-length/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M4 x 14 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0004-0014", "url" : "https://www.gobilda.com/m4-x-0-7mm-zinc-plated-socket-head-screw-14mm-length/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M4 x 16 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0004-0016", "url" : "https://www.gobilda.com/m4-x-0-7mm-zinc-plated-socket-head-screw-16mm-length/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M4 x 18 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0004-0018", "url" : "https://www.gobilda.com/m4-x-0-7mm-zinc-plated-socket-head-screw-18mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M4 x 20 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0004-0020", "url" : "https://www.gobilda.com/m4-x-0-7mm-zinc-plated-socket-head-screw-20mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M4 x 22 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0004-0022", "url" : "https://www.gobilda.com/m4-x-0-7mm-zinc-plated-socket-head-screw-22mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M4 x 25 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0004-0025", "url" : "https://www.gobilda.com/m4-x-0-7mm-zinc-plated-socket-head-screw-25mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M4 x 30 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0004-0030", "url" : "https://www.gobilda.com/m4-x-0-7mm-zinc-plated-socket-head-screw-30mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M4 x 35 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0004-0035", "url" : "https://www.gobilda.com/m4-x-0-7mm-zinc-plated-socket-head-screw-35mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M4 x 40 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0004-0040", "url" : "https://www.gobilda.com/m4-x-0-7mm-zinc-plated-socket-head-screw-40mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M4 x 45 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0004-0045", "url" : "https://www.gobilda.com/m4-x-0-7mm-zinc-plated-socket-head-screw-45mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M4 x 50 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0004-0050", "url" : "https://www.gobilda.com/m4-x-0-7mm-zinc-plated-socket-head-screw-50mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M4 x 55 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0004-0055", "url" : "https://www.gobilda.com/m4-x-0-7mm-zinc-plated-socket-head-screw-55mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_60 : { "standard" : { "name" : "M4 x 60 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0004-0060", "url" : "https://www.gobilda.com/m4-x-0-7mm-zinc-plated-socket-head-screw-60mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_75 : { "standard" : { "name" : "M4 x 75 mm Socket Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2800-0004-0075", "url" : "https://www.gobilda.com/2800-series-zinc-plated-steel-socket-head-screw-m4-x-0-7mm-75mm-length-10-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY } }
                    }
                },
                ScrewHead.BUTTON : {
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.MM_5 : { "standard" : { "name" : "M4 x 5 mm Button Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2802-0004-0005", "url" : "https://www.gobilda.com/2802-series-zinc-plated-steel-button-head-screw-m4-x-0-7mm-5mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_6 : { "standard" : { "name" : "M4 x 6 mm Button Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2802-0004-0006", "url" : "https://www.gobilda.com/2802-series-zinc-plated-steel-button-head-screw-m4-x-0-7mm-6mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_8 : { "standard" : { "name" : "M4 x 8 mm Button Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2802-0004-0008", "url" : "https://www.gobilda.com/2802-series-zinc-plated-steel-button-head-screw-m4-x-0-7mm-8mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Button Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2802-0004-0010", "url" : "https://www.gobilda.com/2802-series-zinc-plated-steel-button-head-screw-m4-x-0-7mm-10mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M4 x 12 mm Button Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2802-0004-0012", "url" : "https://www.gobilda.com/2802-series-zinc-plated-steel-button-head-screw-m4-x-0-7mm-12mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_14 : { "standard" : { "name" : "M4 x 14 mm Button Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2802-0004-0014", "url" : "https://www.gobilda.com/2802-series-zinc-plated-steel-button-head-screw-m4-x-0-7mm-14mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M4 x 16 mm Button Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2802-0004-0016", "url" : "https://www.gobilda.com/2802-series-zinc-plated-steel-button-head-screw-m4-x-0-7mm-16mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_18 : { "standard" : { "name" : "M4 x 18 mm Button Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2802-0004-0018", "url" : "https://www.gobilda.com/2802-series-zinc-plated-steel-button-head-screw-m4-x-0-7mm-18mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_20 : { "standard" : { "name" : "M4 x 20 mm Button Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2802-0004-0020", "url" : "https://www.gobilda.com/2802-series-zinc-plated-steel-button-head-screw-m4-x-0-7mm-20mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_22 : { "standard" : { "name" : "M4 x 22 mm Button Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2802-0004-0022", "url" : "https://www.gobilda.com/2802-series-zinc-plated-steel-button-head-screw-m4-x-0-7mm-22mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_25 : { "standard" : { "name" : "M4 x 25 mm Button Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2802-0004-0025", "url" : "https://www.gobilda.com/2802-series-zinc-plated-steel-button-head-screw-m4-x-0-7mm-25mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_30 : { "standard" : { "name" : "M4 x 30 mm Button Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2802-0004-0030", "url" : "https://www.gobilda.com/2802-series-zinc-plated-steel-button-head-screw-m4-x-0-7mm-30mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_35 : { "standard" : { "name" : "M4 x 35 mm Button Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2802-0004-0035", "url" : "https://www.gobilda.com/2802-series-zinc-plated-steel-button-head-screw-m4-x-0-7mm-35mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_40 : { "standard" : { "name" : "M4 x 40 mm Button Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2802-0004-0040", "url" : "https://www.gobilda.com/2802-series-zinc-plated-steel-button-head-screw-m4-x-0-7mm-40mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_45 : { "standard" : { "name" : "M4 x 45 mm Button Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2802-0004-0045", "url" : "https://www.gobilda.com/2802-series-zinc-plated-steel-button-head-screw-m4-x-0-7mm-45mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_50 : { "standard" : { "name" : "M4 x 50 mm Button Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2802-0004-0050", "url" : "https://www.gobilda.com/2802-series-zinc-plated-steel-button-head-screw-m4-x-0-7mm-50mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_55 : { "standard" : { "name" : "M4 x 55 mm Button Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2802-0004-0055", "url" : "https://www.gobilda.com/2802-series-zinc-plated-steel-button-head-screw-m4-x-0-7mm-55mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_60 : { "standard" : { "name" : "M4 x 60 mm Button Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2802-0004-0060", "url" : "https://www.gobilda.com/2802-series-zinc-plated-steel-button-head-screw-m4-x-0-7mm-60mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } }
                    }
                },
                ScrewHead.HEX : {
                    ScrewFinish.ZINC_PLATED : {
                        ScrewLength.MM_8 : { "standard" : { "name" : "M4 x 8 mm Hex Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2813-0004-0008", "url" : "https://www.gobilda.com/zinc-plated-steel-hex-head-screw-m4-x-0-7mm-8mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_10 : { "standard" : { "name" : "M4 x 10 mm Hex Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2813-0004-0010", "url" : "https://www.gobilda.com/zinc-plated-steel-hex-head-screw-m4-x-0-7mm-10mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_12 : { "standard" : { "name" : "M4 x 12 mm Hex Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2813-0004-0012", "url" : "https://www.gobilda.com/zinc-plated-steel-hex-head-screw-m4-x-0-7mm-12mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } },
                        ScrewLength.MM_16 : { "standard" : { "name" : "M4 x 16 mm Hex Head Screw (Zinc plated)", "vendor" : "goBILDA", "partNumber" : "2813-0004-0016", "url" : "https://www.gobilda.com/zinc-plated-steel-hex-head-screw-m4-x-0-7mm-16mm-length-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY, "fullyThreaded" : true } }
                    }
                }
            }
        }
    };

export const NUTS = {
            FastenerVendor.GENERIC : {
                FastenerSize.NO_4_40 : {
                    NutType.NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.25 * inch, "height" : 0.141 * inch, "hexHeight" : 0.1175 * inch, "insertDiameter" : 0.1525 * inch, "name" : "#4-40 Nylock Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.THIN_NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.25 * inch, "height" : 0.109 * inch, "hexHeight" : 0.090833 * inch, "insertDiameter" : 0.1525 * inch, "name" : "#4-40 Thin Nylock Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.25 * inch, "height" : 0.094 * inch, "name" : "#4-40 Hex Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.THIN_HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.1875 * inch, "height" : 0.0625 * inch, "name" : "#4-40 Thin Hex Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.SQUARE : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.25 * inch, "height" : 0.09375 * inch, "name" : "#4-40 Square Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    }
                },
                FastenerSize.NO_6_32 : {
                    NutType.NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.3125 * inch, "height" : 0.171875 * inch, "hexHeight" : 0.143229 * inch, "insertDiameter" : 0.183127 * inch, "name" : "#6-32 Nylock Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.THIN_NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.3125 * inch, "height" : 0.125 * inch, "hexHeight" : 0.104167 * inch, "insertDiameter" : 0.190939 * inch, "name" : "#6-32 Thin Nylock Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.3125 * inch, "height" : 0.109375 * inch, "name" : "#6-32 Hex Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.THIN_HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.25 * inch, "height" : 0.09375 * inch, "name" : "#6-32 Thin Hex Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.SQUARE : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.3125 * inch, "height" : 0.109375 * inch, "name" : "#6-32 Square Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    }
                },
                FastenerSize.NO_8_32 : {
                    NutType.NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.34375 * inch, "height" : 0.234375 * inch, "hexHeight" : 0.195312 * inch, "insertDiameter" : 0.209687 * inch, "name" : "#8-32 Nylock Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.THIN_NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.34375 * inch, "height" : 0.171875 * inch, "hexHeight" : 0.143229 * inch, "insertDiameter" : 0.209687 * inch, "name" : "#8-32 Thin Nylock Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.34375 * inch, "height" : 0.125 * inch, "name" : "#8-32 Hex Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.THIN_HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.3125 * inch, "height" : 0.109375 * inch, "name" : "#8-32 Thin Hex Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.SQUARE : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.34375 * inch, "height" : 0.125 * inch, "name" : "#8-32 Square Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    }
                },
                FastenerSize.NO_10_32 : {
                    NutType.NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.375 * inch, "height" : 0.234375 * inch, "hexHeight" : 0.195312 * inch, "insertDiameter" : 0.228966 * inch, "name" : "#10-32 Nylock Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.THIN_NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.375 * inch, "height" : 0.171875 * inch, "hexHeight" : 0.132812 * inch, "insertDiameter" : 0.228966 * inch, "name" : "#10-32 Thin Nylock Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.375 * inch, "height" : 0.125 * inch, "name" : "#10-32 Hex Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.THIN_HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.3125 * inch, "height" : 0.109375 * inch, "name" : "#10-32 Thin Hex Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.SQUARE : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.375 * inch, "height" : 0.125 * inch, "name" : "#10-32 Square Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    }
                },
                FastenerSize.QUARTER_20 : {
                    NutType.NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.4375 * inch, "height" : 0.312 * inch, "hexHeight" : 0.26 * inch, "insertDiameter" : 0.266875 * inch, "name" : "1/4-20 Nylock Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.THIN_NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.4375 * inch, "height" : 0.203 * inch, "hexHeight" : 0.169167 * inch, "insertDiameter" : 0.266875 * inch, "name" : "1/4-20 Thin Nylock Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.4375 * inch, "height" : 0.219 * inch, "name" : "1/4-20 Hex Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.THIN_HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.4375 * inch, "height" : 0.15625 * inch, "name" : "1/4-20 Thin Hex Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.SQUARE : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.4375 * inch, "height" : 0.1875 * inch, "name" : "1/4-20 Square Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    }
                },
                FastenerSize.M3 : {
                    NutType.NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 5.5 * millimeter, "height" : 4 * millimeter, "hexHeight" : 3.33 * millimeter, "insertDiameter" : 3.35 * millimeter, "name" : "M3 Nylock Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL },
                        NutFinish.STAINLESS : { "acrossFlats" : 5.5 * millimeter, "height" : 4 * millimeter, "hexHeight" : 3.33 * millimeter, "insertDiameter" : 3.35 * millimeter, "name" : "M3 Nylock Nut (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                        NutFinish.BLACK : { "acrossFlats" : 5.5 * millimeter, "height" : 4 * millimeter, "hexHeight" : 3.33 * millimeter, "insertDiameter" : 3.35 * millimeter, "name" : "M3 Nylock Nut (Black)", "material" : STEEL, "appearance" : BLACK }
                    },
                    NutType.HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 5.5 * millimeter, "height" : 2.4 * millimeter, "name" : "M3 Hex Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL },
                        NutFinish.STAINLESS : { "acrossFlats" : 5.5 * millimeter, "height" : 2.4 * millimeter, "name" : "M3 Hex Nut (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                        NutFinish.BLACK : { "acrossFlats" : 5.5 * millimeter, "height" : 2.4 * millimeter, "name" : "M3 Hex Nut (Black)", "material" : STEEL, "appearance" : BLACK }
                    },
                    NutType.THIN_HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 5.5 * millimeter, "height" : 1.8 * millimeter, "name" : "M3 Thin Hex Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    }
                },
                FastenerSize.M4 : {
                    NutType.NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 7 * millimeter, "height" : 5 * millimeter, "hexHeight" : 4.17 * millimeter, "insertDiameter" : 5.05 * millimeter, "name" : "M4 Nylock Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL },
                        NutFinish.STAINLESS : { "acrossFlats" : 7 * millimeter, "height" : 5 * millimeter, "hexHeight" : 4.17 * millimeter, "insertDiameter" : 5.05 * millimeter, "name" : "M4 Nylock Nut (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                        NutFinish.BLACK : { "acrossFlats" : 7 * millimeter, "height" : 5 * millimeter, "hexHeight" : 4.17 * millimeter, "insertDiameter" : 5.05 * millimeter, "name" : "M4 Nylock Nut (Black)", "material" : STEEL, "appearance" : BLACK }
                    },
                    NutType.HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 7 * millimeter, "height" : 3.2 * millimeter, "name" : "M4 Hex Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL },
                        NutFinish.STAINLESS : { "acrossFlats" : 7 * millimeter, "height" : 3.2 * millimeter, "name" : "M4 Hex Nut (Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                        NutFinish.BLACK : { "acrossFlats" : 7 * millimeter, "height" : 3.2 * millimeter, "name" : "M4 Hex Nut (Black)", "material" : STEEL, "appearance" : BLACK }
                    },
                    NutType.SQUARE : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 7 * millimeter, "height" : 3 * millimeter, "name" : "M4 Square Nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    }
                }
            },
            FastenerVendor.MCMASTER : {
                FastenerSize.NO_4_40 : {
                    NutType.NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.25 * inch, "height" : 0.141 * inch, "hexHeight" : 0.1175 * inch, "insertDiameter" : 0.1525 * inch, "name" : "#4-40 Nylock Nut", "vendor" : "McMaster-Carr", "partNumber" : "90631A005", "url" : "https://www.mcmaster.com/90631A005/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.THIN_NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.25 * inch, "height" : 0.109 * inch, "hexHeight" : 0.090833 * inch, "insertDiameter" : 0.1525 * inch, "name" : "#4-40 Thin Nylock Nut", "vendor" : "McMaster-Carr", "partNumber" : "90633A005", "url" : "https://www.mcmaster.com/90633A005/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.25 * inch, "height" : 0.094 * inch, "name" : "#4-40 Hex Nut", "vendor" : "McMaster-Carr", "partNumber" : "90480A005", "url" : "https://www.mcmaster.com/90480A005/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.THIN_HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.1875 * inch, "height" : 0.0625 * inch, "name" : "#4-40 Thin Hex Nut", "vendor" : "McMaster-Carr", "partNumber" : "90760A005", "url" : "https://www.mcmaster.com/90760A005/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.SQUARE : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.25 * inch, "height" : 0.09375 * inch, "name" : "#4-40 Square Nut", "vendor" : "McMaster-Carr", "partNumber" : "94855A281", "url" : "https://www.mcmaster.com/94855A281/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    }
                },
                FastenerSize.NO_6_32 : {
                    NutType.NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.3125 * inch, "height" : 0.171875 * inch, "hexHeight" : 0.143229 * inch, "insertDiameter" : 0.183127 * inch, "name" : "#6-32 Nylock Nut", "vendor" : "McMaster-Carr", "partNumber" : "90631A007", "url" : "https://www.mcmaster.com/90631A007/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.THIN_NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.3125 * inch, "height" : 0.125 * inch, "hexHeight" : 0.104167 * inch, "insertDiameter" : 0.190939 * inch, "name" : "#6-32 Thin Nylock Nut", "vendor" : "McMaster-Carr", "partNumber" : "90633A007", "url" : "https://www.mcmaster.com/90633A007/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.3125 * inch, "height" : 0.109375 * inch, "name" : "#6-32 Hex Nut", "vendor" : "McMaster-Carr", "partNumber" : "90480A007", "url" : "https://www.mcmaster.com/90480A007/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.THIN_HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.25 * inch, "height" : 0.09375 * inch, "name" : "#6-32 Thin Hex Nut", "vendor" : "McMaster-Carr", "partNumber" : "90760A007", "url" : "https://www.mcmaster.com/90760A007/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.SQUARE : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.3125 * inch, "height" : 0.109375 * inch, "name" : "#6-32 Square Nut", "vendor" : "McMaster-Carr", "partNumber" : "94855A201", "url" : "https://www.mcmaster.com/94855A201/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    }
                },
                FastenerSize.NO_8_32 : {
                    NutType.NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.34375 * inch, "height" : 0.234375 * inch, "hexHeight" : 0.195312 * inch, "insertDiameter" : 0.209687 * inch, "name" : "#8-32 Nylock Nut", "vendor" : "McMaster-Carr", "partNumber" : "90631A009", "url" : "https://www.mcmaster.com/90631A009/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.THIN_NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.34375 * inch, "height" : 0.171875 * inch, "hexHeight" : 0.143229 * inch, "insertDiameter" : 0.209687 * inch, "name" : "#8-32 Thin Nylock Nut", "vendor" : "McMaster-Carr", "partNumber" : "90633A009", "url" : "https://www.mcmaster.com/90633A009/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.34375 * inch, "height" : 0.125 * inch, "name" : "#8-32 Hex Nut", "vendor" : "McMaster-Carr", "partNumber" : "90480A009", "url" : "https://www.mcmaster.com/90480A009/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.THIN_HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.3125 * inch, "height" : 0.109375 * inch, "name" : "#8-32 Thin Hex Nut", "vendor" : "McMaster-Carr", "partNumber" : "90760A199", "url" : "https://www.mcmaster.com/90760A199/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.SQUARE : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.34375 * inch, "height" : 0.125 * inch, "name" : "#8-32 Square Nut", "vendor" : "McMaster-Carr", "partNumber" : "94855A216", "url" : "https://www.mcmaster.com/94855A216/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    }
                },
                FastenerSize.NO_10_32 : {
                    NutType.NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.375 * inch, "height" : 0.234375 * inch, "hexHeight" : 0.195312 * inch, "insertDiameter" : 0.228966 * inch, "name" : "#10-32 Nylock Nut", "vendor" : "McMaster-Carr", "partNumber" : "90631A411", "url" : "https://www.mcmaster.com/90631A411/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.THIN_NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.375 * inch, "height" : 0.171875 * inch, "hexHeight" : 0.132812 * inch, "insertDiameter" : 0.228966 * inch, "name" : "#10-32 Thin Nylock Nut", "vendor" : "McMaster-Carr", "partNumber" : "90633A411", "url" : "https://www.mcmaster.com/90633A411/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.375 * inch, "height" : 0.125 * inch, "name" : "#10-32 Hex Nut", "vendor" : "McMaster-Carr", "partNumber" : "90480A195", "url" : "https://www.mcmaster.com/90480A195/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.THIN_HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.3125 * inch, "height" : 0.109375 * inch, "name" : "#10-32 Thin Hex Nut", "vendor" : "McMaster-Carr", "partNumber" : "90760A411", "url" : "https://www.mcmaster.com/90760A411/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.SQUARE : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.375 * inch, "height" : 0.125 * inch, "name" : "#10-32 Square Nut", "vendor" : "McMaster-Carr", "partNumber" : "94855A283", "url" : "https://www.mcmaster.com/94855A283/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    }
                },
                FastenerSize.QUARTER_20 : {
                    NutType.NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.4375 * inch, "height" : 0.312 * inch, "hexHeight" : 0.26 * inch, "insertDiameter" : 0.266875 * inch, "name" : "1/4-20 Nylock Nut", "vendor" : "McMaster-Carr", "partNumber" : "90640A129", "url" : "https://www.mcmaster.com/90640A129/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.THIN_NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.4375 * inch, "height" : 0.203 * inch, "hexHeight" : 0.169167 * inch, "insertDiameter" : 0.266875 * inch, "name" : "1/4-20 Thin Nylock Nut", "vendor" : "McMaster-Carr", "partNumber" : "90566A029", "url" : "https://www.mcmaster.com/90566A029/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.4375 * inch, "height" : 0.219 * inch, "name" : "1/4-20 Hex Nut", "vendor" : "McMaster-Carr", "partNumber" : "90473A029", "url" : "https://www.mcmaster.com/90473A029/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.THIN_HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.4375 * inch, "height" : 0.15625 * inch, "name" : "1/4-20 Thin Hex Nut", "vendor" : "McMaster-Carr", "partNumber" : "94846A029", "url" : "https://www.mcmaster.com/94846A029/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.SQUARE : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.4375 * inch, "height" : 0.1875 * inch, "name" : "1/4-20 Square Nut", "vendor" : "McMaster-Carr", "partNumber" : "94855A247", "url" : "https://www.mcmaster.com/94855A247/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    }
                },
                FastenerSize.M3 : {
                    NutType.NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 5.5 * millimeter, "height" : 4 * millimeter, "hexHeight" : 3.33 * millimeter, "insertDiameter" : 3.35 * millimeter, "name" : "M3 Nylock Nut", "vendor" : "McMaster-Carr", "partNumber" : "90576A102", "url" : "https://www.mcmaster.com/90576A102/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL },
                        NutFinish.STAINLESS : { "acrossFlats" : 5.5 * millimeter, "height" : 4 * millimeter, "hexHeight" : 3.33 * millimeter, "insertDiameter" : 3.35 * millimeter, "name" : "M3 Nylock Nut (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "93625A100", "url" : "https://www.mcmaster.com/93625A100/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                        NutFinish.BLACK : { "acrossFlats" : 5.5 * millimeter, "height" : 4 * millimeter, "hexHeight" : 3.33 * millimeter, "insertDiameter" : 3.35 * millimeter, "name" : "M3 Nylock Nut (Black)", "vendor" : "McMaster-Carr", "partNumber" : "93625A223", "url" : "https://www.mcmaster.com/93625A223/", "material" : STEEL, "appearance" : BLACK }
                    },
                    NutType.HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 5.5 * millimeter, "height" : 2.4 * millimeter, "name" : "M3 Hex Nut", "vendor" : "McMaster-Carr", "partNumber" : "90591A250", "url" : "https://www.mcmaster.com/90591A250/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL },
                        NutFinish.STAINLESS : { "acrossFlats" : 5.5 * millimeter, "height" : 2.4 * millimeter, "name" : "M3 Hex Nut (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91828A211", "url" : "https://www.mcmaster.com/91828A211/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                        NutFinish.BLACK : { "acrossFlats" : 5.5 * millimeter, "height" : 2.4 * millimeter, "name" : "M3 Hex Nut (Black)", "vendor" : "McMaster-Carr", "partNumber" : "98676A100", "url" : "https://www.mcmaster.com/98676A100/", "material" : STEEL, "appearance" : BLACK }
                    }
                },
                FastenerSize.M4 : {
                    NutType.NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 7 * millimeter, "height" : 5 * millimeter, "hexHeight" : 4.17 * millimeter, "insertDiameter" : 5.05 * millimeter, "name" : "M4 Nylock Nut", "vendor" : "McMaster-Carr", "partNumber" : "90576A103", "url" : "https://www.mcmaster.com/90576A103/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL },
                        NutFinish.STAINLESS : { "acrossFlats" : 7 * millimeter, "height" : 5 * millimeter, "hexHeight" : 4.17 * millimeter, "insertDiameter" : 5.05 * millimeter, "name" : "M4 Nylock Nut (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "93625A150", "url" : "https://www.mcmaster.com/93625A150/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                        NutFinish.BLACK : { "acrossFlats" : 7 * millimeter, "height" : 5 * millimeter, "hexHeight" : 4.17 * millimeter, "insertDiameter" : 5.05 * millimeter, "name" : "M4 Nylock Nut (Black)", "vendor" : "McMaster-Carr", "partNumber" : "93625A224", "url" : "https://www.mcmaster.com/93625A224/", "material" : STEEL, "appearance" : BLACK }
                    },
                    NutType.HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 7 * millimeter, "height" : 3.2 * millimeter, "name" : "M4 Hex Nut", "vendor" : "McMaster-Carr", "partNumber" : "90591A255", "url" : "https://www.mcmaster.com/90591A255/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL },
                        NutFinish.STAINLESS : { "acrossFlats" : 7 * millimeter, "height" : 3.2 * millimeter, "name" : "M4 Hex Nut (Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "91828A231", "url" : "https://www.mcmaster.com/91828A231/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                        NutFinish.BLACK : { "acrossFlats" : 7 * millimeter, "height" : 3.2 * millimeter, "name" : "M4 Hex Nut (Black)", "vendor" : "McMaster-Carr", "partNumber" : "98676A200", "url" : "https://www.mcmaster.com/98676A200/", "material" : STEEL, "appearance" : BLACK }
                    }
                }
            },
            FastenerVendor.REV : {
                FastenerSize.NO_10_32 : {
                    NutType.THIN_NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.375 * inch, "height" : 0.171875 * inch, "hexHeight" : 0.132812 * inch, "insertDiameter" : 0.228966 * inch, "name" : "#10-32 Thin Nylock Nut", "vendor" : "REV", "partNumber" : "REV-29-1016-PK100", "url" : "https://www.revrobotics.com/rev-29-1016/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    }
                },
                FastenerSize.M3 : {
                    NutType.NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 5.5 * millimeter, "height" : 4 * millimeter, "hexHeight" : 3.33 * millimeter, "insertDiameter" : 3.35 * millimeter, "name" : "M3 Nylock Nut", "vendor" : "REV", "partNumber" : "REV-41-1361", "url" : "https://www.revrobotics.com/M3-Nuts/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 5.5 * millimeter, "height" : 2.4 * millimeter, "name" : "M3 Hex Nut", "vendor" : "REV", "partNumber" : "REV-41-1126", "url" : "https://www.revrobotics.com/M3-Nuts/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    }
                }
            },
            FastenerVendor.WCP : {
                FastenerSize.NO_8_32 : {
                    NutType.THIN_NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.34375 * inch, "height" : 0.171875 * inch, "hexHeight" : 0.143229 * inch, "insertDiameter" : 0.209687 * inch, "name" : "#8-32 Thin Nylock Nut", "vendor" : "WCP", "partNumber" : "WCP-0325", "url" : "https://wcproducts.com/products/wcp-0325", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    }
                },
                FastenerSize.NO_10_32 : {
                    NutType.THIN_NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.375 * inch, "height" : 0.171875 * inch, "hexHeight" : 0.132812 * inch, "insertDiameter" : 0.228966 * inch, "name" : "#10-32 Thin Nylock Nut", "vendor" : "WCP", "partNumber" : "WCP-0326", "url" : "https://wcproducts.com/products/wcp-0326", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    }
                }
            },
            FastenerVendor.ANDYMARK : {
                FastenerSize.NO_4_40 : {
                    NutType.NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.25 * inch, "height" : 0.153 * inch, "hexHeight" : 0.1275 * inch, "insertDiameter" : 0.1525 * inch, "name" : "#4-40 Nylock Nut", "vendor" : "AndyMark", "partNumber" : "am-1139", "url" : "https://andymark.com/products/4-40-nylock-nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    }
                },
                FastenerSize.NO_6_32 : {
                    NutType.THIN_NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.3125 * inch, "height" : 0.14 * inch, "hexHeight" : 0.116667 * inch, "insertDiameter" : 0.190625 * inch, "name" : "#6-32 Thin Nylock Nut", "vendor" : "AndyMark", "partNumber" : "am-1419", "url" : "https://andymark.com/products/6-32-nylock-jam-nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    }
                },
                FastenerSize.NO_10_32 : {
                    NutType.NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.375 * inch, "height" : 0.249 * inch, "hexHeight" : 0.2075 * inch, "insertDiameter" : 0.22875 * inch, "name" : "#10-32 Nylock Nut", "vendor" : "AndyMark", "partNumber" : "am-1042", "url" : "https://andymark.com/products/10-32-nylock-nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.THIN_NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.375 * inch, "height" : 0.187 * inch, "hexHeight" : 0.155833 * inch, "insertDiameter" : 0.22875 * inch, "name" : "#10-32 Thin Nylock Nut", "vendor" : "AndyMark", "partNumber" : "am-1063", "url" : "https://andymark.com/products/10-32-nylock-jam-nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.THIN_HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.375 * inch, "height" : 0.125 * inch, "name" : "#10-32 Thin Hex Nut", "vendor" : "AndyMark", "partNumber" : "am-1612", "url" : "https://andymark.com/products/10-32-jam-nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    }
                },
                FastenerSize.QUARTER_20 : {
                    NutType.NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.4375 * inch, "height" : 0.312 * inch, "hexHeight" : 0.26 * inch, "insertDiameter" : 0.266875 * inch, "name" : "1/4-20 Nylock Nut", "vendor" : "AndyMark", "partNumber" : "am-1015", "url" : "https://andymark.com/products/1-4-20-nylock-nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.THIN_NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.4375 * inch, "height" : 0.218 * inch, "hexHeight" : 0.181667 * inch, "insertDiameter" : 0.266875 * inch, "name" : "1/4-20 Thin Nylock Nut", "vendor" : "AndyMark", "partNumber" : "am-1102", "url" : "https://andymark.com/products/1-4-20-nylock-jam-nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 0.4375 * inch, "height" : 0.219 * inch, "name" : "1/4-20 Hex Nut", "vendor" : "AndyMark", "partNumber" : "am-1487", "url" : "https://andymark.com/products/1-4-20-nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    }
                },
                FastenerSize.M3 : {
                    NutType.NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 5.5 * millimeter, "height" : 4 * millimeter, "hexHeight" : 3.33 * millimeter, "insertDiameter" : 3.35 * millimeter, "name" : "M3 Nylock Nut", "vendor" : "AndyMark", "partNumber" : "am-1023", "url" : "https://andymark.com/products/m3-0-5-nylock-nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 5.5 * millimeter, "height" : 2.4 * millimeter, "name" : "M3 Hex Nut", "vendor" : "AndyMark", "partNumber" : "am-1386", "url" : "https://andymark.com/products/m3-nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.THIN_HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 5.5 * millimeter, "height" : 1.8 * millimeter, "name" : "M3 Thin Hex Nut", "vendor" : "AndyMark", "partNumber" : "am-1405", "url" : "https://andymark.com/products/m3-0-5-jam-nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    }
                },
                FastenerSize.M4 : {
                    NutType.NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 7 * millimeter, "height" : 5 * millimeter, "hexHeight" : 4.17 * millimeter, "insertDiameter" : 5.05 * millimeter, "name" : "M4 Nylock Nut", "vendor" : "AndyMark", "partNumber" : "am-1435", "url" : "https://andymark.com/products/m4-0-7-nylock-nut", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    }
                }
            },
            FastenerVendor.GOBILDA : {
                FastenerSize.M4 : {
                    NutType.NYLOCK : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 7 * millimeter, "height" : 4.85 * millimeter, "hexHeight" : 4.04 * millimeter, "insertDiameter" : 4.37 * millimeter, "name" : "M4 Nylock Nut", "vendor" : "goBILDA", "partNumber" : "2812-0004-0007", "url" : "https://www.gobilda.com/m4-x-0-7mm-nylock-nut/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.HEX : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 7 * millimeter, "height" : 2.75 * millimeter, "name" : "M4 Hex Nut", "vendor" : "goBILDA", "partNumber" : "2811-0004-0007", "url" : "https://www.gobilda.com/2811-series-zinc-plated-steel-hex-nut-m4-x-0-7mm-7mm-hex-25-pack/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    },
                    NutType.SQUARE : {
                        NutFinish.ZINC_PLATED : { "acrossFlats" : 7 * millimeter, "height" : 3 * millimeter, "name" : "M4 Square Nut", "vendor" : "goBILDA", "partNumber" : "2803-0007-0007", "url" : "https://www.gobilda.com/m4-x-0-7mm-square-nut-25-pack/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    }
                }
            }
        };

export const WASHERS = {
            FastenerVendor.GENERIC : {
                FastenerSize.NO_4_40 : {
                    WasherType.OD_5_16_X_0_03 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.125 * inch, "outerDiameter" : 0.3125 * inch, "thickness" : 0.03 * inch, "name" : "#4 Washer (5/16 in OD x 0.03 in)", "material" : STEEL, "appearance" : BLACK },
                        WasherFinish.STAINLESS : { "innerDiameter" : 0.125 * inch, "outerDiameter" : 0.3125 * inch, "thickness" : 0.03 * inch, "name" : "#4 Washer (5/16 in OD x 0.03 in, Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY }
                    },
                    WasherType.OD_5_16_X_0_032 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.125 * inch, "outerDiameter" : 0.3125 * inch, "thickness" : 0.032 * inch, "name" : "#4 Washer (5/16 in OD x 0.032 in)", "material" : STEEL, "appearance" : BLACK }
                    }
                },
                FastenerSize.NO_6_32 : {
                    WasherType.OD_5_16_X_0_03 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.156 * inch, "outerDiameter" : 0.3125 * inch, "thickness" : 0.03 * inch, "name" : "#6 Washer (5/16 in OD x 0.03 in)", "material" : STEEL, "appearance" : BLACK },
                        WasherFinish.STAINLESS : { "innerDiameter" : 0.156 * inch, "outerDiameter" : 0.3125 * inch, "thickness" : 0.03 * inch, "name" : "#6 Washer (5/16 in OD x 0.03 in, Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY }
                    },
                    WasherType.OD_3_8_X_0_03 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.156 * inch, "outerDiameter" : 0.375 * inch, "thickness" : 0.03 * inch, "name" : "#6 Washer (3/8 in OD x 0.03 in)", "material" : STEEL, "appearance" : BLACK }
                    },
                    WasherType.OD_3_8_X_0_049 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.156 * inch, "outerDiameter" : 0.375 * inch, "thickness" : 0.049 * inch, "name" : "#6 Washer (3/8 in OD x 0.049 in)", "material" : STEEL, "appearance" : BLACK }
                    },
                    WasherType.OD_5_8_X_0_031 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.156 * inch, "outerDiameter" : 0.625 * inch, "thickness" : 0.031 * inch, "name" : "#6 Washer (5/8 in OD x 0.031 in)", "material" : STEEL, "appearance" : BLACK },
                        WasherFinish.STAINLESS : { "innerDiameter" : 0.156 * inch, "outerDiameter" : 0.625 * inch, "thickness" : 0.031 * inch, "name" : "#6 Washer (5/8 in OD x 0.031 in, Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY }
                    }
                },
                FastenerSize.NO_8_32 : {
                    WasherType.OD_3_8_X_0_03 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.188 * inch, "outerDiameter" : 0.375 * inch, "thickness" : 0.03 * inch, "name" : "#8 Washer (3/8 in OD x 0.03 in)", "material" : STEEL, "appearance" : BLACK },
                        WasherFinish.STAINLESS : { "innerDiameter" : 0.188 * inch, "outerDiameter" : 0.375 * inch, "thickness" : 0.03 * inch, "name" : "#8 Washer (3/8 in OD x 0.03 in, Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY }
                    },
                    WasherType.OD_7_16_X_0_049 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.188 * inch, "outerDiameter" : 0.4375 * inch, "thickness" : 0.049 * inch, "name" : "#8 Washer (7/16 in OD x 0.049 in)", "material" : STEEL, "appearance" : BLACK }
                    }
                },
                FastenerSize.NO_10_32 : {
                    WasherType.OD_3_8_X_0_012 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.219 * inch, "outerDiameter" : 0.375 * inch, "thickness" : 0.012 * inch, "name" : "#10 Washer (3/8 in OD x 0.012 in)", "material" : STEEL, "appearance" : BLACK }
                    },
                    WasherType.OD_3_8_X_0_031 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.219 * inch, "outerDiameter" : 0.375 * inch, "thickness" : 0.031 * inch, "name" : "#10 Washer (3/8 in OD x 0.031 in)", "material" : STEEL, "appearance" : BLACK }
                    },
                    WasherType.OD_7_16_X_0_03 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.219 * inch, "outerDiameter" : 0.4375 * inch, "thickness" : 0.03 * inch, "name" : "#10 Washer (7/16 in OD x 0.03 in)", "material" : STEEL, "appearance" : BLACK },
                        WasherFinish.STAINLESS : { "innerDiameter" : 0.219 * inch, "outerDiameter" : 0.4375 * inch, "thickness" : 0.03 * inch, "name" : "#10 Washer (7/16 in OD x 0.03 in, Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY }
                    },
                    WasherType.OD_1_2_X_0_04 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.219 * inch, "outerDiameter" : 0.5 * inch, "thickness" : 0.04 * inch, "name" : "#10 Washer (1/2 in OD x 0.04 in)", "material" : STEEL, "appearance" : BLACK }
                    },
                    WasherType.OD_1_2_X_0_049 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.219 * inch, "outerDiameter" : 0.5 * inch, "thickness" : 0.049 * inch, "name" : "#10 Washer (1/2 in OD x 0.049 in)", "material" : STEEL, "appearance" : BLACK }
                    },
                    WasherType.OD_5_8_X_0_031 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.219 * inch, "outerDiameter" : 0.625 * inch, "thickness" : 0.031 * inch, "name" : "#10 Washer (5/8 in OD x 0.031 in)", "material" : STEEL, "appearance" : BLACK }
                    },
                    WasherType.OD_3_4_X_0_062 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.219 * inch, "outerDiameter" : 0.75 * inch, "thickness" : 0.062 * inch, "name" : "#10 Washer (3/4 in OD x 0.062 in)", "material" : STEEL, "appearance" : BLACK },
                        WasherFinish.ZINC_PLATED : { "innerDiameter" : 0.219 * inch, "outerDiameter" : 0.75 * inch, "thickness" : 0.062 * inch, "name" : "#10 Washer (3/4 in OD x 0.062 in, Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY }
                    },
                    WasherType.OD_1_X_0_062 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.219 * inch, "outerDiameter" : 1 * inch, "thickness" : 0.062 * inch, "name" : "#10 Washer (1 in OD x 0.062 in)", "material" : STEEL, "appearance" : BLACK },
                        WasherFinish.ZINC_PLATED : { "innerDiameter" : 0.219 * inch, "outerDiameter" : 1 * inch, "thickness" : 0.062 * inch, "name" : "#10 Washer (1 in OD x 0.062 in, Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY }
                    }
                },
                FastenerSize.QUARTER_20 : {
                    WasherType.OD_3_8_X_0_012 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.281 * inch, "outerDiameter" : 0.375 * inch, "thickness" : 0.012 * inch, "name" : "1/4 in Washer (3/8 in OD x 0.012 in)", "material" : STEEL, "appearance" : BLACK }
                    },
                    WasherType.OD_3_8_X_0_031 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.281 * inch, "outerDiameter" : 0.375 * inch, "thickness" : 0.031 * inch, "name" : "1/4 in Washer (3/8 in OD x 0.031 in)", "material" : STEEL, "appearance" : BLACK }
                    },
                    WasherType.OD_5_8_X_0_05 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.281 * inch, "outerDiameter" : 0.625 * inch, "thickness" : 0.05 * inch, "name" : "1/4 in Washer (5/8 in OD x 0.05 in)", "material" : STEEL, "appearance" : BLACK },
                        WasherFinish.STAINLESS : { "innerDiameter" : 0.281 * inch, "outerDiameter" : 0.625 * inch, "thickness" : 0.05 * inch, "name" : "1/4 in Washer (5/8 in OD x 0.05 in, Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY }
                    },
                    WasherType.OD_5_8_X_0_063 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.281 * inch, "outerDiameter" : 0.625 * inch, "thickness" : 0.063 * inch, "name" : "1/4 in Washer (5/8 in OD x 0.063 in)", "material" : STEEL, "appearance" : BLACK },
                        WasherFinish.ZINC_PLATED : { "innerDiameter" : 0.281 * inch, "outerDiameter" : 0.625 * inch, "thickness" : 0.063 * inch, "name" : "1/4 in Washer (5/8 in OD x 0.063 in, Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY }
                    },
                    WasherType.OD_5_8_X_0_065 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.281 * inch, "outerDiameter" : 0.625 * inch, "thickness" : 0.065 * inch, "name" : "1/4 in Washer (5/8 in OD x 0.065 in)", "material" : STEEL, "appearance" : BLACK }
                    },
                    WasherType.OD_1_X_0_062 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.281 * inch, "outerDiameter" : 1 * inch, "thickness" : 0.062 * inch, "name" : "1/4 in Washer (1 in OD x 0.062 in)", "material" : STEEL, "appearance" : BLACK },
                        WasherFinish.ZINC_PLATED : { "innerDiameter" : 0.281 * inch, "outerDiameter" : 1 * inch, "thickness" : 0.062 * inch, "name" : "1/4 in Washer (1 in OD x 0.062 in, Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY }
                    },
                    WasherType.OD_3_X_0_06 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.281 * inch, "outerDiameter" : 3 * inch, "thickness" : 0.06 * inch, "name" : "1/4 in Washer (3 in OD x 0.06 in)", "material" : STEEL, "appearance" : BLACK },
                        WasherFinish.ZINC_PLATED : { "innerDiameter" : 0.281 * inch, "outerDiameter" : 3 * inch, "thickness" : 0.06 * inch, "name" : "1/4 in Washer (3 in OD x 0.06 in, Zinc plated)", "material" : STEEL, "appearance" : MEDIUM_GRAY }
                    }
                },
                FastenerSize.M3 : {
                    WasherType.MM_7_X_0_5 : {
                        WasherFinish.ZINC_PLATED : { "innerDiameter" : 3.2 * millimeter, "outerDiameter" : 7 * millimeter, "thickness" : 0.5 * millimeter, "name" : "M3 Washer (7 mm OD x 0.5 mm)", "material" : STEEL, "appearance" : MEDIUM_GRAY },
                        WasherFinish.STAINLESS : { "innerDiameter" : 3.2 * millimeter, "outerDiameter" : 7 * millimeter, "thickness" : 0.5 * millimeter, "name" : "M3 Washer (7 mm OD x 0.5 mm, Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                        WasherFinish.BLACK : { "innerDiameter" : 3.2 * millimeter, "outerDiameter" : 7 * millimeter, "thickness" : 0.5 * millimeter, "name" : "M3 Washer (7 mm OD x 0.5 mm, Black)", "material" : STEEL, "appearance" : BLACK }
                    }
                },
                FastenerSize.M4 : {
                    WasherType.MM_8_X_1 : {
                        WasherFinish.ZINC_PLATED : { "innerDiameter" : 4.3 * millimeter, "outerDiameter" : 8 * millimeter, "thickness" : 1 * millimeter, "name" : "M4 Washer (8 mm OD x 1 mm)", "material" : STEEL, "appearance" : MEDIUM_GRAY }
                    },
                    WasherType.MM_9_X_0_8 : {
                        WasherFinish.ZINC_PLATED : { "innerDiameter" : 4.3 * millimeter, "outerDiameter" : 9 * millimeter, "thickness" : 0.8 * millimeter, "name" : "M4 Washer (9 mm OD x 0.8 mm)", "material" : STEEL, "appearance" : MEDIUM_GRAY }
                    },
                    WasherType.MM_9_X_0_9 : {
                        WasherFinish.ZINC_PLATED : { "innerDiameter" : 4.3 * millimeter, "outerDiameter" : 9 * millimeter, "thickness" : 0.9 * millimeter, "name" : "M4 Washer (9 mm OD x 0.9 mm)", "material" : STEEL, "appearance" : MEDIUM_GRAY },
                        WasherFinish.STAINLESS : { "innerDiameter" : 4.3 * millimeter, "outerDiameter" : 9 * millimeter, "thickness" : 0.9 * millimeter, "name" : "M4 Washer (9 mm OD x 0.9 mm, Stainless steel)", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                        WasherFinish.BLACK : { "innerDiameter" : 4.3 * millimeter, "outerDiameter" : 9 * millimeter, "thickness" : 0.9 * millimeter, "name" : "M4 Washer (9 mm OD x 0.9 mm, Black)", "material" : STEEL, "appearance" : BLACK }
                    },
                    WasherType.MM_10_9_X_1_5 : {
                        WasherFinish.ZINC_PLATED : { "innerDiameter" : 4.3 * millimeter, "outerDiameter" : 10.9 * millimeter, "thickness" : 1.5 * millimeter, "name" : "M4 Washer (10.9 mm OD x 1.5 mm)", "material" : STEEL, "appearance" : MEDIUM_GRAY }
                    }
                }
            },
            FastenerVendor.MCMASTER : {
                FastenerSize.NO_4_40 : {
                    WasherType.OD_5_16_X_0_03 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.125 * inch, "outerDiameter" : 0.3125 * inch, "thickness" : 0.03 * inch, "name" : "#4 Washer (5/16 in OD x 0.03 in)", "vendor" : "McMaster-Carr", "partNumber" : "96765A110", "url" : "https://www.mcmaster.com/96765A110/", "material" : STAINLESS_STEEL, "appearance" : BLACK },
                        WasherFinish.STAINLESS : { "innerDiameter" : 0.125 * inch, "outerDiameter" : 0.3125 * inch, "thickness" : 0.03 * inch, "name" : "#4 Washer (5/16 in OD x 0.03 in, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92141A005", "url" : "https://www.mcmaster.com/92141A005/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY }
                    }
                },
                FastenerSize.NO_6_32 : {
                    WasherType.OD_5_16_X_0_03 : {
                        WasherFinish.STAINLESS : { "innerDiameter" : 0.156 * inch, "outerDiameter" : 0.3125 * inch, "thickness" : 0.03 * inch, "name" : "#6 Washer (5/16 in OD x 0.03 in, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92141A008", "url" : "https://www.mcmaster.com/92141A008/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY }
                    },
                    WasherType.OD_3_8_X_0_03 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.156 * inch, "outerDiameter" : 0.375 * inch, "thickness" : 0.03 * inch, "name" : "#6 Washer (3/8 in OD x 0.03 in)", "vendor" : "McMaster-Carr", "partNumber" : "96765A115", "url" : "https://www.mcmaster.com/96765A115/", "material" : STAINLESS_STEEL, "appearance" : BLACK }
                    }
                },
                FastenerSize.NO_8_32 : {
                    WasherType.OD_3_8_X_0_03 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.188 * inch, "outerDiameter" : 0.375 * inch, "thickness" : 0.03 * inch, "name" : "#8 Washer (3/8 in OD x 0.03 in)", "vendor" : "McMaster-Carr", "partNumber" : "96765A120", "url" : "https://www.mcmaster.com/96765A120/", "material" : STAINLESS_STEEL, "appearance" : BLACK },
                        WasherFinish.STAINLESS : { "innerDiameter" : 0.188 * inch, "outerDiameter" : 0.375 * inch, "thickness" : 0.03 * inch, "name" : "#8 Washer (3/8 in OD x 0.03 in, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92141A009", "url" : "https://www.mcmaster.com/92141A009/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY }
                    }
                },
                FastenerSize.NO_10_32 : {
                    WasherType.OD_7_16_X_0_03 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.219 * inch, "outerDiameter" : 0.4375 * inch, "thickness" : 0.03 * inch, "name" : "#10 Washer (7/16 in OD x 0.03 in)", "vendor" : "McMaster-Carr", "partNumber" : "96765A125", "url" : "https://www.mcmaster.com/96765A125/", "material" : STAINLESS_STEEL, "appearance" : BLACK },
                        WasherFinish.STAINLESS : { "innerDiameter" : 0.219 * inch, "outerDiameter" : 0.4375 * inch, "thickness" : 0.03 * inch, "name" : "#10 Washer (7/16 in OD x 0.03 in, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92141A011", "url" : "https://www.mcmaster.com/92141A011/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY }
                    },
                    WasherType.OD_1_2_X_0_04 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.219 * inch, "outerDiameter" : 0.5 * inch, "thickness" : 0.04 * inch, "name" : "#10 Washer (1/2 in OD x 0.04 in)", "vendor" : "McMaster-Carr", "partNumber" : "90377A123", "url" : "https://www.mcmaster.com/90377A123/", "material" : STAINLESS_STEEL, "appearance" : BLACK }
                    }
                },
                FastenerSize.QUARTER_20 : {
                    WasherType.OD_5_8_X_0_05 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.281 * inch, "outerDiameter" : 0.625 * inch, "thickness" : 0.05 * inch, "name" : "1/4 in Washer (5/8 in OD x 0.05 in)", "vendor" : "McMaster-Carr", "partNumber" : "96765A140", "url" : "https://www.mcmaster.com/96765A140/", "material" : STAINLESS_STEEL, "appearance" : BLACK },
                        WasherFinish.STAINLESS : { "innerDiameter" : 0.281 * inch, "outerDiameter" : 0.625 * inch, "thickness" : 0.05 * inch, "name" : "1/4 in Washer (5/8 in OD x 0.05 in, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "92141A029", "url" : "https://www.mcmaster.com/92141A029/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY }
                    }
                },
                FastenerSize.M3 : {
                    WasherType.MM_7_X_0_5 : {
                        WasherFinish.ZINC_PLATED : { "innerDiameter" : 3.2 * millimeter, "outerDiameter" : 7 * millimeter, "thickness" : 0.5 * millimeter, "name" : "M3 Washer (7 mm OD x 0.5 mm)", "vendor" : "McMaster-Carr", "partNumber" : "91166A210", "url" : "https://www.mcmaster.com/91166A210/", "material" : STEEL, "appearance" : MEDIUM_GRAY },
                        WasherFinish.STAINLESS : { "innerDiameter" : 3.2 * millimeter, "outerDiameter" : 7 * millimeter, "thickness" : 0.5 * millimeter, "name" : "M3 Washer (7 mm OD x 0.5 mm, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "93475A210", "url" : "https://www.mcmaster.com/93475A210/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                        WasherFinish.BLACK : { "innerDiameter" : 3.2 * millimeter, "outerDiameter" : 7 * millimeter, "thickness" : 0.5 * millimeter, "name" : "M3 Washer (7 mm OD x 0.5 mm, Black)", "vendor" : "McMaster-Carr", "partNumber" : "98269A420", "url" : "https://www.mcmaster.com/98269A420/", "material" : STEEL, "appearance" : BLACK }
                    }
                },
                FastenerSize.M4 : {
                    WasherType.MM_9_X_0_9 : {
                        WasherFinish.ZINC_PLATED : { "innerDiameter" : 4.3 * millimeter, "outerDiameter" : 9 * millimeter, "thickness" : 0.9 * millimeter, "name" : "M4 Washer (9 mm OD x 0.9 mm)", "vendor" : "McMaster-Carr", "partNumber" : "91166A230", "url" : "https://www.mcmaster.com/91166A230/", "material" : STEEL, "appearance" : MEDIUM_GRAY },
                        WasherFinish.STAINLESS : { "innerDiameter" : 4.3 * millimeter, "outerDiameter" : 9 * millimeter, "thickness" : 0.9 * millimeter, "name" : "M4 Washer (9 mm OD x 0.9 mm, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "93475A230", "url" : "https://www.mcmaster.com/93475A230/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                        WasherFinish.BLACK : { "innerDiameter" : 4.3 * millimeter, "outerDiameter" : 9 * millimeter, "thickness" : 0.9 * millimeter, "name" : "M4 Washer (9 mm OD x 0.9 mm, Black)", "vendor" : "McMaster-Carr", "partNumber" : "98687A141", "url" : "https://www.mcmaster.com/98687A141/", "material" : STEEL, "appearance" : BLACK }
                    }
                }
            },
            FastenerVendor.WCP : {
                FastenerSize.NO_10_32 : {
                    WasherType.OD_3_8_X_0_012 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.219 * inch, "outerDiameter" : 0.375 * inch, "thickness" : 0.012 * inch, "name" : "#10 Washer (3/8 in OD x 0.012 in)", "vendor" : "WCP", "partNumber" : "WCP-0038", "url" : "https://wcproducts.com/products/wcp-0038", "material" : STEEL, "appearance" : BLACK }
                    },
                    WasherType.OD_3_8_X_0_031 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.219 * inch, "outerDiameter" : 0.375 * inch, "thickness" : 0.031 * inch, "name" : "#10 Washer (3/8 in OD x 0.031 in)", "vendor" : "WCP", "partNumber" : "WCP-0197", "url" : "https://wcproducts.com/products/wcp-0197", "material" : STEEL, "appearance" : BLACK }
                    },
                    WasherType.OD_5_8_X_0_031 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.219 * inch, "outerDiameter" : 0.625 * inch, "thickness" : 0.031 * inch, "name" : "#10 Washer (5/8 in OD x 0.031 in)", "vendor" : "WCP", "partNumber" : "WCP-0523", "url" : "https://wcproducts.com/products/wcp-0523", "material" : STEEL, "appearance" : BLACK }
                    }
                },
                FastenerSize.QUARTER_20 : {
                    WasherType.OD_3_8_X_0_012 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.281 * inch, "outerDiameter" : 0.375 * inch, "thickness" : 0.012 * inch, "name" : "1/4 in Washer (3/8 in OD x 0.012 in)", "vendor" : "WCP", "partNumber" : "WCP-0039", "url" : "https://wcproducts.com/products/wcp-0039", "material" : STEEL, "appearance" : BLACK }
                    },
                    WasherType.OD_3_8_X_0_031 : {
                        WasherFinish.BLACK : { "innerDiameter" : 0.281 * inch, "outerDiameter" : 0.375 * inch, "thickness" : 0.031 * inch, "name" : "1/4 in Washer (3/8 in OD x 0.031 in)", "vendor" : "WCP", "partNumber" : "WCP-0198", "url" : "https://wcproducts.com/products/wcp-0198", "material" : STEEL, "appearance" : BLACK }
                    }
                }
            },
            FastenerVendor.ANDYMARK : {
                FastenerSize.NO_6_32 : {
                    WasherType.OD_5_8_X_0_031 : {
                        WasherFinish.STAINLESS : { "innerDiameter" : 0.156 * inch, "outerDiameter" : 0.625 * inch, "thickness" : 0.031 * inch, "name" : "#6 Washer (5/8 in OD x 0.031 in, Stainless steel)", "vendor" : "AndyMark", "partNumber" : "am-1658", "url" : "https://andymark.com/products/6-x-0-625-in-od-fender-washer", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY }
                    }
                },
                FastenerSize.NO_10_32 : {
                    WasherType.OD_3_4_X_0_062 : {
                        WasherFinish.ZINC_PLATED : { "innerDiameter" : 0.219 * inch, "outerDiameter" : 0.75 * inch, "thickness" : 0.062 * inch, "name" : "#10 Washer (3/4 in OD x 0.062 in, Zinc plated)", "vendor" : "AndyMark", "partNumber" : "am-1523", "url" : "https://andymark.com/products/10-x-0-75-in-fender-washer", "material" : STEEL, "appearance" : MEDIUM_GRAY }
                    },
                    WasherType.OD_1_X_0_062 : {
                        WasherFinish.ZINC_PLATED : { "innerDiameter" : 0.219 * inch, "outerDiameter" : 1 * inch, "thickness" : 0.062 * inch, "name" : "#10 Washer (1 in OD x 0.062 in, Zinc plated)", "vendor" : "AndyMark", "partNumber" : "am-1575", "url" : "https://andymark.com/products/10-x-1-in-fender-washer", "material" : STEEL, "appearance" : MEDIUM_GRAY }
                    }
                },
                FastenerSize.QUARTER_20 : {
                    WasherType.OD_5_8_X_0_063 : {
                        WasherFinish.ZINC_PLATED : { "innerDiameter" : 0.281 * inch, "outerDiameter" : 0.625 * inch, "thickness" : 0.063 * inch, "name" : "1/4 in Washer (5/8 in OD x 0.063 in, Zinc plated)", "vendor" : "AndyMark", "partNumber" : "am-1027", "url" : "https://andymark.com/products/1-4-in-flat-washer", "material" : STEEL, "appearance" : MEDIUM_GRAY }
                    },
                    WasherType.OD_1_X_0_062 : {
                        WasherFinish.ZINC_PLATED : { "innerDiameter" : 0.281 * inch, "outerDiameter" : 1 * inch, "thickness" : 0.062 * inch, "name" : "1/4 in Washer (1 in OD x 0.062 in, Zinc plated)", "vendor" : "AndyMark", "partNumber" : "am-1421", "url" : "https://andymark.com/products/1-4-in-x-1-in-fender-washer", "material" : STEEL, "appearance" : MEDIUM_GRAY }
                    },
                    WasherType.OD_3_X_0_06 : {
                        WasherFinish.ZINC_PLATED : { "innerDiameter" : 0.252 * inch, "outerDiameter" : 3 * inch, "thickness" : 0.06 * inch, "name" : "1/4 in Washer (3 in OD x 0.06 in, Zinc plated)", "vendor" : "AndyMark", "partNumber" : "am-1628", "url" : "https://andymark.com/products/1-4-in-id-3-in-od-fender-washer", "material" : STEEL, "appearance" : MEDIUM_GRAY }
                    }
                }
            },
            FastenerVendor.GOBILDA : {
                FastenerSize.M4 : {
                    WasherType.MM_8_X_1 : {
                        WasherFinish.ZINC_PLATED : { "innerDiameter" : 4 * millimeter, "outerDiameter" : 8 * millimeter, "thickness" : 1 * millimeter, "name" : "M4 Washer (8 mm OD x 1 mm)", "vendor" : "goBILDA", "partNumber" : "2801-0004-0008", "url" : "https://www.gobilda.com/2801-series-zinc-plated-steel-washer-4mm-id-x-8mm-od/", "material" : STEEL, "appearance" : MEDIUM_GRAY }
                    },
                    WasherType.MM_10_9_X_1_5 : {
                        WasherFinish.ZINC_PLATED : { "innerDiameter" : 4.15 * millimeter, "outerDiameter" : 10.9 * millimeter, "thickness" : 1.5 * millimeter, "name" : "M4 Washer (10.9 mm OD x 1.5 mm)", "vendor" : "goBILDA", "partNumber" : "2801-0004-0011", "url" : "https://www.gobilda.com/2801-series-zinc-plated-steel-washer-4mm-id-x-11mm-od-25-pack/", "material" : STEEL, "appearance" : MEDIUM_GRAY }
                    }
                }
            },
            FastenerVendor.REV : {
                FastenerSize.M3 : {
                    WasherType.MM_7_X_0_5 : {
                        WasherFinish.STAINLESS : { "innerDiameter" : 3.2 * millimeter, "outerDiameter" : 7 * millimeter, "thickness" : 0.5 * millimeter, "name" : "M3 Washer (7 mm OD x 0.5 mm, Stainless steel)", "vendor" : "REV", "partNumber" : "REV-41-2886", "url" : "https://www.revrobotics.com/rev-41-2886/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY }
                    }
                }
            }
        };

/** Which part set each retainer size is in, as FASTENER_SIZES says of its sizes. */
export const RETAINER_SIZES = {
            RetainerSize.MM_2 : { "metric" : false },
            RetainerSize.IN_3_16 : { "metric" : false },
            RetainerSize.IN_3_8 : { "metric" : false },
            RetainerSize.IN_1_2 : { "metric" : false },
            RetainerSize.MM_8 : { "metric" : true },
            RetainerSize.MM_12 : { "metric" : true }
        };

export const CARBON_STEEL = material("Carbon Steel", 0.284 * pound / inch ^ 3);

export const ALUMINUM_5052 = material("Aluminum - 5052", 0.097 * pound / inch ^ 3);

export const RIVET_COUNTERSINK_ANGLE = 120 * degree;

export const RETAINERS = {
            RetainerVendor.GENERIC : {
                RetainerType.E_CLIP : {
                    RetainerSize.MM_2 : { "outerDiameter" : 2.9 * millimeter, "innerDiameter" : 1.01 * millimeter, "pocketDiameter" : 2.01808 * millimeter, "thickness" : 0.3 * millimeter, "filletRadius" : 0.18 * millimeter, "prongFilletRadius" : 0 * millimeter, "prongAngle" : 20.704811 * degree, "openingAngle" : 13.942784 * degree, "opening" : 0.75, "pocketAngle" : 0 * degree, "name" : "2 mm E-Clip", "material" : CARBON_STEEL, "appearance" : BLACK },
                    RetainerSize.IN_3_16 : { "outerDiameter" : 0.335 * inch, "innerDiameter" : 0.145 * inch, "pocketDiameter" : 0.247742 * inch, "thickness" : 0.025 * inch, "filletRadius" : 0.0175 * inch, "prongFilletRadius" : 0.00875 * inch, "prongAngle" : 18.434949 * degree, "openingAngle" : 17.347577 * degree, "opening" : 0.8, "pocketAngle" : 0 * degree, "name" : "3/16 in E-Clip", "material" : CARBON_STEEL, "appearance" : BLACK },
                    RetainerSize.IN_3_8 : { "outerDiameter" : 0.66 * inch, "innerDiameter" : 0.3 * inch, "pocketDiameter" : 0.495484 * inch, "thickness" : 0.035 * inch, "filletRadius" : 0.0245 * inch, "prongFilletRadius" : 0.01225 * inch, "prongAngle" : 18.434949 * degree, "openingAngle" : 17.347577 * degree, "opening" : 0.8, "pocketAngle" : 0 * degree, "name" : "3/8 in E-Clip", "material" : CARBON_STEEL, "appearance" : BLACK },
                    RetainerSize.IN_1_2 : { "outerDiameter" : 0.8 * inch, "innerDiameter" : 0.392 * inch, "pocketDiameter" : 0.615226 * inch, "thickness" : 0.042 * inch, "filletRadius" : 0.0294 * inch, "prongFilletRadius" : 0.0147 * inch, "prongAngle" : 18.434949 * degree, "openingAngle" : 17.347577 * degree, "opening" : 0.8, "pocketAngle" : 0 * degree, "name" : "1/2 in E-Clip", "material" : CARBON_STEEL, "appearance" : BLACK },
                    RetainerSize.MM_8 : { "outerDiameter" : 12.3 * millimeter, "innerDiameter" : 6 * millimeter, "pocketDiameter" : 8.8052 * millimeter, "thickness" : 0.7 * millimeter, "filletRadius" : 0.42 * millimeter, "prongFilletRadius" : 0 * millimeter, "prongAngle" : 20.7058 * degree, "openingAngle" : 38.5 * degree, "opening" : 0.6926, "pocketAngle" : 0 * degree, "endFilletRadius" : 0.6393 * millimeter, "name" : "8 mm E-Clip", "material" : CARBON_STEEL, "appearance" : BLACK },
                    RetainerSize.MM_12 : { "outerDiameter" : 18 * millimeter, "innerDiameter" : 9.1 * millimeter, "pocketDiameter" : 14.2 * millimeter, "thickness" : 1 * millimeter, "filletRadius" : 0.8 * millimeter, "prongFilletRadius" : 0.5 * millimeter, "prongAngle" : 16.9998 * degree, "openingAngle" : 16.2496 * degree, "opening" : 0.90336, "pocketAngle" : -17.0175 * degree, "name" : "12 mm E-Clip", "material" : CARBON_STEEL, "appearance" : BLACK }
                },
                RetainerType.RETAINING_RING : {
                    RetainerSize.IN_3_8 : { "innerDiameter" : 0.338 * inch, "outerDiameter" : 0.417172 * inch, "rimOffset" : 0.010414 * inch, "thickness" : 0.025 * inch, "lugRadius" : 0.257 * inch, "lugWidth" : 0.066 * inch, "lugAngle" : 19.394359 * degree, "filletRadius" : 0.031 * inch, "holeDiameter" : 0.041 * inch, "gapAngle" : 1 * degree, "name" : "3/8 in Retaining Ring", "material" : CARBON_STEEL, "appearance" : BLACK },
                    RetainerSize.IN_1_2 : { "innerDiameter" : 0.461 * inch, "outerDiameter" : 0.56446 * inch, "rimOffset" : 0.01327 * inch, "thickness" : 0.035 * inch, "lugRadius" : 0.3385 * inch, "lugWidth" : 0.081 * inch, "lugAngle" : 23.0524 * degree, "filletRadius" : 0.0355 * inch, "holeDiameter" : 0.047 * inch, "gapAngle" : 1 * degree, "name" : "1/2 in Retaining Ring", "material" : CARBON_STEEL, "appearance" : BLACK }
                }
            },
            RetainerVendor.MCMASTER : {
                RetainerType.E_CLIP : {
                    RetainerSize.MM_2 : { "outerDiameter" : 2.9 * millimeter, "innerDiameter" : 1.01 * millimeter, "pocketDiameter" : 2.01808 * millimeter, "thickness" : 0.3 * millimeter, "filletRadius" : 0.18 * millimeter, "prongFilletRadius" : 0 * millimeter, "prongAngle" : 20.704811 * degree, "openingAngle" : 13.942784 * degree, "opening" : 0.75, "pocketAngle" : 0 * degree, "name" : "2 mm E-Clip", "vendor" : "McMaster-Carr", "partNumber" : "98543A060", "url" : "https://www.mcmaster.com/98543A060/", "material" : CARBON_STEEL, "appearance" : BLACK },
                    RetainerSize.IN_3_16 : { "outerDiameter" : 0.335 * inch, "innerDiameter" : 0.145 * inch, "pocketDiameter" : 0.247742 * inch, "thickness" : 0.025 * inch, "filletRadius" : 0.0175 * inch, "prongFilletRadius" : 0.00875 * inch, "prongAngle" : 18.434949 * degree, "openingAngle" : 17.347577 * degree, "opening" : 0.8, "pocketAngle" : 0 * degree, "name" : "3/16 in E-Clip", "vendor" : "McMaster-Carr", "partNumber" : "97431A280", "url" : "https://www.mcmaster.com/97431A280/", "material" : CARBON_STEEL, "appearance" : BLACK },
                    RetainerSize.IN_3_8 : { "outerDiameter" : 0.66 * inch, "innerDiameter" : 0.3 * inch, "pocketDiameter" : 0.495484 * inch, "thickness" : 0.035 * inch, "filletRadius" : 0.0245 * inch, "prongFilletRadius" : 0.01225 * inch, "prongAngle" : 18.434949 * degree, "openingAngle" : 17.347577 * degree, "opening" : 0.8, "pocketAngle" : 0 * degree, "name" : "3/8 in E-Clip", "vendor" : "McMaster-Carr", "partNumber" : "97431A320", "url" : "https://www.mcmaster.com/97431A320/", "material" : CARBON_STEEL, "appearance" : BLACK },
                    RetainerSize.IN_1_2 : { "outerDiameter" : 0.8 * inch, "innerDiameter" : 0.392 * inch, "pocketDiameter" : 0.615226 * inch, "thickness" : 0.042 * inch, "filletRadius" : 0.0294 * inch, "prongFilletRadius" : 0.0147 * inch, "prongAngle" : 18.434949 * degree, "openingAngle" : 17.347577 * degree, "opening" : 0.8, "pocketAngle" : 0 * degree, "name" : "1/2 in E-Clip", "vendor" : "McMaster-Carr", "partNumber" : "97431A340", "url" : "https://www.mcmaster.com/97431A340/", "material" : CARBON_STEEL, "appearance" : BLACK },
                    RetainerSize.MM_8 : { "outerDiameter" : 11.8 * millimeter, "innerDiameter" : 5.26 * millimeter, "pocketDiameter" : 8.7483 * millimeter, "thickness" : 0.7 * millimeter, "filletRadius" : 0.42 * millimeter, "prongFilletRadius" : 0 * millimeter, "prongAngle" : 20.704811 * degree, "openingAngle" : 13.942784 * degree, "opening" : 0.75, "pocketAngle" : 0 * degree, "name" : "8 mm E-Clip", "vendor" : "McMaster-Carr", "partNumber" : "98543A114", "url" : "https://www.mcmaster.com/98543A114/", "material" : CARBON_STEEL, "appearance" : BLACK }
                },
                RetainerType.RETAINING_RING : {
                    RetainerSize.IN_3_8 : { "innerDiameter" : 0.338 * inch, "outerDiameter" : 0.417172 * inch, "rimOffset" : 0.010414 * inch, "thickness" : 0.025 * inch, "lugRadius" : 0.257 * inch, "lugWidth" : 0.066 * inch, "lugAngle" : 19.394359 * degree, "filletRadius" : 0.031 * inch, "holeDiameter" : 0.041 * inch, "gapAngle" : 1 * degree, "name" : "3/8 in Retaining Ring", "vendor" : "McMaster-Carr", "partNumber" : "97633A170", "url" : "https://www.mcmaster.com/97633A170/", "material" : CARBON_STEEL, "appearance" : BLACK },
                    RetainerSize.IN_1_2 : { "innerDiameter" : 0.461 * inch, "outerDiameter" : 0.56446 * inch, "rimOffset" : 0.01327 * inch, "thickness" : 0.035 * inch, "lugRadius" : 0.3385 * inch, "lugWidth" : 0.081 * inch, "lugAngle" : 23.0524 * degree, "filletRadius" : 0.0355 * inch, "holeDiameter" : 0.047 * inch, "gapAngle" : 1 * degree, "name" : "1/2 in Retaining Ring", "vendor" : "McMaster-Carr", "partNumber" : "97633A200", "url" : "https://www.mcmaster.com/97633A200/", "material" : CARBON_STEEL, "appearance" : BLACK }
                }
            },
            RetainerVendor.WCP : {
                RetainerType.E_CLIP : {
                    RetainerSize.MM_2 : { "outerDiameter" : 2.9 * millimeter, "innerDiameter" : 1.01 * millimeter, "pocketDiameter" : 2.01808 * millimeter, "thickness" : 0.3 * millimeter, "filletRadius" : 0.18 * millimeter, "prongFilletRadius" : 0 * millimeter, "prongAngle" : 20.704811 * degree, "openingAngle" : 13.942784 * degree, "opening" : 0.75, "pocketAngle" : 0 * degree, "name" : "2 mm E-Clip", "vendor" : "WCP", "partNumber" : "WCP-0227", "url" : "https://wcproducts.com/products/wcp-0227", "material" : CARBON_STEEL, "appearance" : BLACK }
                },
                RetainerType.RETAINING_RING : {
                    RetainerSize.IN_3_8 : { "innerDiameter" : 0.338 * inch, "outerDiameter" : 0.417172 * inch, "rimOffset" : 0.010414 * inch, "thickness" : 0.025 * inch, "lugRadius" : 0.257 * inch, "lugWidth" : 0.066 * inch, "lugAngle" : 19.394359 * degree, "filletRadius" : 0.031 * inch, "holeDiameter" : 0.041 * inch, "gapAngle" : 1 * degree, "name" : "3/8 in Retaining Ring", "vendor" : "WCP", "partNumber" : "WCP-0228", "url" : "https://wcproducts.com/products/wcp-0228", "material" : CARBON_STEEL, "appearance" : BLACK },
                    RetainerSize.IN_1_2 : { "innerDiameter" : 0.461 * inch, "outerDiameter" : 0.56446 * inch, "rimOffset" : 0.01327 * inch, "thickness" : 0.035 * inch, "lugRadius" : 0.3385 * inch, "lugWidth" : 0.081 * inch, "lugAngle" : 23.0524 * degree, "filletRadius" : 0.0355 * inch, "holeDiameter" : 0.047 * inch, "gapAngle" : 1 * degree, "name" : "1/2 in Retaining Ring", "vendor" : "WCP", "partNumber" : "WCP-0229", "url" : "https://wcproducts.com/products/wcp-0229", "material" : CARBON_STEEL, "appearance" : BLACK }
                }
            },
            RetainerVendor.ANDYMARK : {
                RetainerType.E_CLIP : {
                    RetainerSize.IN_3_16 : { "outerDiameter" : 0.335 * inch, "innerDiameter" : 0.145 * inch, "pocketDiameter" : 0.247742 * inch, "thickness" : 0.025 * inch, "filletRadius" : 0.0175 * inch, "prongFilletRadius" : 0.00875 * inch, "prongAngle" : 18.434949 * degree, "openingAngle" : 17.347577 * degree, "opening" : 0.8, "pocketAngle" : 0 * degree, "name" : "3/16 in E-Clip", "vendor" : "AndyMark", "partNumber" : "am-1155", "url" : "https://andymark.com/products/3-16-in-e-clip", "material" : CARBON_STEEL, "appearance" : BLACK },
                    RetainerSize.IN_3_8 : { "outerDiameter" : 0.66 * inch, "innerDiameter" : 0.3 * inch, "pocketDiameter" : 0.495484 * inch, "thickness" : 0.035 * inch, "filletRadius" : 0.0245 * inch, "prongFilletRadius" : 0.01225 * inch, "prongAngle" : 18.434949 * degree, "openingAngle" : 17.347577 * degree, "opening" : 0.8, "pocketAngle" : 0 * degree, "name" : "3/8 in E-Clip", "vendor" : "AndyMark", "partNumber" : "am-1124", "url" : "https://andymark.com/products/3-8-in-e-clip", "material" : CARBON_STEEL, "appearance" : BLACK },
                    RetainerSize.IN_1_2 : { "outerDiameter" : 0.8 * inch, "innerDiameter" : 0.392 * inch, "pocketDiameter" : 0.615226 * inch, "thickness" : 0.042 * inch, "filletRadius" : 0.0294 * inch, "prongFilletRadius" : 0.0147 * inch, "prongAngle" : 18.434949 * degree, "openingAngle" : 17.347577 * degree, "opening" : 0.8, "pocketAngle" : 0 * degree, "name" : "1/2 in E-Clip", "vendor" : "AndyMark", "partNumber" : "am-0206", "url" : "https://andymark.com/products/1-2-in-e-clip", "material" : CARBON_STEEL, "appearance" : BLACK }
                }
            },
            RetainerVendor.GOBILDA : {
                RetainerType.E_CLIP : {
                    RetainerSize.MM_8 : { "outerDiameter" : 12.3 * millimeter, "innerDiameter" : 6 * millimeter, "pocketDiameter" : 8.8052 * millimeter, "thickness" : 0.7 * millimeter, "filletRadius" : 0.42 * millimeter, "prongFilletRadius" : 0 * millimeter, "prongAngle" : 20.7058 * degree, "openingAngle" : 38.5 * degree, "opening" : 0.6926, "pocketAngle" : 0 * degree, "endFilletRadius" : 0.6393 * millimeter, "name" : "8 mm E-Clip", "vendor" : "goBILDA", "material" : CARBON_STEEL, "appearance" : BLACK },
                    RetainerSize.MM_12 : { "outerDiameter" : 18 * millimeter, "innerDiameter" : 9.1 * millimeter, "pocketDiameter" : 14.2 * millimeter, "thickness" : 1 * millimeter, "filletRadius" : 0.8 * millimeter, "prongFilletRadius" : 0.5 * millimeter, "prongAngle" : 16.9998 * degree, "openingAngle" : 16.2496 * degree, "opening" : 0.90336, "pocketAngle" : -17.0175 * degree, "name" : "12 mm E-Clip", "vendor" : "goBILDA", "material" : CARBON_STEEL, "appearance" : BLACK }
                }
            }
        };

/** Each rivet size's body, dome and countersunk heads, the drill its hole takes, and its mandrel. */
export const RIVET_SIZES = {
            RivetSize.IN_1_8 : { "name" : "1/8 in (#4)", "diameter" : 0.125 * inch, "headDiameter" : 0.25 * inch, "headHeight" : 0.04 * inch, "holeDiameter" : 0.1285 * inch, "mandrelDiameter" : 0.076 * inch, "countersunkHeadDiameter" : 0.22 * inch },
            RivetSize.IN_5_32 : { "name" : "5/32 in (#8)", "diameter" : 0.15625 * inch, "headDiameter" : 0.312 * inch, "headHeight" : 0.05 * inch, "holeDiameter" : 0.161 * inch, "mandrelDiameter" : 0.095 * inch, "countersunkHeadDiameter" : 0.281 * inch },
            RivetSize.IN_3_16 : { "name" : "3/16 in (#10)", "diameter" : 0.1875 * inch, "headDiameter" : 0.375 * inch, "headHeight" : 0.06 * inch, "holeDiameter" : 0.191 * inch, "mandrelDiameter" : 0.114 * inch, "countersunkHeadDiameter" : 0.348 * inch }
        };

/** The thickness each grip range holds together. */
export const RIVET_GRIPS = {
            RivetGrip.GRIP_032_062 : { "name" : "0.032 to 0.062 in", "minGrip" : 0.032 * inch, "maxGrip" : 0.062 * inch },
            RivetGrip.GRIP_030_125 : { "name" : "0.030 to 0.125 in", "minGrip" : 0.03 * inch, "maxGrip" : 0.125 * inch },
            RivetGrip.GRIP_1_8 : { "name" : "1/32 to 1/8 in", "minGrip" : 0.03125 * inch, "maxGrip" : 0.125 * inch },
            RivetGrip.GRIP_062_125 : { "name" : "0.062 to 0.125 in", "minGrip" : 0.062 * inch, "maxGrip" : 0.125 * inch },
            RivetGrip.GRIP_063_125 : { "name" : "0.063 to 0.125 in", "minGrip" : 0.063 * inch, "maxGrip" : 0.125 * inch },
            RivetGrip.GRIP_092_125 : { "name" : "0.092 to 0.125 in", "minGrip" : 0.092 * inch, "maxGrip" : 0.125 * inch },
            RivetGrip.GRIP_090_159 : { "name" : "0.090 to 0.159 in", "minGrip" : 0.09 * inch, "maxGrip" : 0.159 * inch },
            RivetGrip.GRIP_126_187 : { "name" : "0.126 to 0.187 in", "minGrip" : 0.126 * inch, "maxGrip" : 0.187 * inch },
            RivetGrip.GRIP_3_16 : { "name" : "1/8 to 3/16 in", "minGrip" : 0.125 * inch, "maxGrip" : 0.1875 * inch },
            RivetGrip.GRIP_125_188 : { "name" : "0.125 to 0.188 in", "minGrip" : 0.125 * inch, "maxGrip" : 0.188 * inch },
            RivetGrip.GRIP_125_250 : { "name" : "0.125 to 0.250 in", "minGrip" : 0.125 * inch, "maxGrip" : 0.25 * inch },
            RivetGrip.GRIP_126_250 : { "name" : "0.126 to 0.250 in", "minGrip" : 0.126 * inch, "maxGrip" : 0.25 * inch },
            RivetGrip.GRIP_159_250 : { "name" : "0.159 to 0.250 in", "minGrip" : 0.159 * inch, "maxGrip" : 0.25 * inch },
            RivetGrip.GRIP_1_4 : { "name" : "3/16 to 1/4 in", "minGrip" : 0.1875 * inch, "maxGrip" : 0.25 * inch },
            RivetGrip.GRIP_188_250 : { "name" : "0.188 to 0.250 in", "minGrip" : 0.188 * inch, "maxGrip" : 0.25 * inch },
            RivetGrip.GRIP_251_312 : { "name" : "0.251 to 0.312 in", "minGrip" : 0.251 * inch, "maxGrip" : 0.312 * inch },
            RivetGrip.GRIP_3_8 : { "name" : "1/4 to 3/8 in", "minGrip" : 0.25 * inch, "maxGrip" : 0.375 * inch },
            RivetGrip.GRIP_251_375 : { "name" : "0.251 to 0.375 in", "minGrip" : 0.251 * inch, "maxGrip" : 0.375 * inch },
            RivetGrip.GRIP_313_375 : { "name" : "0.313 to 0.375 in", "minGrip" : 0.313 * inch, "maxGrip" : 0.375 * inch },
            RivetGrip.GRIP_250_438 : { "name" : "0.250 to 0.438 in", "minGrip" : 0.25 * inch, "maxGrip" : 0.438 * inch },
            RivetGrip.GRIP_1_2 : { "name" : "3/8 to 1/2 in", "minGrip" : 0.375 * inch, "maxGrip" : 0.5 * inch },
            RivetGrip.GRIP_375_500 : { "name" : "0.375 to 0.500 in", "minGrip" : 0.375 * inch, "maxGrip" : 0.5 * inch },
            RivetGrip.GRIP_376_500 : { "name" : "0.376 to 0.500 in", "minGrip" : 0.376 * inch, "maxGrip" : 0.5 * inch },
            RivetGrip.GRIP_5_8 : { "name" : "1/2 to 5/8 in", "minGrip" : 0.5 * inch, "maxGrip" : 0.625 * inch },
            RivetGrip.GRIP_501_625 : { "name" : "0.501 to 0.625 in", "minGrip" : 0.501 * inch, "maxGrip" : 0.625 * inch },
            RivetGrip.GRIP_3_4 : { "name" : "5/8 to 3/4 in", "minGrip" : 0.625 * inch, "maxGrip" : 0.75 * inch },
            RivetGrip.GRIP_626_750 : { "name" : "0.626 to 0.750 in", "minGrip" : 0.626 * inch, "maxGrip" : 0.75 * inch },
            RivetGrip.GRIP_7_8 : { "name" : "3/4 to 7/8 in", "minGrip" : 0.75 * inch, "maxGrip" : 0.875 * inch },
            RivetGrip.GRIP_751_875 : { "name" : "0.751 to 0.875 in", "minGrip" : 0.751 * inch, "maxGrip" : 0.875 * inch },
            RivetGrip.GRIP_1_1 : { "name" : "7/8 to 1 in", "minGrip" : 0.875 * inch, "maxGrip" : 1 * inch },
            RivetGrip.GRIP_876_1000 : { "name" : "0.876 to 1.000 in", "minGrip" : 0.876 * inch, "maxGrip" : 1 * inch },
            RivetGrip.GRIP_9_8 : { "name" : "1 to 1-1/8 in", "minGrip" : 1 * inch, "maxGrip" : 1.125 * inch },
            RivetGrip.GRIP_1001_1125 : { "name" : "1.001 to 1.125 in", "minGrip" : 1.001 * inch, "maxGrip" : 1.125 * inch },
            RivetGrip.GRIP_5_4 : { "name" : "1-1/8 to 1-1/4 in", "minGrip" : 1.125 * inch, "maxGrip" : 1.25 * inch },
            RivetGrip.GRIP_1126_1250 : { "name" : "1.126 to 1.250 in", "minGrip" : 1.126 * inch, "maxGrip" : 1.25 * inch }
        };

/** What each vendor makes, by vendor, size, head, material, and grip: each rivet's body length, and its properties. */
export const RIVETS = {
            RivetVendor.GENERIC : {
                RivetSize.IN_1_8 : {
                    RivetHead.DOME : {
                        RivetMaterial.ALUMINUM : {
                            RivetGrip.GRIP_1_8 : { "length" : 0.25 * inch, "name" : "1/8 in Rivet (1/32 to 1/8 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_16 : { "length" : 0.3125 * inch, "name" : "1/8 in Rivet (1/8 to 3/16 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_4 : { "length" : 0.375 * inch, "name" : "1/8 in Rivet (3/16 to 1/4 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_8 : { "length" : 0.5 * inch, "name" : "1/8 in Rivet (1/4 to 3/8 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_2 : { "length" : 0.625 * inch, "name" : "1/8 in Rivet (3/8 to 1/2 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_5_8 : { "length" : 0.75 * inch, "name" : "1/8 in Rivet (1/2 to 5/8 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_4 : { "length" : 0.875 * inch, "name" : "1/8 in Rivet (5/8 to 3/4 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_7_8 : { "length" : 1 * inch, "name" : "1/8 in Rivet (3/4 to 7/8 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY }
                        },
                        RivetMaterial.STEEL : {
                            RivetGrip.GRIP_1_8 : { "length" : 0.25 * inch, "name" : "1/8 in Rivet (1/32 to 1/8 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_16 : { "length" : 0.3125 * inch, "name" : "1/8 in Rivet (1/8 to 3/16 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_4 : { "length" : 0.375 * inch, "name" : "1/8 in Rivet (3/16 to 1/4 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_8 : { "length" : 0.5 * inch, "name" : "1/8 in Rivet (1/4 to 3/8 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_2 : { "length" : 0.625 * inch, "name" : "1/8 in Rivet (3/8 to 1/2 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_5_8 : { "length" : 0.75 * inch, "name" : "1/8 in Rivet (1/2 to 5/8 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_4 : { "length" : 0.875 * inch, "name" : "1/8 in Rivet (5/8 to 3/4 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_7_8 : { "length" : 1 * inch, "name" : "1/8 in Rivet (3/4 to 7/8 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY }
                        }
                    },
                    RivetHead.COUNTERSUNK : {
                        RivetMaterial.ALUMINUM : {
                            RivetGrip.GRIP_1_8 : { "length" : 0.25 * inch, "name" : "1/8 in Countersunk Rivet (1/32 to 1/8 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_16 : { "length" : 0.3125 * inch, "name" : "1/8 in Countersunk Rivet (1/8 to 3/16 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_4 : { "length" : 0.375 * inch, "name" : "1/8 in Countersunk Rivet (3/16 to 1/4 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_8 : { "length" : 0.5 * inch, "name" : "1/8 in Countersunk Rivet (1/4 to 3/8 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_2 : { "length" : 0.625 * inch, "name" : "1/8 in Countersunk Rivet (3/8 to 1/2 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_5_8 : { "length" : 0.75 * inch, "name" : "1/8 in Countersunk Rivet (1/2 to 5/8 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_4 : { "length" : 0.875 * inch, "name" : "1/8 in Countersunk Rivet (5/8 to 3/4 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_7_8 : { "length" : 1 * inch, "name" : "1/8 in Countersunk Rivet (3/4 to 7/8 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY }
                        },
                        RivetMaterial.STEEL : {
                            RivetGrip.GRIP_1_8 : { "length" : 0.25 * inch, "name" : "1/8 in Countersunk Rivet (1/32 to 1/8 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_16 : { "length" : 0.3125 * inch, "name" : "1/8 in Countersunk Rivet (1/8 to 3/16 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_4 : { "length" : 0.375 * inch, "name" : "1/8 in Countersunk Rivet (3/16 to 1/4 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_8 : { "length" : 0.5 * inch, "name" : "1/8 in Countersunk Rivet (1/4 to 3/8 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_2 : { "length" : 0.625 * inch, "name" : "1/8 in Countersunk Rivet (3/8 to 1/2 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_5_8 : { "length" : 0.75 * inch, "name" : "1/8 in Countersunk Rivet (1/2 to 5/8 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_4 : { "length" : 0.875 * inch, "name" : "1/8 in Countersunk Rivet (5/8 to 3/4 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_7_8 : { "length" : 1 * inch, "name" : "1/8 in Countersunk Rivet (3/4 to 7/8 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY }
                        }
                    }
                },
                RivetSize.IN_5_32 : {
                    RivetHead.DOME : {
                        RivetMaterial.ALUMINUM : {
                            RivetGrip.GRIP_1_8 : { "length" : 0.28125 * inch, "name" : "5/32 in Rivet (1/32 to 1/8 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_16 : { "length" : 0.34375 * inch, "name" : "5/32 in Rivet (1/8 to 3/16 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_4 : { "length" : 0.40625 * inch, "name" : "5/32 in Rivet (3/16 to 1/4 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_8 : { "length" : 0.53125 * inch, "name" : "5/32 in Rivet (1/4 to 3/8 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_2 : { "length" : 0.65625 * inch, "name" : "5/32 in Rivet (3/8 to 1/2 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY }
                        },
                        RivetMaterial.STEEL : {
                            RivetGrip.GRIP_1_8 : { "length" : 0.28125 * inch, "name" : "5/32 in Rivet (1/32 to 1/8 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_16 : { "length" : 0.34375 * inch, "name" : "5/32 in Rivet (1/8 to 3/16 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_4 : { "length" : 0.40625 * inch, "name" : "5/32 in Rivet (3/16 to 1/4 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_8 : { "length" : 0.53125 * inch, "name" : "5/32 in Rivet (1/4 to 3/8 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_2 : { "length" : 0.65625 * inch, "name" : "5/32 in Rivet (3/8 to 1/2 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY }
                        }
                    },
                    RivetHead.COUNTERSUNK : {
                        RivetMaterial.ALUMINUM : {
                            RivetGrip.GRIP_1_8 : { "length" : 0.28125 * inch, "name" : "5/32 in Countersunk Rivet (1/32 to 1/8 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_16 : { "length" : 0.34375 * inch, "name" : "5/32 in Countersunk Rivet (1/8 to 3/16 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_4 : { "length" : 0.40625 * inch, "name" : "5/32 in Countersunk Rivet (3/16 to 1/4 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_8 : { "length" : 0.53125 * inch, "name" : "5/32 in Countersunk Rivet (1/4 to 3/8 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_2 : { "length" : 0.65625 * inch, "name" : "5/32 in Countersunk Rivet (3/8 to 1/2 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY }
                        },
                        RivetMaterial.STEEL : {
                            RivetGrip.GRIP_1_8 : { "length" : 0.28125 * inch, "name" : "5/32 in Countersunk Rivet (1/32 to 1/8 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_16 : { "length" : 0.34375 * inch, "name" : "5/32 in Countersunk Rivet (1/8 to 3/16 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_4 : { "length" : 0.40625 * inch, "name" : "5/32 in Countersunk Rivet (3/16 to 1/4 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_8 : { "length" : 0.53125 * inch, "name" : "5/32 in Countersunk Rivet (1/4 to 3/8 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_2 : { "length" : 0.65625 * inch, "name" : "5/32 in Countersunk Rivet (3/8 to 1/2 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY }
                        }
                    }
                },
                RivetSize.IN_3_16 : {
                    RivetHead.DOME : {
                        RivetMaterial.ALUMINUM : {
                            RivetGrip.GRIP_1_8 : { "length" : 0.3125 * inch, "name" : "3/16 in Rivet (1/32 to 1/8 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_16 : { "length" : 0.375 * inch, "name" : "3/16 in Rivet (1/8 to 3/16 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_4 : { "length" : 0.4375 * inch, "name" : "3/16 in Rivet (3/16 to 1/4 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_8 : { "length" : 0.5625 * inch, "name" : "3/16 in Rivet (1/4 to 3/8 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_2 : { "length" : 0.6875 * inch, "name" : "3/16 in Rivet (3/8 to 1/2 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_5_8 : { "length" : 0.8125 * inch, "name" : "3/16 in Rivet (1/2 to 5/8 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_4 : { "length" : 0.9375 * inch, "name" : "3/16 in Rivet (5/8 to 3/4 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_7_8 : { "length" : 1.0625 * inch, "name" : "3/16 in Rivet (3/4 to 7/8 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_1 : { "length" : 1.1875 * inch, "name" : "3/16 in Rivet (7/8 to 1 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_9_8 : { "length" : 1.3125 * inch, "name" : "3/16 in Rivet (1 to 1-1/8 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_5_4 : { "length" : 1.4375 * inch, "name" : "3/16 in Rivet (1-1/8 to 1-1/4 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY }
                        },
                        RivetMaterial.STEEL : {
                            RivetGrip.GRIP_1_8 : { "length" : 0.3125 * inch, "name" : "3/16 in Rivet (1/32 to 1/8 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_16 : { "length" : 0.375 * inch, "name" : "3/16 in Rivet (1/8 to 3/16 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_4 : { "length" : 0.4375 * inch, "name" : "3/16 in Rivet (3/16 to 1/4 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_8 : { "length" : 0.5625 * inch, "name" : "3/16 in Rivet (1/4 to 3/8 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_2 : { "length" : 0.6875 * inch, "name" : "3/16 in Rivet (3/8 to 1/2 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_5_8 : { "length" : 0.8125 * inch, "name" : "3/16 in Rivet (1/2 to 5/8 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_4 : { "length" : 0.9375 * inch, "name" : "3/16 in Rivet (5/8 to 3/4 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_7_8 : { "length" : 1.0625 * inch, "name" : "3/16 in Rivet (3/4 to 7/8 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_1 : { "length" : 1.1875 * inch, "name" : "3/16 in Rivet (7/8 to 1 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_9_8 : { "length" : 1.3125 * inch, "name" : "3/16 in Rivet (1 to 1-1/8 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_5_4 : { "length" : 1.4375 * inch, "name" : "3/16 in Rivet (1-1/8 to 1-1/4 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY }
                        }
                    },
                    RivetHead.COUNTERSUNK : {
                        RivetMaterial.ALUMINUM : {
                            RivetGrip.GRIP_1_8 : { "length" : 0.3125 * inch, "name" : "3/16 in Countersunk Rivet (1/32 to 1/8 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_16 : { "length" : 0.375 * inch, "name" : "3/16 in Countersunk Rivet (1/8 to 3/16 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_4 : { "length" : 0.4375 * inch, "name" : "3/16 in Countersunk Rivet (3/16 to 1/4 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_8 : { "length" : 0.5625 * inch, "name" : "3/16 in Countersunk Rivet (1/4 to 3/8 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_2 : { "length" : 0.6875 * inch, "name" : "3/16 in Countersunk Rivet (3/8 to 1/2 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_5_8 : { "length" : 0.8125 * inch, "name" : "3/16 in Countersunk Rivet (1/2 to 5/8 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_4 : { "length" : 0.9375 * inch, "name" : "3/16 in Countersunk Rivet (5/8 to 3/4 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_7_8 : { "length" : 1.0625 * inch, "name" : "3/16 in Countersunk Rivet (3/4 to 7/8 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_1 : { "length" : 1.1875 * inch, "name" : "3/16 in Countersunk Rivet (7/8 to 1 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_9_8 : { "length" : 1.3125 * inch, "name" : "3/16 in Countersunk Rivet (1 to 1-1/8 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_5_4 : { "length" : 1.4375 * inch, "name" : "3/16 in Countersunk Rivet (1-1/8 to 1-1/4 in grip)", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY }
                        },
                        RivetMaterial.STEEL : {
                            RivetGrip.GRIP_1_8 : { "length" : 0.3125 * inch, "name" : "3/16 in Countersunk Rivet (1/32 to 1/8 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_16 : { "length" : 0.375 * inch, "name" : "3/16 in Countersunk Rivet (1/8 to 3/16 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_4 : { "length" : 0.4375 * inch, "name" : "3/16 in Countersunk Rivet (3/16 to 1/4 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_8 : { "length" : 0.5625 * inch, "name" : "3/16 in Countersunk Rivet (1/4 to 3/8 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_2 : { "length" : 0.6875 * inch, "name" : "3/16 in Countersunk Rivet (3/8 to 1/2 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_5_8 : { "length" : 0.8125 * inch, "name" : "3/16 in Countersunk Rivet (1/2 to 5/8 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_3_4 : { "length" : 0.9375 * inch, "name" : "3/16 in Countersunk Rivet (5/8 to 3/4 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_7_8 : { "length" : 1.0625 * inch, "name" : "3/16 in Countersunk Rivet (3/4 to 7/8 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1_1 : { "length" : 1.1875 * inch, "name" : "3/16 in Countersunk Rivet (7/8 to 1 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_9_8 : { "length" : 1.3125 * inch, "name" : "3/16 in Countersunk Rivet (1 to 1-1/8 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_5_4 : { "length" : 1.4375 * inch, "name" : "3/16 in Countersunk Rivet (1-1/8 to 1-1/4 in grip, Steel)", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY }
                        }
                    }
                }
            },
            RivetVendor.MCMASTER : {
                RivetSize.IN_1_8 : {
                    RivetHead.DOME : {
                        RivetMaterial.ALUMINUM : {
                            RivetGrip.GRIP_032_062 : { "length" : 0.187 * inch, "name" : "1/8 in Rivet (0.032 to 0.062 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A010", "url" : "https://www.mcmaster.com/97447A010/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_063_125 : { "length" : 0.25 * inch, "name" : "1/8 in Rivet (0.063 to 0.125 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A015", "url" : "https://www.mcmaster.com/97447A015/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_126_187 : { "length" : 0.312 * inch, "name" : "1/8 in Rivet (0.126 to 0.187 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A020", "url" : "https://www.mcmaster.com/97447A020/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_188_250 : { "length" : 0.375 * inch, "name" : "1/8 in Rivet (0.188 to 0.250 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A025", "url" : "https://www.mcmaster.com/97447A025/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_251_312 : { "length" : 0.437 * inch, "name" : "1/8 in Rivet (0.251 to 0.312 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A125", "url" : "https://www.mcmaster.com/97447A125/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_313_375 : { "length" : 0.5 * inch, "name" : "1/8 in Rivet (0.313 to 0.375 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A130", "url" : "https://www.mcmaster.com/97447A130/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_376_500 : { "length" : 0.625 * inch, "name" : "1/8 in Rivet (0.376 to 0.500 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A135", "url" : "https://www.mcmaster.com/97447A135/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_501_625 : { "length" : 0.75 * inch, "name" : "1/8 in Rivet (0.501 to 0.625 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A145", "url" : "https://www.mcmaster.com/97447A145/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_626_750 : { "length" : 0.875 * inch, "name" : "1/8 in Rivet (0.626 to 0.750 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A183", "url" : "https://www.mcmaster.com/97447A183/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_751_875 : { "length" : 1 * inch, "name" : "1/8 in Rivet (0.751 to 0.875 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A151", "url" : "https://www.mcmaster.com/97447A151/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY }
                        },
                        RivetMaterial.STEEL : {
                            RivetGrip.GRIP_032_062 : { "length" : 0.187 * inch, "name" : "1/8 in Rivet (0.032 to 0.062 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A010", "url" : "https://www.mcmaster.com/97519A010/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_063_125 : { "length" : 0.25 * inch, "name" : "1/8 in Rivet (0.063 to 0.125 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A015", "url" : "https://www.mcmaster.com/97519A015/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_126_187 : { "length" : 0.312 * inch, "name" : "1/8 in Rivet (0.126 to 0.187 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A020", "url" : "https://www.mcmaster.com/97519A020/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_188_250 : { "length" : 0.375 * inch, "name" : "1/8 in Rivet (0.188 to 0.250 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A025", "url" : "https://www.mcmaster.com/97519A025/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_251_312 : { "length" : 0.437 * inch, "name" : "1/8 in Rivet (0.251 to 0.312 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A026", "url" : "https://www.mcmaster.com/97519A026/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_313_375 : { "length" : 0.5 * inch, "name" : "1/8 in Rivet (0.313 to 0.375 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A130", "url" : "https://www.mcmaster.com/97519A130/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_376_500 : { "length" : 0.625 * inch, "name" : "1/8 in Rivet (0.376 to 0.500 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A140", "url" : "https://www.mcmaster.com/97519A140/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_501_625 : { "length" : 0.75 * inch, "name" : "1/8 in Rivet (0.501 to 0.625 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A145", "url" : "https://www.mcmaster.com/97519A145/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_626_750 : { "length" : 0.875 * inch, "name" : "1/8 in Rivet (0.626 to 0.750 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A228", "url" : "https://www.mcmaster.com/97519A228/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_751_875 : { "length" : 1 * inch, "name" : "1/8 in Rivet (0.751 to 0.875 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A242", "url" : "https://www.mcmaster.com/97519A242/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY }
                        }
                    },
                    RivetHead.COUNTERSUNK : {
                        RivetMaterial.ALUMINUM : {
                            RivetGrip.GRIP_092_125 : { "length" : 0.25 * inch, "name" : "1/8 in Countersunk Rivet (0.092 to 0.125 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A210", "url" : "https://www.mcmaster.com/97447A210/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_126_187 : { "length" : 0.312 * inch, "name" : "1/8 in Countersunk Rivet (0.126 to 0.187 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A215", "url" : "https://www.mcmaster.com/97447A215/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_188_250 : { "length" : 0.375 * inch, "name" : "1/8 in Countersunk Rivet (0.188 to 0.250 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A220", "url" : "https://www.mcmaster.com/97447A220/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_251_312 : { "length" : 0.437 * inch, "name" : "1/8 in Countersunk Rivet (0.251 to 0.312 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A711", "url" : "https://www.mcmaster.com/97447A711/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_313_375 : { "length" : 0.5 * inch, "name" : "1/8 in Countersunk Rivet (0.313 to 0.375 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A712", "url" : "https://www.mcmaster.com/97447A712/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_501_625 : { "length" : 0.75 * inch, "name" : "1/8 in Countersunk Rivet (0.501 to 0.625 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A168", "url" : "https://www.mcmaster.com/97447A168/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY }
                        },
                        RivetMaterial.STEEL : {
                            RivetGrip.GRIP_092_125 : { "length" : 0.25 * inch, "name" : "1/8 in Countersunk Rivet (0.092 to 0.125 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A096", "url" : "https://www.mcmaster.com/97519A096/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_126_187 : { "length" : 0.312 * inch, "name" : "1/8 in Countersunk Rivet (0.126 to 0.187 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A097", "url" : "https://www.mcmaster.com/97519A097/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_188_250 : { "length" : 0.375 * inch, "name" : "1/8 in Countersunk Rivet (0.188 to 0.250 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A098", "url" : "https://www.mcmaster.com/97519A098/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_251_312 : { "length" : 0.437 * inch, "name" : "1/8 in Countersunk Rivet (0.251 to 0.312 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A222", "url" : "https://www.mcmaster.com/97519A222/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_313_375 : { "length" : 0.5 * inch, "name" : "1/8 in Countersunk Rivet (0.313 to 0.375 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A232", "url" : "https://www.mcmaster.com/97519A232/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_376_500 : { "length" : 0.625 * inch, "name" : "1/8 in Countersunk Rivet (0.376 to 0.500 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A223", "url" : "https://www.mcmaster.com/97519A223/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY }
                        }
                    }
                },
                RivetSize.IN_5_32 : {
                    RivetHead.DOME : {
                        RivetMaterial.ALUMINUM : {
                            RivetGrip.GRIP_063_125 : { "length" : 0.28125 * inch, "name" : "5/32 in Rivet (0.063 to 0.125 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A030", "url" : "https://www.mcmaster.com/97447A030/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_126_187 : { "length" : 0.34325 * inch, "name" : "5/32 in Rivet (0.126 to 0.187 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A032", "url" : "https://www.mcmaster.com/97447A032/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_188_250 : { "length" : 0.40625 * inch, "name" : "5/32 in Rivet (0.188 to 0.250 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A035", "url" : "https://www.mcmaster.com/97447A035/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_251_375 : { "length" : 0.53125 * inch, "name" : "5/32 in Rivet (0.251 to 0.375 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A040", "url" : "https://www.mcmaster.com/97447A040/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_376_500 : { "length" : 0.65625 * inch, "name" : "5/32 in Rivet (0.376 to 0.500 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A041", "url" : "https://www.mcmaster.com/97447A041/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY }
                        },
                        RivetMaterial.STEEL : {
                            RivetGrip.GRIP_063_125 : { "length" : 0.28125 * inch, "name" : "5/32 in Rivet (0.063 to 0.125 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A030", "url" : "https://www.mcmaster.com/97519A030/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_126_187 : { "length" : 0.34325 * inch, "name" : "5/32 in Rivet (0.126 to 0.187 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A031", "url" : "https://www.mcmaster.com/97519A031/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_188_250 : { "length" : 0.40625 * inch, "name" : "5/32 in Rivet (0.188 to 0.250 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A035", "url" : "https://www.mcmaster.com/97519A035/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_251_375 : { "length" : 0.53125 * inch, "name" : "5/32 in Rivet (0.251 to 0.375 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A040", "url" : "https://www.mcmaster.com/97519A040/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_376_500 : { "length" : 0.65625 * inch, "name" : "5/32 in Rivet (0.376 to 0.500 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A042", "url" : "https://www.mcmaster.com/97519A042/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY }
                        }
                    },
                    RivetHead.COUNTERSUNK : {
                        RivetMaterial.ALUMINUM : {
                            RivetGrip.GRIP_062_125 : { "length" : 0.28125 * inch, "name" : "5/32 in Countersunk Rivet (0.062 to 0.125 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A169", "url" : "https://www.mcmaster.com/97447A169/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_126_187 : { "length" : 0.34325 * inch, "name" : "5/32 in Countersunk Rivet (0.126 to 0.187 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A171", "url" : "https://www.mcmaster.com/97447A171/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_188_250 : { "length" : 0.40625 * inch, "name" : "5/32 in Countersunk Rivet (0.188 to 0.250 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A172", "url" : "https://www.mcmaster.com/97447A172/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_251_375 : { "length" : 0.53125 * inch, "name" : "5/32 in Countersunk Rivet (0.251 to 0.375 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A173", "url" : "https://www.mcmaster.com/97447A173/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_376_500 : { "length" : 0.65625 * inch, "name" : "5/32 in Countersunk Rivet (0.376 to 0.500 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A174", "url" : "https://www.mcmaster.com/97447A174/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY }
                        },
                        RivetMaterial.STEEL : {
                            RivetGrip.GRIP_126_187 : { "length" : 0.34325 * inch, "name" : "5/32 in Countersunk Rivet (0.126 to 0.187 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A224", "url" : "https://www.mcmaster.com/97519A224/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_188_250 : { "length" : 0.40625 * inch, "name" : "5/32 in Countersunk Rivet (0.188 to 0.250 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A233", "url" : "https://www.mcmaster.com/97519A233/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY }
                        }
                    }
                },
                RivetSize.IN_3_16 : {
                    RivetHead.DOME : {
                        RivetMaterial.ALUMINUM : {
                            RivetGrip.GRIP_063_125 : { "length" : 0.3125 * inch, "name" : "3/16 in Rivet (0.063 to 0.125 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A045", "url" : "https://www.mcmaster.com/97447A045/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_126_250 : { "length" : 0.4375 * inch, "name" : "3/16 in Rivet (0.126 to 0.250 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A050", "url" : "https://www.mcmaster.com/97447A050/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_251_375 : { "length" : 0.5625 * inch, "name" : "3/16 in Rivet (0.251 to 0.375 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A055", "url" : "https://www.mcmaster.com/97447A055/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_376_500 : { "length" : 0.6875 * inch, "name" : "3/16 in Rivet (0.376 to 0.500 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A060", "url" : "https://www.mcmaster.com/97447A060/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_501_625 : { "length" : 0.8125 * inch, "name" : "3/16 in Rivet (0.501 to 0.625 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A065", "url" : "https://www.mcmaster.com/97447A065/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_626_750 : { "length" : 0.9375 * inch, "name" : "3/16 in Rivet (0.626 to 0.750 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A070", "url" : "https://www.mcmaster.com/97447A070/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_751_875 : { "length" : 1.0625 * inch, "name" : "3/16 in Rivet (0.751 to 0.875 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A071", "url" : "https://www.mcmaster.com/97447A071/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_876_1000 : { "length" : 1.1875 * inch, "name" : "3/16 in Rivet (0.876 to 1.000 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A072", "url" : "https://www.mcmaster.com/97447A072/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1001_1125 : { "length" : 1.3125 * inch, "name" : "3/16 in Rivet (1.001 to 1.125 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A152", "url" : "https://www.mcmaster.com/97447A152/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1126_1250 : { "length" : 1.4375 * inch, "name" : "3/16 in Rivet (1.126 to 1.250 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A153", "url" : "https://www.mcmaster.com/97447A153/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY }
                        },
                        RivetMaterial.STEEL : {
                            RivetGrip.GRIP_063_125 : { "length" : 0.3125 * inch, "name" : "3/16 in Rivet (0.063 to 0.125 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A045", "url" : "https://www.mcmaster.com/97519A045/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_126_250 : { "length" : 0.4375 * inch, "name" : "3/16 in Rivet (0.126 to 0.250 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A050", "url" : "https://www.mcmaster.com/97519A050/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_251_375 : { "length" : 0.5625 * inch, "name" : "3/16 in Rivet (0.251 to 0.375 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A055", "url" : "https://www.mcmaster.com/97519A055/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_376_500 : { "length" : 0.6875 * inch, "name" : "3/16 in Rivet (0.376 to 0.500 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A060", "url" : "https://www.mcmaster.com/97519A060/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_501_625 : { "length" : 0.8125 * inch, "name" : "3/16 in Rivet (0.501 to 0.625 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A065", "url" : "https://www.mcmaster.com/97519A065/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_626_750 : { "length" : 0.9375 * inch, "name" : "3/16 in Rivet (0.626 to 0.750 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A070", "url" : "https://www.mcmaster.com/97519A070/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_751_875 : { "length" : 1.0625 * inch, "name" : "3/16 in Rivet (0.751 to 0.875 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A072", "url" : "https://www.mcmaster.com/97519A072/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_876_1000 : { "length" : 1.1875 * inch, "name" : "3/16 in Rivet (0.876 to 1.000 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A073", "url" : "https://www.mcmaster.com/97519A073/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1001_1125 : { "length" : 1.3125 * inch, "name" : "3/16 in Rivet (1.001 to 1.125 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A243", "url" : "https://www.mcmaster.com/97519A243/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_1126_1250 : { "length" : 1.4375 * inch, "name" : "3/16 in Rivet (1.126 to 1.250 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A244", "url" : "https://www.mcmaster.com/97519A244/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY }
                        }
                    },
                    RivetHead.COUNTERSUNK : {
                        RivetMaterial.ALUMINUM : {
                            RivetGrip.GRIP_188_250 : { "length" : 0.4375 * inch, "name" : "3/16 in Countersunk Rivet (0.188 to 0.250 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A230", "url" : "https://www.mcmaster.com/97447A230/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_251_375 : { "length" : 0.5625 * inch, "name" : "3/16 in Countersunk Rivet (0.251 to 0.375 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A240", "url" : "https://www.mcmaster.com/97447A240/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_376_500 : { "length" : 0.6875 * inch, "name" : "3/16 in Countersunk Rivet (0.376 to 0.500 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A175", "url" : "https://www.mcmaster.com/97447A175/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_501_625 : { "length" : 0.8125 * inch, "name" : "3/16 in Countersunk Rivet (0.501 to 0.625 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A176", "url" : "https://www.mcmaster.com/97447A176/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_626_750 : { "length" : 0.9375 * inch, "name" : "3/16 in Countersunk Rivet (0.626 to 0.750 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A177", "url" : "https://www.mcmaster.com/97447A177/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_751_875 : { "length" : 1.0625 * inch, "name" : "3/16 in Countersunk Rivet (0.751 to 0.875 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A178", "url" : "https://www.mcmaster.com/97447A178/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_876_1000 : { "length" : 1.1875 * inch, "name" : "3/16 in Countersunk Rivet (0.876 to 1.000 in grip)", "vendor" : "McMaster-Carr", "partNumber" : "97447A179", "url" : "https://www.mcmaster.com/97447A179/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY }
                        },
                        RivetMaterial.STEEL : {
                            RivetGrip.GRIP_063_125 : { "length" : 0.3125 * inch, "name" : "3/16 in Countersunk Rivet (0.063 to 0.125 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A234", "url" : "https://www.mcmaster.com/97519A234/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_188_250 : { "length" : 0.4375 * inch, "name" : "3/16 in Countersunk Rivet (0.188 to 0.250 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A204", "url" : "https://www.mcmaster.com/97519A204/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_251_375 : { "length" : 0.5625 * inch, "name" : "3/16 in Countersunk Rivet (0.251 to 0.375 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A208", "url" : "https://www.mcmaster.com/97519A208/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_376_500 : { "length" : 0.6875 * inch, "name" : "3/16 in Countersunk Rivet (0.376 to 0.500 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A225", "url" : "https://www.mcmaster.com/97519A225/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_501_625 : { "length" : 0.8125 * inch, "name" : "3/16 in Countersunk Rivet (0.501 to 0.625 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A226", "url" : "https://www.mcmaster.com/97519A226/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_626_750 : { "length" : 0.9375 * inch, "name" : "3/16 in Countersunk Rivet (0.626 to 0.750 in grip, Steel)", "vendor" : "McMaster-Carr", "partNumber" : "97519A227", "url" : "https://www.mcmaster.com/97519A227/", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY }
                        }
                    }
                }
            },
            RivetVendor.REV : {
                RivetSize.IN_3_16 : {
                    RivetHead.DOME : {
                        RivetMaterial.ALUMINUM : {
                            RivetGrip.GRIP_126_250 : { "length" : 0.4375 * inch, "name" : "3/16 in Rivet (0.126 to 0.250 in grip)", "vendor" : "REV", "partNumber" : "REV-29-2971-PK100", "url" : "https://www.revrobotics.com/3/16in-Rivets/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_251_375 : { "length" : 0.5625 * inch, "name" : "3/16 in Rivet (0.251 to 0.375 in grip)", "vendor" : "REV", "partNumber" : "REV-29-2972-PK100", "url" : "https://www.revrobotics.com/3/16in-Rivets/", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY }
                        }
                    }
                }
            },
            RivetVendor.WCP : {
                RivetSize.IN_5_32 : {
                    RivetHead.DOME : {
                        RivetMaterial.ALUMINUM : {
                            RivetGrip.GRIP_030_125 : { "length" : 0.28125 * inch, "name" : "5/32 in Rivet (0.030 to 0.125 in grip)", "vendor" : "WCP", "partNumber" : "WCP-0445", "url" : "https://wcproducts.com/products/wcp-0445", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_125_188 : { "length" : 0.34425 * inch, "name" : "5/32 in Rivet (0.125 to 0.188 in grip)", "vendor" : "WCP", "partNumber" : "WCP-0446", "url" : "https://wcproducts.com/products/wcp-0446", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_159_250 : { "length" : 0.40625 * inch, "name" : "5/32 in Rivet (0.159 to 0.250 in grip)", "vendor" : "WCP", "partNumber" : "WCP-0447", "url" : "https://wcproducts.com/products/wcp-0447", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY }
                        }
                    }
                },
                RivetSize.IN_3_16 : {
                    RivetHead.DOME : {
                        RivetMaterial.ALUMINUM : {
                            RivetGrip.GRIP_090_159 : { "length" : 0.3465 * inch, "name" : "3/16 in Rivet (0.090 to 0.159 in grip)", "vendor" : "WCP", "partNumber" : "WCP-0448", "url" : "https://wcproducts.com/products/wcp-0448", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_125_250 : { "length" : 0.4375 * inch, "name" : "3/16 in Rivet (0.125 to 0.250 in grip)", "vendor" : "WCP", "partNumber" : "WCP-0449", "url" : "https://wcproducts.com/products/wcp-0449", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_250_438 : { "length" : 0.6255 * inch, "name" : "3/16 in Rivet (0.250 to 0.438 in grip)", "vendor" : "WCP", "partNumber" : "WCP-0450", "url" : "https://wcproducts.com/products/wcp-0450", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_375_500 : { "length" : 0.6875 * inch, "name" : "3/16 in Rivet (0.375 to 0.500 in grip)", "vendor" : "WCP", "partNumber" : "WCP-0451", "url" : "https://wcproducts.com/products/wcp-0451", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY }
                        }
                    }
                }
            },
            RivetVendor.ANDYMARK : {
                RivetSize.IN_1_8 : {
                    RivetHead.DOME : {
                        RivetMaterial.ALUMINUM : {
                            RivetGrip.GRIP_188_250 : { "length" : 0.375 * inch, "name" : "1/8 in Rivet (0.188 to 0.250 in grip)", "vendor" : "AndyMark", "partNumber" : "am-1128", "url" : "https://andymark.com/products/1-8-in-diameter-0-188-to-0-25-in-grip-aluminum-rivet", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_251_312 : { "length" : 0.437 * inch, "name" : "1/8 in Rivet (0.251 to 0.312 in grip)", "vendor" : "AndyMark", "partNumber" : "am-1363", "url" : "https://andymark.com/products/1-8-in-diameter-0-251-to-0-312-in-grip-aluminum-rivet", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_313_375 : { "length" : 0.5 * inch, "name" : "1/8 in Rivet (0.313 to 0.375 in grip)", "vendor" : "AndyMark", "partNumber" : "am-1410", "url" : "https://andymark.com/products/1-8-in-diameter-0-313-to-0-375-in-grip-aluminum-rivet", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY }
                        },
                        RivetMaterial.STEEL : {
                            RivetGrip.GRIP_251_312 : { "length" : 0.437 * inch, "name" : "1/8 in Rivet (0.251 to 0.312 in grip, Steel)", "vendor" : "AndyMark", "partNumber" : "am-1471", "url" : "https://andymark.com/products/1-8-in-diameter-0-251-0-312-in-grip-steel-rivet", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY }
                        }
                    }
                },
                RivetSize.IN_3_16 : {
                    RivetHead.DOME : {
                        RivetMaterial.ALUMINUM : {
                            RivetGrip.GRIP_376_500 : { "length" : 0.6875 * inch, "name" : "3/16 in Rivet (0.376 to 0.500 in grip)", "vendor" : "AndyMark", "partNumber" : "am-1340", "url" : "https://andymark.com/products/3-16-in-diameter-0-376-to-0-5-in-grip-aluminum-rivet", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_876_1000 : { "length" : 1.1875 * inch, "name" : "3/16 in Rivet (0.876 to 1.000 in grip)", "vendor" : "AndyMark", "partNumber" : "am-1353", "url" : "https://andymark.com/products/3-16-in-diameter-0-876-1-in-grip-range-1-2-in-long-aluminum-rivet", "material" : ALUMINUM_5052, "appearance" : MEDIUM_GRAY }
                        },
                        RivetMaterial.STEEL : {
                            RivetGrip.GRIP_126_250 : { "length" : 0.4375 * inch, "name" : "3/16 in Rivet (0.126 to 0.250 in grip, Steel)", "vendor" : "AndyMark", "partNumber" : "am-1226", "url" : "https://andymark.com/products/3-16-in-diameter-0-126-to-0-25-in-grip-steel-rivet", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY },
                            RivetGrip.GRIP_251_375 : { "length" : 0.5625 * inch, "name" : "3/16 in Rivet (0.251 to 0.375 in grip, Steel)", "vendor" : "AndyMark", "partNumber" : "am-1528", "url" : "https://andymark.com/products/3-16-in-diameter-0-251-to-0-375-in-grip-steel-rivet", "material" : CARBON_STEEL, "appearance" : MEDIUM_GRAY }
                        }
                    }
                }
            }
        };

export const SHOULDER_DIAMETERS = {
            ShoulderDiameter.MM_6 : 6 * millimeter,
            ShoulderDiameter.IN_1_4 : 0.25 * inch,
            ShoulderDiameter.IN_5_16 : 0.3125 * inch,
            ShoulderDiameter.IN_3_8 : 0.375 * inch
        };

/** Each shoulder diameter's heads, and how deep each one's socket goes from its top. */
export const SHOULDER_HEADS = {
            ShoulderDiameter.MM_6 : {
                HeadProfile.ULTRA_LOW : { "headDiameter" : 0.375 * inch, "headHeight" : 0.0625 * inch, "socketSize" : 0.125 * inch, "socketDepth" : 0.095 * inch }
            },
            ShoulderDiameter.IN_1_4 : {
                HeadProfile.STANDARD : { "headDiameter" : 0.375 * inch, "headHeight" : 0.1875 * inch, "socketSize" : 0.125 * inch, "socketDepth" : 0.09375 * inch },
                HeadProfile.LOW : { "headDiameter" : 0.375 * inch, "headHeight" : 0.125 * inch, "socketSize" : 0.125 * inch, "socketDepth" : 0.0625 * inch },
                HeadProfile.ULTRA_LOW : { "headDiameter" : 0.375 * inch, "headHeight" : 0.0625 * inch, "socketSize" : 0.125 * inch, "socketDepth" : 0.095 * inch }
            },
            ShoulderDiameter.IN_5_16 : {
                HeadProfile.STANDARD : { "headDiameter" : 0.4375 * inch, "headHeight" : 0.21875 * inch, "socketSize" : 0.15625 * inch, "socketDepth" : 0.109375 * inch },
                HeadProfile.LOW : { "headDiameter" : 0.4375 * inch, "headHeight" : 0.140625 * inch, "socketSize" : 0.15625 * inch, "socketDepth" : 0.070312 * inch },
                HeadProfile.ULTRA_LOW : { "headDiameter" : 0.4375 * inch, "headHeight" : 0.078125 * inch, "socketSize" : 0.15625 * inch, "socketDepth" : 0.125 * inch }
            },
            ShoulderDiameter.IN_3_8 : {
                HeadProfile.STANDARD : { "headDiameter" : 0.5625 * inch, "headHeight" : 0.25 * inch, "socketSize" : 0.1875 * inch, "socketDepth" : 0.125 * inch },
                HeadProfile.LOW : { "headDiameter" : 0.5625 * inch, "headHeight" : 0.171875 * inch, "socketSize" : 0.1875 * inch, "socketDepth" : 0.085938 * inch },
                HeadProfile.ULTRA_LOW : { "headDiameter" : 0.5625 * inch, "headHeight" : 0.078125 * inch, "socketSize" : 0.1875 * inch, "socketDepth" : 0.157 * inch }
            }
        };

export const SHOULDER_THREADS = {
            ShoulderThread.NO_8_32 : { "name" : "#8-32", "size" : "#8", "pitch" : "32 tpi", "threadPitch" : inch / 32, "majorDiameter" : 0.164 * inch, "minorDiameter" : 0.1259 * inch },
            ShoulderThread.NO_10_24 : { "name" : "#10-24", "size" : "#10", "pitch" : "24 tpi", "threadPitch" : inch / 24, "majorDiameter" : 0.19 * inch, "minorDiameter" : 0.1394 * inch },
            ShoulderThread.NO_10_32 : { "name" : "#10-32", "size" : "#10", "pitch" : "32 tpi", "threadPitch" : inch / 32, "majorDiameter" : 0.19 * inch, "minorDiameter" : 0.1528 * inch },
            ShoulderThread.QUARTER_20 : { "name" : "1/4-20", "size" : "1/4", "pitch" : "20 tpi", "threadPitch" : inch / 20, "majorDiameter" : 0.25 * inch, "minorDiameter" : 0.1894 * inch },
            ShoulderThread.IN_5_16_18 : { "name" : "5/16-18", "size" : "5/16", "pitch" : "18 tpi", "threadPitch" : inch / 18, "majorDiameter" : 0.3125 * inch, "minorDiameter" : 0.2451 * inch },
            ShoulderThread.IN_5_16_24 : { "name" : "5/16-24", "size" : "5/16", "pitch" : "24 tpi", "threadPitch" : inch / 24, "majorDiameter" : 0.3125 * inch, "minorDiameter" : 0.2629 * inch }
        };

export const SHOULDER_LENGTHS = {
            ShoulderLength.IN_0_125 : 0.125 * inch,
            ShoulderLength.MM_4 : 4 * millimeter,
            ShoulderLength.IN_0_1875 : 0.1875 * inch,
            ShoulderLength.IN_0_25 : 0.25 * inch,
            ShoulderLength.IN_0_3125 : 0.3125 * inch,
            ShoulderLength.IN_0_375 : 0.375 * inch,
            ShoulderLength.IN_0_4375 : 0.4375 * inch,
            ShoulderLength.IN_0_5 : 0.5 * inch,
            ShoulderLength.IN_0_5625 : 0.5625 * inch,
            ShoulderLength.IN_0_625 : 0.625 * inch,
            ShoulderLength.IN_0_65625 : 0.65625 * inch,
            ShoulderLength.IN_0_6875 : 0.6875 * inch,
            ShoulderLength.IN_0_71875 : 0.71875 * inch,
            ShoulderLength.IN_0_75 : 0.75 * inch,
            ShoulderLength.IN_0_8125 : 0.8125 * inch,
            ShoulderLength.IN_0_875 : 0.875 * inch,
            ShoulderLength.IN_0_9375 : 0.9375 * inch,
            ShoulderLength.IN_1 : 1 * inch,
            ShoulderLength.IN_1_125 : 1.125 * inch,
            ShoulderLength.IN_1_25 : 1.25 * inch,
            ShoulderLength.IN_1_375 : 1.375 * inch,
            ShoulderLength.IN_1_5 : 1.5 * inch,
            ShoulderLength.IN_1_625 : 1.625 * inch,
            ShoulderLength.IN_1_75 : 1.75 * inch,
            ShoulderLength.IN_1_875 : 1.875 * inch,
            ShoulderLength.IN_2 : 2 * inch,
            ShoulderLength.IN_2_125 : 2.125 * inch,
            ShoulderLength.IN_2_25 : 2.25 * inch,
            ShoulderLength.IN_2_5 : 2.5 * inch,
            ShoulderLength.IN_2_75 : 2.75 * inch,
            ShoulderLength.IN_3 : 3 * inch,
            ShoulderLength.IN_3_25 : 3.25 * inch,
            ShoulderLength.IN_3_5 : 3.5 * inch,
            ShoulderLength.IN_3_75 : 3.75 * inch,
            ShoulderLength.IN_4 : 4 * inch,
            ShoulderLength.IN_4_25 : 4.25 * inch,
            ShoulderLength.IN_4_5 : 4.5 * inch,
            ShoulderLength.IN_4_75 : 4.75 * inch,
            ShoulderLength.IN_5 : 5 * inch,
            ShoulderLength.IN_5_5 : 5.5 * inch,
            ShoulderLength.IN_6 : 6 * inch,
            ShoulderLength.IN_6_5 : 6.5 * inch,
            ShoulderLength.IN_7 : 7 * inch
        };

/** What each vendor makes, by vendor, shoulder diameter, head, thread, and shoulder length: each shoulder screw's thread length, and its properties. */
export const SHOULDER_SCREWS = {
            ShoulderScrewVendor.MCMASTER : {
                ShoulderDiameter.IN_1_4 : {
                    HeadProfile.STANDARD : {
                        ShoulderThread.NO_10_24 : {
                            ShoulderLength.IN_0_125 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 1/8 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A169", "url" : "https://www.mcmaster.com/91259A169/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_1875 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 3/16 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A422", "url" : "https://www.mcmaster.com/91259A422/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_25 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 1/4 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A533", "url" : "https://www.mcmaster.com/91259A533/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_3125 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 5/16 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A534", "url" : "https://www.mcmaster.com/91259A534/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_375 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 3/8 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A535", "url" : "https://www.mcmaster.com/91259A535/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_4375 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 7/16 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A469", "url" : "https://www.mcmaster.com/91259A469/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_5 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 1/2 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A537", "url" : "https://www.mcmaster.com/91259A537/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_625 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 5/8 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A539", "url" : "https://www.mcmaster.com/91259A539/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_75 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 3/4 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A540", "url" : "https://www.mcmaster.com/91259A540/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_875 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 7/8 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A541", "url" : "https://www.mcmaster.com/91259A541/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 1 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A542", "url" : "https://www.mcmaster.com/91259A542/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_125 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 1-1/8 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A509", "url" : "https://www.mcmaster.com/91259A509/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_25 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 1-1/4 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A544", "url" : "https://www.mcmaster.com/91259A544/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_375 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 1-3/8 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A471", "url" : "https://www.mcmaster.com/91259A471/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_5 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 1-1/2 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A546", "url" : "https://www.mcmaster.com/91259A546/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_625 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 1-5/8 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A472", "url" : "https://www.mcmaster.com/91259A472/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_75 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 1-3/4 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A102", "url" : "https://www.mcmaster.com/91259A102/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_875 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 1-7/8 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A510", "url" : "https://www.mcmaster.com/91259A510/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_2 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 2 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A103", "url" : "https://www.mcmaster.com/91259A103/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_2_125 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 2-1/8 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A474", "url" : "https://www.mcmaster.com/91259A474/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_2_25 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 2-1/4 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A104", "url" : "https://www.mcmaster.com/91259A104/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_2_5 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 2-1/2 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A105", "url" : "https://www.mcmaster.com/91259A105/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_2_75 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 2-3/4 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A500", "url" : "https://www.mcmaster.com/91259A500/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_3 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 3 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A106", "url" : "https://www.mcmaster.com/91259A106/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_3_25 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 3-1/4 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A101", "url" : "https://www.mcmaster.com/91259A101/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_3_5 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 3-1/2 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A110", "url" : "https://www.mcmaster.com/91259A110/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_3_75 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 3-3/4 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A107", "url" : "https://www.mcmaster.com/91259A107/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_4 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 4 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A115", "url" : "https://www.mcmaster.com/91259A115/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_4_5 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 4-1/2 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A424", "url" : "https://www.mcmaster.com/91259A424/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_5 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 5 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A425", "url" : "https://www.mcmaster.com/91259A425/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_5_5 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 5-1/2 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A461", "url" : "https://www.mcmaster.com/91259A461/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_6 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 6 in Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "91259A462", "url" : "https://www.mcmaster.com/91259A462/", "material" : STEEL, "appearance" : BLACK }
                        },
                        ShoulderThread.NO_10_32 : {
                            ShoulderLength.IN_0_25 : { "threadLength" : 0.25 * inch, "name" : "1/4 x 1/4 in Shoulder Screw (#10-32)", "vendor" : "McMaster-Carr", "partNumber" : "91259A171", "url" : "https://www.mcmaster.com/91259A171/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_3125 : { "threadLength" : 0.15625 * inch, "name" : "1/4 x 5/16 in Shoulder Screw (#10-32)", "vendor" : "McMaster-Carr", "partNumber" : "94361A311", "url" : "https://www.mcmaster.com/94361A311/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_375 : { "threadLength" : 0.15625 * inch, "name" : "1/4 x 3/8 in Shoulder Screw (#10-32)", "vendor" : "McMaster-Carr", "partNumber" : "94361A112", "url" : "https://www.mcmaster.com/94361A112/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_4375 : { "threadLength" : 0.15625 * inch, "name" : "1/4 x 7/16 in Shoulder Screw (#10-32)", "vendor" : "McMaster-Carr", "partNumber" : "94361A312", "url" : "https://www.mcmaster.com/94361A312/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_5 : { "threadLength" : 0.25 * inch, "name" : "1/4 x 1/2 in Shoulder Screw (#10-32)", "vendor" : "McMaster-Carr", "partNumber" : "91259A172", "url" : "https://www.mcmaster.com/91259A172/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_5625 : { "threadLength" : 0.15625 * inch, "name" : "1/4 x 9/16 in Shoulder Screw (#10-32)", "vendor" : "McMaster-Carr", "partNumber" : "94361A313", "url" : "https://www.mcmaster.com/94361A313/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_625 : { "threadLength" : 0.15625 * inch, "name" : "1/4 x 5/8 in Shoulder Screw (#10-32)", "vendor" : "McMaster-Carr", "partNumber" : "94361A114", "url" : "https://www.mcmaster.com/94361A114/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_6875 : { "threadLength" : 0.15625 * inch, "name" : "1/4 x 11/16 in Shoulder Screw (#10-32)", "vendor" : "McMaster-Carr", "partNumber" : "94361A314", "url" : "https://www.mcmaster.com/94361A314/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_75 : { "threadLength" : 0.25 * inch, "name" : "1/4 x 3/4 in Shoulder Screw (#10-32)", "vendor" : "McMaster-Carr", "partNumber" : "91259A173", "url" : "https://www.mcmaster.com/91259A173/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_8125 : { "threadLength" : 0.15625 * inch, "name" : "1/4 x 13/16 in Shoulder Screw (#10-32)", "vendor" : "McMaster-Carr", "partNumber" : "94361A315", "url" : "https://www.mcmaster.com/94361A315/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_875 : { "threadLength" : 0.15625 * inch, "name" : "1/4 x 7/8 in Shoulder Screw (#10-32)", "vendor" : "McMaster-Carr", "partNumber" : "94361A316", "url" : "https://www.mcmaster.com/94361A316/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_9375 : { "threadLength" : 0.15625 * inch, "name" : "1/4 x 15/16 in Shoulder Screw (#10-32)", "vendor" : "McMaster-Carr", "partNumber" : "94361A317", "url" : "https://www.mcmaster.com/94361A317/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1 : { "threadLength" : 0.25 * inch, "name" : "1/4 x 1 in Shoulder Screw (#10-32)", "vendor" : "McMaster-Carr", "partNumber" : "91259A174", "url" : "https://www.mcmaster.com/91259A174/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_125 : { "threadLength" : 0.15625 * inch, "name" : "1/4 x 1-1/8 in Shoulder Screw (#10-32)", "vendor" : "McMaster-Carr", "partNumber" : "94361A318", "url" : "https://www.mcmaster.com/94361A318/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_25 : { "threadLength" : 0.15625 * inch, "name" : "1/4 x 1-1/4 in Shoulder Screw (#10-32)", "vendor" : "McMaster-Carr", "partNumber" : "94361A117", "url" : "https://www.mcmaster.com/94361A117/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_375 : { "threadLength" : 0.15625 * inch, "name" : "1/4 x 1-3/8 in Shoulder Screw (#10-32)", "vendor" : "McMaster-Carr", "partNumber" : "94361A319", "url" : "https://www.mcmaster.com/94361A319/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_5 : { "threadLength" : 0.15625 * inch, "name" : "1/4 x 1-1/2 in Shoulder Screw (#10-32)", "vendor" : "McMaster-Carr", "partNumber" : "94361A118", "url" : "https://www.mcmaster.com/94361A118/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_625 : { "threadLength" : 0.15625 * inch, "name" : "1/4 x 1-5/8 in Shoulder Screw (#10-32)", "vendor" : "McMaster-Carr", "partNumber" : "94361A321", "url" : "https://www.mcmaster.com/94361A321/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_75 : { "threadLength" : 0.15625 * inch, "name" : "1/4 x 1-3/4 in Shoulder Screw (#10-32)", "vendor" : "McMaster-Carr", "partNumber" : "94361A322", "url" : "https://www.mcmaster.com/94361A322/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_875 : { "threadLength" : 0.15625 * inch, "name" : "1/4 x 1-7/8 in Shoulder Screw (#10-32)", "vendor" : "McMaster-Carr", "partNumber" : "94361A323", "url" : "https://www.mcmaster.com/94361A323/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_2 : { "threadLength" : 0.15625 * inch, "name" : "1/4 x 2 in Shoulder Screw (#10-32)", "vendor" : "McMaster-Carr", "partNumber" : "94361A119", "url" : "https://www.mcmaster.com/94361A119/", "material" : STEEL, "appearance" : BLACK }
                        }
                    },
                    HeadProfile.LOW : {
                        ShoulderThread.NO_10_24 : {
                            ShoulderLength.IN_0_25 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 1/4 in Low Profile Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "94328A911", "url" : "https://www.mcmaster.com/94328A911/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_375 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 3/8 in Low Profile Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "94328A914", "url" : "https://www.mcmaster.com/94328A914/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_5 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 1/2 in Low Profile Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "94328A917", "url" : "https://www.mcmaster.com/94328A917/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_625 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 5/8 in Low Profile Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "94328A920", "url" : "https://www.mcmaster.com/94328A920/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_75 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 3/4 in Low Profile Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "94328A923", "url" : "https://www.mcmaster.com/94328A923/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 1 in Low Profile Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "94328A926", "url" : "https://www.mcmaster.com/94328A926/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_25 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 1-1/4 in Low Profile Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "94328A929", "url" : "https://www.mcmaster.com/94328A929/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_5 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 1-1/2 in Low Profile Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "94328A932", "url" : "https://www.mcmaster.com/94328A932/", "material" : STEEL, "appearance" : BLACK }
                        },
                        ShoulderThread.NO_10_32 : {
                            ShoulderLength.IN_0_125 : { "threadLength" : 0.25 * inch, "name" : "1/4 x 1/8 in Low Profile Shoulder Screw (#10-32, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "90337A191", "url" : "https://www.mcmaster.com/90337A191/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                            ShoulderLength.IN_0_1875 : { "threadLength" : 0.25 * inch, "name" : "1/4 x 3/16 in Low Profile Shoulder Screw (#10-32, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "90337A192", "url" : "https://www.mcmaster.com/90337A192/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                            ShoulderLength.IN_0_25 : { "threadLength" : 0.25 * inch, "name" : "1/4 x 1/4 in Low Profile Shoulder Screw (#10-32, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "90337A193", "url" : "https://www.mcmaster.com/90337A193/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                            ShoulderLength.IN_0_3125 : { "threadLength" : 0.25 * inch, "name" : "1/4 x 5/16 in Low Profile Shoulder Screw (#10-32, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "90337A194", "url" : "https://www.mcmaster.com/90337A194/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                            ShoulderLength.IN_0_375 : { "threadLength" : 0.25 * inch, "name" : "1/4 x 3/8 in Low Profile Shoulder Screw (#10-32, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "90337A195", "url" : "https://www.mcmaster.com/90337A195/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                            ShoulderLength.IN_0_5 : { "threadLength" : 0.25 * inch, "name" : "1/4 x 1/2 in Low Profile Shoulder Screw (#10-32, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "90337A196", "url" : "https://www.mcmaster.com/90337A196/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                            ShoulderLength.IN_0_5625 : { "threadLength" : 0.25 * inch, "name" : "1/4 x 9/16 in Low Profile Shoulder Screw (#10-32, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "90337A322", "url" : "https://www.mcmaster.com/90337A322/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                            ShoulderLength.IN_0_625 : { "threadLength" : 0.25 * inch, "name" : "1/4 x 5/8 in Low Profile Shoulder Screw (#10-32, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "90337A197", "url" : "https://www.mcmaster.com/90337A197/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                            ShoulderLength.IN_0_6875 : { "threadLength" : 0.25 * inch, "name" : "1/4 x 11/16 in Low Profile Shoulder Screw (#10-32, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "90337A323", "url" : "https://www.mcmaster.com/90337A323/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                            ShoulderLength.IN_1 : { "threadLength" : 0.25 * inch, "name" : "1/4 x 1 in Low Profile Shoulder Screw (#10-32, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "90337A439", "url" : "https://www.mcmaster.com/90337A439/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                            ShoulderLength.IN_1_125 : { "threadLength" : 0.25 * inch, "name" : "1/4 x 1-1/8 in Low Profile Shoulder Screw (#10-32, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "90337A441", "url" : "https://www.mcmaster.com/90337A441/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                            ShoulderLength.IN_1_25 : { "threadLength" : 0.25 * inch, "name" : "1/4 x 1-1/4 in Low Profile Shoulder Screw (#10-32, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "90337A442", "url" : "https://www.mcmaster.com/90337A442/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                            ShoulderLength.IN_1_5 : { "threadLength" : 0.25 * inch, "name" : "1/4 x 1-1/2 in Low Profile Shoulder Screw (#10-32, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "90337A443", "url" : "https://www.mcmaster.com/90337A443/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY }
                        }
                    },
                    HeadProfile.ULTRA_LOW : {
                        ShoulderThread.NO_10_24 : {
                            ShoulderLength.IN_0_25 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 1/4 in Ultra Low Profile Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "90969A110", "url" : "https://www.mcmaster.com/90969A110/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_375 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 3/8 in Ultra Low Profile Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "90969A120", "url" : "https://www.mcmaster.com/90969A120/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_5 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 1/2 in Ultra Low Profile Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "90969A130", "url" : "https://www.mcmaster.com/90969A130/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_625 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 5/8 in Ultra Low Profile Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "90969A140", "url" : "https://www.mcmaster.com/90969A140/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_75 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 3/4 in Ultra Low Profile Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "90969A150", "url" : "https://www.mcmaster.com/90969A150/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 1 in Ultra Low Profile Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "90969A160", "url" : "https://www.mcmaster.com/90969A160/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_25 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 1-1/4 in Ultra Low Profile Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "90969A170", "url" : "https://www.mcmaster.com/90969A170/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_5 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 1-1/2 in Ultra Low Profile Shoulder Screw (#10-24)", "vendor" : "McMaster-Carr", "partNumber" : "90969A180", "url" : "https://www.mcmaster.com/90969A180/", "material" : STEEL, "appearance" : BLACK }
                        },
                        ShoulderThread.NO_10_32 : {
                            ShoulderLength.IN_0_25 : { "threadLength" : 0.25 * inch, "name" : "1/4 x 1/4 in Ultra Low Profile Shoulder Screw (#10-32, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "90318A401", "url" : "https://www.mcmaster.com/90318A401/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                            ShoulderLength.IN_0_3125 : { "threadLength" : 0.25 * inch, "name" : "1/4 x 5/16 in Ultra Low Profile Shoulder Screw (#10-32, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "90318A505", "url" : "https://www.mcmaster.com/90318A505/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                            ShoulderLength.IN_0_375 : { "threadLength" : 0.25 * inch, "name" : "1/4 x 3/8 in Ultra Low Profile Shoulder Screw (#10-32, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "90318A402", "url" : "https://www.mcmaster.com/90318A402/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                            ShoulderLength.IN_0_5 : { "threadLength" : 0.25 * inch, "name" : "1/4 x 1/2 in Ultra Low Profile Shoulder Screw (#10-32, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "90318A403", "url" : "https://www.mcmaster.com/90318A403/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                            ShoulderLength.IN_0_625 : { "threadLength" : 0.25 * inch, "name" : "1/4 x 5/8 in Ultra Low Profile Shoulder Screw (#10-32, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "90318A506", "url" : "https://www.mcmaster.com/90318A506/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                            ShoulderLength.IN_0_75 : { "threadLength" : 0.25 * inch, "name" : "1/4 x 3/4 in Ultra Low Profile Shoulder Screw (#10-32, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "90318A507", "url" : "https://www.mcmaster.com/90318A507/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY },
                            ShoulderLength.IN_1 : { "threadLength" : 0.25 * inch, "name" : "1/4 x 1 in Ultra Low Profile Shoulder Screw (#10-32, Stainless steel)", "vendor" : "McMaster-Carr", "partNumber" : "90318A508", "url" : "https://www.mcmaster.com/90318A508/", "material" : STAINLESS_STEEL, "appearance" : STEEL_GRAY }
                        }
                    }
                },
                ShoulderDiameter.IN_5_16 : {
                    HeadProfile.STANDARD : {
                        ShoulderThread.QUARTER_20 : {
                            ShoulderLength.IN_0_125 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 1/8 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A501", "url" : "https://www.mcmaster.com/91259A501/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_1875 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 3/16 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A427", "url" : "https://www.mcmaster.com/91259A427/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_25 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 1/4 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A574", "url" : "https://www.mcmaster.com/91259A574/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_3125 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 5/16 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A175", "url" : "https://www.mcmaster.com/91259A175/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_375 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 3/8 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A576", "url" : "https://www.mcmaster.com/91259A576/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_4375 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 7/16 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A475", "url" : "https://www.mcmaster.com/91259A475/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_5 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 1/2 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A578", "url" : "https://www.mcmaster.com/91259A578/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_625 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 5/8 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A580", "url" : "https://www.mcmaster.com/91259A580/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_75 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 3/4 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A581", "url" : "https://www.mcmaster.com/91259A581/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_875 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 7/8 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A582", "url" : "https://www.mcmaster.com/91259A582/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 1 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A583", "url" : "https://www.mcmaster.com/91259A583/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_125 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 1-1/8 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A476", "url" : "https://www.mcmaster.com/91259A476/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_25 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 1-1/4 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A585", "url" : "https://www.mcmaster.com/91259A585/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_375 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 1-3/8 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A477", "url" : "https://www.mcmaster.com/91259A477/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_5 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 1-1/2 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A587", "url" : "https://www.mcmaster.com/91259A587/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_625 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 1-5/8 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A478", "url" : "https://www.mcmaster.com/91259A478/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_75 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 1-3/4 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A589", "url" : "https://www.mcmaster.com/91259A589/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_875 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 1-7/8 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A479", "url" : "https://www.mcmaster.com/91259A479/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_2 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 2 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A591", "url" : "https://www.mcmaster.com/91259A591/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_2_125 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 2-1/8 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A480", "url" : "https://www.mcmaster.com/91259A480/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_2_25 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 2-1/4 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A108", "url" : "https://www.mcmaster.com/91259A108/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_2_5 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 2-1/2 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A109", "url" : "https://www.mcmaster.com/91259A109/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_2_75 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 2-3/4 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A428", "url" : "https://www.mcmaster.com/91259A428/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_3 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 3 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A111", "url" : "https://www.mcmaster.com/91259A111/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_3_25 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 3-1/4 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A429", "url" : "https://www.mcmaster.com/91259A429/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_3_5 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 3-1/2 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A225", "url" : "https://www.mcmaster.com/91259A225/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_3_75 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 3-3/4 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A430", "url" : "https://www.mcmaster.com/91259A430/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_4 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 4 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A121", "url" : "https://www.mcmaster.com/91259A121/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_4_5 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 4-1/2 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A911", "url" : "https://www.mcmaster.com/91259A911/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_5 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 5 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A914", "url" : "https://www.mcmaster.com/91259A914/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_5_5 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 5-1/2 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A506", "url" : "https://www.mcmaster.com/91259A506/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_6 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 6 in Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "91259A464", "url" : "https://www.mcmaster.com/91259A464/", "material" : STEEL, "appearance" : BLACK }
                        }
                    },
                    HeadProfile.LOW : {
                        ShoulderThread.QUARTER_20 : {
                            ShoulderLength.IN_0_25 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 1/4 in Low Profile Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "94328A935", "url" : "https://www.mcmaster.com/94328A935/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_375 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 3/8 in Low Profile Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "94328A938", "url" : "https://www.mcmaster.com/94328A938/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_5 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 1/2 in Low Profile Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "94328A941", "url" : "https://www.mcmaster.com/94328A941/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_625 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 5/8 in Low Profile Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "94328A944", "url" : "https://www.mcmaster.com/94328A944/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_75 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 3/4 in Low Profile Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "94328A947", "url" : "https://www.mcmaster.com/94328A947/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 1 in Low Profile Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "94328A950", "url" : "https://www.mcmaster.com/94328A950/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_25 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 1-1/4 in Low Profile Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "94328A953", "url" : "https://www.mcmaster.com/94328A953/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_5 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 1-1/2 in Low Profile Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "94328A956", "url" : "https://www.mcmaster.com/94328A956/", "material" : STEEL, "appearance" : BLACK }
                        }
                    },
                    HeadProfile.ULTRA_LOW : {
                        ShoulderThread.QUARTER_20 : {
                            ShoulderLength.IN_0_25 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 1/4 in Ultra Low Profile Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "90969A190", "url" : "https://www.mcmaster.com/90969A190/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_375 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 3/8 in Ultra Low Profile Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "90969A210", "url" : "https://www.mcmaster.com/90969A210/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_5 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 1/2 in Ultra Low Profile Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "90969A220", "url" : "https://www.mcmaster.com/90969A220/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_625 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 5/8 in Ultra Low Profile Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "90969A230", "url" : "https://www.mcmaster.com/90969A230/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_75 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 3/4 in Ultra Low Profile Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "90969A240", "url" : "https://www.mcmaster.com/90969A240/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 1 in Ultra Low Profile Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "90969A250", "url" : "https://www.mcmaster.com/90969A250/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_25 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 1-1/4 in Ultra Low Profile Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "90969A260", "url" : "https://www.mcmaster.com/90969A260/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_5 : { "threadLength" : 0.4375 * inch, "name" : "5/16 x 1-1/2 in Ultra Low Profile Shoulder Screw (1/4-20)", "vendor" : "McMaster-Carr", "partNumber" : "90969A270", "url" : "https://www.mcmaster.com/90969A270/", "material" : STEEL, "appearance" : BLACK }
                        }
                    }
                },
                ShoulderDiameter.IN_3_8 : {
                    HeadProfile.STANDARD : {
                        ShoulderThread.IN_5_16_18 : {
                            ShoulderLength.IN_0_125 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 1/8 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A431", "url" : "https://www.mcmaster.com/91259A431/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_1875 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 3/16 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A432", "url" : "https://www.mcmaster.com/91259A432/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_25 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 1/4 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A615", "url" : "https://www.mcmaster.com/91259A615/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_3125 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 5/16 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A177", "url" : "https://www.mcmaster.com/91259A177/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_375 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 3/8 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A617", "url" : "https://www.mcmaster.com/91259A617/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_4375 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 7/16 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A481", "url" : "https://www.mcmaster.com/91259A481/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_5 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 1/2 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A619", "url" : "https://www.mcmaster.com/91259A619/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_625 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 5/8 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A621", "url" : "https://www.mcmaster.com/91259A621/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_75 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 3/4 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A622", "url" : "https://www.mcmaster.com/91259A622/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_875 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 7/8 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A623", "url" : "https://www.mcmaster.com/91259A623/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 1 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A624", "url" : "https://www.mcmaster.com/91259A624/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_125 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 1-1/8 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A482", "url" : "https://www.mcmaster.com/91259A482/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_25 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 1-1/4 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A626", "url" : "https://www.mcmaster.com/91259A626/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_375 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 1-3/8 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A483", "url" : "https://www.mcmaster.com/91259A483/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_5 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 1-1/2 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A628", "url" : "https://www.mcmaster.com/91259A628/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_625 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 1-5/8 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A484", "url" : "https://www.mcmaster.com/91259A484/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_75 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 1-3/4 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A630", "url" : "https://www.mcmaster.com/91259A630/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_875 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 1-7/8 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A485", "url" : "https://www.mcmaster.com/91259A485/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_2 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 2 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A632", "url" : "https://www.mcmaster.com/91259A632/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_2_125 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 2-1/8 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A486", "url" : "https://www.mcmaster.com/91259A486/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_2_25 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 2-1/4 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A633", "url" : "https://www.mcmaster.com/91259A633/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_2_5 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 2-1/2 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A634", "url" : "https://www.mcmaster.com/91259A634/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_2_75 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 2-3/4 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A635", "url" : "https://www.mcmaster.com/91259A635/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_3 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 3 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A636", "url" : "https://www.mcmaster.com/91259A636/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_3_25 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 3-1/4 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A637", "url" : "https://www.mcmaster.com/91259A637/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_3_5 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 3-1/2 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A638", "url" : "https://www.mcmaster.com/91259A638/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_3_75 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 3-3/4 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A639", "url" : "https://www.mcmaster.com/91259A639/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_4 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 4 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A642", "url" : "https://www.mcmaster.com/91259A642/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_4_25 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 4-1/4 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A433", "url" : "https://www.mcmaster.com/91259A433/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_4_5 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 4-1/2 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A112", "url" : "https://www.mcmaster.com/91259A112/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_4_75 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 4-3/4 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A434", "url" : "https://www.mcmaster.com/91259A434/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_5 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 5 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A183", "url" : "https://www.mcmaster.com/91259A183/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_5_5 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 5-1/2 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A651", "url" : "https://www.mcmaster.com/91259A651/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_6 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 6 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A214", "url" : "https://www.mcmaster.com/91259A214/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_6_5 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 6-1/2 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A660", "url" : "https://www.mcmaster.com/91259A660/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_7 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 7 in Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "91259A664", "url" : "https://www.mcmaster.com/91259A664/", "material" : STEEL, "appearance" : BLACK }
                        }
                    },
                    HeadProfile.LOW : {
                        ShoulderThread.IN_5_16_18 : {
                            ShoulderLength.IN_0_25 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 1/4 in Low Profile Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "94328A959", "url" : "https://www.mcmaster.com/94328A959/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_375 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 3/8 in Low Profile Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "94328A962", "url" : "https://www.mcmaster.com/94328A962/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_5 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 1/2 in Low Profile Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "94328A965", "url" : "https://www.mcmaster.com/94328A965/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_625 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 5/8 in Low Profile Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "94328A968", "url" : "https://www.mcmaster.com/94328A968/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_75 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 3/4 in Low Profile Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "94328A971", "url" : "https://www.mcmaster.com/94328A971/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 1 in Low Profile Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "94328A974", "url" : "https://www.mcmaster.com/94328A974/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_25 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 1-1/4 in Low Profile Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "94328A977", "url" : "https://www.mcmaster.com/94328A977/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_5 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 1-1/2 in Low Profile Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "94328A980", "url" : "https://www.mcmaster.com/94328A980/", "material" : STEEL, "appearance" : BLACK }
                        }
                    },
                    HeadProfile.ULTRA_LOW : {
                        ShoulderThread.IN_5_16_18 : {
                            ShoulderLength.IN_0_25 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 1/4 in Ultra Low Profile Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "90969A280", "url" : "https://www.mcmaster.com/90969A280/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_375 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 3/8 in Ultra Low Profile Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "90969A290", "url" : "https://www.mcmaster.com/90969A290/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_5 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 1/2 in Ultra Low Profile Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "90969A310", "url" : "https://www.mcmaster.com/90969A310/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_625 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 5/8 in Ultra Low Profile Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "90969A320", "url" : "https://www.mcmaster.com/90969A320/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_75 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 3/4 in Ultra Low Profile Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "90969A330", "url" : "https://www.mcmaster.com/90969A330/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 1 in Ultra Low Profile Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "90969A340", "url" : "https://www.mcmaster.com/90969A340/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_25 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 1-1/4 in Ultra Low Profile Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "90969A350", "url" : "https://www.mcmaster.com/90969A350/", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_1_5 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 1-1/2 in Ultra Low Profile Shoulder Screw (5/16-18)", "vendor" : "McMaster-Carr", "partNumber" : "90969A360", "url" : "https://www.mcmaster.com/90969A360/", "material" : STEEL, "appearance" : BLACK }
                        }
                    }
                }
            },
            ShoulderScrewVendor.REV : {
                ShoulderDiameter.IN_1_4 : {
                    HeadProfile.STANDARD : {
                        ShoulderThread.QUARTER_20 : {
                            ShoulderLength.IN_0_375 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 3/8 in Shoulder Screw (1/4-20)", "vendor" : "REV", "partNumber" : "REV-29-1237", "material" : STEEL, "appearance" : BLACK }
                        }
                    }
                }
            },
            ShoulderScrewVendor.WCP : {
                ShoulderDiameter.MM_6 : {
                    HeadProfile.ULTRA_LOW : {
                        ShoulderThread.NO_8_32 : {
                            ShoulderLength.MM_4 : { "threadLength" : 0.25 * inch, "name" : "6 x 4 mm Ultra Low Profile Shoulder Screw (#8-32)", "vendor" : "WCP", "partNumber" : "WCP-0574", "url" : "https://wcproducts.com/products/wcp-0574", "material" : STEEL, "appearance" : BLACK }
                        }
                    }
                },
                ShoulderDiameter.IN_1_4 : {
                    HeadProfile.ULTRA_LOW : {
                        ShoulderThread.NO_10_32 : {
                            ShoulderLength.IN_0_375 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 3/8 in Ultra Low Profile Shoulder Screw (#10-32)", "vendor" : "WCP", "partNumber" : "WCP-0473", "url" : "https://wcproducts.com/products/wcp-0473", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_65625 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 21/32 in Ultra Low Profile Shoulder Screw (#10-32)", "vendor" : "WCP", "partNumber" : "WCP-0524", "url" : "https://wcproducts.com/products/wcp-0524", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_71875 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 23/32 in Ultra Low Profile Shoulder Screw (#10-32)", "vendor" : "WCP", "partNumber" : "WCP-2170", "url" : "https://wcproducts.com/products/wcp-2170", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_875 : { "threadLength" : 0.375 * inch, "name" : "1/4 x 7/8 in Ultra Low Profile Shoulder Screw (#10-32)", "vendor" : "WCP", "partNumber" : "WCP-0474", "url" : "https://wcproducts.com/products/wcp-0474", "material" : STEEL, "appearance" : BLACK }
                        }
                    }
                },
                ShoulderDiameter.IN_3_8 : {
                    HeadProfile.LOW : {
                        ShoulderThread.IN_5_16_18 : {
                            ShoulderLength.IN_0_3125 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 5/16 in Low Profile Shoulder Screw (5/16-18)", "vendor" : "WCP", "partNumber" : "WCP-0106", "url" : "https://wcproducts.com/products/wcp-0106", "material" : STEEL, "appearance" : BLACK },
                            ShoulderLength.IN_0_375 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 3/8 in Low Profile Shoulder Screw (5/16-18)", "vendor" : "WCP", "partNumber" : "WCP-0351", "url" : "https://wcproducts.com/products/wcp-0351", "material" : STEEL, "appearance" : BLACK }
                        },
                        ShoulderThread.IN_5_16_24 : {
                            ShoulderLength.IN_0_375 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 3/8 in Low Profile Shoulder Screw (5/16-24)", "vendor" : "WCP", "partNumber" : "WCP-0352", "url" : "https://wcproducts.com/products/wcp-0352", "material" : STEEL, "appearance" : BLACK }
                        }
                    }
                }
            },
            ShoulderScrewVendor.ANDYMARK : {
                ShoulderDiameter.IN_3_8 : {
                    HeadProfile.STANDARD : {
                        ShoulderThread.IN_5_16_18 : {
                            ShoulderLength.IN_0_375 : { "threadLength" : 0.5 * inch, "name" : "3/8 x 3/8 in Shoulder Screw (5/16-18)", "vendor" : "AndyMark", "partNumber" : "am-1617", "url" : "https://andymark.com/products/5-16-18-x-0-5-in-shoulder-bolt-with-nylon-patch", "material" : STEEL, "appearance" : BLACK }
                        }
                    }
                }
            }
        };
