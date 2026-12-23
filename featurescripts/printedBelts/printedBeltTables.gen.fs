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

export enum PrintedBeltBack
{
    annotation { "Name" : "Thin" }
    THIN,
    annotation { "Name" : "Standard" }
    STANDARD,
    annotation { "Name" : "Thick" }
    THICK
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

/** Each belt type's thin, standard and thick backs, from the land between the teeth to the back. */
export const PRINTED_BELT_BACKS = {
    PrintedBeltType._2_MM_GT2 : { PrintedBeltBack.THIN : 1.2 * millimeter, PrintedBeltBack.STANDARD : 1.6 * millimeter, PrintedBeltBack.THICK : 2 * millimeter },
    PrintedBeltType._3_MM_GT2 : { PrintedBeltBack.THIN : 1.6 * millimeter, PrintedBeltBack.STANDARD : 2 * millimeter, PrintedBeltBack.THICK : 2.4 * millimeter },
    PrintedBeltType._3_MM_HTD : { PrintedBeltBack.THIN : 1.6 * millimeter, PrintedBeltBack.STANDARD : 2 * millimeter, PrintedBeltBack.THICK : 2.4 * millimeter },
    PrintedBeltType._5_MM_HTD : { PrintedBeltBack.THIN : 2.4 * millimeter, PrintedBeltBack.STANDARD : 2.8 * millimeter, PrintedBeltBack.THICK : 3.2 * millimeter },
    PrintedBeltType.RT25 : { PrintedBeltBack.THIN : 2 * millimeter, PrintedBeltBack.STANDARD : 2.4 * millimeter, PrintedBeltBack.THICK : 2.8 * millimeter }
};

/** Every printed belt's vendor. */
export const PRINTED_BELT_VENDOR = "Custom";
