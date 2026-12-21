FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "released/belt/robotBeltTables.gen.fs", version : "");

/* Generated from printedBeltTables.ts by `fs gen` -- DO NOT EDIT */

export enum PrintedBeltType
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

export enum PrintedBeltCatalog
{
    annotation { "Name" : "FRC" }
    FRC,
    annotation { "Name" : "FTC" }
    FTC
}

export enum PrintedBeltColor
{
    annotation { "Name" : "Green" }
    GREEN,
    annotation { "Name" : "Black" }
    BLACK,
    annotation { "Name" : "White" }
    WHITE,
    annotation { "Name" : "Red" }
    RED,
    annotation { "Name" : "Blue" }
    BLUE,
    annotation { "Name" : "Orange" }
    ORANGE,
    annotation { "Name" : "Yellow" }
    YELLOW
}

/** Robot belt's type for each, whose teeth a printed belt has. */
export const BELT_TYPES = {
    PrintedBeltType._2_MM_GT2 : BeltType._2_MM_GT2,
    PrintedBeltType._3_MM_GT2 : BeltType._3_MM_GT2,
    PrintedBeltType._3_MM_HTD : BeltType._3_MM_HTD,
    PrintedBeltType._5_MM_HTD : BeltType._5_MM_HTD,
    PrintedBeltType.RT25 : BeltType.RT25
};

/** The widths each catalog prints each belt type in: the width input shows only where there's more than one. */
export const PRINTED_BELT_WIDTHS = {
    PrintedBeltCatalog.FRC : {
        PrintedBeltType._5_MM_HTD : [9 * millimeter, 15 * millimeter],
        PrintedBeltType._3_MM_GT2 : [9 * millimeter],
        PrintedBeltType.RT25 : [12.7 * millimeter]
    },
    PrintedBeltCatalog.FTC : {
        PrintedBeltType._5_MM_HTD : [9 * millimeter],
        PrintedBeltType._3_MM_HTD : [15 * millimeter],
        PrintedBeltType._2_MM_GT2 : [6 * millimeter],
        PrintedBeltType._3_MM_GT2 : [9 * millimeter]
    }
};

/** Every printed belt's vendor. */
export const PRINTED_BELT_VENDOR = "Custom";

/** Each color's appearance. */
export const PRINTED_BELT_COLORS = {
    PrintedBeltColor.GREEN : color(77 / 255, 209 / 255, 136 / 255),
    PrintedBeltColor.BLACK : color(55 / 255, 55 / 255, 55 / 255),
    PrintedBeltColor.WHITE : color(255 / 255, 255 / 255, 255 / 255),
    PrintedBeltColor.RED : color(201 / 255, 2 / 255, 2 / 255),
    PrintedBeltColor.BLUE : color(45 / 255, 93 / 255, 197 / 255),
    PrintedBeltColor.ORANGE : color(254 / 255, 139 / 255, 0 / 255),
    PrintedBeltColor.YELLOW : color(255 / 255, 193 / 255, 14 / 255)
};
