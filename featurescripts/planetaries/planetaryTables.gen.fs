FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from planetaryTables.ts by `fs gen` -- DO NOT EDIT */

export enum MaxCartridge
{
    annotation { "Name" : "2:1" }
    RATIO_2,
    annotation { "Name" : "3:1" }
    RATIO_3,
    annotation { "Name" : "4:1" }
    RATIO_4,
    annotation { "Name" : "5:1" }
    RATIO_5,
    annotation { "Name" : "9:1" }
    RATIO_9
}

/** Each cartridge's reduction, and its label's size and middle, from the middle of its side. */
export const MAX_CARTRIDGES = {
    MaxCartridge.RATIO_2 : { "ratio" : 2, "label" : { "width" : 10.4 * millimeter, "height" : 7.7 * millimeter, "center" : vector(0, -0.34) * millimeter } },
    MaxCartridge.RATIO_3 : { "ratio" : 3, "label" : { "width" : 10.4 * millimeter, "height" : 7.7 * millimeter, "center" : vector(0, -0.34) * millimeter } },
    MaxCartridge.RATIO_4 : { "ratio" : 4, "label" : { "width" : 10.4 * millimeter, "height" : 7.65 * millimeter, "center" : vector(0, -0.375) * millimeter } },
    MaxCartridge.RATIO_5 : { "ratio" : 5, "label" : { "width" : 10.4 * millimeter, "height" : 7.65 * millimeter, "center" : vector(0, -0.375) * millimeter } },
    MaxCartridge.RATIO_9 : { "ratio" : 9, "label" : { "width" : 10.4 * millimeter, "height" : 7.75 * millimeter, "center" : vector(0, -0.355) * millimeter } }
};

/** The MAX 90 Degree Gearbox's label, from the middle of its bottom. */
export const MAX_90_LABEL = { "width" : 24 * millimeter, "height" : 38.95 * millimeter, "center" : vector(0.07, 34.185) * millimeter };
export const MAX_90_PAGE = "https://www.revrobotics.com/rev-21-2120/";
