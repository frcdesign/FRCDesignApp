FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/robotProperties.fs", version : "");

/* Generated from standoffTables.ts by `fs gen` -- DO NOT EDIT */

export enum StandoffVendor
{
    annotation { "Name" : "REV" }
    REV,
    annotation { "Name" : "WCP" }
    WCP,
    annotation { "Name" : "McMaster-Carr" }
    MCMASTER,
    annotation { "Name" : "Swyft" }
    SWYFT
}

export enum StandoffSize
{
    annotation { "Name" : "3/8 in hex" }
    HEX_3_8,
    annotation { "Name" : "1/2 in hex" }
    HEX_1_2,
    annotation { "Name" : "1/4 in hex" }
    HEX_1_4,
    annotation { "Name" : "1/4 in round" }
    ROUND_1_4,
    annotation { "Name" : "7 mm round" }
    ROUND_7_MM
}

export enum StandoffLength
{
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
    annotation { "Name" : "5/16 in" }
    IN_5_16,
    annotation { "Name" : "11/32 in" }
    IN_11_32,
    annotation { "Name" : "3/8 in" }
    IN_3_8,
    annotation { "Name" : "13/32 in" }
    IN_13_32,
    annotation { "Name" : "7/16 in" }
    IN_7_16,
    annotation { "Name" : "15/32 in" }
    IN_15_32,
    annotation { "Name" : "1/2 in" }
    IN_1_2,
    annotation { "Name" : "9/16 in" }
    IN_9_16,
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
    annotation { "Name" : "1-1/4 in" }
    IN_1_1_4,
    annotation { "Name" : "1-3/8 in" }
    IN_1_3_8,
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
    annotation { "Name" : "2-1/4 in" }
    IN_2_1_4,
    annotation { "Name" : "2-1/2 in" }
    IN_2_1_2,
    annotation { "Name" : "2-3/4 in" }
    IN_2_3_4,
    annotation { "Name" : "3 in" }
    IN_3,
    annotation { "Name" : "3-1/2 in" }
    IN_3_1_2,
    annotation { "Name" : "4 in" }
    IN_4,
    annotation { "Name" : "4-1/2 in" }
    IN_4_1_2,
    annotation { "Name" : "5 in" }
    IN_5,
    annotation { "Name" : "5-1/2 in" }
    IN_5_1_2,
    annotation { "Name" : "6 in" }
    IN_6,
    annotation { "Name" : "7 in" }
    IN_7,
    annotation { "Name" : "8 in" }
    IN_8,
    annotation { "Name" : "10 in" }
    IN_10,
    annotation { "Name" : "12 in" }
    IN_12
}

/** The #10-32 thread every standoff is tapped with, as the fasteners' table gives it. */
export const STANDOFF_THREAD = { "name" : "#10-32", "threadPitch" : inch / 32, "majorDiameter" : 0.19 * inch, "minorDiameter" : 0.1528 * inch, "tapDrillDiameter" : 0.159 * inch };

/** What each vendor makes, by vendor, size, and length: its cross section, how deep each end is tapped (none: through), and its properties. */
export const STANDOFFS = {
    StandoffVendor.REV : {
        StandoffSize.HEX_3_8 : {
            StandoffLength.IN_3_4 : { "length" : 0.75 * inch, "acrossFlats" : 0.375 * inch, "diameter" : 0.4036 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 3/4\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2062", "material" : ALUMINUM, "appearance" : BLACK },
            StandoffLength.IN_1 : { "length" : 1 * inch, "acrossFlats" : 0.375 * inch, "diameter" : 0.4036 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 1\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2063", "material" : ALUMINUM, "appearance" : BLACK },
            StandoffLength.IN_1_1_4 : { "length" : 1.25 * inch, "acrossFlats" : 0.375 * inch, "diameter" : 0.4036 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 1-1/4\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2065", "material" : ALUMINUM, "appearance" : BLACK },
            StandoffLength.IN_1_1_2 : { "length" : 1.5 * inch, "acrossFlats" : 0.375 * inch, "diameter" : 0.4036 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 1-1/2\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2066", "material" : ALUMINUM, "appearance" : BLACK },
            StandoffLength.IN_1_3_4 : { "length" : 1.75 * inch, "acrossFlats" : 0.375 * inch, "diameter" : 0.4036 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 1-3/4\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2067", "material" : ALUMINUM, "appearance" : BLACK },
            StandoffLength.IN_2 : { "length" : 2 * inch, "acrossFlats" : 0.375 * inch, "diameter" : 0.4036 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 2\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2068", "material" : ALUMINUM, "appearance" : BLACK },
            StandoffLength.IN_2_1_4 : { "length" : 2.25 * inch, "acrossFlats" : 0.375 * inch, "diameter" : 0.4036 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 2-1/4\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2069", "material" : ALUMINUM, "appearance" : BLACK },
            StandoffLength.IN_2_1_2 : { "length" : 2.5 * inch, "acrossFlats" : 0.375 * inch, "diameter" : 0.4036 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 2-1/2\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2070", "material" : ALUMINUM, "appearance" : BLACK },
            StandoffLength.IN_2_3_4 : { "length" : 2.75 * inch, "acrossFlats" : 0.375 * inch, "diameter" : 0.4036 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 2-3/4\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2071", "material" : ALUMINUM, "appearance" : BLACK },
            StandoffLength.IN_3 : { "length" : 3 * inch, "acrossFlats" : 0.375 * inch, "diameter" : 0.4036 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 3\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2072", "material" : ALUMINUM, "appearance" : BLACK },
            StandoffLength.IN_4 : { "length" : 4 * inch, "acrossFlats" : 0.375 * inch, "diameter" : 0.4036 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 4\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2073", "material" : ALUMINUM, "appearance" : BLACK },
            StandoffLength.IN_5 : { "length" : 5 * inch, "acrossFlats" : 0.375 * inch, "diameter" : 0.4036 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 5\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2074", "material" : ALUMINUM, "appearance" : BLACK },
            StandoffLength.IN_6 : { "length" : 6 * inch, "acrossFlats" : 0.375 * inch, "diameter" : 0.4036 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 6\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2075", "material" : ALUMINUM, "appearance" : BLACK },
            StandoffLength.IN_8 : { "length" : 8 * inch, "acrossFlats" : 0.375 * inch, "diameter" : 0.4036 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 8\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2553", "material" : ALUMINUM, "appearance" : BLACK }
        },
        StandoffSize.HEX_1_2 : {
            StandoffLength.IN_1 : { "length" : 1 * inch, "acrossFlats" : 0.5 * inch, "diameter" : 0.541 * inch, "name" : "#10-32 Aluminum Standoff (1/2\" Hex, 1\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2809", "material" : ALUMINUM, "appearance" : BLACK },
            StandoffLength.IN_1_1_2 : { "length" : 1.5 * inch, "acrossFlats" : 0.5 * inch, "diameter" : 0.541 * inch, "name" : "#10-32 Aluminum Standoff (1/2\" Hex, 1-1/2\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2810", "material" : ALUMINUM, "appearance" : BLACK },
            StandoffLength.IN_2 : { "length" : 2 * inch, "acrossFlats" : 0.5 * inch, "diameter" : 0.541 * inch, "name" : "#10-32 Aluminum Standoff (1/2\" Hex, 2\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2811", "material" : ALUMINUM, "appearance" : BLACK },
            StandoffLength.IN_2_1_2 : { "length" : 2.5 * inch, "acrossFlats" : 0.5 * inch, "diameter" : 0.541 * inch, "name" : "#10-32 Aluminum Standoff (1/2\" Hex, 2-1/2\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2812", "material" : ALUMINUM, "appearance" : BLACK },
            StandoffLength.IN_3 : { "length" : 3 * inch, "acrossFlats" : 0.5 * inch, "diameter" : 0.541 * inch, "name" : "#10-32 Aluminum Standoff (1/2\" Hex, 3\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2813", "material" : ALUMINUM, "appearance" : BLACK },
            StandoffLength.IN_4 : { "length" : 4 * inch, "acrossFlats" : 0.5 * inch, "diameter" : 0.541 * inch, "name" : "#10-32 Aluminum Standoff (1/2\" Hex, 4\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2815", "material" : ALUMINUM, "appearance" : BLACK },
            StandoffLength.IN_5 : { "length" : 5 * inch, "acrossFlats" : 0.5 * inch, "diameter" : 0.541 * inch, "name" : "#10-32 Aluminum Standoff (1/2\" Hex, 5\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2817", "material" : ALUMINUM, "appearance" : BLACK },
            StandoffLength.IN_6 : { "length" : 6 * inch, "acrossFlats" : 0.5 * inch, "diameter" : 0.541 * inch, "name" : "#10-32 Aluminum Standoff (1/2\" Hex, 6\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2819", "material" : ALUMINUM, "appearance" : BLACK },
            StandoffLength.IN_7 : { "length" : 7 * inch, "acrossFlats" : 0.5 * inch, "diameter" : 0.541 * inch, "name" : "#10-32 Aluminum Standoff (1/2\" Hex, 7\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2821", "material" : ALUMINUM, "appearance" : BLACK },
            StandoffLength.IN_8 : { "length" : 8 * inch, "acrossFlats" : 0.5 * inch, "diameter" : 0.541 * inch, "name" : "#10-32 Aluminum Standoff (1/2\" Hex, 8\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2823", "material" : ALUMINUM, "appearance" : BLACK },
            StandoffLength.IN_10 : { "length" : 10 * inch, "acrossFlats" : 0.5 * inch, "diameter" : 0.541 * inch, "name" : "#10-32 Aluminum Standoff (1/2\" Hex, 10\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2824", "material" : ALUMINUM, "appearance" : BLACK },
            StandoffLength.IN_12 : { "length" : 12 * inch, "acrossFlats" : 0.5 * inch, "diameter" : 0.541 * inch, "name" : "#10-32 Aluminum Standoff (1/2\" Hex, 12\" L)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2825", "material" : ALUMINUM, "appearance" : BLACK }
        }
    },
    StandoffVendor.WCP : {
        StandoffSize.HEX_3_8 : {
            StandoffLength.IN_2 : { "length" : 2 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.5 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 2\" L)", "vendor" : "West Coast Products", "partNumber" : "WCP-0230", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_3 : { "length" : 3 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.5 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 3\" L)", "vendor" : "West Coast Products", "partNumber" : "WCP-0312", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_4 : { "length" : 4 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.5 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 4\" L)", "vendor" : "West Coast Products", "partNumber" : "WCP-0313", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_5 : { "length" : 5 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.5 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 5\" L)", "vendor" : "West Coast Products", "partNumber" : "WCP-0314", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_6 : { "length" : 6 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.5 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 6\" L)", "vendor" : "West Coast Products", "partNumber" : "WCP-0315", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_7 : { "length" : 7 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.5 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 7\" L)", "vendor" : "West Coast Products", "partNumber" : "WCP-0316", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_8 : { "length" : 8 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.5 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 8\" L)", "vendor" : "West Coast Products", "partNumber" : "WCP-0317", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY }
        },
        StandoffSize.HEX_1_2 : {
            StandoffLength.IN_2_1_2 : { "length" : 2.5 * inch, "acrossFlats" : 0.5 * inch, "tapDepth" : 0.5 * inch, "name" : "#10-32 Aluminum Standoff (1/2\" Hex, 2-1/2\" L)", "vendor" : "West Coast Products", "partNumber" : "WCP-0599", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_3_1_2 : { "length" : 3.5 * inch, "acrossFlats" : 0.5 * inch, "tapDepth" : 0.5 * inch, "name" : "#10-32 Aluminum Standoff (1/2\" Hex, 3-1/2\" L)", "vendor" : "West Coast Products", "partNumber" : "WCP-0575", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_4 : { "length" : 4 * inch, "acrossFlats" : 0.5 * inch, "tapDepth" : 0.5 * inch, "name" : "#10-32 Aluminum Standoff (1/2\" Hex, 4\" L)", "vendor" : "West Coast Products", "partNumber" : "WCP-0506", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_4_1_2 : { "length" : 4.5 * inch, "acrossFlats" : 0.5 * inch, "tapDepth" : 0.5 * inch, "name" : "#10-32 Aluminum Standoff (1/2\" Hex, 4-1/2\" L)", "vendor" : "West Coast Products", "partNumber" : "WCP-0573", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY }
        }
    },
    StandoffVendor.MCMASTER : {
        StandoffSize.HEX_3_8 : {
            StandoffLength.IN_1_8 : { "length" : 0.125 * inch, "acrossFlats" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 1/8\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A652", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_3_16 : { "length" : 0.1875 * inch, "acrossFlats" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 3/16\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A670", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_1_4 : { "length" : 0.25 * inch, "acrossFlats" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 1/4\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A272", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_5_16 : { "length" : 0.3125 * inch, "acrossFlats" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 5/16\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A653", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_3_8 : { "length" : 0.375 * inch, "acrossFlats" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 3/8\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A280", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_7_16 : { "length" : 0.4375 * inch, "acrossFlats" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 7/16\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A654", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_1_2 : { "length" : 0.5 * inch, "acrossFlats" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 1/2\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A284", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_9_16 : { "length" : 0.5625 * inch, "acrossFlats" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 9/16\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A655", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_5_8 : { "length" : 0.625 * inch, "acrossFlats" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 5/8\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A288", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_11_16 : { "length" : 0.6875 * inch, "acrossFlats" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 11/16\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A656", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_3_4 : { "length" : 0.75 * inch, "acrossFlats" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 3/4\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A292", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_13_16 : { "length" : 0.8125 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 13/16\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A598", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_7_8 : { "length" : 0.875 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 7/8\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A599", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_15_16 : { "length" : 0.9375 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 15/16\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A657", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_1 : { "length" : 1 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 1\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A300", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_1_1_8 : { "length" : 1.125 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 1-1/8\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A600", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_1_1_4 : { "length" : 1.25 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 1-1/4\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A304", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_1_3_8 : { "length" : 1.375 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 1-3/8\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A601", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_1_1_2 : { "length" : 1.5 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 1-1/2\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A308", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_1_5_8 : { "length" : 1.625 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 1-5/8\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A602", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_1_3_4 : { "length" : 1.75 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 1-3/4\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A658", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_1_7_8 : { "length" : 1.875 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 1-7/8\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A603", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_2 : { "length" : 2 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 2\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A343", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_2_1_4 : { "length" : 2.25 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 2-1/4\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A659", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_2_1_2 : { "length" : 2.5 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 2-1/2\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A078", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_2_3_4 : { "length" : 2.75 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 2-3/4\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A660", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_3 : { "length" : 3 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 3\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A082", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_3_1_2 : { "length" : 3.5 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 3-1/2\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A086", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_4 : { "length" : 4 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 4\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A090", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_4_1_2 : { "length" : 4.5 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 4-1/2\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A661", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_5 : { "length" : 5 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 5\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A662", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_5_1_2 : { "length" : 5.5 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 5-1/2\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A564", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_6 : { "length" : 6 * inch, "acrossFlats" : 0.375 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (3/8\" Hex, 6\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A094", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY }
        },
        StandoffSize.HEX_1_4 : {
            StandoffLength.IN_1_8 : { "length" : 0.125 * inch, "acrossFlats" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 1/8\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A181", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_5_32 : { "length" : 0.15625 * inch, "acrossFlats" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 5/32\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A410", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_3_16 : { "length" : 0.1875 * inch, "acrossFlats" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 3/16\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A182", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_7_32 : { "length" : 0.21875 * inch, "acrossFlats" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 7/32\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A414", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_1_4 : { "length" : 0.25 * inch, "acrossFlats" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 1/4\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A183", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_9_32 : { "length" : 0.28125 * inch, "acrossFlats" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 9/32\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A418", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_5_16 : { "length" : 0.3125 * inch, "acrossFlats" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 5/16\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A152", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_11_32 : { "length" : 0.34375 * inch, "acrossFlats" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 11/32\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A422", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_3_8 : { "length" : 0.375 * inch, "acrossFlats" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 3/8\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A184", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_13_32 : { "length" : 0.40625 * inch, "acrossFlats" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 13/32\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A426", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_7_16 : { "length" : 0.4375 * inch, "acrossFlats" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 7/16\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A430", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_15_32 : { "length" : 0.46875 * inch, "acrossFlats" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 15/32\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A434", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_1_2 : { "length" : 0.5 * inch, "acrossFlats" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 1/2\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A185", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_5_8 : { "length" : 0.625 * inch, "acrossFlats" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 5/8\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A186", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_3_4 : { "length" : 0.75 * inch, "acrossFlats" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 3/4\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A187", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_7_8 : { "length" : 0.875 * inch, "acrossFlats" : 0.25 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 7/8\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A409", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_1 : { "length" : 1 * inch, "acrossFlats" : 0.25 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 1\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A188", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_1_1_4 : { "length" : 1.25 * inch, "acrossFlats" : 0.25 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 1-1/4\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A189", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_1_1_2 : { "length" : 1.5 * inch, "acrossFlats" : 0.25 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 1-1/2\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A190", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_2 : { "length" : 2 * inch, "acrossFlats" : 0.25 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 2\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A176", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_2_1_4 : { "length" : 2.25 * inch, "acrossFlats" : 0.25 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 2-1/4\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A044", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_2_1_2 : { "length" : 2.5 * inch, "acrossFlats" : 0.25 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 2-1/2\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A048", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_3 : { "length" : 3 * inch, "acrossFlats" : 0.25 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 3\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A052", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_3_1_2 : { "length" : 3.5 * inch, "acrossFlats" : 0.25 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 3-1/2\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A056", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_4 : { "length" : 4 * inch, "acrossFlats" : 0.25 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Hex, 4\" L)", "vendor" : "McMaster-Carr", "partNumber" : "91780A060", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY }
        },
        StandoffSize.ROUND_1_4 : {
            StandoffLength.IN_1_8 : { "length" : 0.125 * inch, "diameter" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 1/8\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A474", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_5_32 : { "length" : 0.15625 * inch, "diameter" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 5/32\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A494", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_3_16 : { "length" : 0.1875 * inch, "diameter" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 3/16\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A490", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_7_32 : { "length" : 0.21875 * inch, "diameter" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 7/32\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A498", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_1_4 : { "length" : 0.25 * inch, "diameter" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 1/4\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A405", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_9_32 : { "length" : 0.28125 * inch, "diameter" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 9/32\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A502", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_5_16 : { "length" : 0.3125 * inch, "diameter" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 5/16\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A466", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_11_32 : { "length" : 0.34375 * inch, "diameter" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 11/32\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A506", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_3_8 : { "length" : 0.375 * inch, "diameter" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 3/8\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A467", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_13_32 : { "length" : 0.40625 * inch, "diameter" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 13/32\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A510", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_7_16 : { "length" : 0.4375 * inch, "diameter" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 7/16\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A514", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_15_32 : { "length" : 0.46875 * inch, "diameter" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 15/32\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A518", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_1_2 : { "length" : 0.5 * inch, "diameter" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 1/2\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A468", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_9_16 : { "length" : 0.5625 * inch, "diameter" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 9/16\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A574", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_5_8 : { "length" : 0.625 * inch, "diameter" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 5/8\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A469", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_3_4 : { "length" : 0.75 * inch, "diameter" : 0.25 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 3/4\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A474", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_7_8 : { "length" : 0.875 * inch, "diameter" : 0.25 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 7/8\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A475", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_1 : { "length" : 1 * inch, "diameter" : 0.25 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 1\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A476", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_1_1_4 : { "length" : 1.25 * inch, "diameter" : 0.25 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 1-1/4\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A491", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_1_1_2 : { "length" : 1.5 * inch, "diameter" : 0.25 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 1-1/2\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A492", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_2 : { "length" : 2 * inch, "diameter" : 0.25 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 2\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A493", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_2_1_2 : { "length" : 2.5 * inch, "diameter" : 0.25 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 2-1/2\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A534", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_3 : { "length" : 3 * inch, "diameter" : 0.25 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 3\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A544", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_3_1_2 : { "length" : 3.5 * inch, "diameter" : 0.25 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 3-1/2\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A554", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_4 : { "length" : 4 * inch, "diameter" : 0.25 * inch, "tapDepth" : 0.375 * inch, "name" : "#10-32 Aluminum Standoff (1/4\" Round, 4\" L)", "vendor" : "McMaster-Carr", "partNumber" : "93330A564", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY }
        }
    },
    StandoffVendor.SWYFT : {
        StandoffSize.ROUND_7_MM : {
            StandoffLength.IN_3_4 : { "length" : 0.75 * inch, "diameter" : 0.2755905511811024 * inch, "name" : "#10-32 Aluminum Standoff (7mm Round, 3/4\" L)", "vendor" : "Swyft Robotics", "partNumber" : "SR-STANDOFF-1032-07", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_1 : { "length" : 1 * inch, "diameter" : 0.2755905511811024 * inch, "name" : "#10-32 Aluminum Standoff (7mm Round, 1\" L)", "vendor" : "Swyft Robotics", "partNumber" : "SR-STANDOFF-1032-10", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_1_1_4 : { "length" : 1.25 * inch, "diameter" : 0.2755905511811024 * inch, "name" : "#10-32 Aluminum Standoff (7mm Round, 1-1/4\" L)", "vendor" : "Swyft Robotics", "partNumber" : "SR-STANDOFF-1032-12", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_1_1_2 : { "length" : 1.5 * inch, "diameter" : 0.2755905511811024 * inch, "name" : "#10-32 Aluminum Standoff (7mm Round, 1-1/2\" L)", "vendor" : "Swyft Robotics", "partNumber" : "SR-STANDOFF-1032-15", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_2 : { "length" : 2 * inch, "diameter" : 0.2755905511811024 * inch, "tapDepth" : 0.75 * inch, "name" : "#10-32 Aluminum Standoff (7mm Round, 2\" L)", "vendor" : "Swyft Robotics", "partNumber" : "SR-STANDOFF-1032-20", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_2_1_2 : { "length" : 2.5 * inch, "diameter" : 0.2755905511811024 * inch, "tapDepth" : 0.75 * inch, "name" : "#10-32 Aluminum Standoff (7mm Round, 2-1/2\" L)", "vendor" : "Swyft Robotics", "partNumber" : "SR-STANDOFF-1032-25", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_3 : { "length" : 3 * inch, "diameter" : 0.2755905511811024 * inch, "tapDepth" : 0.75 * inch, "name" : "#10-32 Aluminum Standoff (7mm Round, 3\" L)", "vendor" : "Swyft Robotics", "partNumber" : "SR-STANDOFF-1032-30", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_3_1_2 : { "length" : 3.5 * inch, "diameter" : 0.2755905511811024 * inch, "tapDepth" : 0.75 * inch, "name" : "#10-32 Aluminum Standoff (7mm Round, 3-1/2\" L)", "vendor" : "Swyft Robotics", "partNumber" : "SR-STANDOFF-1032-35", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY },
            StandoffLength.IN_4 : { "length" : 4 * inch, "diameter" : 0.2755905511811024 * inch, "tapDepth" : 0.75 * inch, "name" : "#10-32 Aluminum Standoff (7mm Round, 4\" L)", "vendor" : "Swyft Robotics", "partNumber" : "SR-STANDOFF-1032-40", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY }
        }
    }
};
