FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/robotProperties.fs", version : "");

/* Generated from spacerTables.ts by `fs gen` -- DO NOT EDIT */

export enum SpacerVendor
{
    annotation { "Name" : "WCP" }
    WCP,
    annotation { "Name" : "REV" }
    REV,
    annotation { "Name" : "AndyMark" }
    ANDYMARK,
    annotation { "Name" : "ThriftyBot" }
    THRIFTYBOT,
    annotation { "Name" : "Swyft" }
    SWYFT,
    annotation { "Name" : "McMaster-Carr" }
    MCMASTER
}

export enum SpacerBore
{
    annotation { "Name" : "Round" }
    ROUND,
    annotation { "Name" : "Hex" }
    HEX
}

export enum SpacerSize
{
    annotation { "Name" : "#8" }
    NO_8,
    annotation { "Name" : "#10" }
    NO_10,
    annotation { "Name" : "1/4 in" }
    IN_1_4,
    annotation { "Name" : "3/8 in" }
    IN_3_8,
    annotation { "Name" : "1/2 in" }
    IN_1_2
}

export enum SpacerMaterial
{
    annotation { "Name" : "Aluminum" }
    ALUMINUM,
    annotation { "Name" : "Steel" }
    STEEL,
    annotation { "Name" : "Brass" }
    BRASS,
    annotation { "Name" : "Nylon" }
    NYLON,
    annotation { "Name" : "Acetal" }
    ACETAL,
    annotation { "Name" : "Polycarbonate" }
    POLYCARBONATE,
    annotation { "Name" : "Polypropylene" }
    POLYPROPYLENE
}

export enum SpacerOuterDiameter
{
    annotation { "Name" : "1/4 in" }
    OD_1_4,
    annotation { "Name" : "5/16 in" }
    OD_5_16,
    annotation { "Name" : "3/8 in" }
    OD_3_8,
    annotation { "Name" : "0.380 in" }
    OD_0_380,
    annotation { "Name" : "7/16 in" }
    OD_7_16,
    annotation { "Name" : "1/2 in" }
    OD_1_2,
    annotation { "Name" : "5/8 in" }
    OD_5_8,
    annotation { "Name" : "0.630 in" }
    OD_0_630,
    annotation { "Name" : "0.720 in" }
    OD_0_720,
    annotation { "Name" : "3/4 in" }
    OD_3_4,
    annotation { "Name" : "0.76 in" }
    OD_0_76,
    annotation { "Name" : "0.770 in" }
    OD_0_770,
    annotation { "Name" : "20 mm" }
    MM_20,
    annotation { "Name" : "1-1/8 in" }
    OD_1_1_8
}

export enum SpacerLength
{
    annotation { "Name" : "1/32 in" }
    IN_1_32,
    annotation { "Name" : "1/16 in" }
    IN_1_16,
    annotation { "Name" : "3/32 in" }
    IN_3_32,
    annotation { "Name" : "0.100 in" }
    IN_0_100,
    annotation { "Name" : "1/8 in" }
    IN_1_8,
    annotation { "Name" : "5/32 in" }
    IN_5_32,
    annotation { "Name" : "3/16 in" }
    IN_3_16,
    annotation { "Name" : "7/32 in" }
    IN_7_32,
    annotation { "Name" : "1/4 in" }
    IN_1_4,
    annotation { "Name" : "9/32 in" }
    IN_9_32,
    annotation { "Name" : "0.297 in" }
    IN_0_297,
    annotation { "Name" : "5/16 in" }
    IN_5_16,
    annotation { "Name" : "0.320 in" }
    IN_0_320,
    annotation { "Name" : "11/32 in" }
    IN_11_32,
    annotation { "Name" : "3/8 in" }
    IN_3_8,
    annotation { "Name" : "13/32 in" }
    IN_13_32,
    annotation { "Name" : "7/16 in" }
    IN_7_16,
    annotation { "Name" : "0.438 in" }
    IN_0_438,
    annotation { "Name" : "15/32 in" }
    IN_15_32,
    annotation { "Name" : "1/2 in" }
    IN_1_2,
    annotation { "Name" : "9/16 in" }
    IN_9_16,
    annotation { "Name" : "0.570 in" }
    IN_0_570,
    annotation { "Name" : "0.594 in" }
    IN_0_594,
    annotation { "Name" : "5/8 in" }
    IN_5_8,
    annotation { "Name" : "11/16 in" }
    IN_11_16,
    annotation { "Name" : "3/4 in" }
    IN_3_4,
    annotation { "Name" : "13/16 in" }
    IN_13_16,
    annotation { "Name" : "7/8 in" }
    IN_7_8,
    annotation { "Name" : "15/16 in" }
    IN_15_16,
    annotation { "Name" : "1 in" }
    IN_1,
    annotation { "Name" : "1-1/8 in" }
    IN_1_1_8,
    annotation { "Name" : "1.172 in" }
    IN_1_172,
    annotation { "Name" : "1-3/16 in" }
    IN_1_3_16,
    annotation { "Name" : "1-1/4 in" }
    IN_1_1_4,
    annotation { "Name" : "1-5/16 in" }
    IN_1_5_16,
    annotation { "Name" : "1-3/8 in" }
    IN_1_3_8,
    annotation { "Name" : "1-7/16 in" }
    IN_1_7_16,
    annotation { "Name" : "1-1/2 in" }
    IN_1_1_2,
    annotation { "Name" : "1-5/8 in" }
    IN_1_5_8,
    annotation { "Name" : "1-3/4 in" }
    IN_1_3_4,
    annotation { "Name" : "1-7/8 in" }
    IN_1_7_8,
    annotation { "Name" : "2 in" }
    IN_2,
    annotation { "Name" : "2.140 in" }
    IN_2_140,
    annotation { "Name" : "2-1/4 in" }
    IN_2_1_4,
    annotation { "Name" : "2-1/2 in" }
    IN_2_1_2,
    annotation { "Name" : "2-3/4 in" }
    IN_2_3_4,
    annotation { "Name" : "3 in" }
    IN_3
}

// Materials robotProperties.fs has none of
export const SPACER_BRASS = material("Brass", 8.5 * gram / centimeter ^ 3);
export const POLYCARBONATE = material("Polycarbonate", 1.2 * gram / centimeter ^ 3);
export const POLYPROPYLENE = material("Polypropylene", 0.905 * gram / centimeter ^ 3);
export const CLEAR = color(225 / 255, 235 / 255, 240 / 255, 0.6);

/**
 * What each vendor makes, by vendor, bore, size, material, outer diameter, and length: each spacer's bore (`boreShape`:
 * a round bore's `diameter`, or a hex's `acrossFlats` and any `diameter` its corners are rounded to), sizes, and
 * properties.
 */
export const SPACERS = {
    SpacerVendor.ANDYMARK : {
        SpacerBore.ROUND : {
            SpacerSize.NO_8 : {
                SpacerMaterial.ALUMINUM : {
                    SpacerOuterDiameter.OD_1_4 : {
                        SpacerLength.IN_5_8 : { "boreShape" : { "diameter" : 0.17 * inch }, "outerDiameter" : 0.25 * inch, "length" : 0.625 * inch, "name" : "#8 Aluminum Spacer (5/8 in L, 1/4 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1530", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_3_4 : { "boreShape" : { "diameter" : 0.17 * inch }, "outerDiameter" : 0.25 * inch, "length" : 0.75 * inch, "name" : "#8 Aluminum Spacer (3/4 in L, 1/4 in OD)", "vendor" : "AndyMark", "partNumber" : "am-3743", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY }
                    }
                }
            },
            SpacerSize.NO_10 : {
                SpacerMaterial.STEEL : {
                    SpacerOuterDiameter.OD_3_8 : {
                        SpacerLength.IN_1_8 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.125 * inch, "name" : "#10 Steel Spacer (1/8 in L, 3/8 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1726", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
                    }
                },
                SpacerMaterial.NYLON : {
                    SpacerOuterDiameter.OD_3_8 : {
                        SpacerLength.IN_1_8 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.125 * inch, "name" : "#10 Nylon Spacer (1/8 in L, 3/8 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1732", "material" : NYLON, "appearance" : WHITE },
                        SpacerLength.IN_1_4 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.25 * inch, "name" : "#10 Nylon Spacer (1/4 in L, 3/8 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1700", "material" : NYLON, "appearance" : WHITE },
                        SpacerLength.IN_3_8 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.375 * inch, "name" : "#10 Nylon Spacer (3/8 in L, 3/8 in OD)", "vendor" : "AndyMark", "partNumber" : "am-4107", "material" : NYLON, "appearance" : WHITE },
                        SpacerLength.IN_1_2 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.5 * inch, "name" : "#10 Nylon Spacer (1/2 in L, 3/8 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1697", "material" : NYLON, "appearance" : WHITE },
                        SpacerLength.IN_11_16 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.6875 * inch, "name" : "#10 Nylon Spacer (11/16 in L, 3/8 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1255", "material" : NYLON, "appearance" : WHITE },
                        SpacerLength.IN_1 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 1 * inch, "name" : "#10 Nylon Spacer (1 in L, 3/8 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1696", "material" : NYLON, "appearance" : WHITE }
                    }
                },
                SpacerMaterial.ALUMINUM : {
                    SpacerOuterDiameter.OD_3_8 : {
                        SpacerLength.IN_1_4 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.25 * inch, "name" : "#10 Aluminum Spacer (1/4 in L, 3/8 in OD)", "vendor" : "AndyMark", "partNumber" : "am-4209", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_5_8 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.625 * inch, "name" : "#10 Aluminum Spacer (5/8 in L, 3/8 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1731", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 1 * inch, "name" : "#10 Aluminum Spacer (1 in L, 3/8 in OD)", "vendor" : "AndyMark", "partNumber" : "am-3876", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_5_16 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 1.3125 * inch, "name" : "#10 Aluminum Spacer (1-5/16 in L, 3/8 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1601", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_1_2 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 1.5 * inch, "name" : "#10 Aluminum Spacer (1-1/2 in L, 3/8 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1599", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY }
                    },
                    SpacerOuterDiameter.OD_5_16 : {
                        SpacerLength.IN_5_8 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.3125 * inch, "length" : 0.625 * inch, "name" : "#10 Aluminum Spacer (5/8 in L, 5/16 in OD)", "vendor" : "AndyMark", "partNumber" : "am-2919a", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_11_16 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.3125 * inch, "length" : 0.6875 * inch, "name" : "#10 Aluminum Spacer (11/16 in L, 5/16 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1682", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.3125 * inch, "length" : 1 * inch, "name" : "#10 Aluminum Spacer (1 in L, 5/16 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1683", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_1_2 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.3125 * inch, "length" : 1.5 * inch, "name" : "#10 Aluminum Spacer (1-1/2 in L, 5/16 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1503", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_2 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.3125 * inch, "length" : 2 * inch, "name" : "#10 Aluminum Spacer (2 in L, 5/16 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1582", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY }
                    }
                },
                SpacerMaterial.BRASS : {
                    SpacerOuterDiameter.OD_1_4 : {
                        SpacerLength.IN_2_140 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.25 * inch, "length" : 2.14 * inch, "name" : "#10 Brass Spacer (2.140 in L, 1/4 in OD)", "vendor" : "AndyMark", "partNumber" : "am-0602", "material" : SPACER_BRASS, "appearance" : BRASS_YELLOW }
                    }
                }
            },
            SpacerSize.IN_1_4 : {
                SpacerMaterial.ALUMINUM : {
                    SpacerOuterDiameter.OD_5_16 : {
                        SpacerLength.IN_1_4 : { "boreShape" : { "diameter" : 0.25 * inch }, "outerDiameter" : 0.3125 * inch, "length" : 0.25 * inch, "name" : "1/4 in ID Aluminum Spacer (1/4 in L, 5/16 in OD)", "vendor" : "AndyMark", "partNumber" : "am-3424", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY }
                    },
                    SpacerOuterDiameter.OD_1_2 : {
                        SpacerLength.IN_0_297 : { "boreShape" : { "diameter" : 0.25 * inch }, "outerDiameter" : 0.5 * inch, "length" : 0.297 * inch, "name" : "1/4 in ID Aluminum Spacer (0.297 in L, 1/2 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1665", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_0_438 : { "boreShape" : { "diameter" : 0.25 * inch }, "outerDiameter" : 0.5 * inch, "length" : 0.438 * inch, "name" : "1/4 in ID Aluminum Spacer (0.438 in L, 1/2 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1664", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_2 : { "boreShape" : { "diameter" : 0.25 * inch }, "outerDiameter" : 0.5 * inch, "length" : 0.5 * inch, "name" : "1/4 in ID Aluminum Spacer (1/2 in L, 1/2 in OD)", "vendor" : "AndyMark", "partNumber" : "am-2264", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_1_8 : { "boreShape" : { "diameter" : 0.25 * inch }, "outerDiameter" : 0.5 * inch, "length" : 1.125 * inch, "name" : "1/4 in ID Aluminum Spacer (1-1/8 in L, 1/2 in OD)", "vendor" : "AndyMark", "partNumber" : "am-3944", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_1_2 : { "boreShape" : { "diameter" : 0.25 * inch }, "outerDiameter" : 0.5 * inch, "length" : 1.5 * inch, "name" : "1/4 in ID Aluminum Spacer (1-1/2 in L, 1/2 in OD)", "vendor" : "AndyMark", "partNumber" : "am-23591", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY }
                    },
                    SpacerOuterDiameter.OD_5_8 : {
                        SpacerLength.IN_1_2 : { "boreShape" : { "diameter" : 0.25 * inch }, "outerDiameter" : 0.625 * inch, "length" : 0.5 * inch, "name" : "1/4 in ID Aluminum Spacer (1/2 in L, 5/8 in OD)", "vendor" : "AndyMark", "partNumber" : "am-3720", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY }
                    },
                    SpacerOuterDiameter.OD_3_8 : {
                        SpacerLength.IN_0_594 : { "boreShape" : { "diameter" : 0.25 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.594 * inch, "name" : "1/4 in ID Aluminum Spacer (0.594 in L, 3/8 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1290", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_7_8 : { "boreShape" : { "diameter" : 0.25 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.875 * inch, "name" : "1/4 in ID Aluminum Spacer (7/8 in L, 3/8 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1513", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_172 : { "boreShape" : { "diameter" : 0.25 * inch }, "outerDiameter" : 0.375 * inch, "length" : 1.172 * inch, "name" : "1/4 in ID Aluminum Spacer (1.172 in L, 3/8 in OD)", "vendor" : "AndyMark", "partNumber" : "am-3406", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_7_8 : { "boreShape" : { "diameter" : 0.25 * inch }, "outerDiameter" : 0.375 * inch, "length" : 1.875 * inch, "name" : "1/4 in ID Aluminum Spacer (1-7/8 in L, 3/8 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1571", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY }
                    }
                }
            },
            SpacerSize.IN_3_8 : {
                SpacerMaterial.NYLON : {
                    SpacerOuterDiameter.OD_1_2 : {
                        SpacerLength.IN_0_320 : { "boreShape" : { "diameter" : 0.375 * inch }, "outerDiameter" : 0.5 * inch, "length" : 0.32 * inch, "name" : "3/8 in ID Nylon Spacer (0.320 in L, 1/2 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1519", "material" : NYLON, "appearance" : WHITE },
                        SpacerLength.IN_7_16 : { "boreShape" : { "diameter" : 0.375 * inch }, "outerDiameter" : 0.5 * inch, "length" : 0.4375 * inch, "name" : "3/8 in ID Nylon Spacer (7/16 in L, 1/2 in OD)", "vendor" : "AndyMark", "partNumber" : "am-3337", "material" : NYLON, "appearance" : WHITE },
                        SpacerLength.IN_11_16 : { "boreShape" : { "diameter" : 0.375 * inch }, "outerDiameter" : 0.5 * inch, "length" : 0.6875 * inch, "name" : "3/8 in ID Nylon Spacer (11/16 in L, 1/2 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1611", "material" : NYLON, "appearance" : WHITE }
                    }
                },
                SpacerMaterial.ALUMINUM : {
                    SpacerOuterDiameter.OD_1_2 : {
                        SpacerLength.IN_1_2 : { "boreShape" : { "diameter" : 0.375 * inch }, "outerDiameter" : 0.5 * inch, "length" : 0.5 * inch, "name" : "3/8 in ID Aluminum Spacer (1/2 in L, 1/2 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1590-0500", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_13_16 : { "boreShape" : { "diameter" : 0.375 * inch }, "outerDiameter" : 0.5 * inch, "length" : 0.8125 * inch, "name" : "3/8 in ID Aluminum Spacer (13/16 in L, 1/2 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1590-0813", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_3_16 : { "boreShape" : { "diameter" : 0.375 * inch }, "outerDiameter" : 0.5 * inch, "length" : 1.1875 * inch, "name" : "3/8 in ID Aluminum Spacer (1-3/16 in L, 1/2 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1590-1188", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_1_2 : { "boreShape" : { "diameter" : 0.375 * inch }, "outerDiameter" : 0.5 * inch, "length" : 1.5 * inch, "name" : "3/8 in ID Aluminum Spacer (1-1/2 in L, 1/2 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1590-1500", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY }
                    }
                },
                SpacerMaterial.BRASS : {
                    SpacerOuterDiameter.OD_7_16 : {
                        SpacerLength.IN_7_8 : { "boreShape" : { "diameter" : 0.375 * inch }, "outerDiameter" : 0.4375 * inch, "length" : 0.875 * inch, "name" : "3/8 in ID Brass Spacer (7/8 in L, 7/16 in OD)", "vendor" : "AndyMark", "partNumber" : "am-3713", "material" : SPACER_BRASS, "appearance" : BRASS_YELLOW },
                        SpacerLength.IN_2 : { "boreShape" : { "diameter" : 0.375 * inch }, "outerDiameter" : 0.4375 * inch, "length" : 2 * inch, "name" : "3/8 in ID Brass Spacer (2 in L, 7/16 in OD)", "vendor" : "AndyMark", "partNumber" : "am-3709", "material" : SPACER_BRASS, "appearance" : BRASS_YELLOW }
                    }
                }
            },
            SpacerSize.IN_1_2 : {
                SpacerMaterial.NYLON : {
                    SpacerOuterDiameter.OD_5_8 : {
                        SpacerLength.IN_5_8 : { "boreShape" : { "diameter" : 0.5 * inch }, "outerDiameter" : 0.625 * inch, "length" : 0.625 * inch, "name" : "1/2 in ID Nylon Spacer (5/8 in L, 5/8 in OD)", "vendor" : "AndyMark", "partNumber" : "am-3551", "material" : NYLON, "appearance" : WHITE }
                    }
                }
            }
        },
        SpacerBore.HEX : {
            SpacerSize.IN_1_2 : {
                SpacerMaterial.POLYCARBONATE : {
                    SpacerOuterDiameter.MM_20 : {
                        SpacerLength.IN_1_16 : { "boreShape" : { "acrossFlats" : 0.501 * inch }, "outerDiameter" : 0.787402 * inch, "length" : 0.0625 * inch, "name" : "1/2 in Hex Polycarbonate Spacer (1/16 in L, 20 mm OD)", "vendor" : "AndyMark", "partNumber" : "am-3948-063", "material" : POLYCARBONATE, "appearance" : CLEAR },
                        SpacerLength.IN_0_100 : { "boreShape" : { "acrossFlats" : 0.501 * inch }, "outerDiameter" : 0.787402 * inch, "length" : 0.1 * inch, "name" : "1/2 in Hex Polycarbonate Spacer (0.100 in L, 20 mm OD)", "vendor" : "AndyMark", "partNumber" : "am-3948-100", "material" : POLYCARBONATE, "appearance" : CLEAR },
                        SpacerLength.IN_1_8 : { "boreShape" : { "acrossFlats" : 0.501 * inch }, "outerDiameter" : 0.787402 * inch, "length" : 0.125 * inch, "name" : "1/2 in Hex Polycarbonate Spacer (1/8 in L, 20 mm OD)", "vendor" : "AndyMark", "partNumber" : "am-3948-125", "material" : POLYCARBONATE, "appearance" : CLEAR },
                        SpacerLength.IN_3_16 : { "boreShape" : { "acrossFlats" : 0.501 * inch }, "outerDiameter" : 0.787402 * inch, "length" : 0.1875 * inch, "name" : "1/2 in Hex Polycarbonate Spacer (3/16 in L, 20 mm OD)", "vendor" : "AndyMark", "partNumber" : "am-3948-188", "material" : POLYCARBONATE, "appearance" : CLEAR },
                        SpacerLength.IN_1_4 : { "boreShape" : { "acrossFlats" : 0.501 * inch }, "outerDiameter" : 0.787402 * inch, "length" : 0.25 * inch, "name" : "1/2 in Hex Polycarbonate Spacer (1/4 in L, 20 mm OD)", "vendor" : "AndyMark", "partNumber" : "am-3948-250", "material" : POLYCARBONATE, "appearance" : CLEAR },
                        SpacerLength.IN_3_8 : { "boreShape" : { "acrossFlats" : 0.501 * inch }, "outerDiameter" : 0.787402 * inch, "length" : 0.375 * inch, "name" : "1/2 in Hex Polycarbonate Spacer (3/8 in L, 20 mm OD)", "vendor" : "AndyMark", "partNumber" : "am-3948-375", "material" : POLYCARBONATE, "appearance" : CLEAR },
                        SpacerLength.IN_1_2 : { "boreShape" : { "acrossFlats" : 0.501 * inch }, "outerDiameter" : 0.787402 * inch, "length" : 0.5 * inch, "name" : "1/2 in Hex Polycarbonate Spacer (1/2 in L, 20 mm OD)", "vendor" : "AndyMark", "partNumber" : "am-3948-500", "material" : POLYCARBONATE, "appearance" : CLEAR },
                        SpacerLength.IN_1 : { "boreShape" : { "acrossFlats" : 0.501 * inch }, "outerDiameter" : 0.787402 * inch, "length" : 1 * inch, "name" : "1/2 in Hex Polycarbonate Spacer (1 in L, 20 mm OD)", "vendor" : "AndyMark", "partNumber" : "am-3948-1000", "material" : POLYCARBONATE, "appearance" : CLEAR }
                    }
                },
                SpacerMaterial.POLYPROPYLENE : {
                    SpacerOuterDiameter.OD_1_1_8 : {
                        SpacerLength.IN_0_570 : { "boreShape" : { "acrossFlats" : 0.501 * inch }, "outerDiameter" : 1.125 * inch, "length" : 0.57 * inch, "name" : "1/2 in Hex Polypropylene Spacer (0.570 in L, 1-1/8 in OD)", "vendor" : "AndyMark", "partNumber" : "am-1305", "material" : POLYPROPYLENE, "appearance" : BLACK }
                    }
                }
            },
            SpacerSize.IN_3_8 : {
                SpacerMaterial.POLYCARBONATE : {
                    SpacerOuterDiameter.MM_20 : {
                        SpacerLength.IN_1_16 : { "boreShape" : { "acrossFlats" : 0.376 * inch }, "outerDiameter" : 0.787402 * inch, "length" : 0.0625 * inch, "name" : "3/8 in Hex Polycarbonate Spacer (1/16 in L, 20 mm OD)", "vendor" : "AndyMark", "partNumber" : "am-3947-063", "material" : POLYCARBONATE, "appearance" : CLEAR },
                        SpacerLength.IN_0_100 : { "boreShape" : { "acrossFlats" : 0.376 * inch }, "outerDiameter" : 0.787402 * inch, "length" : 0.1 * inch, "name" : "3/8 in Hex Polycarbonate Spacer (0.100 in L, 20 mm OD)", "vendor" : "AndyMark", "partNumber" : "am-3947-100", "material" : POLYCARBONATE, "appearance" : CLEAR },
                        SpacerLength.IN_1_8 : { "boreShape" : { "acrossFlats" : 0.376 * inch }, "outerDiameter" : 0.787402 * inch, "length" : 0.125 * inch, "name" : "3/8 in Hex Polycarbonate Spacer (1/8 in L, 20 mm OD)", "vendor" : "AndyMark", "partNumber" : "am-3947-125", "material" : POLYCARBONATE, "appearance" : CLEAR },
                        SpacerLength.IN_3_16 : { "boreShape" : { "acrossFlats" : 0.376 * inch }, "outerDiameter" : 0.787402 * inch, "length" : 0.1875 * inch, "name" : "3/8 in Hex Polycarbonate Spacer (3/16 in L, 20 mm OD)", "vendor" : "AndyMark", "partNumber" : "am-3947-188", "material" : POLYCARBONATE, "appearance" : CLEAR },
                        SpacerLength.IN_1_4 : { "boreShape" : { "acrossFlats" : 0.376 * inch }, "outerDiameter" : 0.787402 * inch, "length" : 0.25 * inch, "name" : "3/8 in Hex Polycarbonate Spacer (1/4 in L, 20 mm OD)", "vendor" : "AndyMark", "partNumber" : "am-3947-250", "material" : POLYCARBONATE, "appearance" : CLEAR },
                        SpacerLength.IN_3_8 : { "boreShape" : { "acrossFlats" : 0.376 * inch }, "outerDiameter" : 0.787402 * inch, "length" : 0.375 * inch, "name" : "3/8 in Hex Polycarbonate Spacer (3/8 in L, 20 mm OD)", "vendor" : "AndyMark", "partNumber" : "am-3947-375", "material" : POLYCARBONATE, "appearance" : CLEAR },
                        SpacerLength.IN_1_2 : { "boreShape" : { "acrossFlats" : 0.376 * inch }, "outerDiameter" : 0.787402 * inch, "length" : 0.5 * inch, "name" : "3/8 in Hex Polycarbonate Spacer (1/2 in L, 20 mm OD)", "vendor" : "AndyMark", "partNumber" : "am-3947-500", "material" : POLYCARBONATE, "appearance" : CLEAR },
                        SpacerLength.IN_1 : { "boreShape" : { "acrossFlats" : 0.376 * inch }, "outerDiameter" : 0.787402 * inch, "length" : 1 * inch, "name" : "3/8 in Hex Polycarbonate Spacer (1 in L, 20 mm OD)", "vendor" : "AndyMark", "partNumber" : "am-3947-1000", "material" : POLYCARBONATE, "appearance" : CLEAR }
                    }
                }
            }
        }
    },
    SpacerVendor.WCP : {
        SpacerBore.ROUND : {
            SpacerSize.NO_10 : {
                SpacerMaterial.ALUMINUM : {
                    SpacerOuterDiameter.OD_3_8 : {
                        SpacerLength.IN_1 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 1 * inch, "name" : "#10 Aluminum Spacer (1 in L, 3/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0204", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_8 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.125 * inch, "name" : "#10 Aluminum Spacer (1/8 in L, 3/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0307", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_4 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.25 * inch, "name" : "#10 Aluminum Spacer (1/4 in L, 3/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0308", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_3_8 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.375 * inch, "name" : "#10 Aluminum Spacer (3/8 in L, 3/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0309", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_7_16 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.4375 * inch, "name" : "#10 Aluminum Spacer (7/16 in L, 3/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0329", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_2 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.5 * inch, "name" : "#10 Aluminum Spacer (1/2 in L, 3/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0202", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_5_8 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.625 * inch, "name" : "#10 Aluminum Spacer (5/8 in L, 3/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0203", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_3_4 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.75 * inch, "name" : "#10 Aluminum Spacer (3/4 in L, 3/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0217", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_1_8 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 1.125 * inch, "name" : "#10 Aluminum Spacer (1-1/8 in L, 3/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0226", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_1_4 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 1.25 * inch, "name" : "#10 Aluminum Spacer (1-1/4 in L, 3/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0222", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_3_8 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 1.375 * inch, "name" : "#10 Aluminum Spacer (1-3/8 in L, 3/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0388", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_1_2 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 1.5 * inch, "name" : "#10 Aluminum Spacer (1-1/2 in L, 3/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0205", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_3_4 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 1.75 * inch, "name" : "#10 Aluminum Spacer (1-3/4 in L, 3/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0206", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_7_8 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 1.875 * inch, "name" : "#10 Aluminum Spacer (1-7/8 in L, 3/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0387", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_2 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 2 * inch, "name" : "#10 Aluminum Spacer (2 in L, 3/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0207", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_2_1_4 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 2.25 * inch, "name" : "#10 Aluminum Spacer (2-1/4 in L, 3/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0310", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_2_1_2 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 2.5 * inch, "name" : "#10 Aluminum Spacer (2-1/2 in L, 3/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0208", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_2_3_4 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 2.75 * inch, "name" : "#10 Aluminum Spacer (2-3/4 in L, 3/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0311", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_3 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 3 * inch, "name" : "#10 Aluminum Spacer (3 in L, 3/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0209", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY }
                    },
                    SpacerOuterDiameter.OD_1_2 : {
                        SpacerLength.IN_2 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.5 * inch, "length" : 2 * inch, "name" : "#10 Aluminum Spacer (2 in L, 1/2 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0566", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY }
                    }
                }
            }
        },
        SpacerBore.HEX : {
            SpacerSize.IN_1_2 : {
                SpacerMaterial.ACETAL : {
                    SpacerOuterDiameter.OD_3_4 : {
                        SpacerLength.IN_1_32 : { "boreShape" : { "acrossFlats" : 0.51 * inch }, "outerDiameter" : 0.75 * inch, "length" : 0.03125 * inch, "name" : "1/2 in Hex Acetal Spacer (1/32 in L, 3/4 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0786", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_1_16 : { "boreShape" : { "acrossFlats" : 0.51 * inch }, "outerDiameter" : 0.75 * inch, "length" : 0.0625 * inch, "name" : "1/2 in Hex Acetal Spacer (1/16 in L, 3/4 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0787", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_1_8 : { "boreShape" : { "acrossFlats" : 0.51 * inch }, "outerDiameter" : 0.75 * inch, "length" : 0.125 * inch, "name" : "1/2 in Hex Acetal Spacer (1/8 in L, 3/4 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0788", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_1_4 : { "boreShape" : { "acrossFlats" : 0.51 * inch }, "outerDiameter" : 0.75 * inch, "length" : 0.25 * inch, "name" : "1/2 in Hex Acetal Spacer (1/4 in L, 3/4 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0789", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_1_2 : { "boreShape" : { "acrossFlats" : 0.51 * inch }, "outerDiameter" : 0.75 * inch, "length" : 0.5 * inch, "name" : "1/2 in Hex Acetal Spacer (1/2 in L, 3/4 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0790", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_1 : { "boreShape" : { "acrossFlats" : 0.51 * inch }, "outerDiameter" : 0.75 * inch, "length" : 1 * inch, "name" : "1/2 in Hex Acetal Spacer (1 in L, 3/4 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0791", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_2 : { "boreShape" : { "acrossFlats" : 0.51 * inch }, "outerDiameter" : 0.75 * inch, "length" : 2 * inch, "name" : "1/2 in Hex Acetal Spacer (2 in L, 3/4 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0792", "material" : ACETAL, "appearance" : BLACK }
                    }
                }
            },
            SpacerSize.IN_3_8 : {
                SpacerMaterial.ACETAL : {
                    SpacerOuterDiameter.OD_5_8 : {
                        SpacerLength.IN_1_32 : { "boreShape" : { "acrossFlats" : 0.385 * inch }, "outerDiameter" : 0.625 * inch, "length" : 0.03125 * inch, "name" : "3/8 in Hex Acetal Spacer (1/32 in L, 5/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0955", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_1_16 : { "boreShape" : { "acrossFlats" : 0.385 * inch }, "outerDiameter" : 0.625 * inch, "length" : 0.0625 * inch, "name" : "3/8 in Hex Acetal Spacer (1/16 in L, 5/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0956", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_1_8 : { "boreShape" : { "acrossFlats" : 0.385 * inch }, "outerDiameter" : 0.625 * inch, "length" : 0.125 * inch, "name" : "3/8 in Hex Acetal Spacer (1/8 in L, 5/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0957", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_1_4 : { "boreShape" : { "acrossFlats" : 0.385 * inch }, "outerDiameter" : 0.625 * inch, "length" : 0.25 * inch, "name" : "3/8 in Hex Acetal Spacer (1/4 in L, 5/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0958", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_1_2 : { "boreShape" : { "acrossFlats" : 0.385 * inch }, "outerDiameter" : 0.625 * inch, "length" : 0.5 * inch, "name" : "3/8 in Hex Acetal Spacer (1/2 in L, 5/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0959", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_1 : { "boreShape" : { "acrossFlats" : 0.385 * inch }, "outerDiameter" : 0.625 * inch, "length" : 1 * inch, "name" : "3/8 in Hex Acetal Spacer (1 in L, 5/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0960", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_2 : { "boreShape" : { "acrossFlats" : 0.385 * inch }, "outerDiameter" : 0.625 * inch, "length" : 2 * inch, "name" : "3/8 in Hex Acetal Spacer (2 in L, 5/8 in OD)", "vendor" : "West Coast Products", "partNumber" : "WCP-0961", "material" : ACETAL, "appearance" : BLACK }
                    }
                }
            }
        }
    },
    SpacerVendor.REV : {
        SpacerBore.ROUND : {
            SpacerSize.NO_10 : {
                SpacerMaterial.NYLON : {
                    SpacerOuterDiameter.OD_0_380 : {
                        SpacerLength.IN_1_8 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.38 * inch, "length" : 0.125 * inch, "name" : "#10 Nylon Spacer (1/8 in L, 0.380 in OD)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2085", "material" : NYLON, "appearance" : WHITE },
                        SpacerLength.IN_1_4 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.38 * inch, "length" : 0.25 * inch, "name" : "#10 Nylon Spacer (1/4 in L, 0.380 in OD)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2085", "material" : NYLON, "appearance" : WHITE },
                        SpacerLength.IN_3_8 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.38 * inch, "length" : 0.375 * inch, "name" : "#10 Nylon Spacer (3/8 in L, 0.380 in OD)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2087", "material" : NYLON, "appearance" : WHITE },
                        SpacerLength.IN_1_2 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.38 * inch, "length" : 0.5 * inch, "name" : "#10 Nylon Spacer (1/2 in L, 0.380 in OD)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2088", "material" : NYLON, "appearance" : WHITE },
                        SpacerLength.IN_3_4 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.38 * inch, "length" : 0.75 * inch, "name" : "#10 Nylon Spacer (3/4 in L, 0.380 in OD)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2089", "material" : NYLON, "appearance" : WHITE },
                        SpacerLength.IN_1 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.38 * inch, "length" : 1 * inch, "name" : "#10 Nylon Spacer (1 in L, 0.380 in OD)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2090", "material" : NYLON, "appearance" : WHITE },
                        SpacerLength.IN_1_1_8 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.38 * inch, "length" : 1.125 * inch, "name" : "#10 Nylon Spacer (1-1/8 in L, 0.380 in OD)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2095", "material" : NYLON, "appearance" : WHITE },
                        SpacerLength.IN_2 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.38 * inch, "length" : 2 * inch, "name" : "#10 Nylon Spacer (2 in L, 0.380 in OD)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2092", "material" : NYLON, "appearance" : WHITE }
                    }
                }
            }
        },
        SpacerBore.HEX : {
            SpacerSize.IN_1_2 : {
                SpacerMaterial.ACETAL : {
                    SpacerOuterDiameter.OD_0_720 : {
                        SpacerLength.IN_1_16 : { "boreShape" : { "acrossFlats" : 0.5 * inch, "diameter" : 0.54 * inch }, "outerDiameter" : 0.72 * inch, "length" : 0.0625 * inch, "name" : "1/2 in Hex Acetal Spacer (1/16 in L, 0.720 in OD)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2003", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_1_8 : { "boreShape" : { "acrossFlats" : 0.5 * inch, "diameter" : 0.54 * inch }, "outerDiameter" : 0.72 * inch, "length" : 0.125 * inch, "name" : "1/2 in Hex Acetal Spacer (1/8 in L, 0.720 in OD)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2004", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_1_4 : { "boreShape" : { "acrossFlats" : 0.5 * inch, "diameter" : 0.54 * inch }, "outerDiameter" : 0.72 * inch, "length" : 0.25 * inch, "name" : "1/2 in Hex Acetal Spacer (1/4 in L, 0.720 in OD)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2005", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_1_2 : { "boreShape" : { "acrossFlats" : 0.5 * inch, "diameter" : 0.54 * inch }, "outerDiameter" : 0.72 * inch, "length" : 0.5 * inch, "name" : "1/2 in Hex Acetal Spacer (1/2 in L, 0.720 in OD)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2006", "material" : ACETAL, "appearance" : BLACK }
                    }
                }
            }
        }
    },
    SpacerVendor.MCMASTER : {
        SpacerBore.ROUND : {
            SpacerSize.NO_10 : {
                SpacerMaterial.ALUMINUM : {
                    SpacerOuterDiameter.OD_3_8 : {
                        SpacerLength.IN_1_16 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.0625 * inch, "name" : "#10 Aluminum Spacer (1/16 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A392", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_3_32 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.09375 * inch, "name" : "#10 Aluminum Spacer (3/32 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A559", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_8 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.125 * inch, "name" : "#10 Aluminum Spacer (1/8 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A640", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_5_32 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.15625 * inch, "name" : "#10 Aluminum Spacer (5/32 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A257", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_3_16 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.1875 * inch, "name" : "#10 Aluminum Spacer (3/16 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A641", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_7_32 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.21875 * inch, "name" : "#10 Aluminum Spacer (7/32 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A261", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_4 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.25 * inch, "name" : "#10 Aluminum Spacer (1/4 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A642", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_9_32 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.28125 * inch, "name" : "#10 Aluminum Spacer (9/32 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A265", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_5_16 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.3125 * inch, "name" : "#10 Aluminum Spacer (5/16 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A643", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_11_32 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.34375 * inch, "name" : "#10 Aluminum Spacer (11/32 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A269", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_3_8 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.375 * inch, "name" : "#10 Aluminum Spacer (3/8 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A644", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_13_32 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.40625 * inch, "name" : "#10 Aluminum Spacer (13/32 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A273", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_7_16 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.4375 * inch, "name" : "#10 Aluminum Spacer (7/16 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A277", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_15_32 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.46875 * inch, "name" : "#10 Aluminum Spacer (15/32 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A281", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_2 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.5 * inch, "name" : "#10 Aluminum Spacer (1/2 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A645", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_9_16 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.5625 * inch, "name" : "#10 Aluminum Spacer (9/16 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A285", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_5_8 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.625 * inch, "name" : "#10 Aluminum Spacer (5/8 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A646", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_11_16 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.6875 * inch, "name" : "#10 Aluminum Spacer (11/16 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A289", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_3_4 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.75 * inch, "name" : "#10 Aluminum Spacer (3/4 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A647", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_13_16 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.8125 * inch, "name" : "#10 Aluminum Spacer (13/16 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A293", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_7_8 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.875 * inch, "name" : "#10 Aluminum Spacer (7/8 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A648", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_15_16 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 0.9375 * inch, "name" : "#10 Aluminum Spacer (15/16 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92511A004", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 1 * inch, "name" : "#10 Aluminum Spacer (1 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A649", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_1_8 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 1.125 * inch, "name" : "#10 Aluminum Spacer (1-1/8 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92511A008", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_3_16 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 1.1875 * inch, "name" : "#10 Aluminum Spacer (1-3/16 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92511A012", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_1_4 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 1.25 * inch, "name" : "#10 Aluminum Spacer (1-1/4 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A650", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_5_16 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 1.3125 * inch, "name" : "#10 Aluminum Spacer (1-5/16 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92511A016", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_3_8 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 1.375 * inch, "name" : "#10 Aluminum Spacer (1-3/8 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92511A020", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_7_16 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 1.4375 * inch, "name" : "#10 Aluminum Spacer (1-7/16 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92511A024", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_1_2 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 1.5 * inch, "name" : "#10 Aluminum Spacer (1-1/2 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A651", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_5_8 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 1.625 * inch, "name" : "#10 Aluminum Spacer (1-5/8 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A672", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_3_4 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 1.75 * inch, "name" : "#10 Aluminum Spacer (1-3/4 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92511A028", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_1_7_8 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 1.875 * inch, "name" : "#10 Aluminum Spacer (1-7/8 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A673", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_2 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 2 * inch, "name" : "#10 Aluminum Spacer (2 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92511A032", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_2_1_4 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 2.25 * inch, "name" : "#10 Aluminum Spacer (2-1/4 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A434", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_2_1_2 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 2.5 * inch, "name" : "#10 Aluminum Spacer (2-1/2 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A438", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_2_3_4 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 2.75 * inch, "name" : "#10 Aluminum Spacer (2-3/4 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A572", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
                        SpacerLength.IN_3 : { "boreShape" : { "diameter" : 0.196 * inch }, "outerDiameter" : 0.375 * inch, "length" : 3 * inch, "name" : "#10 Aluminum Spacer (3 in L, 3/8 in OD)", "vendor" : "McMaster-Carr", "partNumber" : "92510A573", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY }
                    }
                }
            }
        }
    },
    SpacerVendor.THRIFTYBOT : {
        SpacerBore.HEX : {
            SpacerSize.IN_1_2 : {
                SpacerMaterial.ACETAL : {
                    SpacerOuterDiameter.OD_0_76 : {
                        SpacerLength.IN_1_16 : { "boreShape" : { "acrossFlats" : 0.51 * inch }, "outerDiameter" : 0.76 * inch, "length" : 0.0625 * inch, "name" : "1/2 in Hex Acetal Spacer (1/16 in L, 0.76 in OD)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0017-1/16", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_1_8 : { "boreShape" : { "acrossFlats" : 0.51 * inch }, "outerDiameter" : 0.76 * inch, "length" : 0.125 * inch, "name" : "1/2 in Hex Acetal Spacer (1/8 in L, 0.76 in OD)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0017-1/8", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_1_4 : { "boreShape" : { "acrossFlats" : 0.51 * inch }, "outerDiameter" : 0.76 * inch, "length" : 0.25 * inch, "name" : "1/2 in Hex Acetal Spacer (1/4 in L, 0.76 in OD)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0017-1/4", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_1_2 : { "boreShape" : { "acrossFlats" : 0.51 * inch }, "outerDiameter" : 0.76 * inch, "length" : 0.5 * inch, "name" : "1/2 in Hex Acetal Spacer (1/2 in L, 0.76 in OD)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0017-1/2", "material" : ACETAL, "appearance" : BLACK }
                    }
                }
            }
        }
    },
    SpacerVendor.SWYFT : {
        SpacerBore.HEX : {
            SpacerSize.IN_1_2 : {
                SpacerMaterial.ACETAL : {
                    SpacerOuterDiameter.OD_0_770 : {
                        SpacerLength.IN_1_16 : { "boreShape" : { "acrossFlats" : 0.5 * inch, "diameter" : 0.541339 * inch }, "outerDiameter" : 0.77 * inch, "length" : 0.0625 * inch, "name" : "1/2 in Hex Acetal Spacer (1/16 in L, 0.770 in OD)", "vendor" : "Swyft Robotics", "partNumber" : "SPC-0001", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_1_8 : { "boreShape" : { "acrossFlats" : 0.5 * inch, "diameter" : 0.541339 * inch }, "outerDiameter" : 0.77 * inch, "length" : 0.125 * inch, "name" : "1/2 in Hex Acetal Spacer (1/8 in L, 0.770 in OD)", "vendor" : "Swyft Robotics", "partNumber" : "SPC-0002", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_1_4 : { "boreShape" : { "acrossFlats" : 0.5 * inch, "diameter" : 0.541339 * inch }, "outerDiameter" : 0.77 * inch, "length" : 0.25 * inch, "name" : "1/2 in Hex Acetal Spacer (1/4 in L, 0.770 in OD)", "vendor" : "Swyft Robotics", "partNumber" : "SPC-0003", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_1_2 : { "boreShape" : { "acrossFlats" : 0.5 * inch, "diameter" : 0.541339 * inch }, "outerDiameter" : 0.77 * inch, "length" : 0.5 * inch, "name" : "1/2 in Hex Acetal Spacer (1/2 in L, 0.770 in OD)", "vendor" : "Swyft Robotics", "partNumber" : "SPC-0004", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_1 : { "boreShape" : { "acrossFlats" : 0.5 * inch, "diameter" : 0.541339 * inch }, "outerDiameter" : 0.77 * inch, "length" : 1 * inch, "name" : "1/2 in Hex Acetal Spacer (1 in L, 0.770 in OD)", "vendor" : "Swyft Robotics", "partNumber" : "SPC-0005", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_2 : { "boreShape" : { "acrossFlats" : 0.5 * inch, "diameter" : 0.541339 * inch }, "outerDiameter" : 0.77 * inch, "length" : 2 * inch, "name" : "1/2 in Hex Acetal Spacer (2 in L, 0.770 in OD)", "vendor" : "Swyft Robotics", "partNumber" : "SPC-0006", "material" : ACETAL, "appearance" : BLACK }
                    }
                }
            },
            SpacerSize.IN_3_8 : {
                SpacerMaterial.ACETAL : {
                    SpacerOuterDiameter.OD_0_630 : {
                        SpacerLength.IN_1_16 : { "boreShape" : { "acrossFlats" : 0.375 * inch, "diameter" : 0.403543 * inch }, "outerDiameter" : 0.63 * inch, "length" : 0.0625 * inch, "name" : "3/8 in Hex Acetal Spacer (1/16 in L, 0.630 in OD)", "vendor" : "Swyft Robotics", "partNumber" : "SPC-1001", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_1_8 : { "boreShape" : { "acrossFlats" : 0.375 * inch, "diameter" : 0.403543 * inch }, "outerDiameter" : 0.63 * inch, "length" : 0.125 * inch, "name" : "3/8 in Hex Acetal Spacer (1/8 in L, 0.630 in OD)", "vendor" : "Swyft Robotics", "partNumber" : "SPC-1002", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_1_4 : { "boreShape" : { "acrossFlats" : 0.375 * inch, "diameter" : 0.403543 * inch }, "outerDiameter" : 0.63 * inch, "length" : 0.25 * inch, "name" : "3/8 in Hex Acetal Spacer (1/4 in L, 0.630 in OD)", "vendor" : "Swyft Robotics", "partNumber" : "SPC-1003", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_1_2 : { "boreShape" : { "acrossFlats" : 0.375 * inch, "diameter" : 0.403543 * inch }, "outerDiameter" : 0.63 * inch, "length" : 0.5 * inch, "name" : "3/8 in Hex Acetal Spacer (1/2 in L, 0.630 in OD)", "vendor" : "Swyft Robotics", "partNumber" : "SPC-1004", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_1 : { "boreShape" : { "acrossFlats" : 0.375 * inch, "diameter" : 0.403543 * inch }, "outerDiameter" : 0.63 * inch, "length" : 1 * inch, "name" : "3/8 in Hex Acetal Spacer (1 in L, 0.630 in OD)", "vendor" : "Swyft Robotics", "partNumber" : "SPC-1005", "material" : ACETAL, "appearance" : BLACK },
                        SpacerLength.IN_2 : { "boreShape" : { "acrossFlats" : 0.375 * inch, "diameter" : 0.403543 * inch }, "outerDiameter" : 0.63 * inch, "length" : 2 * inch, "name" : "3/8 in Hex Acetal Spacer (2 in L, 0.630 in OD)", "vendor" : "Swyft Robotics", "partNumber" : "SPC-1006", "material" : ACETAL, "appearance" : BLACK }
                    }
                }
            }
        }
    }
};
