FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from spacerTables.ts by `fs gen` -- DO NOT EDIT */

export enum SpacerVendor
{
    annotation { "Name" : "WCP" }
    WCP,
    annotation { "Name" : "AndyMark" }
    ANDYMARK,
    annotation { "Name" : "REV" }
    REV,
    annotation { "Name" : "Swyft" }
    SWYFT,
    annotation { "Name" : "McMaster-Carr" }
    MCMASTER,
    annotation { "Name" : "ThriftyBot" }
    THRIFTYBOT
}

export enum SpacerMaterial
{
    annotation { "Name" : "Aluminum" }
    ALUMINUM,
    annotation { "Name" : "Nylon" }
    NYLON,
    annotation { "Name" : "Steel" }
    STEEL,
    annotation { "Name" : "Brass" }
    BRASS
}

export enum SpacerScrew
{
    annotation { "Name" : "#10" }
    NO_10,
    annotation { "Name" : "1/4 in" }
    QUARTER,
    annotation { "Name" : "3/8 in" }
    THREE_EIGHTHS,
    annotation { "Name" : "1/2 in" }
    HALF
}

export enum ScrewSpacerOutside
{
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
    annotation { "Name" : "5/8 in" }
    IN_0_625
}

export enum ScrewSpacerLength
{
    annotation { "Name" : "0.06 in" }
    IN_0_06,
    annotation { "Name" : "1/16 in" }
    IN_0_0625,
    annotation { "Name" : "3/32 in" }
    IN_0_09375,
    annotation { "Name" : "1/8 in" }
    IN_0_125,
    annotation { "Name" : "5/32 in" }
    IN_0_15625,
    annotation { "Name" : "3/16 in" }
    IN_0_1875,
    annotation { "Name" : "7/32 in" }
    IN_0_21875,
    annotation { "Name" : "1/4 in" }
    IN_0_25,
    annotation { "Name" : "9/32 in" }
    IN_0_28125,
    annotation { "Name" : "5/16 in" }
    IN_0_3125,
    annotation { "Name" : "0.32 in" }
    IN_0_32,
    annotation { "Name" : "11/32 in" }
    IN_0_34375,
    annotation { "Name" : "3/8 in" }
    IN_0_375,
    annotation { "Name" : "13/32 in" }
    IN_0_40625,
    annotation { "Name" : "7/16 in" }
    IN_0_4375,
    annotation { "Name" : "15/32 in" }
    IN_0_46875,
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
    annotation { "Name" : "1-3/16 in" }
    IN_1_1875,
    annotation { "Name" : "1-1/4 in" }
    IN_1_25,
    annotation { "Name" : "1-5/16 in" }
    IN_1_3125,
    annotation { "Name" : "1-3/8 in" }
    IN_1_375,
    annotation { "Name" : "1-7/16 in" }
    IN_1_4375,
    annotation { "Name" : "1-1/2 in" }
    IN_1_5,
    annotation { "Name" : "1-5/8 in" }
    IN_1_625,
    annotation { "Name" : "1.746 in" }
    IN_1_746,
    annotation { "Name" : "1-3/4 in" }
    IN_1_75,
    annotation { "Name" : "1-7/8 in" }
    IN_1_875,
    annotation { "Name" : "2 in" }
    IN_2,
    annotation { "Name" : "2-1/4 in" }
    IN_2_25,
    annotation { "Name" : "2-1/2 in" }
    IN_2_5,
    annotation { "Name" : "2-3/4 in" }
    IN_2_75,
    annotation { "Name" : "3 in" }
    IN_3
}

export enum StandoffShape
{
    annotation { "Name" : "Hex" }
    HEX,
    annotation { "Name" : "Round" }
    ROUND
}

export enum StandoffOutside
{
    annotation { "Name" : "1/4 in" }
    IN_0_25,
    annotation { "Name" : "7 mm" }
    MM_7,
    annotation { "Name" : "5/16 in" }
    IN_0_3125,
    annotation { "Name" : "3/8 in" }
    IN_0_375,
    annotation { "Name" : "1/2 in" }
    IN_0_5
}

export enum StandoffLength
{
    annotation { "Name" : "1/8 in" }
    IN_0_125,
    annotation { "Name" : "5/32 in" }
    IN_0_15625,
    annotation { "Name" : "3/16 in" }
    IN_0_1875,
    annotation { "Name" : "7/32 in" }
    IN_0_21875,
    annotation { "Name" : "1/4 in" }
    IN_0_25,
    annotation { "Name" : "9/32 in" }
    IN_0_28125,
    annotation { "Name" : "5/16 in" }
    IN_0_3125,
    annotation { "Name" : "11/32 in" }
    IN_0_34375,
    annotation { "Name" : "3/8 in" }
    IN_0_375,
    annotation { "Name" : "13/32 in" }
    IN_0_40625,
    annotation { "Name" : "7/16 in" }
    IN_0_4375,
    annotation { "Name" : "15/32 in" }
    IN_0_46875,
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
    annotation { "Name" : "2-1/4 in" }
    IN_2_25,
    annotation { "Name" : "2-1/2 in" }
    IN_2_5,
    annotation { "Name" : "2-3/4 in" }
    IN_2_75,
    annotation { "Name" : "3 in" }
    IN_3,
    annotation { "Name" : "3-1/2 in" }
    IN_3_5,
    annotation { "Name" : "4 in" }
    IN_4,
    annotation { "Name" : "4-1/2 in" }
    IN_4_5,
    annotation { "Name" : "5 in" }
    IN_5,
    annotation { "Name" : "5-1/2 in" }
    IN_5_5,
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

export enum MotorSpacerPattern
{
    annotation { "Name" : "2 in (Kraken X60)" }
    CIRCLE_2,
    annotation { "Name" : "1.375 in (Kraken X44)" }
    KRAKEN_X44,
    annotation { "Name" : "2 in and 1.375 in" }
    BOTH
}

export enum MotorSpacerLength
{
    annotation { "Name" : "1/4 in" }
    IN_0_25,
    annotation { "Name" : "1/2 in" }
    IN_0_5,
    annotation { "Name" : "5/8 in" }
    IN_0_625,
    annotation { "Name" : "1 in" }
    IN_1,
    annotation { "Name" : "1-1/8 in" }
    IN_1_125
}

/** The spacers each vendor sells, by the spacer feature's parameters in order. */
export const SPACERS = {
    SpacerVendor.WCP : {
        SpacerScrew.NO_10 : {
            SpacerMaterial.ALUMINUM : {
                ScrewSpacerOutside.IN_0_375 : {
                    ScrewSpacerLength.IN_0_125 : { "length" : 0.125 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0307", "name" : "1/8\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0307" },
                    ScrewSpacerLength.IN_0_25 : { "length" : 0.25 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0308", "name" : "1/4\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0308" },
                    ScrewSpacerLength.IN_0_375 : { "length" : 0.375 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0309", "name" : "3/8\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0309" },
                    ScrewSpacerLength.IN_0_4375 : { "length" : 0.4375 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0329", "name" : "7/16\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0329" },
                    ScrewSpacerLength.IN_0_5 : { "length" : 0.5 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0202", "name" : "1/2\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0202" },
                    ScrewSpacerLength.IN_0_625 : { "length" : 0.625 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0203", "name" : "5/8\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0203" },
                    ScrewSpacerLength.IN_0_75 : { "length" : 0.75 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0217", "name" : "3/4\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0217" },
                    ScrewSpacerLength.IN_1 : { "length" : 1 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0204", "name" : "1\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0204" },
                    ScrewSpacerLength.IN_1_125 : { "length" : 1.125 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0226", "name" : "1-1/8\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0226" },
                    ScrewSpacerLength.IN_1_25 : { "length" : 1.25 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0222", "name" : "1-1/4\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0222" },
                    ScrewSpacerLength.IN_1_375 : { "length" : 1.375 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0388", "name" : "1-3/8\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0388" },
                    ScrewSpacerLength.IN_1_5 : { "length" : 1.5 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0205", "name" : "1-1/2\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0205" },
                    ScrewSpacerLength.IN_1_75 : { "length" : 1.75 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0206", "name" : "1-3/4\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0206" },
                    ScrewSpacerLength.IN_1_875 : { "length" : 1.875 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0387", "name" : "1-7/8\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0387" },
                    ScrewSpacerLength.IN_2 : { "length" : 2 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0207", "name" : "2\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0207" },
                    ScrewSpacerLength.IN_2_25 : { "length" : 2.25 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0310", "name" : "2-1/4\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0310" },
                    ScrewSpacerLength.IN_2_5 : { "length" : 2.5 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0208", "name" : "2-1/2\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0208" },
                    ScrewSpacerLength.IN_2_75 : { "length" : 2.75 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0311", "name" : "2-3/4\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0311" },
                    ScrewSpacerLength.IN_3 : { "length" : 3 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0209", "name" : "3\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0209" }
                },
                ScrewSpacerOutside.IN_0_5 : {
                    ScrewSpacerLength.IN_2 : { "length" : 2 * inch, "outside" : 0.5 * inch, "bore" : 0.196 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0566", "name" : "2\" L x #10 ID x 1/2\" OD Aluminum Spacer", "vendor" : "West Coast Products", "partNumber" : "WCP-0566" }
                }
            }
        }
    },
    SpacerVendor.ANDYMARK : {
        SpacerScrew.NO_10 : {
            SpacerMaterial.ALUMINUM : {
                ScrewSpacerOutside.IN_0_3125 : {
                    ScrewSpacerLength.IN_0_28125 : { "length" : 0.28125 * inch, "outside" : 0.3125 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://andymark.com/products/0-192-in-id-0-313-in-od-0-281-in-long-aluminum-spacer", "name" : "9/32\" L x #10 ID x 5/16\" OD Aluminum Spacer", "vendor" : "AndyMark", "partNumber" : "am-1757" },
                    ScrewSpacerLength.IN_0_625 : { "length" : 0.625 * inch, "outside" : 0.3125 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://andymark.com/products/0-192-in-id-0-313-in-od-0-625-in-long-aluminum-spacer", "name" : "5/8\" L x #10 ID x 5/16\" OD Aluminum Spacer", "vendor" : "AndyMark", "partNumber" : "am-2919a" },
                    ScrewSpacerLength.IN_1_5 : { "length" : 1.5 * inch, "outside" : 0.3125 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://andymark.com/products/0-192-in-id-0-313-in-od-1-500-in-long-aluminum-spacer", "name" : "1-1/2\" L x #10 ID x 5/16\" OD Aluminum Spacer", "vendor" : "AndyMark", "partNumber" : "am-1503" },
                    ScrewSpacerLength.IN_2 : { "length" : 2 * inch, "outside" : 0.3125 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://andymark.com/products/0-192-in-id-0-313-in-od-2-000-in-long-aluminum-spacer", "name" : "2\" L x #10 ID x 5/16\" OD Aluminum Spacer", "vendor" : "AndyMark", "partNumber" : "am-1582" }
                },
                ScrewSpacerOutside.IN_0_375 : {
                    ScrewSpacerLength.IN_0_25 : { "length" : 0.25 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://andymark.com/products/0-192-in-id-0-375-in-od-0-250-in-long-aluminum-spacer", "name" : "1/4\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "AndyMark", "partNumber" : "am-4209" },
                    ScrewSpacerLength.IN_1 : { "length" : 1 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://andymark.com/products/0-192-in-id-0-375-in-od-1-000-in-long-aluminum-spacer", "name" : "1\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "AndyMark", "partNumber" : "am-3876" },
                    ScrewSpacerLength.IN_1_3125 : { "length" : 1.3125 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://andymark.com/products/0-192-in-id-0-375-in-od-1-313-in-long-aluminum-spacer", "name" : "1-5/16\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "AndyMark", "partNumber" : "am-1601" },
                    ScrewSpacerLength.IN_1_5 : { "length" : 1.5 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://andymark.com/products/0-192-in-id-0-375-in-od-1-500-in-long-aluminum-spacer", "name" : "1-1/2\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "AndyMark", "partNumber" : "am-1599" },
                    ScrewSpacerLength.IN_2 : { "length" : 2 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://andymark.com/products/0-192-in-id-0-375-in-od-2-000-in-long-aluminum-spacer", "name" : "2\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "AndyMark", "partNumber" : "am-1600" }
                }
            },
            SpacerMaterial.NYLON : {
                ScrewSpacerOutside.IN_0_375 : {
                    ScrewSpacerLength.IN_0_06 : { "length" : 0.06 * inch, "outside" : 0.375 * inch, "bore" : 0.194 * inch, "material" : "NYLON", "url" : "https://andymark.com/products/0-375-od-x-0-194-id-x-0-060-long-nylon-spacer", "name" : "0.06\" L x #10 ID x 3/8\" OD Nylon Spacer", "vendor" : "AndyMark", "partNumber" : "am-1759" },
                    ScrewSpacerLength.IN_0_125 : { "length" : 0.125 * inch, "outside" : 0.375 * inch, "bore" : 0.194 * inch, "material" : "NYLON", "url" : "https://andymark.com/products/0-375-od-x-0-194-id-x-0-125-long-nylon-spacer", "name" : "1/8\" L x #10 ID x 3/8\" OD Nylon Spacer", "vendor" : "AndyMark", "partNumber" : "am-1732" },
                    ScrewSpacerLength.IN_0_25 : { "length" : 0.25 * inch, "outside" : 0.375 * inch, "bore" : 0.194 * inch, "material" : "NYLON", "url" : "https://andymark.com/products/0-194-in-id-0-375-in-od-0-250-in-long-nylon-spacer", "name" : "1/4\" L x #10 ID x 3/8\" OD Nylon Spacer", "vendor" : "AndyMark", "partNumber" : "am-1700" },
                    ScrewSpacerLength.IN_0_5 : { "length" : 0.5 * inch, "outside" : 0.375 * inch, "bore" : 0.194 * inch, "material" : "NYLON", "url" : "https://andymark.com/products/0-194-in-id-0-375-in-od-0-500-in-long-nylon-spacer", "name" : "1/2\" L x #10 ID x 3/8\" OD Nylon Spacer", "vendor" : "AndyMark", "partNumber" : "am-1697" },
                    ScrewSpacerLength.IN_0_75 : { "length" : 0.75 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "NYLON", "url" : "https://andymark.com/products/0-192-in-id-0-375-in-od-0-750-in-long-nylon-spacer", "name" : "3/4\" L x #10 ID x 3/8\" OD Nylon Spacer", "vendor" : "AndyMark", "partNumber" : "am-4107" },
                    ScrewSpacerLength.IN_1 : { "length" : 1 * inch, "outside" : 0.375 * inch, "bore" : 0.194 * inch, "material" : "NYLON", "url" : "https://andymark.com/products/0-194-in-id-0-375-in-od-1-000-in-long-nylon-spacer", "name" : "1\" L x #10 ID x 3/8\" OD Nylon Spacer", "vendor" : "AndyMark", "partNumber" : "am-1696" },
                    ScrewSpacerLength.IN_1_875 : { "length" : 1.875 * inch, "outside" : 0.375 * inch, "bore" : 0.194 * inch, "material" : "NYLON", "url" : "https://andymark.com/products/0194-in-id-0375-in-od-1875-in-long-nylon-spacer", "name" : "1-7/8\" L x #10 ID x 3/8\" OD Nylon Spacer", "vendor" : "AndyMark", "partNumber" : "am-1769" }
                },
                ScrewSpacerOutside.IN_0_5 : {
                    ScrewSpacerLength.IN_0_6875 : { "length" : 0.6875 * inch, "outside" : 0.5 * inch, "bore" : 0.192 * inch, "material" : "NYLON", "url" : "https://andymark.com/products/0-192-in-id-0-500-in-od-0-688-in-long-nylon-spacer", "name" : "11/16\" L x #10 ID x 1/2\" OD Nylon Spacer", "vendor" : "AndyMark", "partNumber" : "am-1240" }
                },
                ScrewSpacerOutside.IN_0_625 : {
                    ScrewSpacerLength.IN_0_5 : { "length" : 0.5 * inch, "outside" : 0.625 * inch, "bore" : 0.192 * inch, "material" : "NYLON", "url" : "https://andymark.com/products/0-192-in-id-0-625-in-od-0-500-in-long-nylon-spacer", "name" : "1/2\" L x #10 ID x 5/8\" OD Nylon Spacer", "vendor" : "AndyMark", "partNumber" : "am-1752" }
                }
            },
            SpacerMaterial.STEEL : {
                ScrewSpacerOutside.IN_0_375 : {
                    ScrewSpacerLength.IN_0_125 : { "length" : 0.125 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "STEEL", "url" : "https://andymark.com/products/0-192-id-0-375-od-0-125-long-steel-spacer", "name" : "1/8\" L x #10 ID x 3/8\" OD Steel Spacer", "vendor" : "AndyMark", "partNumber" : "am-1726" }
                },
                ScrewSpacerOutside.IN_0_3125 : {
                    ScrewSpacerLength.IN_0_5 : { "length" : 0.5 * inch, "outside" : 0.3125 * inch, "bore" : 0.192 * inch, "material" : "STEEL", "url" : "https://andymark.com/products/0-192-in-id-0-313-in-od-0-5-in-long-aluminum-spacer", "name" : "1/2\" L x #10 ID x 5/16\" OD Steel Spacer", "vendor" : "AndyMark", "partNumber" : "am-1758" }
                }
            },
            SpacerMaterial.BRASS : {
                ScrewSpacerOutside.IN_0_25 : {
                    ScrewSpacerLength.IN_1_746 : { "length" : 1.746 * inch, "outside" : 0.25 * inch, "bore" : 0.192 * inch, "material" : "BRASS", "url" : "https://andymark.com/products/0-192-in-id-0-250-in-od-1-746-in-long-brass-spacer", "name" : "1.746\" L x #10 ID x 1/4\" OD Brass Spacer", "vendor" : "AndyMark", "partNumber" : "am-0701a" }
                }
            }
        },
        SpacerScrew.THREE_EIGHTHS : {
            SpacerMaterial.NYLON : {
                ScrewSpacerOutside.IN_0_5 : {
                    ScrewSpacerLength.IN_0_32 : { "length" : 0.32 * inch, "outside" : 0.5 * inch, "bore" : 0.375 * inch, "flange" : { "diameter" : 0.75 * inch, "thickness" : 0.125 * inch }, "material" : "NYLON", "url" : "https://andymark.com/products/0-375-in-id-0-500-in-od-0-320-in-long-nylon-shoulder-spacer", "name" : "0.32\" L x 3/8\" ID x 1/2\" OD Nylon Spacer", "vendor" : "AndyMark", "partNumber" : "am-1519" },
                    ScrewSpacerLength.IN_0_6875 : { "length" : 0.6875 * inch, "outside" : 0.5 * inch, "bore" : 0.375 * inch, "material" : "NYLON", "url" : "https://andymark.com/products/0-375-in-id-0-500-in-od-0-688-in-long-nylon-spacer", "name" : "11/16\" L x 3/8\" ID x 1/2\" OD Nylon Spacer", "vendor" : "AndyMark", "partNumber" : "am-1611" }
                }
            },
            SpacerMaterial.BRASS : {
                ScrewSpacerOutside.IN_0_4375 : {
                    ScrewSpacerLength.IN_0_875 : { "length" : 0.875 * inch, "outside" : 0.4375 * inch, "bore" : 0.375 * inch, "material" : "BRASS", "url" : "https://andymark.com/products/0-375-in-id-0-438-in-od-0-875-in-long-brass-spacer", "name" : "7/8\" L x 3/8\" ID x 7/16\" OD Brass Spacer", "vendor" : "AndyMark", "partNumber" : "am-3713" }
                }
            }
        },
        SpacerScrew.HALF : {
            SpacerMaterial.NYLON : {
                ScrewSpacerOutside.IN_0_625 : {
                    ScrewSpacerLength.IN_0_625 : { "length" : 0.625 * inch, "outside" : 0.625 * inch, "bore" : 0.5 * inch, "material" : "NYLON", "url" : "https://andymark.com/products/0-500-in-id-0-625-in-od-0-625-in-long-nylon-spacer", "name" : "5/8\" L x 1/2\" ID x 5/8\" OD Nylon Spacer", "vendor" : "AndyMark", "partNumber" : "am-3551" }
                }
            }
        },
        SpacerScrew.QUARTER : {
            SpacerMaterial.ALUMINUM : {
                ScrewSpacerOutside.IN_0_3125 : {
                    ScrewSpacerLength.IN_0_25 : { "length" : 0.25 * inch, "outside" : 0.3125 * inch, "bore" : 0.257 * inch, "material" : "ALUMINUM", "url" : "https://andymark.com/products/0-257-in-id-0-313-in-od-0-250-in-long-aluminum-spacer", "name" : "1/4\" L x 1/4\" ID x 5/16\" OD Aluminum Spacer", "vendor" : "AndyMark", "partNumber" : "am-3424" }
                },
                ScrewSpacerOutside.IN_0_375 : {
                    ScrewSpacerLength.IN_0_5 : { "length" : 0.5 * inch, "outside" : 0.375 * inch, "bore" : 0.252 * inch, "material" : "ALUMINUM", "url" : "https://andymark.com/products/0-252-in-id-0-375-in-od-0-5-in-long-aluminum-spacer", "name" : "1/2\" L x 1/4\" ID x 3/8\" OD Aluminum Spacer", "vendor" : "AndyMark", "partNumber" : "am-1747" },
                    ScrewSpacerLength.IN_1_875 : { "length" : 1.875 * inch, "outside" : 0.375 * inch, "bore" : 0.257 * inch, "material" : "ALUMINUM", "url" : "https://andymark.com/products/0-257-in-id-0-375-in-od-1-875-in-long-aluminum-spacer-for-thin-box-tube", "name" : "1-7/8\" L x 1/4\" ID x 3/8\" OD Aluminum Spacer", "vendor" : "AndyMark", "partNumber" : "am-1571" }
                },
                ScrewSpacerOutside.IN_0_5 : {
                    ScrewSpacerLength.IN_1_125 : { "length" : 1.125 * inch, "outside" : 0.5 * inch, "bore" : 0.257 * inch, "material" : "ALUMINUM", "url" : "https://andymark.com/products/0-257-in-id-0-500-in-od-1-125-in-long-aluminum-spacer", "name" : "1-1/8\" L x 1/4\" ID x 1/2\" OD Aluminum Spacer", "vendor" : "AndyMark", "partNumber" : "am-3944" }
                },
                ScrewSpacerOutside.IN_0_625 : {
                    ScrewSpacerLength.IN_0_5 : { "length" : 0.5 * inch, "outside" : 0.625 * inch, "bore" : 0.257 * inch, "material" : "ALUMINUM", "url" : "https://andymark.com/products/0-257-in-id-0-625-in-od-0-500-in-long-aluminum-spacer", "name" : "1/2\" L x 1/4\" ID x 5/8\" OD Aluminum Spacer", "vendor" : "AndyMark", "partNumber" : "am-3720" }
                }
            }
        }
    },
    SpacerVendor.REV : {
        SpacerScrew.NO_10 : {
            SpacerMaterial.NYLON : {
                ScrewSpacerOutside.IN_0_375 : {
                    ScrewSpacerLength.IN_0_125 : { "length" : 0.125 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "NYLON", "url" : "https://www.revrobotics.com/10-spacers/", "name" : "1/8\" L x #10 ID x 3/8\" OD Nylon Spacer", "vendor" : "REV Robotics", "partNumber" : "REV-21-2085" },
                    ScrewSpacerLength.IN_0_25 : { "length" : 0.25 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "NYLON", "url" : "https://www.revrobotics.com/10-spacers/", "name" : "1/4\" L x #10 ID x 3/8\" OD Nylon Spacer", "vendor" : "REV Robotics", "partNumber" : "REV-21-2086" },
                    ScrewSpacerLength.IN_0_375 : { "length" : 0.375 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "NYLON", "url" : "https://www.revrobotics.com/10-spacers/", "name" : "3/8\" L x #10 ID x 3/8\" OD Nylon Spacer", "vendor" : "REV Robotics", "partNumber" : "REV-21-2087" },
                    ScrewSpacerLength.IN_0_5 : { "length" : 0.5 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "NYLON", "url" : "https://www.revrobotics.com/10-spacers/", "name" : "1/2\" L x #10 ID x 3/8\" OD Nylon Spacer", "vendor" : "REV Robotics", "partNumber" : "REV-21-2088" },
                    ScrewSpacerLength.IN_0_75 : { "length" : 0.75 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "NYLON", "url" : "https://www.revrobotics.com/10-spacers/", "name" : "3/4\" L x #10 ID x 3/8\" OD Nylon Spacer", "vendor" : "REV Robotics", "partNumber" : "REV-21-2089" },
                    ScrewSpacerLength.IN_1 : { "length" : 1 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "NYLON", "url" : "https://www.revrobotics.com/10-spacers/", "name" : "1\" L x #10 ID x 3/8\" OD Nylon Spacer", "vendor" : "REV Robotics", "partNumber" : "REV-21-2090" },
                    ScrewSpacerLength.IN_1_125 : { "length" : 1.125 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "NYLON", "url" : "https://www.revrobotics.com/10-spacers/", "name" : "1-1/8\" L x #10 ID x 3/8\" OD Nylon Spacer", "vendor" : "REV Robotics", "partNumber" : "REV-21-2095" },
                    ScrewSpacerLength.IN_2 : { "length" : 2 * inch, "outside" : 0.375 * inch, "bore" : 0.196 * inch, "material" : "NYLON", "url" : "https://www.revrobotics.com/10-spacers/", "name" : "2\" L x #10 ID x 3/8\" OD Nylon Spacer", "vendor" : "REV Robotics", "partNumber" : "REV-21-2092" }
                }
            }
        }
    },
    SpacerVendor.MCMASTER : {
        SpacerScrew.NO_10 : {
            SpacerMaterial.ALUMINUM : {
                ScrewSpacerOutside.IN_0_375 : {
                    ScrewSpacerLength.IN_0_0625 : { "length" : 0.0625 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A392/", "name" : "1/16\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A392" },
                    ScrewSpacerLength.IN_0_09375 : { "length" : 0.09375 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A559/", "name" : "3/32\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A559" },
                    ScrewSpacerLength.IN_0_125 : { "length" : 0.125 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A640/", "name" : "1/8\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A640" },
                    ScrewSpacerLength.IN_0_15625 : { "length" : 0.15625 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A257/", "name" : "5/32\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A257" },
                    ScrewSpacerLength.IN_0_1875 : { "length" : 0.1875 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A641/", "name" : "3/16\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A641" },
                    ScrewSpacerLength.IN_0_21875 : { "length" : 0.21875 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A261/", "name" : "7/32\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A261" },
                    ScrewSpacerLength.IN_0_25 : { "length" : 0.25 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A642/", "name" : "1/4\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A642" },
                    ScrewSpacerLength.IN_0_28125 : { "length" : 0.28125 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A265/", "name" : "9/32\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A265" },
                    ScrewSpacerLength.IN_0_3125 : { "length" : 0.3125 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A643/", "name" : "5/16\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A643" },
                    ScrewSpacerLength.IN_0_34375 : { "length" : 0.34375 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A269/", "name" : "11/32\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A269" },
                    ScrewSpacerLength.IN_0_375 : { "length" : 0.375 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A644/", "name" : "3/8\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A644" },
                    ScrewSpacerLength.IN_0_40625 : { "length" : 0.40625 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A273/", "name" : "13/32\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A273" },
                    ScrewSpacerLength.IN_0_4375 : { "length" : 0.4375 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A277/", "name" : "7/16\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A277" },
                    ScrewSpacerLength.IN_0_46875 : { "length" : 0.46875 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A281/", "name" : "15/32\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A281" },
                    ScrewSpacerLength.IN_0_5 : { "length" : 0.5 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A645/", "name" : "1/2\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A645" },
                    ScrewSpacerLength.IN_0_5625 : { "length" : 0.5625 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A285/", "name" : "9/16\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A285" },
                    ScrewSpacerLength.IN_0_625 : { "length" : 0.625 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A646/", "name" : "5/8\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A646" },
                    ScrewSpacerLength.IN_0_6875 : { "length" : 0.6875 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A289/", "name" : "11/16\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A289" },
                    ScrewSpacerLength.IN_0_75 : { "length" : 0.75 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A647/", "name" : "3/4\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A647" },
                    ScrewSpacerLength.IN_0_8125 : { "length" : 0.8125 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A293/", "name" : "13/16\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A293" },
                    ScrewSpacerLength.IN_0_875 : { "length" : 0.875 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A648/", "name" : "7/8\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A648" },
                    ScrewSpacerLength.IN_0_9375 : { "length" : 0.9375 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92511A004/", "name" : "15/16\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92511A004" },
                    ScrewSpacerLength.IN_1 : { "length" : 1 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A649/", "name" : "1\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A649" },
                    ScrewSpacerLength.IN_1_125 : { "length" : 1.125 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92511A008/", "name" : "1-1/8\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92511A008" },
                    ScrewSpacerLength.IN_1_1875 : { "length" : 1.1875 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92511A012/", "name" : "1-3/16\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92511A012" },
                    ScrewSpacerLength.IN_1_25 : { "length" : 1.25 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A650/", "name" : "1-1/4\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A650" },
                    ScrewSpacerLength.IN_1_3125 : { "length" : 1.3125 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92511A016/", "name" : "1-5/16\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92511A016" },
                    ScrewSpacerLength.IN_1_375 : { "length" : 1.375 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92511A020/", "name" : "1-3/8\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92511A020" },
                    ScrewSpacerLength.IN_1_4375 : { "length" : 1.4375 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92511A024/", "name" : "1-7/16\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92511A024" },
                    ScrewSpacerLength.IN_1_5 : { "length" : 1.5 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A651/", "name" : "1-1/2\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A651" },
                    ScrewSpacerLength.IN_1_625 : { "length" : 1.625 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A672/", "name" : "1-5/8\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A672" },
                    ScrewSpacerLength.IN_1_75 : { "length" : 1.75 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92511A028/", "name" : "1-3/4\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92511A028" },
                    ScrewSpacerLength.IN_1_875 : { "length" : 1.875 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A673/", "name" : "1-7/8\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A673" },
                    ScrewSpacerLength.IN_2 : { "length" : 2 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92511A032/", "name" : "2\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92511A032" },
                    ScrewSpacerLength.IN_2_25 : { "length" : 2.25 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A434/", "name" : "2-1/4\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A434" },
                    ScrewSpacerLength.IN_2_5 : { "length" : 2.5 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A438/", "name" : "2-1/2\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A438" },
                    ScrewSpacerLength.IN_2_75 : { "length" : 2.75 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A572/", "name" : "2-3/4\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A572" },
                    ScrewSpacerLength.IN_3 : { "length" : 3 * inch, "outside" : 0.375 * inch, "bore" : 0.192 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/92510A573/", "name" : "3\" L x #10 ID x 3/8\" OD Aluminum Spacer", "vendor" : "McMaster-Carr", "partNumber" : "92510A573" }
                }
            }
        }
    }
};

/** The standoffs each vendor sells, by the standoff feature's parameters in order. */
export const STANDOFFS = {
    SpacerVendor.WCP : {
        StandoffShape.HEX : {
            StandoffOutside.IN_0_375 : {
                StandoffLength.IN_2 : { "length" : 2 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.75 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0230", "name" : "2\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "West Coast Products", "partNumber" : "WCP-0230" },
                StandoffLength.IN_3 : { "length" : 3 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.75 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0312", "name" : "3\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "West Coast Products", "partNumber" : "WCP-0312" },
                StandoffLength.IN_4 : { "length" : 4 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.75 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0313", "name" : "4\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "West Coast Products", "partNumber" : "WCP-0313" },
                StandoffLength.IN_5 : { "length" : 5 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.75 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0314", "name" : "5\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "West Coast Products", "partNumber" : "WCP-0314" },
                StandoffLength.IN_6 : { "length" : 6 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.75 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0315", "name" : "6\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "West Coast Products", "partNumber" : "WCP-0315" },
                StandoffLength.IN_7 : { "length" : 7 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.75 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0316", "name" : "7\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "West Coast Products", "partNumber" : "WCP-0316" },
                StandoffLength.IN_8 : { "length" : 8 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.75 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0317", "name" : "8\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "West Coast Products", "partNumber" : "WCP-0317" }
            },
            StandoffOutside.IN_0_5 : {
                StandoffLength.IN_2_5 : { "length" : 2.5 * inch, "outside" : 0.5 * inch, "threadDepth" : 0.75 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0599", "name" : "2-1/2\" L x #10-32 x 1/2\" Hex Aluminum Standoff", "vendor" : "West Coast Products", "partNumber" : "WCP-0599" },
                StandoffLength.IN_3_5 : { "length" : 3.5 * inch, "outside" : 0.5 * inch, "threadDepth" : 0.75 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0575", "name" : "3-1/2\" L x #10-32 x 1/2\" Hex Aluminum Standoff", "vendor" : "West Coast Products", "partNumber" : "WCP-0575" },
                StandoffLength.IN_4 : { "length" : 4 * inch, "outside" : 0.5 * inch, "threadDepth" : 0.75 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0506", "name" : "4\" L x #10-32 x 1/2\" Hex Aluminum Standoff", "vendor" : "West Coast Products", "partNumber" : "WCP-0506" },
                StandoffLength.IN_4_5 : { "length" : 4.5 * inch, "outside" : 0.5 * inch, "threadDepth" : 0.75 * inch, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-0573", "name" : "4-1/2\" L x #10-32 x 1/2\" Hex Aluminum Standoff", "vendor" : "West Coast Products", "partNumber" : "WCP-0573" }
            }
        }
    },
    SpacerVendor.ANDYMARK : {
        StandoffShape.HEX : {
            StandoffOutside.IN_0_25 : {
                StandoffLength.IN_1_5 : { "length" : 1.5 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://andymark.com/products/10-32-female-threaded-1-1-2-in-long-hex-standoff", "name" : "1-1/2\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "AndyMark", "partNumber" : "am-1547" }
            },
            StandoffOutside.IN_0_3125 : {
                StandoffLength.IN_2 : { "length" : 2 * inch, "outside" : 0.3125 * inch, "material" : "ALUMINUM", "url" : "https://andymark.com/products/10-32-female-threaded-2-in-hex-standoff", "name" : "2\" L x #10-32 x 5/16\" Hex Aluminum Standoff", "vendor" : "AndyMark", "partNumber" : "am-1428" }
            }
        },
        StandoffShape.ROUND : {
            StandoffOutside.IN_0_3125 : {
                StandoffLength.IN_0_875 : { "length" : 0.875 * inch, "outside" : 0.3125 * inch, "material" : "ALUMINUM", "url" : "https://andymark.com/products/10-32-threaded-0-875-in-long-0-3125-in-dia-standoff", "name" : "7/8\" L x #10-32 x 5/16\" OD Aluminum Standoff", "vendor" : "AndyMark", "partNumber" : "am-1613" }
            },
            StandoffOutside.IN_0_375 : {
                StandoffLength.IN_1 : { "length" : 1 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://andymark.com/products/10-32-threaded-1-in-long-0-375-in-dia-standoff", "name" : "1\" L x #10-32 x 3/8\" OD Aluminum Standoff", "vendor" : "AndyMark", "partNumber" : "am-1701" },
                StandoffLength.IN_2 : { "length" : 2 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://andymark.com/products/10-32-threaded-2-in-long-0-375-in-dia-standoff", "name" : "2\" L x #10-32 x 3/8\" OD Aluminum Standoff", "vendor" : "AndyMark", "partNumber" : "am-1702" },
                StandoffLength.IN_4 : { "length" : 4 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://andymark.com/products/10-32-threaded-4-in-long-0-375-in-dia-standoff", "name" : "4\" L x #10-32 x 3/8\" OD Aluminum Standoff", "vendor" : "AndyMark", "partNumber" : "am-1704" }
            }
        }
    },
    SpacerVendor.REV : {
        StandoffShape.HEX : {
            StandoffOutside.IN_0_375 : {
                StandoffLength.IN_0_75 : { "length" : 0.75 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.revrobotics.com/10-32-Standoffs/", "name" : "3/4\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2062" },
                StandoffLength.IN_1 : { "length" : 1 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.revrobotics.com/10-32-Standoffs/", "name" : "1\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2063" },
                StandoffLength.IN_1_25 : { "length" : 1.25 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.revrobotics.com/10-32-Standoffs/", "name" : "1-1/4\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2065" },
                StandoffLength.IN_1_5 : { "length" : 1.5 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.revrobotics.com/10-32-Standoffs/", "name" : "1-1/2\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2066" },
                StandoffLength.IN_1_75 : { "length" : 1.75 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.revrobotics.com/10-32-Standoffs/", "name" : "1-3/4\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2067" },
                StandoffLength.IN_2 : { "length" : 2 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.revrobotics.com/10-32-Standoffs/", "name" : "2\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2068" },
                StandoffLength.IN_2_25 : { "length" : 2.25 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.revrobotics.com/10-32-Standoffs/", "name" : "2-1/4\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2069" },
                StandoffLength.IN_2_5 : { "length" : 2.5 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.revrobotics.com/10-32-Standoffs/", "name" : "2-1/2\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2070" },
                StandoffLength.IN_2_75 : { "length" : 2.75 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.revrobotics.com/10-32-Standoffs/", "name" : "2-3/4\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2071" },
                StandoffLength.IN_3 : { "length" : 3 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.revrobotics.com/10-32-Standoffs/", "name" : "3\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2072" },
                StandoffLength.IN_4 : { "length" : 4 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.revrobotics.com/10-32-Standoffs/", "name" : "4\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2073" },
                StandoffLength.IN_5 : { "length" : 5 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.revrobotics.com/10-32-Standoffs/", "name" : "5\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2074" },
                StandoffLength.IN_6 : { "length" : 6 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.revrobotics.com/10-32-Standoffs/", "name" : "6\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2075" },
                StandoffLength.IN_8 : { "length" : 8 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.revrobotics.com/10-32-Standoffs/", "name" : "8\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2553" }
            },
            StandoffOutside.IN_0_5 : {
                StandoffLength.IN_1 : { "length" : 1 * inch, "outside" : 0.5 * inch, "roundedDiameter" : 13.75 * millimeter, "material" : "ALUMINUM_7075", "url" : "https://www.revrobotics.com/.5in-Rounded-Hex-Shafts/", "name" : "1\" L x #10-32 x 1/2\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2809" },
                StandoffLength.IN_1_5 : { "length" : 1.5 * inch, "outside" : 0.5 * inch, "roundedDiameter" : 13.75 * millimeter, "material" : "ALUMINUM_7075", "url" : "https://www.revrobotics.com/.5in-Rounded-Hex-Shafts/", "name" : "1-1/2\" L x #10-32 x 1/2\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2810" },
                StandoffLength.IN_2 : { "length" : 2 * inch, "outside" : 0.5 * inch, "roundedDiameter" : 13.75 * millimeter, "material" : "ALUMINUM_7075", "url" : "https://www.revrobotics.com/.5in-Rounded-Hex-Shafts/", "name" : "2\" L x #10-32 x 1/2\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2811" },
                StandoffLength.IN_2_5 : { "length" : 2.5 * inch, "outside" : 0.5 * inch, "roundedDiameter" : 13.75 * millimeter, "material" : "ALUMINUM_7075", "url" : "https://www.revrobotics.com/.5in-Rounded-Hex-Shafts/", "name" : "2-1/2\" L x #10-32 x 1/2\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2812" },
                StandoffLength.IN_3 : { "length" : 3 * inch, "outside" : 0.5 * inch, "roundedDiameter" : 13.75 * millimeter, "material" : "ALUMINUM_7075", "url" : "https://www.revrobotics.com/.5in-Rounded-Hex-Shafts/", "name" : "3\" L x #10-32 x 1/2\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2813" },
                StandoffLength.IN_4 : { "length" : 4 * inch, "outside" : 0.5 * inch, "roundedDiameter" : 13.75 * millimeter, "material" : "ALUMINUM_7075", "url" : "https://www.revrobotics.com/.5in-Rounded-Hex-Shafts/", "name" : "4\" L x #10-32 x 1/2\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2815" },
                StandoffLength.IN_5 : { "length" : 5 * inch, "outside" : 0.5 * inch, "roundedDiameter" : 13.75 * millimeter, "material" : "ALUMINUM_7075", "url" : "https://www.revrobotics.com/.5in-Rounded-Hex-Shafts/", "name" : "5\" L x #10-32 x 1/2\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2817" },
                StandoffLength.IN_6 : { "length" : 6 * inch, "outside" : 0.5 * inch, "roundedDiameter" : 13.75 * millimeter, "material" : "ALUMINUM_7075", "url" : "https://www.revrobotics.com/.5in-Rounded-Hex-Shafts/", "name" : "6\" L x #10-32 x 1/2\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2819" },
                StandoffLength.IN_7 : { "length" : 7 * inch, "outside" : 0.5 * inch, "roundedDiameter" : 13.75 * millimeter, "material" : "ALUMINUM_7075", "url" : "https://www.revrobotics.com/.5in-Rounded-Hex-Shafts/", "name" : "7\" L x #10-32 x 1/2\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2821" },
                StandoffLength.IN_8 : { "length" : 8 * inch, "outside" : 0.5 * inch, "roundedDiameter" : 13.75 * millimeter, "material" : "ALUMINUM_7075", "url" : "https://www.revrobotics.com/.5in-Rounded-Hex-Shafts/", "name" : "8\" L x #10-32 x 1/2\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2823" },
                StandoffLength.IN_10 : { "length" : 10 * inch, "outside" : 0.5 * inch, "roundedDiameter" : 13.75 * millimeter, "material" : "ALUMINUM_7075", "url" : "https://www.revrobotics.com/.5in-Rounded-Hex-Shafts/", "name" : "10\" L x #10-32 x 1/2\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2824" },
                StandoffLength.IN_12 : { "length" : 12 * inch, "outside" : 0.5 * inch, "roundedDiameter" : 13.75 * millimeter, "material" : "ALUMINUM_7075", "url" : "https://www.revrobotics.com/.5in-Rounded-Hex-Shafts/", "name" : "12\" L x #10-32 x 1/2\" Hex Aluminum Standoff", "vendor" : "REV Robotics", "partNumber" : "REV-21-2825" }
            }
        }
    },
    SpacerVendor.SWYFT : {
        StandoffShape.ROUND : {
            StandoffOutside.MM_7 : {
                StandoffLength.IN_0_75 : { "length" : 0.75 * inch, "outside" : 7 * millimeter, "isBlack" : true, "material" : "ALUMINUM", "url" : "https://swyftrobotics.com/structure/10-32-threaded-standoffs", "name" : "3/4\" L x #10-32 x 7mm OD Aluminum Standoff", "vendor" : "SWYFT Robotics", "partNumber" : "SR-STANDOFF-1032-07" },
                StandoffLength.IN_1 : { "length" : 1 * inch, "outside" : 7 * millimeter, "threadDepth" : 0.375 * inch, "isBlack" : true, "material" : "ALUMINUM", "url" : "https://swyftrobotics.com/structure/10-32-threaded-standoffs", "name" : "1\" L x #10-32 x 7mm OD Aluminum Standoff", "vendor" : "SWYFT Robotics", "partNumber" : "SR-STANDOFF-1032-10" },
                StandoffLength.IN_1_25 : { "length" : 1.25 * inch, "outside" : 7 * millimeter, "threadDepth" : 0.375 * inch, "isBlack" : true, "material" : "ALUMINUM", "url" : "https://swyftrobotics.com/structure/10-32-threaded-standoffs", "name" : "1-1/4\" L x #10-32 x 7mm OD Aluminum Standoff", "vendor" : "SWYFT Robotics", "partNumber" : "SR-STANDOFF-1032-12" },
                StandoffLength.IN_1_5 : { "length" : 1.5 * inch, "outside" : 7 * millimeter, "threadDepth" : 0.375 * inch, "isBlack" : true, "material" : "ALUMINUM", "url" : "https://swyftrobotics.com/structure/10-32-threaded-standoffs", "name" : "1-1/2\" L x #10-32 x 7mm OD Aluminum Standoff", "vendor" : "SWYFT Robotics", "partNumber" : "SR-STANDOFF-1032-15" },
                StandoffLength.IN_2 : { "length" : 2 * inch, "outside" : 7 * millimeter, "threadDepth" : 0.375 * inch, "isBlack" : true, "material" : "ALUMINUM", "url" : "https://swyftrobotics.com/structure/10-32-threaded-standoffs", "name" : "2\" L x #10-32 x 7mm OD Aluminum Standoff", "vendor" : "SWYFT Robotics", "partNumber" : "SR-STANDOFF-1032-20" },
                StandoffLength.IN_2_5 : { "length" : 2.5 * inch, "outside" : 7 * millimeter, "threadDepth" : 0.375 * inch, "isBlack" : true, "material" : "ALUMINUM", "url" : "https://swyftrobotics.com/structure/10-32-threaded-standoffs", "name" : "2-1/2\" L x #10-32 x 7mm OD Aluminum Standoff", "vendor" : "SWYFT Robotics", "partNumber" : "SR-STANDOFF-1032-25" },
                StandoffLength.IN_3 : { "length" : 3 * inch, "outside" : 7 * millimeter, "threadDepth" : 0.375 * inch, "isBlack" : true, "material" : "ALUMINUM", "url" : "https://swyftrobotics.com/structure/10-32-threaded-standoffs", "name" : "3\" L x #10-32 x 7mm OD Aluminum Standoff", "vendor" : "SWYFT Robotics", "partNumber" : "SR-STANDOFF-1032-30" },
                StandoffLength.IN_3_5 : { "length" : 3.5 * inch, "outside" : 7 * millimeter, "threadDepth" : 0.375 * inch, "isBlack" : true, "material" : "ALUMINUM", "url" : "https://swyftrobotics.com/structure/10-32-threaded-standoffs", "name" : "3-1/2\" L x #10-32 x 7mm OD Aluminum Standoff", "vendor" : "SWYFT Robotics", "partNumber" : "SR-STANDOFF-1032-35" },
                StandoffLength.IN_4 : { "length" : 4 * inch, "outside" : 7 * millimeter, "threadDepth" : 0.375 * inch, "isBlack" : true, "material" : "ALUMINUM", "url" : "https://swyftrobotics.com/structure/10-32-threaded-standoffs", "name" : "4\" L x #10-32 x 7mm OD Aluminum Standoff", "vendor" : "SWYFT Robotics", "partNumber" : "SR-STANDOFF-1032-40" }
            }
        }
    },
    SpacerVendor.MCMASTER : {
        StandoffShape.HEX : {
            StandoffOutside.IN_0_375 : {
                StandoffLength.IN_0_125 : { "length" : 0.125 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A652/", "name" : "1/8\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A652" },
                StandoffLength.IN_0_1875 : { "length" : 0.1875 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A670/", "name" : "3/16\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A670" },
                StandoffLength.IN_0_25 : { "length" : 0.25 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A272/", "name" : "1/4\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A272" },
                StandoffLength.IN_0_3125 : { "length" : 0.3125 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A653/", "name" : "5/16\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A653" },
                StandoffLength.IN_0_375 : { "length" : 0.375 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A280/", "name" : "3/8\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A280" },
                StandoffLength.IN_0_4375 : { "length" : 0.4375 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A654/", "name" : "7/16\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A654" },
                StandoffLength.IN_0_5 : { "length" : 0.5 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A284/", "name" : "1/2\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A284" },
                StandoffLength.IN_0_5625 : { "length" : 0.5625 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A655/", "name" : "9/16\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A655" },
                StandoffLength.IN_0_625 : { "length" : 0.625 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A288/", "name" : "5/8\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A288" },
                StandoffLength.IN_0_6875 : { "length" : 0.6875 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A656/", "name" : "11/16\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A656" },
                StandoffLength.IN_0_75 : { "length" : 0.75 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A292/", "name" : "3/4\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A292" },
                StandoffLength.IN_0_8125 : { "length" : 0.8125 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A598/", "name" : "13/16\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A598" },
                StandoffLength.IN_0_875 : { "length" : 0.875 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A599/", "name" : "7/8\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A599" },
                StandoffLength.IN_0_9375 : { "length" : 0.9375 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A657/", "name" : "15/16\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A657" },
                StandoffLength.IN_1 : { "length" : 1 * inch, "outside" : 0.375 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A300/", "name" : "1\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A300" },
                StandoffLength.IN_1_125 : { "length" : 1.125 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A600/", "name" : "1-1/8\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A600" },
                StandoffLength.IN_1_25 : { "length" : 1.25 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A304/", "name" : "1-1/4\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A304" },
                StandoffLength.IN_1_375 : { "length" : 1.375 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A601/", "name" : "1-3/8\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A601" },
                StandoffLength.IN_1_5 : { "length" : 1.5 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A308/", "name" : "1-1/2\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A308" },
                StandoffLength.IN_1_625 : { "length" : 1.625 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A602/", "name" : "1-5/8\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A602" },
                StandoffLength.IN_1_75 : { "length" : 1.75 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A658/", "name" : "1-3/4\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A658" },
                StandoffLength.IN_1_875 : { "length" : 1.875 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A603/", "name" : "1-7/8\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A603" },
                StandoffLength.IN_2 : { "length" : 2 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A343/", "name" : "2\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A343" },
                StandoffLength.IN_2_25 : { "length" : 2.25 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A659/", "name" : "2-1/4\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A659" },
                StandoffLength.IN_2_5 : { "length" : 2.5 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A078/", "name" : "2-1/2\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A078" },
                StandoffLength.IN_2_75 : { "length" : 2.75 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A660/", "name" : "2-3/4\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A660" },
                StandoffLength.IN_3 : { "length" : 3 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A082/", "name" : "3\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A082" },
                StandoffLength.IN_3_5 : { "length" : 3.5 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A086/", "name" : "3-1/2\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A086" },
                StandoffLength.IN_4 : { "length" : 4 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A090/", "name" : "4\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A090" },
                StandoffLength.IN_4_5 : { "length" : 4.5 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A661/", "name" : "4-1/2\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A661" },
                StandoffLength.IN_5 : { "length" : 5 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A662/", "name" : "5\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A662" },
                StandoffLength.IN_5_5 : { "length" : 5.5 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A564/", "name" : "5-1/2\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A564" },
                StandoffLength.IN_6 : { "length" : 6 * inch, "outside" : 0.375 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A094/", "name" : "6\" L x #10-32 x 3/8\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A094" }
            },
            StandoffOutside.IN_0_25 : {
                StandoffLength.IN_0_125 : { "length" : 0.125 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A181/", "name" : "1/8\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A181" },
                StandoffLength.IN_0_15625 : { "length" : 0.15625 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A410/", "name" : "5/32\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A410" },
                StandoffLength.IN_0_1875 : { "length" : 0.1875 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A182/", "name" : "3/16\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A182" },
                StandoffLength.IN_0_21875 : { "length" : 0.21875 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A414/", "name" : "7/32\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A414" },
                StandoffLength.IN_0_25 : { "length" : 0.25 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A183/", "name" : "1/4\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A183" },
                StandoffLength.IN_0_28125 : { "length" : 0.28125 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A418/", "name" : "9/32\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A418" },
                StandoffLength.IN_0_3125 : { "length" : 0.3125 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A152/", "name" : "5/16\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A152" },
                StandoffLength.IN_0_34375 : { "length" : 0.34375 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A422/", "name" : "11/32\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A422" },
                StandoffLength.IN_0_375 : { "length" : 0.375 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A184/", "name" : "3/8\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A184" },
                StandoffLength.IN_0_40625 : { "length" : 0.40625 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A426/", "name" : "13/32\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A426" },
                StandoffLength.IN_0_4375 : { "length" : 0.4375 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A430/", "name" : "7/16\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A430" },
                StandoffLength.IN_0_46875 : { "length" : 0.46875 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A434/", "name" : "15/32\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A434" },
                StandoffLength.IN_0_5 : { "length" : 0.5 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A185/", "name" : "1/2\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A185" },
                StandoffLength.IN_0_625 : { "length" : 0.625 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A186/", "name" : "5/8\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A186" },
                StandoffLength.IN_0_75 : { "length" : 0.75 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A187/", "name" : "3/4\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A187" },
                StandoffLength.IN_0_875 : { "length" : 0.875 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A409/", "name" : "7/8\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A409" },
                StandoffLength.IN_1 : { "length" : 1 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A188/", "name" : "1\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A188" },
                StandoffLength.IN_1_25 : { "length" : 1.25 * inch, "outside" : 0.25 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A189/", "name" : "1-1/4\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A189" },
                StandoffLength.IN_1_5 : { "length" : 1.5 * inch, "outside" : 0.25 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A190/", "name" : "1-1/2\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A190" },
                StandoffLength.IN_2 : { "length" : 2 * inch, "outside" : 0.25 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A176/", "name" : "2\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A176" },
                StandoffLength.IN_2_25 : { "length" : 2.25 * inch, "outside" : 0.25 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A044/", "name" : "2-1/4\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A044" },
                StandoffLength.IN_2_5 : { "length" : 2.5 * inch, "outside" : 0.25 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A048/", "name" : "2-1/2\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A048" },
                StandoffLength.IN_3 : { "length" : 3 * inch, "outside" : 0.25 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A052/", "name" : "3\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A052" },
                StandoffLength.IN_3_5 : { "length" : 3.5 * inch, "outside" : 0.25 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A056/", "name" : "3-1/2\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A056" },
                StandoffLength.IN_4 : { "length" : 4 * inch, "outside" : 0.25 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/91780A060/", "name" : "4\" L x #10-32 x 1/4\" Hex Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "91780A060" }
            }
        },
        StandoffShape.ROUND : {
            StandoffOutside.IN_0_25 : {
                StandoffLength.IN_0_15625 : { "length" : 0.15625 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/93330A494/", "name" : "5/32\" L x #10-32 x 1/4\" OD Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "93330A494" },
                StandoffLength.IN_0_1875 : { "length" : 0.1875 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/93330A490/", "name" : "3/16\" L x #10-32 x 1/4\" OD Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "93330A490" },
                StandoffLength.IN_0_21875 : { "length" : 0.21875 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/93330A498/", "name" : "7/32\" L x #10-32 x 1/4\" OD Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "93330A498" },
                StandoffLength.IN_0_25 : { "length" : 0.25 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/93330A405/", "name" : "1/4\" L x #10-32 x 1/4\" OD Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "93330A405" },
                StandoffLength.IN_0_28125 : { "length" : 0.28125 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/93330A502/", "name" : "9/32\" L x #10-32 x 1/4\" OD Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "93330A502" },
                StandoffLength.IN_0_3125 : { "length" : 0.3125 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/93330A466/", "name" : "5/16\" L x #10-32 x 1/4\" OD Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "93330A466" },
                StandoffLength.IN_0_34375 : { "length" : 0.34375 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/93330A506/", "name" : "11/32\" L x #10-32 x 1/4\" OD Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "93330A506" },
                StandoffLength.IN_0_375 : { "length" : 0.375 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/93330A467/", "name" : "3/8\" L x #10-32 x 1/4\" OD Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "93330A467" },
                StandoffLength.IN_0_40625 : { "length" : 0.40625 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/93330A510/", "name" : "13/32\" L x #10-32 x 1/4\" OD Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "93330A510" },
                StandoffLength.IN_0_4375 : { "length" : 0.4375 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/93330A514/", "name" : "7/16\" L x #10-32 x 1/4\" OD Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "93330A514" },
                StandoffLength.IN_0_46875 : { "length" : 0.46875 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/93330A518/", "name" : "15/32\" L x #10-32 x 1/4\" OD Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "93330A518" },
                StandoffLength.IN_0_5 : { "length" : 0.5 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/93330A468/", "name" : "1/2\" L x #10-32 x 1/4\" OD Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "93330A468" },
                StandoffLength.IN_0_5625 : { "length" : 0.5625 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/93330A574/", "name" : "9/16\" L x #10-32 x 1/4\" OD Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "93330A574" },
                StandoffLength.IN_0_625 : { "length" : 0.625 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/93330A469/", "name" : "5/8\" L x #10-32 x 1/4\" OD Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "93330A469" },
                StandoffLength.IN_0_75 : { "length" : 0.75 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/93330A474/", "name" : "3/4\" L x #10-32 x 1/4\" OD Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "93330A474" },
                StandoffLength.IN_0_875 : { "length" : 0.875 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/93330A475/", "name" : "7/8\" L x #10-32 x 1/4\" OD Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "93330A475" },
                StandoffLength.IN_1 : { "length" : 1 * inch, "outside" : 0.25 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/93330A476/", "name" : "1\" L x #10-32 x 1/4\" OD Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "93330A476" },
                StandoffLength.IN_1_25 : { "length" : 1.25 * inch, "outside" : 0.25 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/93330A491/", "name" : "1-1/4\" L x #10-32 x 1/4\" OD Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "93330A491" },
                StandoffLength.IN_1_5 : { "length" : 1.5 * inch, "outside" : 0.25 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/93330A492/", "name" : "1-1/2\" L x #10-32 x 1/4\" OD Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "93330A492" },
                StandoffLength.IN_2 : { "length" : 2 * inch, "outside" : 0.25 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/93330A493/", "name" : "2\" L x #10-32 x 1/4\" OD Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "93330A493" },
                StandoffLength.IN_2_5 : { "length" : 2.5 * inch, "outside" : 0.25 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/93330A534/", "name" : "2-1/2\" L x #10-32 x 1/4\" OD Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "93330A534" },
                StandoffLength.IN_3 : { "length" : 3 * inch, "outside" : 0.25 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/93330A544/", "name" : "3\" L x #10-32 x 1/4\" OD Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "93330A544" },
                StandoffLength.IN_3_5 : { "length" : 3.5 * inch, "outside" : 0.25 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/93330A554/", "name" : "3-1/2\" L x #10-32 x 1/4\" OD Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "93330A554" },
                StandoffLength.IN_4 : { "length" : 4 * inch, "outside" : 0.25 * inch, "threadDepth" : 0.5 * inch, "material" : "ALUMINUM", "url" : "https://www.mcmaster.com/93330A564/", "name" : "4\" L x #10-32 x 1/4\" OD Aluminum Standoff", "vendor" : "McMaster-Carr", "partNumber" : "93330A564" }
            }
        }
    }
};

/** The motor spacers each vendor sells, by the motor spacer feature's parameters in order. */
export const MOTOR_SPACERS = {
    SpacerVendor.THRIFTYBOT : {
        MotorSpacerPattern.CIRCLE_2 : {
            MotorSpacerLength.IN_1_125 : { "length" : 1.125 * inch, "outside" : 2.3125 * inch, "bore" : 0.196 * inch, "boltRadius" : 1 * inch, "material" : "ALUMINUM", "url" : "https://www.thethriftybot.com/products/qty-2-billet-motor-spacers-for-sds-mk4-modules", "name" : "Billet Motor Spacer for SDS MK4 Modules", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0286" }
        },
        MotorSpacerPattern.KRAKEN_X44 : {
            MotorSpacerLength.IN_1 : { "length" : 1 * inch, "outside" : 1.6875 * inch, "bore" : 0.196 * inch, "boltRadius" : 0.6875 * inch, "material" : "ALUMINUM", "url" : "https://www.thethriftybot.com/products/billet-motor-spacer-for-kraken-x44-motor", "name" : "Billet Motor Spacer for Kraken X44 Motor", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0293" }
        }
    },
    SpacerVendor.WCP : {
        MotorSpacerPattern.CIRCLE_2 : {
            MotorSpacerLength.IN_0_25 : { "length" : 0.25 * inch, "outside" : 2.3622 * inch, "bore" : 0.196 * inch, "shape" : { "profile" : [[0.325, -0.125], [0.365, -0.125], [0.375, -0.115], [0.375, 0], [1.1711, 0], [1.1811, 0.01], [1.1811, 0.24], [1.1711, 0.25], [0.386, 0.25], [0.376, 0.24], [0.376, 0.0525], [0.325, 0.0525]], "pockets" : [{ "from" : -0.1, "to" : 0.125, "turns" : [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330], "loop" : [[-0.1764, 1.0706, -0.1818, 1.1275], [0.1764, 1.0706, 0, 0.81], [0.2312, 1.1562, 0.1818, 1.1275], [0.2312, 1.5], [-0.2312, 1.5], [-0.2312, 1.1562]] }, { "from" : 0.1875, "to" : 0.35, "turns" : [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330], "loop" : [[0.1038, 0.426, 0.0515, 0.4597], [0.1232, 0.4209, 0.1135, 0.4236], [0.2321, 0.4645, 0.1852, 0.4238], [0.3619, 0.6893], [0.3746, 0.7368, 0.3714, 0.7122], [0.3615, 0.7848, 0.3713, 0.7617], [0.3583, 0.9415, 0.3395, 0.8627], [0.3695, 0.9861, 0.3667, 0.9631], [0.3, 1.0776, 0.3501, 1.0436], [0.279, 1.0832, 0.2895, 1.0805], [0.1604, 0.9945, 0.1984, 1.0673], [0.0793, 0.8605, 0.1373, 0.9169], [0.0312, 0.7779, 0.0441, 0.8256], [0.0312, 0.5183]] }, { "from" : 0.0625, "to" : 0.35, "turns" : [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330], "loop" : [[0.3107, 0.6013], [0.3234, 0.6487, 0.3201, 0.6242], [0.3025, 0.7079, 0.318, 0.68], [0.2744, 0.7516, 0.2874, 0.729], [0.1381, 0.7881, 0.2145, 0.8002], [0.092, 0.7644, 0.1157, 0.775], [0.0316, 0.676, 0.0482, 0.7295], [0.0316, 0.5186], [0.104, 0.4266, 0.0519, 0.4602], [0.1234, 0.4215, 0.1137, 0.4242], [0.2319, 0.465, 0.1852, 0.4244]] }], "holes" : [[1, 0], [0.866, 0.5], [0.5, 0.866], [0, 1], [-0.5, 0.866], [-0.866, 0.5], [-1, 0], [-0.866, -0.5], [-0.5, -0.866], [0, -1], [0.5, -0.866], [0.866, -0.5]] }, "isBlack" : true, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-1465", "name" : "1/4\" Motor Spacer (Kraken X60)", "vendor" : "West Coast Products", "partNumber" : "WCP-1465" },
            MotorSpacerLength.IN_0_5 : { "length" : 0.5 * inch, "outside" : 2.3622 * inch, "bore" : 0.196 * inch, "shape" : { "profile" : [[0.325, -0.125], [0.365, -0.125], [0.375, -0.115], [0.375, 0], [1.1711, 0], [1.1811, 0.01], [1.1811, 0.49], [1.1711, 0.5], [0.386, 0.5], [0.376, 0.49], [0.376, 0.125], [0.325, 0.125]], "pockets" : [{ "from" : -0.1, "to" : 0.25, "turns" : [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330], "loop" : [[-0.1764, 1.0706, -0.1818, 1.1275], [0.1764, 1.0706, 0, 0.81], [0.2312, 1.1562, 0.1818, 1.1275], [0.2312, 1.5], [-0.2312, 1.5], [-0.2312, 1.1562]] }, { "from" : 0.3125, "to" : 0.6, "turns" : [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330], "loop" : [[0.1038, 0.426, 0.0515, 0.4597], [0.1232, 0.4209, 0.1135, 0.4236], [0.2321, 0.4645, 0.1852, 0.4238], [0.3619, 0.6893], [0.3746, 0.7368, 0.3714, 0.7122], [0.3615, 0.7848, 0.3713, 0.7617], [0.3583, 0.9415, 0.3395, 0.8627], [0.3695, 0.9861, 0.3667, 0.9631], [0.3, 1.0776, 0.3501, 1.0436], [0.279, 1.0832, 0.2895, 1.0805], [0.1604, 0.9945, 0.1984, 1.0673], [0.0793, 0.8605, 0.1373, 0.9169], [0.0312, 0.7779, 0.0441, 0.8256], [0.0312, 0.5183]] }, { "from" : 0.0625, "to" : 0.6, "turns" : [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330], "loop" : [[0.3107, 0.6013], [0.3234, 0.6487, 0.3201, 0.6242], [0.3025, 0.7079, 0.318, 0.68], [0.2744, 0.7516, 0.2874, 0.729], [0.1381, 0.7881, 0.2145, 0.8002], [0.092, 0.7644, 0.1157, 0.775], [0.0316, 0.676, 0.0482, 0.7295], [0.0316, 0.5186], [0.104, 0.4266, 0.0519, 0.4602], [0.1234, 0.4215, 0.1137, 0.4242], [0.2319, 0.465, 0.1852, 0.4244]] }], "holes" : [[1, 0], [0.866, 0.5], [0.5, 0.866], [0, 1], [-0.5, 0.866], [-0.866, 0.5], [-1, 0], [-0.866, -0.5], [-0.5, -0.866], [0, -1], [0.5, -0.866], [0.866, -0.5]] }, "isBlack" : true, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-1462", "name" : "1/2\" Motor Spacer (Kraken X60)", "vendor" : "West Coast Products", "partNumber" : "WCP-1462" }
        },
        MotorSpacerPattern.BOTH : {
            MotorSpacerLength.IN_0_625 : { "length" : 0.625 * inch, "outside" : 2.3622 * inch, "bore" : 0.196 * inch, "shape" : { "profile" : [[0, -0.125], [0.4365, -0.125], [0.4365, 0.05], [0, 0.05]], "outline" : { "loop" : [[0.8164, 0.8535], [-0.8164, 0.8535, 0, 1.1811], [-1.5671, 0.1355], [-1.5671, -0.1355, -1.625, 0], [-0.8164, -0.8535], [0.8164, -0.8535, 0, -1.1811], [1.5671, -0.1355], [1.5671, 0.1355, 1.625, 0]], "bore" : 0.752 }, "pockets" : [{ "from" : 0.25, "to" : 0.725, "turns" : [0, 180], "loop" : [[1.3143, 0.1414, 1.25, 0], [1.3452, 0.3404, 1.3661, 0.2353], [2, 0.4], [2, -0.4], [1.3452, -0.3404], [1.3143, -0.1414, 1.3661, -0.2353]] }, { "from" : -0.1, "to" : 0.375, "turns" : [0, 180], "loop" : [[0.4095, 1.0483, 0.2941, 0.9651], [0.4181, 1.1035, 0.4309, 1.0732], [0.6, 1.4], [1.5, 1], [1.0922, 0.5882], [1.0476, 0.551, 1.0578, 0.5852], [0.8299, 0.25, 1.0157, 0.3449], [0.4841, 0.25], [0.4077, 0.2895, 0.4411, 0.2605], [0.2895, 0.4077, 0.3536, 0.3536], [0.25, 0.4841, 0.2605, 0.4411], [0.25, 0.8299]] }, { "from" : -0.1, "to" : 0.375, "turns" : [0, 180], "loop" : [[0.4095, -1.0483, 0.2941, -0.9651], [0.4181, -1.1035, 0.4309, -1.0732], [0.6, -1.4], [1.5, -1], [1.0922, -0.5882], [1.0476, -0.551, 1.0578, -0.5852], [0.8299, -0.25, 1.0157, -0.3449], [0.4841, -0.25], [0.4077, -0.2895, 0.4411, -0.2605], [0.2895, -0.4077, 0.3536, -0.3536], [0.25, -0.4841, 0.2605, -0.4411], [0.25, -0.8299]] }, { "from" : 0.4375, "to" : 0.725, "turns" : [0, 180], "loop" : [[0.1875, 0.6887, 0.174, 0.6175], [0.3542, 0.7482, 0.2497, 0.7775], [0.5, 0.6785, 0.4192, 0.6968], [0.5701, 0.6921, 0.5357, 0.682], [0.6921, 0.5701, 0.6715, 0.6715], [0.7482, 0.3542, 0.6845, 0.4529], [0.6887, 0.1875, 0.7776, 0.25], [0.5568, 0.1345, 0.6175, 0.174], [0.4915, 0.1079, 0.5267, 0.1148], [0.4047, 0.1661, 0.4393, 0.1238], [0.1661, 0.4047, 0.3094, 0.3094], [0.1345, 0.5568, 0.1099, 0.4724]] }, { "from" : 0.4375, "to" : 0.725, "turns" : [0, 180], "loop" : [[0.1875, -0.6887, 0.174, -0.6175], [0.3542, -0.7482, 0.2497, -0.7775], [0.5, -0.6785, 0.4192, -0.6968], [0.5701, -0.6921, 0.5357, -0.682], [0.6921, -0.5701, 0.6715, -0.6715], [0.7482, -0.3542, 0.6845, -0.4529], [0.6887, -0.1875, 0.7776, -0.25], [0.5568, -0.1345, 0.6175, -0.174], [0.4915, -0.1079, 0.5267, -0.1148], [0.4047, -0.1661, 0.4393, -0.1238], [0.1661, -0.4047, 0.3094, -0.3094], [0.1345, -0.5568, 0.1099, -0.4724]] }, { "from" : 0.4375, "to" : 0.725, "turns" : [0, 180], "loop" : [[1.0278, 0.4052, 1.0072, 0.3766], [1.1735, 0.4255, 1.0957, 0.4506], [1.2765, 0.3269], [1.2733, 0.1885, 1.3054, 0.257], [1.2459, 0.1606, 1.2591, 0.1751], [1.1741, 0.1271, 1.2137, 0.1359], [1.1161, 0.1473, 1.1434, 0.1323], [1.0262, 0.1857, 1.0737, 0.1724], [0.9816, 0.3523, 0.9488, 0.2542]] }, { "from" : 0.4375, "to" : 0.725, "turns" : [0, 180], "loop" : [[1.0278, -0.4052, 1.0072, -0.3766], [1.1735, -0.4255, 1.0957, -0.4506], [1.2765, -0.3269], [1.2733, -0.1885, 1.3054, -0.257], [1.2459, -0.1606, 1.2591, -0.1751], [1.1741, -0.1271, 1.2137, -0.1359], [1.1161, -0.1473, 1.1434, -0.1323], [1.0262, -0.1857, 1.0737, -0.1724], [0.9816, -0.3523, 0.9488, -0.2542]] }, { "from" : -0.1, "to" : 0.375, "turns" : [0, 180], "loop" : [[1, 0.1875], [0.6875, 0.1875], [0.6875, -0.1875, 0.5, 0], [1, -0.1875], [1, 0.1875, 1.1875, 0]] }, { "from" : -0.1, "to" : 0.375, "turns" : [0, 180], "loop" : [[0.1875, 1.5], [-0.1875, 1.5], [-0.1875, 0.6875], [0.1875, 0.6875, 0, 0.5]] }], "holes" : [[1, 0], [0.866, 0.5], [0.5, 0.866], [0, 1], [-0.5, 0.866], [-0.866, 0.5], [-1, 0], [-0.866, -0.5], [-0.5, -0.866], [0, -1], [0.5, -0.866], [0.866, -0.5], [0.6875, 0], [0, 0.6875], [-0.6875, 0], [0, -0.6875], [1.4375, 0, 0.25], [-1.4375, 0, 0.25]] }, "isBlack" : true, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-1733", "name" : "5/8\" Motor Spacer (Kraken X60 / X44)", "vendor" : "West Coast Products", "partNumber" : "WCP-1733" }
        },
        MotorSpacerPattern.KRAKEN_X44 : {
            MotorSpacerLength.IN_0_25 : { "length" : 0.25 * inch, "outside" : 1.7323 * inch, "bore" : 0.196 * inch, "shape" : { "profile" : [[0.325, -0.125], [0.365, -0.125], [0.375, -0.115], [0.375, 0], [0.8561, 0], [0.8661, 0.01], [0.8661, 0.24], [0.8561, 0.25], [0.386, 0.25], [0.376, 0.24], [0.376, 0.0525], [0.325, 0.0525]], "pockets" : [{ "from" : -0.1, "to" : 0.125, "turns" : [0, 60, 120, 180, 240, 300], "loop" : [[-0.165, 0.7818, -0.1649, 0.8214], [0.165, 0.7818, 0, 0.4975], [0.199, 0.8416, 0.1649, 0.8214], [0.199, 1.5], [-0.199, 1.5], [-0.199, 0.8416]] }, { "from" : 0.1875, "to" : 0.35, "turns" : [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330], "loop" : [[0.1302, 0.4187, 0.1135, 0.4236], [0.2145, 0.4808, 0.1881, 0.4284], [0.2055, 0.5138, 0.2123, 0.4979], [0.1959, 0.5329, 0.2004, 0.5232], [0.0968, 0.5595, 0.1528, 0.5704], [0.0789, 0.5477, 0.0881, 0.5533], [0.0966, 0.4277, 0.0466, 0.4817]] }], "holes" : [[0.6875, 0], [0.5954, 0.3437], [0.3438, 0.5954], [0, 0.6875], [-0.3437, 0.5954], [-0.5954, 0.3437], [-0.6875, 0], [-0.5954, -0.3438], [-0.3438, -0.5954], [0, -0.6875], [0.3438, -0.5954], [0.5954, -0.3438]] }, "isBlack" : true, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-2082", "name" : "1/4\" Motor Spacer (Kraken X44)", "vendor" : "West Coast Products", "partNumber" : "WCP-2082" },
            MotorSpacerLength.IN_0_5 : { "length" : 0.5 * inch, "outside" : 1.7323 * inch, "bore" : 0.196 * inch, "shape" : { "profile" : [[0.325, -0.125], [0.365, -0.125], [0.375, -0.115], [0.375, 0], [0.8561, 0], [0.8661, 0.01], [0.8661, 0.49], [0.8561, 0.5], [0.386, 0.5], [0.376, 0.49], [0.376, 0.3025], [0.325, 0.3025]], "pockets" : [{ "from" : -0.1, "to" : 0.25, "turns" : [0, 60, 120, 180, 240, 300], "loop" : [[-0.165, 0.7818, -0.1649, 0.8214], [0.165, 0.7818, 0, 0.4975], [0.199, 0.8416, 0.1649, 0.8214], [0.199, 1.5], [-0.199, 1.5], [-0.199, 0.8416]] }, { "from" : 0.3125, "to" : 0.6, "turns" : [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330], "loop" : [[0.1302, 0.4187, 0.1135, 0.4236], [0.2145, 0.4808, 0.1881, 0.4284], [0.2055, 0.5138, 0.2123, 0.4979], [0.1959, 0.5329, 0.2004, 0.5232], [0.0968, 0.5595, 0.1528, 0.5704], [0.0789, 0.5477, 0.0881, 0.5533], [0.0966, 0.4277, 0.0466, 0.4817]] }], "holes" : [[0.6875, 0], [0.5954, 0.3437], [0.3438, 0.5954], [0, 0.6875], [-0.3437, 0.5954], [-0.5954, 0.3437], [-0.6875, 0], [-0.5954, -0.3438], [-0.3438, -0.5954], [0, -0.6875], [0.3438, -0.5954], [0.5954, -0.3438]] }, "isBlack" : true, "material" : "ALUMINUM", "url" : "https://wcproducts.com/products/wcp-2083", "name" : "1/2\" Motor Spacer (Kraken X44)", "vendor" : "West Coast Products", "partNumber" : "WCP-2083" }
        }
    }
};
