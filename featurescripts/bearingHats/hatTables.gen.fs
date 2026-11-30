FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from hatTables.ts by `fs gen` -- DO NOT EDIT */

export enum BearingHatVendor
{
    annotation { "Name" : "WCP" }
    WCP,
    annotation { "Name" : "ThriftyBot" }
    THRIFTYBOT
}

export enum BearingHatStyle
{
    annotation { "Name" : "Center" }
    CENTER,
    annotation { "Name" : "End" }
    END
}

export enum BearingHatSize
{
    annotation { "Name" : "1.125 in" }
    OD_1_125,
    annotation { "Name" : "0.875 in" }
    OD_0_875
}

export enum BearingHatCenters
{
    annotation { "Name" : "2 in" }
    IN_2,
    annotation { "Name" : "1.5 in" }
    IN_1_5,
    annotation { "Name" : "1.25 in" }
    IN_1_25,
    annotation { "Name" : "0.5 in" }
    IN_0_5
}

/** What each vendor makes, by vendor, style, size and centers: each plate's sizes and properties (see hatTables.ts for which are estimates). */
export const BEARING_HATS = {
    BearingHatVendor.WCP : {
        BearingHatStyle.CENTER : {
            BearingHatSize.OD_0_875 : {
                BearingHatCenters.IN_1_25 : { "outerDiameter" : 0.875 * inch, "centers" : 1.25 * inch, "holes" : [{ "x" : -0.625 * inch, "lobe" : true }, { "x" : 0.625 * inch, "lobe" : true }], "thickness" : 0.09 * inch, "rim" : 0.125 * inch, "lobeRadius" : 0.25 * inch, "holeDiameter" : 0.201 * inch, "boreDiameter" : 0.75 * inch, "name" : "0.875\" OD Bearing Retention Plate (1.25\" C-C)", "vendor" : "West Coast Products", "partNumber" : "WCP-0487" },
                BearingHatCenters.IN_2 : { "outerDiameter" : 0.875 * inch, "centers" : 2 * inch, "holes" : [{ "x" : -1 * inch, "lobe" : true }, { "x" : 1 * inch, "lobe" : true }], "thickness" : 0.09 * inch, "rim" : 0.125 * inch, "lobeRadius" : 0.25 * inch, "holeDiameter" : 0.201 * inch, "boreDiameter" : 0.75 * inch, "name" : "0.875\" OD Bearing Retention Plate (2\" C-C)", "vendor" : "West Coast Products", "partNumber" : "WCP-0327" }
            },
            BearingHatSize.OD_1_125 : {
                BearingHatCenters.IN_1_5 : { "outerDiameter" : 1.125 * inch, "centers" : 1.5 * inch, "holes" : [{ "x" : -0.75 * inch, "lobe" : true }, { "x" : 0.75 * inch, "lobe" : true }], "thickness" : 0.09 * inch, "rim" : 0.125 * inch, "lobeRadius" : 0.25 * inch, "holeDiameter" : 0.201 * inch, "boreDiameter" : 1 * inch, "name" : "1.125\" OD Bearing Retention Plate (1.5\" C-C)", "vendor" : "West Coast Products", "partNumber" : "WCP-0488" },
                BearingHatCenters.IN_2 : { "outerDiameter" : 1.125 * inch, "centers" : 2 * inch, "holes" : [{ "x" : -1 * inch, "lobe" : true }, { "x" : 1 * inch, "lobe" : true }], "thickness" : 0.09 * inch, "rim" : 0.125 * inch, "lobeRadius" : 0.25 * inch, "holeDiameter" : 0.201 * inch, "boreDiameter" : 1 * inch, "name" : "1.125\" OD Bearing Retention Plate (2\" C-C)", "vendor" : "West Coast Products", "partNumber" : "WCP-0328" }
            }
        }
    },
    BearingHatVendor.THRIFTYBOT : {
        BearingHatStyle.CENTER : {
            BearingHatSize.OD_1_125 : {
                BearingHatCenters.IN_2 : { "outerDiameter" : 1.125 * inch, "centers" : 2 * inch, "holes" : [{ "x" : -1 * inch, "lobe" : true }, { "x" : 1 * inch, "lobe" : true }], "thickness" : 0.125 * inch, "rim" : 0.1255 * inch, "lobeRadius" : 0.2205 * inch, "holeDiameter" : 0.191 * inch, "boreDiameter" : 1.126 * inch, "counterboreDiameter" : 1.235 * inch, "counterboreDepth" : 0.065 * inch, "name" : "1.125\" OD Bearing Retention Hat (2\" C-C)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0059" }
            }
        },
        BearingHatStyle.END : {
            BearingHatSize.OD_1_125 : {
                BearingHatCenters.IN_0_5 : { "outerDiameter" : 1.125 * inch, "centers" : 0.5 * inch, "holes" : [{ "x" : 1 * inch, "lobe" : false }, { "x" : 1.5 * inch, "lobe" : true }], "thickness" : 0.125 * inch, "rim" : 0.1255 * inch, "lobeRadius" : 0.181 * inch, "holeDiameter" : 0.1969 * inch, "boreDiameter" : 1.126 * inch, "counterboreDiameter" : 1.235 * inch, "counterboreDepth" : 0.065 * inch, "name" : "1.125\" OD Inline Bearing Hat", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0101" }
            }
        }
    }
};
