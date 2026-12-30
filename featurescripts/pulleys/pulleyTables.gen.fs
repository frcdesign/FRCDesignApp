FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from pulleyTables.ts by `fs gen` -- DO NOT EDIT */

export enum PulleyVendor
{
    annotation { "Name" : "WCP" }
    WCP,
    annotation { "Name" : "AndyMark" }
    AM,
    annotation { "Name" : "LAI" }
    LAI,
    annotation { "Name" : "REV" }
    REV,
    annotation { "Name" : "ThriftyBot" }
    TTB
}

export enum PulleyBelt
{
    annotation { "Name" : "HTD 5mm" }
    HTD_5MM,
    annotation { "Name" : "GT2 3mm" }
    GT2_3MM,
    annotation { "Name" : "RT25" }
    RT25
}

export enum PulleyBore
{
    annotation { "Name" : "SplineXS" }
    SPLINE_XS,
    annotation { "Name" : "1/2 in hex" }
    HEX_1_2,
    annotation { "Name" : "HXL" }
    HXL,
    annotation { "Name" : "3/8 in hex" }
    HEX_3_8,
    annotation { "Name" : "MAXSpline" }
    MAX_SPLINE,
    annotation { "Name" : "1.125 in bearing" }
    BEARING,
    annotation { "Name" : "Hub" }
    HUB,
    annotation { "Name" : "Falcon spline" }
    FALCON,
    annotation { "Name" : "8 mm keyed" }
    KEY_8MM,
    annotation { "Name" : "550 motor" }
    RS550,
    annotation { "Name" : "775 motor" }
    RS775
}

export enum PulleyTeeth
{
    annotation { "Name" : "11T Aluminum" }
    T11_ALUMINUM,
    annotation { "Name" : "12T Aluminum" }
    T12_ALUMINUM,
    annotation { "Name" : "12T Aluminum (Long)" }
    T12_ALUMINUM_LONG,
    annotation { "Name" : "14T Aluminum" }
    T14_ALUMINUM,
    annotation { "Name" : "14T Plastic" }
    T14_PLASTIC,
    annotation { "Name" : "15T Aluminum" }
    T15_ALUMINUM,
    annotation { "Name" : "16T Aluminum" }
    T16_ALUMINUM,
    annotation { "Name" : "18T Aluminum" }
    T18_ALUMINUM,
    annotation { "Name" : "20T Aluminum" }
    T20_ALUMINUM,
    annotation { "Name" : "24T Aluminum" }
    T24_ALUMINUM,
    annotation { "Name" : "24T Aluminum (Reinforced)" }
    T24_ALUMINUM_REINFORCED,
    annotation { "Name" : "24T Plastic" }
    T24_PLASTIC,
    annotation { "Name" : "30T Aluminum" }
    T30_ALUMINUM,
    annotation { "Name" : "30T Aluminum (Reinforced)" }
    T30_ALUMINUM_REINFORCED,
    annotation { "Name" : "30T Plastic" }
    T30_PLASTIC,
    annotation { "Name" : "32T Plastic" }
    T32_PLASTIC,
    annotation { "Name" : "36T Aluminum" }
    T36_ALUMINUM,
    annotation { "Name" : "36T Aluminum (Reinforced)" }
    T36_ALUMINUM_REINFORCED,
    annotation { "Name" : "36T Plastic" }
    T36_PLASTIC,
    annotation { "Name" : "39T Plastic" }
    T39_PLASTIC,
    annotation { "Name" : "40T Plastic" }
    T40_PLASTIC,
    annotation { "Name" : "42T Plastic" }
    T42_PLASTIC,
    annotation { "Name" : "42T Plastic (Extension)" }
    T42_PLASTIC_EXTENSION,
    annotation { "Name" : "48T Aluminum" }
    T48_ALUMINUM,
    annotation { "Name" : "48T Plastic" }
    T48_PLASTIC,
    annotation { "Name" : "56T Plastic" }
    T56_PLASTIC,
    annotation { "Name" : "60T Aluminum" }
    T60_ALUMINUM,
    annotation { "Name" : "60T Plastic" }
    T60_PLASTIC,
    annotation { "Name" : "64T Plastic" }
    T64_PLASTIC,
    annotation { "Name" : "72T Plastic" }
    T72_PLASTIC
}

export enum PulleyWidth
{
    annotation { "Name" : "9 mm" }
    MM_9,
    annotation { "Name" : "15 mm" }
    MM_15,
    annotation { "Name" : "18 mm" }
    MM_18,
    annotation { "Name" : "18.5 mm" }
    MM_18_5,
    annotation { "Name" : "2x 15 mm" }
    MM_15_X2,
    annotation { "Name" : "5/16 in" }
    IN_5_16,
    annotation { "Name" : "1/2 in" }
    IN_1_2,
    annotation { "Name" : "1 in" }
    IN_1
}

export enum PlainPulleyType
{
    annotation { "Name" : "Belt idler" }
    BELT_IDLER,
    annotation { "Name" : "Winch spool" }
    WINCH_SPOOL
}

export enum PlainPulleyLength
{
    annotation { "Name" : "7/8 in" }
    IN_7_8,
    annotation { "Name" : "1-3/16 in" }
    IN_1_3_16,
    annotation { "Name" : "1-11/16 in" }
    IN_1_11_16
}

/** What each vendor makes, by vendor, belt, bore, teeth and width: each pulley's sizes and properties. */
export const PULLEYS = {
    PulleyVendor.WCP : {
        PulleyBelt.HTD_5MM : {
            PulleyBore.SPLINE_XS : {
                PulleyTeeth.T12_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 12, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 13.935 * millimeter, "teethHalfWidth" : 5.14375 * millimeter, "halfWidth" : 7.1437 * millimeter, "flange" : { "diameter" : 23 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 20.263 * millimeter, "rise" : 0.367 * millimeter }, "faces" : [{ "diameter" : 14 * millimeter, "height" : 7.1437 * millimeter }], "bore" : { "shape" : "splineXs" }, "name" : "12t x 9mm Wide Aluminum Pulley (HTD 5mm, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2576", "url" : "https://wcproducts.com/products/splinexs-htd-timing-pulleys", "mass" : 0.014 * pound, "material" : "aluminum", "clear" : false },
                    PulleyWidth.MM_15 : { "teeth" : 12, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 13.935 * millimeter, "teethHalfWidth" : 9.1125 * millimeter, "halfWidth" : 11.1125 * millimeter, "flange" : { "diameter" : 23 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 20.263 * millimeter, "rise" : 0.367 * millimeter }, "faces" : [{ "diameter" : 14 * millimeter, "height" : 11.1125 * millimeter }], "bore" : { "shape" : "splineXs" }, "name" : "12t x 15mm Wide Aluminum Pulley (HTD 5mm, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2577", "url" : "https://wcproducts.com/products/splinexs-htd-timing-pulleys", "mass" : 0.021 * pound, "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T12_ALUMINUM_LONG : {
                    PulleyWidth.MM_9 : { "teeth" : 12, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 13.935 * millimeter, "teethHalfWidth" : 7.47 * millimeter, "halfWidth" : 9.525 * millimeter, "flange" : { "diameter" : 23 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 20.263 * millimeter, "rise" : 0.367 * millimeter }, "faces" : [{ "diameter" : 14 * millimeter, "height" : 9.525 * millimeter }], "bore" : { "shape" : "splineXs" }, "name" : "12t x 9mm Wide Aluminum Pulley (HTD 5mm, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1017", "url" : "https://wcproducts.com/products/htd-timing-pulleys", "mass" : 0.018 * pound, "material" : "aluminum", "clear" : false },
                    PulleyWidth.MM_15 : { "teeth" : 12, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 13.935 * millimeter, "teethHalfWidth" : 13.754 * millimeter, "halfWidth" : 15.869 * millimeter, "flange" : { "diameter" : 23 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 20.263 * millimeter, "rise" : 0.367 * millimeter }, "faces" : [{ "diameter" : 14 * millimeter, "height" : 15.869 * millimeter }], "bore" : { "shape" : "splineXs" }, "name" : "12t x 15mm Wide Aluminum Pulley (HTD 5mm, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1018", "url" : "https://wcproducts.com/products/htd-timing-pulleys", "mass" : 0.029 * pound, "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T14_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 14, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 17.121 * millimeter, "teethHalfWidth" : 5.14375 * millimeter, "halfWidth" : 7.1437 * millimeter, "flange" : { "diameter" : 26 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 22.139 * millimeter, "rise" : 0.323 * millimeter }, "faces" : [{ "diameter" : 11.112 * millimeter, "height" : 7.1437 * millimeter }, { "diameter" : 17 * millimeter, "height" : 6.8937 * millimeter }], "bore" : { "shape" : "splineXs" }, "name" : "14t x 9mm Wide Aluminum Pulley (HTD 5mm, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1801", "url" : "https://wcproducts.com/products/splinexs-htd-timing-pulleys", "mass" : 0.021 * pound, "material" : "aluminum", "clear" : false },
                    PulleyWidth.MM_15 : { "teeth" : 14, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 17.121 * millimeter, "teethHalfWidth" : 9.1125 * millimeter, "halfWidth" : 11.1125 * millimeter, "flange" : { "diameter" : 26 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 22.139 * millimeter, "rise" : 0.323 * millimeter }, "faces" : [{ "diameter" : 11.112 * millimeter, "height" : 11.1125 * millimeter }, { "diameter" : 17 * millimeter, "height" : 10.8625 * millimeter }], "bore" : { "shape" : "splineXs" }, "name" : "14t x 15mm Wide Aluminum Pulley (HTD 5mm, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1803", "url" : "https://wcproducts.com/products/splinexs-htd-timing-pulleys", "mass" : 0.032 * pound, "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T15_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 15, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 18.713 * millimeter, "teethHalfWidth" : 5.14375 * millimeter, "halfWidth" : 7.1437 * millimeter, "flange" : { "diameter" : 28 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 24.175 * millimeter, "rise" : 0.337 * millimeter }, "faces" : [{ "diameter" : 11.112 * millimeter, "height" : 7.1437 * millimeter }, { "diameter" : 17.8 * millimeter, "height" : 6.8937 * millimeter }], "bore" : { "shape" : "splineXs" }, "name" : "15t x 9mm Wide Aluminum Pulley (HTD 5mm, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2253", "url" : "https://wcproducts.com/products/splinexs-htd-timing-pulleys", "mass" : 0.026 * pound, "material" : "aluminum", "clear" : false },
                    PulleyWidth.MM_15 : { "teeth" : 15, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 18.713 * millimeter, "teethHalfWidth" : 9.1125 * millimeter, "halfWidth" : 11.1125 * millimeter, "flange" : { "diameter" : 28 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 24.175 * millimeter, "rise" : 0.337 * millimeter }, "faces" : [{ "diameter" : 11.112 * millimeter, "height" : 11.1125 * millimeter }, { "diameter" : 17.8 * millimeter, "height" : 10.8625 * millimeter }], "bore" : { "shape" : "splineXs" }, "name" : "15t x 15mm Wide Aluminum Pulley (HTD 5mm, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2258", "url" : "https://wcproducts.com/products/splinexs-htd-timing-pulleys", "mass" : 0.039 * pound, "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T16_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 16, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 20.305 * millimeter, "teethHalfWidth" : 5.14375 * millimeter, "halfWidth" : 7.1437 * millimeter, "flange" : { "diameter" : 29 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 25.322 * millimeter, "rise" : 0.308 * millimeter }, "faces" : [{ "diameter" : 11.112 * millimeter, "height" : 7.1437 * millimeter }, { "diameter" : 20 * millimeter, "height" : 6.8937 * millimeter }], "bore" : { "shape" : "splineXs" }, "name" : "16t x 9mm Wide Aluminum Pulley (HTD 5mm, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1802", "url" : "https://wcproducts.com/products/splinexs-htd-timing-pulleys", "mass" : 0.030 * pound, "material" : "aluminum", "clear" : false },
                    PulleyWidth.MM_15 : { "teeth" : 16, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 20.305 * millimeter, "teethHalfWidth" : 9.1125 * millimeter, "halfWidth" : 11.1125 * millimeter, "flange" : { "diameter" : 29 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 25.322 * millimeter, "rise" : 0.308 * millimeter }, "faces" : [{ "diameter" : 11.112 * millimeter, "height" : 11.1125 * millimeter }, { "diameter" : 20 * millimeter, "height" : 10.8625 * millimeter }], "bore" : { "shape" : "splineXs" }, "name" : "16t x 15mm Wide Aluminum Pulley (HTD 5mm, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1804", "url" : "https://wcproducts.com/products/splinexs-htd-timing-pulleys", "mass" : 0.046 * pound, "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T18_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 18, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 23.489 * millimeter, "teethHalfWidth" : 5.14375 * millimeter, "halfWidth" : 7.1437 * millimeter, "flange" : { "diameter" : 32 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 28.505 * millimeter, "rise" : 0.292 * millimeter }, "faces" : [{ "diameter" : 11.112 * millimeter, "height" : 7.1437 * millimeter }, { "diameter" : 23 * millimeter, "height" : 6.8937 * millimeter }], "bore" : { "shape" : "splineXs" }, "name" : "18t x 9mm Wide Aluminum Pulley (HTD 5mm, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1634", "url" : "https://wcproducts.com/products/splinexs-htd-timing-pulleys", "mass" : 0.039 * pound, "material" : "aluminum", "clear" : false },
                    PulleyWidth.MM_15 : { "teeth" : 18, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 23.489 * millimeter, "teethHalfWidth" : 9.1125 * millimeter, "halfWidth" : 11.1125 * millimeter, "flange" : { "diameter" : 32 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 28.505 * millimeter, "rise" : 0.292 * millimeter }, "faces" : [{ "diameter" : 11.112 * millimeter, "height" : 11.1125 * millimeter }, { "diameter" : 23 * millimeter, "height" : 10.8625 * millimeter }], "bore" : { "shape" : "splineXs" }, "name" : "18t x 15mm Wide Aluminum Pulley (HTD 5mm, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1805", "url" : "https://wcproducts.com/products/splinexs-htd-timing-pulleys", "mass" : 0.061 * pound, "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T20_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 20, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 26.673 * millimeter, "teethHalfWidth" : 5.14375 * millimeter, "halfWidth" : 7.1437 * millimeter, "flange" : { "diameter" : 36 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 31.688 * millimeter, "rise" : 0.578 * millimeter }, "faces" : [{ "diameter" : 11.112 * millimeter, "height" : 7.1437 * millimeter }, { "diameter" : 25 * millimeter, "height" : 6.8937 * millimeter }], "bore" : { "shape" : "splineXs" }, "name" : "20t x 9mm Wide Aluminum Pulley (HTD 5mm, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2254", "url" : "https://wcproducts.com/products/splinexs-htd-timing-pulleys", "mass" : 0.050 * pound, "material" : "aluminum", "clear" : false },
                    PulleyWidth.MM_15 : { "teeth" : 20, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 26.673 * millimeter, "teethHalfWidth" : 9.1125 * millimeter, "halfWidth" : 11.1125 * millimeter, "flange" : { "diameter" : 36 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 31.688 * millimeter, "rise" : 0.578 * millimeter }, "faces" : [{ "diameter" : 11.112 * millimeter, "height" : 11.1125 * millimeter }, { "diameter" : 25 * millimeter, "height" : 10.8625 * millimeter }], "bore" : { "shape" : "splineXs" }, "name" : "20t x 15mm Wide Aluminum Pulley (HTD 5mm, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2259", "url" : "https://wcproducts.com/products/splinexs-htd-timing-pulleys", "mass" : 0.077 * pound, "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T24_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 24, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 33.041 * millimeter, "teethHalfWidth" : 5.14375 * millimeter, "halfWidth" : 7.1437 * millimeter, "flange" : { "diameter" : 42 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 38.166 * millimeter, "rise" : 0.321 * millimeter }, "faces" : [{ "diameter" : 11.112 * millimeter, "height" : 7.1437 * millimeter }, { "diameter" : 30.5 * millimeter, "height" : 6.8937 * millimeter }], "bore" : { "shape" : "splineXs" }, "name" : "24t x 9mm Wide Aluminum Pulley (HTD 5mm, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2255", "url" : "https://wcproducts.com/products/splinexs-htd-timing-pulleys", "mass" : 0.077 * pound, "material" : "aluminum", "clear" : false },
                    PulleyWidth.MM_15 : { "teeth" : 24, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 33.041 * millimeter, "teethHalfWidth" : 9.1125 * millimeter, "halfWidth" : 11.1125 * millimeter, "flange" : { "diameter" : 42 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 38.166 * millimeter, "rise" : 0.321 * millimeter }, "faces" : [{ "diameter" : 11.112 * millimeter, "height" : 11.1125 * millimeter }, { "diameter" : 30.5 * millimeter, "height" : 10.8625 * millimeter }], "bore" : { "shape" : "splineXs" }, "name" : "24t x 15mm Wide Aluminum Pulley (HTD 5mm, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2260", "url" : "https://wcproducts.com/products/splinexs-htd-timing-pulleys", "mass" : 0.119 * pound, "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T30_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 30, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 42.592 * millimeter, "teethHalfWidth" : 5.14375 * millimeter, "halfWidth" : 7.1437 * millimeter, "flange" : { "diameter" : 51 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 47.603 * millimeter, "rise" : 0.284 * millimeter }, "faces" : [{ "diameter" : 11.112 * millimeter, "height" : 7.1437 * millimeter }, { "diameter" : 34.238 * millimeter, "height" : 1.5875 * millimeter }, { "diameter" : 39 * millimeter, "height" : 6.8937 * millimeter }], "bore" : { "shape" : "splineXs" }, "name" : "30t x 9mm Wide Aluminum Pulley (HTD 5mm, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2256", "url" : "https://wcproducts.com/products/splinexs-htd-timing-pulleys", "mass" : 0.074 * pound, "material" : "aluminum", "clear" : false },
                    PulleyWidth.MM_15 : { "teeth" : 30, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 42.592 * millimeter, "teethHalfWidth" : 9.1125 * millimeter, "halfWidth" : 11.1125 * millimeter, "flange" : { "diameter" : 51 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 47.603 * millimeter, "rise" : 0.284 * millimeter }, "faces" : [{ "diameter" : 11.112 * millimeter, "height" : 11.1125 * millimeter }, { "diameter" : 34.238 * millimeter, "height" : 1.5875 * millimeter }, { "diameter" : 39 * millimeter, "height" : 10.8625 * millimeter }], "bore" : { "shape" : "splineXs" }, "name" : "30t x 15mm Wide Aluminum Pulley (HTD 5mm, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2261", "url" : "https://wcproducts.com/products/splinexs-htd-timing-pulleys", "mass" : 0.105 * pound, "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T36_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 36, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 52.142 * millimeter, "teethHalfWidth" : 5.14375 * millimeter, "halfWidth" : 7.1437 * millimeter, "flange" : { "diameter" : 60 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 57.153 * millimeter, "rise" : 0.238 * millimeter }, "faces" : [{ "diameter" : 11.112 * millimeter, "height" : 7.1437 * millimeter }, { "diameter" : 42.238 * millimeter, "height" : 1.5875 * millimeter }, { "diameter" : 47 * millimeter, "height" : 6.8937 * millimeter }], "bore" : { "shape" : "splineXs" }, "name" : "36t x 9mm Wide Aluminum Pulley (HTD 5mm, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2257", "url" : "https://wcproducts.com/products/splinexs-htd-timing-pulleys", "mass" : 0.103 * pound, "material" : "aluminum", "clear" : false },
                    PulleyWidth.MM_15 : { "teeth" : 36, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 52.142 * millimeter, "teethHalfWidth" : 9.1125 * millimeter, "halfWidth" : 11.1125 * millimeter, "flange" : { "diameter" : 60 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 57.153 * millimeter, "rise" : 0.238 * millimeter }, "faces" : [{ "diameter" : 11.112 * millimeter, "height" : 11.1125 * millimeter }, { "diameter" : 42.238 * millimeter, "height" : 1.5875 * millimeter }, { "diameter" : 47 * millimeter, "height" : 10.8625 * millimeter }], "bore" : { "shape" : "splineXs" }, "name" : "36t x 15mm Wide Aluminum Pulley (HTD 5mm, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2262", "url" : "https://wcproducts.com/products/splinexs-htd-timing-pulleys", "mass" : 0.147 * pound, "material" : "aluminum", "clear" : false }
                }
            },
            PulleyBore.HEX_1_2 : {
                PulleyTeeth.T15_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 15, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 18.713 * millimeter, "teethHalfWidth" : 5.14375 * millimeter, "halfWidth" : 7.1437 * millimeter, "flange" : { "diameter" : 28 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 24.175 * millimeter, "rise" : 0.337 * millimeter }, "faces" : [{ "diameter" : 17.8 * millimeter, "height" : 7.1437 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.75 * millimeter }, "name" : "15t x 9mm Wide Aluminum Pulley (HTD 5mm, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1420", "url" : "https://wcproducts.com/products/htd-timing-pulleys", "mass" : 0.020 * pound, "material" : "aluminum", "clear" : false },
                    PulleyWidth.MM_15 : { "teeth" : 15, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 18.713 * millimeter, "teethHalfWidth" : 9.1125 * millimeter, "halfWidth" : 11.1125 * millimeter, "flange" : { "diameter" : 28 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 24.175 * millimeter, "rise" : 0.337 * millimeter }, "faces" : [{ "diameter" : 17.8 * millimeter, "height" : 11.1125 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.75 * millimeter }, "name" : "15t x 15mm Wide Aluminum Pulley (HTD 5mm, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0562", "url" : "https://wcproducts.com/products/htd-timing-pulleys", "mass" : 0.038 * pound, "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T18_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 18, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 23.489 * millimeter, "teethHalfWidth" : 5.14375 * millimeter, "halfWidth" : 7.1437 * millimeter, "flange" : { "diameter" : 32 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 28.505 * millimeter, "rise" : 0.292 * millimeter }, "faces" : [{ "diameter" : 19.05 * millimeter, "height" : 7.1437 * millimeter }, { "diameter" : 23 * millimeter, "height" : 6.8937 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.75 * millimeter }, "name" : "18t x 9mm Wide Aluminum Pulley (HTD 5mm, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0563", "url" : "https://wcproducts.com/products/htd-timing-pulleys", "mass" : 0.038 * pound, "material" : "aluminum", "clear" : false },
                    PulleyWidth.MM_15 : { "teeth" : 18, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 23.489 * millimeter, "teethHalfWidth" : 9.1125 * millimeter, "halfWidth" : 11.1125 * millimeter, "flange" : { "diameter" : 32 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 28.505 * millimeter, "rise" : 0.292 * millimeter }, "faces" : [{ "diameter" : 19.05 * millimeter, "height" : 11.1125 * millimeter }, { "diameter" : 23 * millimeter, "height" : 10.8625 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.75 * millimeter }, "name" : "18t x 15mm Wide Aluminum Pulley (HTD 5mm, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0991", "url" : "https://wcproducts.com/products/htd-timing-pulleys", "mass" : 0.050 * pound, "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T20_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 20, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 26.673 * millimeter, "teethHalfWidth" : 5.14375 * millimeter, "halfWidth" : 7.1437 * millimeter, "flange" : { "diameter" : 36 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 31.688 * millimeter, "rise" : 0.578 * millimeter }, "faces" : [{ "diameter" : 19.05 * millimeter, "height" : 7.1437 * millimeter }, { "diameter" : 25 * millimeter, "height" : 6.8937 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.75 * millimeter }, "name" : "20t x 9mm Wide Aluminum Pulley (HTD 5mm, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1754", "url" : "https://wcproducts.com/products/htd-timing-pulleys", "mass" : 0.044 * pound, "material" : "aluminum", "clear" : false },
                    PulleyWidth.MM_15 : { "teeth" : 20, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 26.673 * millimeter, "teethHalfWidth" : 9.1125 * millimeter, "halfWidth" : 11.1125 * millimeter, "flange" : { "diameter" : 36 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 31.688 * millimeter, "rise" : 0.578 * millimeter }, "faces" : [{ "diameter" : 19.05 * millimeter, "height" : 11.1125 * millimeter }, { "diameter" : 25 * millimeter, "height" : 10.8625 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.75 * millimeter }, "name" : "20t x 15mm Wide Aluminum Pulley (HTD 5mm, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1755", "url" : "https://wcproducts.com/products/htd-timing-pulleys", "mass" : 0.067 * pound, "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T24_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 24, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 33.041 * millimeter, "teethHalfWidth" : 5.14375 * millimeter, "halfWidth" : 7.1437 * millimeter, "flange" : { "diameter" : 42 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 38.166 * millimeter, "rise" : 0.321 * millimeter }, "faces" : [{ "diameter" : 19.05 * millimeter, "height" : 7.1437 * millimeter }, { "diameter" : 30.5 * millimeter, "height" : 6.8937 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.75 * millimeter }, "name" : "24t x 9mm Wide Aluminum Pulley (HTD 5mm, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0564", "url" : "https://wcproducts.com/products/htd-timing-pulleys", "mass" : 0.070 * pound, "material" : "aluminum", "clear" : false },
                    PulleyWidth.MM_15 : { "teeth" : 24, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 33.041 * millimeter, "teethHalfWidth" : 9.1125 * millimeter, "halfWidth" : 11.1125 * millimeter, "flange" : { "diameter" : 42 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 38.166 * millimeter, "rise" : 0.321 * millimeter }, "faces" : [{ "diameter" : 19.05 * millimeter, "height" : 11.1125 * millimeter }, { "diameter" : 30.5 * millimeter, "height" : 10.8625 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.75 * millimeter }, "name" : "24t x 15mm Wide Aluminum Pulley (HTD 5mm, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0992", "url" : "https://wcproducts.com/products/htd-timing-pulleys", "mass" : 0.100 * pound, "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T30_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 30, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 42.592 * millimeter, "teethHalfWidth" : 5.14375 * millimeter, "halfWidth" : 7.1437 * millimeter, "flange" : { "diameter" : 51 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 47.603 * millimeter, "rise" : 0.284 * millimeter }, "faces" : [{ "diameter" : 19.05 * millimeter, "height" : 7.1437 * millimeter }, { "diameter" : 34.238 * millimeter, "height" : 1.5875 * millimeter }, { "diameter" : 39 * millimeter, "height" : 6.8937 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.75 * millimeter }, "name" : "30t x 9mm Wide Aluminum Pulley (HTD 5mm, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0565", "url" : "https://wcproducts.com/products/htd-timing-pulleys", "mass" : 0.094 * pound, "material" : "aluminum", "clear" : false },
                    PulleyWidth.MM_15 : { "teeth" : 30, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 42.592 * millimeter, "teethHalfWidth" : 9.1125 * millimeter, "halfWidth" : 11.1125 * millimeter, "flange" : { "diameter" : 51 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 47.603 * millimeter, "rise" : 0.284 * millimeter }, "faces" : [{ "diameter" : 19.05 * millimeter, "height" : 11.1125 * millimeter }, { "diameter" : 34.238 * millimeter, "height" : 1.5875 * millimeter }, { "diameter" : 39 * millimeter, "height" : 10.8625 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.75 * millimeter }, "name" : "30t x 15mm Wide Aluminum Pulley (HTD 5mm, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0993", "url" : "https://wcproducts.com/products/htd-timing-pulleys", "mass" : 0.119 * pound, "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T36_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 36, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 52.142 * millimeter, "teethHalfWidth" : 5.14375 * millimeter, "halfWidth" : 7.1437 * millimeter, "flange" : { "diameter" : 60 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 57.153 * millimeter, "rise" : 0.238 * millimeter }, "faces" : [{ "diameter" : 19.05 * millimeter, "height" : 7.1437 * millimeter }, { "diameter" : 42.238 * millimeter, "height" : 1.5875 * millimeter }, { "diameter" : 47 * millimeter, "height" : 6.8937 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.75 * millimeter }, "name" : "36t x 9mm Wide Aluminum Pulley (HTD 5mm, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0990", "url" : "https://wcproducts.com/products/htd-timing-pulleys", "mass" : 0.113 * pound, "material" : "aluminum", "clear" : false },
                    PulleyWidth.MM_15 : { "teeth" : 36, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 52.142 * millimeter, "teethHalfWidth" : 9.1125 * millimeter, "halfWidth" : 11.1125 * millimeter, "flange" : { "diameter" : 60 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 57.153 * millimeter, "rise" : 0.238 * millimeter }, "faces" : [{ "diameter" : 19.05 * millimeter, "height" : 11.1125 * millimeter }, { "diameter" : 42.238 * millimeter, "height" : 1.5875 * millimeter }, { "diameter" : 47 * millimeter, "height" : 10.8625 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.75 * millimeter }, "name" : "36t x 15mm Wide Aluminum Pulley (HTD 5mm, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0994", "url" : "https://wcproducts.com/products/htd-timing-pulleys", "mass" : 0.163 * pound, "material" : "aluminum", "clear" : false }
                }
            },
            PulleyBore.HXL : {
                PulleyTeeth.T30_PLASTIC : {
                    PulleyWidth.MM_9 : { "teeth" : 30, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 42.592 * millimeter, "teethHalfWidth" : 5.55625 * millimeter, "halfWidth" : 7.0563 * millimeter, "flange" : { "diameter" : 50.8 * millimeter, "thickness" : 1.5 * millimeter }, "faces" : [{ "diameter" : 35.052 * millimeter, "height" : 5.4642 * millimeter }], "bore" : { "shape" : "hxl" }, "name" : "30t x 9mm Wide Plastic Pulley (HTD 5mm, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2036", "url" : "https://wcproducts.com/collections/hxl/products/plastic-htd-timing-pulleys", "mass" : 0.030 * pound, "material" : "nylon12", "clear" : false },
                    PulleyWidth.IN_5_16 : { "teeth" : 30, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 42.592 * millimeter, "teethHalfWidth" : 3.96875 * millimeter, "halfWidth" : 3.9688 * millimeter, "faces" : [], "bore" : { "shape" : "hxl" }, "name" : "30t x 5/16\" Wide Plastic Pulley Slice (HTD 5mm, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2037", "url" : "https://wcproducts.com/collections/hxl/products/plastic-htd-timing-pulleys", "mass" : 0.017 * pound, "material" : "nylon12", "clear" : false }
                },
                PulleyTeeth.T36_PLASTIC : {
                    PulleyWidth.MM_9 : { "teeth" : 36, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 52.142 * millimeter, "teethHalfWidth" : 5.55625 * millimeter, "halfWidth" : 7.0563 * millimeter, "flange" : { "diameter" : 60.325 * millimeter, "thickness" : 1.5 * millimeter }, "faces" : [{ "diameter" : 35.052 * millimeter, "height" : 5.4642 * millimeter }], "bore" : { "shape" : "hxl" }, "name" : "36t x 9mm Wide Plastic Pulley (HTD 5mm, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2038", "url" : "https://wcproducts.com/collections/hxl/products/plastic-htd-timing-pulleys", "mass" : 0.047 * pound, "material" : "nylon12", "clear" : false },
                    PulleyWidth.IN_5_16 : { "teeth" : 36, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 52.142 * millimeter, "teethHalfWidth" : 3.96875 * millimeter, "halfWidth" : 3.9688 * millimeter, "faces" : [], "windows" : [{ "inner" : 17.2 * millimeter, "outer" : 23.534 * millimeter, "floor" : 1.25 * millimeter, "sweep" : 18 * degree, "angles" : [15 * degree, 45 * degree, 75 * degree, 105 * degree, 135 * degree, 165 * degree, 195 * degree, 225 * degree, 255 * degree, 285 * degree, 315 * degree, 345 * degree] }], "bore" : { "shape" : "hxl" }, "name" : "36t x 5/16\" Wide Plastic Pulley Slice (HTD 5mm, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2039", "url" : "https://wcproducts.com/collections/hxl/products/plastic-htd-timing-pulleys", "mass" : 0.025 * pound, "material" : "nylon12", "clear" : false }
                },
                PulleyTeeth.T42_PLASTIC : {
                    PulleyWidth.MM_9 : { "teeth" : 42, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 61.692 * millimeter, "teethHalfWidth" : 5.55625 * millimeter, "halfWidth" : 7.0563 * millimeter, "flange" : { "diameter" : 69.85 * millimeter, "thickness" : 1.5 * millimeter }, "faces" : [{ "diameter" : 35.052 * millimeter, "height" : 5.4642 * millimeter }], "holes" : [{ "radius" : 25.4 * millimeter, "diameter" : 4.978 * millimeter, "angles" : [0 * degree, 30 * degree, 60 * degree, 90 * degree, 120 * degree, 150 * degree, 180 * degree, 210 * degree, 240 * degree, 270 * degree, 300 * degree, 330 * degree] }], "bore" : { "shape" : "hxl" }, "name" : "42t x 9mm Wide Plastic Pulley (HTD 5mm, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2040", "url" : "https://wcproducts.com/collections/hxl/products/plastic-htd-timing-pulleys", "mass" : 0.069 * pound, "material" : "nylon12", "clear" : false },
                    PulleyWidth.IN_5_16 : { "teeth" : 42, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 61.692 * millimeter, "teethHalfWidth" : 3.96875 * millimeter, "halfWidth" : 3.9688 * millimeter, "faces" : [], "holes" : [{ "radius" : 25.4 * millimeter, "diameter" : 4.978 * millimeter, "angles" : [0 * degree, 30 * degree, 60 * degree, 90 * degree, 120 * degree, 150 * degree, 180 * degree, 210 * degree, 240 * degree, 270 * degree, 300 * degree, 330 * degree] }], "windows" : [{ "inner" : 17.2 * millimeter, "outer" : 28.337 * millimeter, "floor" : 1.25 * millimeter, "sweep" : 11 * degree, "angles" : [15 * degree, 45 * degree, 75 * degree, 105 * degree, 135 * degree, 165 * degree, 195 * degree, 225 * degree, 255 * degree, 285 * degree, 315 * degree, 345 * degree] }], "bore" : { "shape" : "hxl" }, "name" : "42t x 5/16\" Wide Plastic Pulley Slice (HTD 5mm, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2041", "url" : "https://wcproducts.com/collections/hxl/products/plastic-htd-timing-pulleys", "mass" : 0.037 * pound, "material" : "nylon12", "clear" : false }
                },
                PulleyTeeth.T48_PLASTIC : {
                    PulleyWidth.MM_9 : { "teeth" : 48, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 71.241 * millimeter, "teethHalfWidth" : 5.64375 * millimeter, "halfWidth" : 7.1437 * millimeter, "flange" : { "diameter" : 79.375 * millimeter, "thickness" : 1.5 * millimeter }, "faces" : [{ "diameter" : 35.052 * millimeter, "height" : 5.5518 * millimeter }], "holes" : [{ "radius" : 25.4 * millimeter, "diameter" : 4.978 * millimeter, "angles" : [0 * degree, 30 * degree, 60 * degree, 90 * degree, 120 * degree, 150 * degree, 180 * degree, 210 * degree, 240 * degree, 270 * degree, 300 * degree, 330 * degree] }], "windows" : [{ "inner" : 19.858 * millimeter, "outer" : 30.942 * millimeter, "floor" : 2.3 * millimeter, "sweep" : 16.4 * degree, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree] }], "bore" : { "shape" : "hxl" }, "name" : "48t x 9mm Wide Plastic Pulley (HTD 5mm, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2042", "url" : "https://wcproducts.com/collections/hxl/products/plastic-htd-timing-pulleys", "mass" : 0.093 * pound, "material" : "nylon12", "clear" : false },
                    PulleyWidth.IN_5_16 : { "teeth" : 48, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 71.241 * millimeter, "teethHalfWidth" : 3.96875 * millimeter, "halfWidth" : 3.9688 * millimeter, "faces" : [], "holes" : [{ "radius" : 25.4 * millimeter, "diameter" : 4.978 * millimeter, "angles" : [0 * degree, 30 * degree, 60 * degree, 90 * degree, 120 * degree, 150 * degree, 180 * degree, 210 * degree, 240 * degree, 270 * degree, 300 * degree, 330 * degree] }], "windows" : [{ "inner" : 17.2 * millimeter, "outer" : 32.966 * millimeter, "floor" : 1.25 * millimeter, "sweep" : 13 * degree, "angles" : [15 * degree, 45 * degree, 75 * degree, 105 * degree, 135 * degree, 165 * degree, 195 * degree, 225 * degree, 255 * degree, 285 * degree, 315 * degree, 345 * degree] }], "bore" : { "shape" : "hxl" }, "name" : "48t x 5/16\" Wide Plastic Pulley Slice (HTD 5mm, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2043", "url" : "https://wcproducts.com/collections/hxl/products/plastic-htd-timing-pulleys", "mass" : 0.049 * pound, "material" : "nylon12", "clear" : false }
                },
                PulleyTeeth.T60_PLASTIC : {
                    PulleyWidth.MM_9 : { "teeth" : 60, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 90.341 * millimeter, "teethHalfWidth" : 5.55625 * millimeter, "halfWidth" : 7.0563 * millimeter, "flange" : { "diameter" : 98.425 * millimeter, "thickness" : 1.5 * millimeter }, "faces" : [{ "diameter" : 35.052 * millimeter, "height" : 5.4642 * millimeter }], "holes" : [{ "radius" : 25.4 * millimeter, "diameter" : 4.978 * millimeter, "angles" : [0 * degree, 30 * degree, 60 * degree, 90 * degree, 120 * degree, 150 * degree, 180 * degree, 210 * degree, 240 * degree, 270 * degree, 300 * degree, 330 * degree] }, { "radius" : 34.853 * millimeter, "diameter" : 4.978 * millimeter, "angles" : [60 * degree, 120 * degree, 240 * degree, 300 * degree] }], "windows" : [{ "inner" : 19.858 * millimeter, "outer" : 30.942 * millimeter, "floor" : 2.3 * millimeter, "sweep" : 16.4 * degree, "angles" : [0 * degree, 180 * degree] }, { "inner" : 19.858 * millimeter, "outer" : 40.395 * millimeter, "floor" : 2.3 * millimeter, "sweep" : 16.4 * degree, "angles" : [60 * degree, 120 * degree, 240 * degree, 300 * degree] }], "bore" : { "shape" : "hxl" }, "name" : "60t x 9mm Wide Plastic Pulley (HTD 5mm, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2044", "url" : "https://wcproducts.com/collections/hxl/products/plastic-htd-timing-pulleys", "mass" : 0.150 * pound, "material" : "nylon12", "clear" : false },
                    PulleyWidth.IN_5_16 : { "teeth" : 60, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 90.341 * millimeter, "teethHalfWidth" : 3.96875 * millimeter, "halfWidth" : 3.9688 * millimeter, "faces" : [], "holes" : [{ "radius" : 25.4 * millimeter, "diameter" : 4.978 * millimeter, "angles" : [0 * degree, 30 * degree, 60 * degree, 90 * degree, 120 * degree, 150 * degree, 180 * degree, 210 * degree, 240 * degree, 270 * degree, 300 * degree, 330 * degree] }, { "radius" : 34.853 * millimeter, "diameter" : 4.978 * millimeter, "angles" : [60 * degree, 120 * degree, 240 * degree, 300 * degree] }], "windows" : [{ "inner" : 17.2 * millimeter, "outer" : 42.643 * millimeter, "floor" : 1.25 * millimeter, "sweep" : 13 * degree, "angles" : [15 * degree, 45 * degree, 75 * degree, 105 * degree, 135 * degree, 165 * degree, 195 * degree, 225 * degree, 255 * degree, 285 * degree, 315 * degree, 345 * degree] }], "bore" : { "shape" : "hxl" }, "name" : "60t x 5/16\" Wide Plastic Pulley Slice (HTD 5mm, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2045", "url" : "https://wcproducts.com/collections/hxl/products/plastic-htd-timing-pulleys", "mass" : 0.083 * pound, "material" : "nylon12", "clear" : false }
                },
                PulleyTeeth.T72_PLASTIC : {
                    PulleyWidth.MM_9 : { "teeth" : 72, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 109.44 * millimeter, "teethHalfWidth" : 5.55625 * millimeter, "halfWidth" : 7.0563 * millimeter, "flange" : { "diameter" : 117.475 * millimeter, "thickness" : 1.5 * millimeter }, "faces" : [{ "diameter" : 35.052 * millimeter, "height" : 5.4642 * millimeter }], "holes" : [{ "radius" : 25.4 * millimeter, "diameter" : 4.978 * millimeter, "angles" : [0 * degree, 30 * degree, 60 * degree, 90 * degree, 120 * degree, 150 * degree, 180 * degree, 210 * degree, 240 * degree, 270 * degree, 300 * degree, 330 * degree] }, { "radius" : 34.853 * millimeter, "diameter" : 4.978 * millimeter, "angles" : [60 * degree, 120 * degree, 240 * degree, 300 * degree] }, { "radius" : 50.8 * millimeter, "diameter" : 4.978 * millimeter, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree] }], "windows" : [{ "inner" : 19.858 * millimeter, "outer" : 30.942 * millimeter, "floor" : 2.3 * millimeter, "sweep" : 16.4 * degree, "angles" : [0 * degree, 180 * degree] }, { "inner" : 19.858 * millimeter, "outer" : 40.395 * millimeter, "floor" : 2.3 * millimeter, "sweep" : 16.4 * degree, "angles" : [60 * degree, 120 * degree, 240 * degree, 300 * degree] }], "bore" : { "shape" : "hxl" }, "name" : "72t x 9mm Wide Plastic Pulley (HTD 5mm, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2046", "url" : "https://wcproducts.com/collections/hxl/products/plastic-htd-timing-pulleys", "mass" : 0.212 * pound, "material" : "nylon12", "clear" : false },
                    PulleyWidth.IN_5_16 : { "teeth" : 72, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 109.44 * millimeter, "teethHalfWidth" : 3.96875 * millimeter, "halfWidth" : 3.9688 * millimeter, "faces" : [], "holes" : [{ "radius" : 25.4 * millimeter, "diameter" : 4.978 * millimeter, "angles" : [0 * degree, 30 * degree, 60 * degree, 90 * degree, 120 * degree, 150 * degree, 180 * degree, 210 * degree, 240 * degree, 270 * degree, 300 * degree, 330 * degree] }, { "radius" : 34.853 * millimeter, "diameter" : 4.978 * millimeter, "angles" : [60 * degree, 120 * degree, 240 * degree, 300 * degree] }, { "radius" : 50.8 * millimeter, "diameter" : 4.978 * millimeter, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree] }], "windows" : [{ "inner" : 17.2 * millimeter, "outer" : 52.066 * millimeter, "floor" : 1.25 * millimeter, "sweep" : 13 * degree, "angles" : [15 * degree, 45 * degree, 75 * degree, 105 * degree, 135 * degree, 165 * degree, 195 * degree, 225 * degree, 255 * degree, 285 * degree, 315 * degree, 345 * degree] }], "bore" : { "shape" : "hxl" }, "name" : "72t x 5/16\" Wide Plastic Pulley Slice (HTD 5mm, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2047", "url" : "https://wcproducts.com/collections/hxl/products/plastic-htd-timing-pulleys", "mass" : 0.114 * pound, "material" : "nylon12", "clear" : false }
                }
            },
            PulleyBore.FALCON : {
                PulleyTeeth.T12_ALUMINUM : {
                    PulleyWidth.MM_15 : { "teeth" : 12, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 13.935 * millimeter, "teethHalfWidth" : 13.25 * millimeter, "halfWidth" : 15.05 * millimeter, "flange" : { "diameter" : 23 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 20.263 * millimeter, "rise" : 0.367 * millimeter }, "faces" : [{ "diameter" : 14 * millimeter, "height" : 15.05 * millimeter }], "bore" : { "shape" : "falcon" }, "name" : "12t x 15mm Wide Aluminum Pulley (HTD 5mm, Falcon Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0319", "url" : "https://wcproducts.com/products/htd-timing-pulleys", "mass" : 0.028 * pound, "material" : "aluminum", "clear" : false }
                }
            },
            PulleyBore.KEY_8MM : {
                PulleyTeeth.T12_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 12, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 13.935 * millimeter, "teethHalfWidth" : 5.5 * millimeter, "halfWidth" : 7.25 * millimeter, "flange" : { "diameter" : 23 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 20.263 * millimeter, "rise" : 0.367 * millimeter }, "faces" : [{ "diameter" : 14 * millimeter, "height" : 7.25 * millimeter }], "bore" : { "shape" : "keyed", "diameter" : 8.04 * millimeter, "keyWidth" : 2 * millimeter, "keyHeight" : 5.02 * millimeter }, "name" : "12t x 9mm Wide Aluminum Pulley (HTD 5mm, 8mm Key Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0076", "url" : "https://wcproducts.com/products/htd-timing-pulleys", "mass" : 0.010 * pound, "material" : "aluminum", "clear" : false },
                    PulleyWidth.MM_15 : { "teeth" : 12, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 13.935 * millimeter, "teethHalfWidth" : 9.25 * millimeter, "halfWidth" : 11 * millimeter, "flange" : { "diameter" : 23 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 20.263 * millimeter, "rise" : 0.367 * millimeter }, "faces" : [{ "diameter" : 14 * millimeter, "height" : 11 * millimeter }], "bore" : { "shape" : "keyed", "diameter" : 8.04 * millimeter, "keyWidth" : 2 * millimeter, "keyHeight" : 5.02 * millimeter }, "name" : "12t x 15mm Wide Aluminum Pulley (HTD 5mm, 8mm Key Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0077", "url" : "https://wcproducts.com/products/htd-timing-pulleys", "mass" : 0.019 * pound, "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T18_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 18, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 23.489 * millimeter, "teethHalfWidth" : 5.14375 * millimeter, "halfWidth" : 7.144 * millimeter, "flange" : { "diameter" : 32 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 28.75 * millimeter, "rise" : 0.362 * millimeter }, "faces" : [{ "diameter" : 11.112 * millimeter, "height" : 7.144 * millimeter }, { "diameter" : 23 * millimeter, "height" : 6.794 * millimeter }], "bore" : { "shape" : "keyed", "diameter" : 8.04 * millimeter, "keyWidth" : 2 * millimeter, "keyHeight" : 5.02 * millimeter }, "name" : "18t x 9mm Wide Aluminum Pulley (HTD 5mm, 8mm Key Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1659", "url" : "https://wcproducts.com/products/htd-timing-pulleys", "mass" : 0.039 * pound, "material" : "aluminum", "clear" : false }
                }
            }
        },
        PulleyBelt.GT2_3MM : {
            PulleyBore.SPLINE_XS : {
                PulleyTeeth.T16_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 16, "belt" : PulleyBelt.GT2_3MM, "rootDiameter" : 12.087 * millimeter, "teethHalfWidth" : 7.5 * millimeter, "halfWidth" : 9.525 * millimeter, "flange" : { "diameter" : 17.5 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 15.45 * millimeter, "rise" : 0.367 * millimeter }, "faces" : [{ "diameter" : 11.6 * millimeter, "height" : 9.525 * millimeter }], "bore" : { "shape" : "splineXs" }, "name" : "16t x 9mm Wide Aluminum Pulley (GT2 3mm, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1178", "url" : "https://wcproducts.com/products/gt2-timing-pulleys-belts", "mass" : 0.011 * pound, "material" : "aluminum", "clear" : false },
                    PulleyWidth.MM_15 : { "teeth" : 16, "belt" : PulleyBelt.GT2_3MM, "rootDiameter" : 12.087 * millimeter, "teethHalfWidth" : 13.754 * millimeter, "halfWidth" : 15.869 * millimeter, "flange" : { "diameter" : 17.5 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 15.45 * millimeter, "rise" : 0.367 * millimeter }, "faces" : [{ "diameter" : 11.6 * millimeter, "height" : 15.869 * millimeter }], "bore" : { "shape" : "splineXs" }, "name" : "16t x 15mm Wide Aluminum Pulley (GT2 3mm, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1179", "url" : "https://wcproducts.com/products/gt2-timing-pulleys-belts", "mass" : 0.018 * pound, "material" : "aluminum", "clear" : false }
                }
            },
            PulleyBore.HEX_1_2 : {
                PulleyTeeth.T24_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 24, "belt" : PulleyBelt.GT2_3MM, "rootDiameter" : 19.726 * millimeter, "teethHalfWidth" : 5.334 * millimeter, "halfWidth" : 7.9375 * millimeter, "flange" : { "diameter" : 25.4 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 22.97 * millimeter, "rise" : 0.434 * millimeter }, "faces" : [{ "diameter" : 17.78 * millimeter, "height" : 7.9375 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.802 * millimeter }, "name" : "24t x 9mm Wide Aluminum Pulley (GT2 3mm, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0662", "url" : "https://wcproducts.com/products/gt2-timing-pulleys-belts", "mass" : 0.016 * pound, "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T36_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 36, "belt" : PulleyBelt.GT2_3MM, "rootDiameter" : 31.185 * millimeter, "teethHalfWidth" : 5.334 * millimeter, "halfWidth" : 7.9375 * millimeter, "flange" : { "diameter" : 39 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 35.58 * millimeter, "rise" : 0.549 * millimeter }, "faces" : [{ "diameter" : 17.78 * millimeter, "height" : 7.9375 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.802 * millimeter }, "name" : "36t x 9mm Wide Aluminum Pulley (GT2 3mm, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0663", "url" : "https://wcproducts.com/products/gt2-timing-pulleys-belts", "mass" : 0.051 * pound, "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T48_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 48, "belt" : PulleyBelt.GT2_3MM, "rootDiameter" : 42.645 * millimeter, "teethHalfWidth" : 5.334 * millimeter, "halfWidth" : 7.9375 * millimeter, "flange" : { "diameter" : 51 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 47.89 * millimeter, "rise" : 0.501 * millimeter }, "faces" : [{ "diameter" : 17.78 * millimeter, "height" : 7.9375 * millimeter }, { "diameter" : 33.782 * millimeter, "height" : 2.381 * millimeter }, { "diameter" : 39 * millimeter, "height" : 7.144 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.802 * millimeter }, "name" : "48t x 9mm Wide Aluminum Pulley (GT2 3mm, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0664", "url" : "https://wcproducts.com/products/gt2-timing-pulleys-belts", "mass" : 0.080 * pound, "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T60_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 60, "belt" : PulleyBelt.GT2_3MM, "rootDiameter" : 54.104 * millimeter, "teethHalfWidth" : 5.334 * millimeter, "halfWidth" : 7.9375 * millimeter, "flange" : { "diameter" : 61 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 57.62 * millimeter, "rise" : 0.543 * millimeter }, "faces" : [{ "diameter" : 17.78 * millimeter, "height" : 7.9375 * millimeter }, { "diameter" : 43.79 * millimeter, "height" : 2.381 * millimeter }, { "diameter" : 49 * millimeter, "height" : 7.144 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.802 * millimeter }, "name" : "60t x 9mm Wide Aluminum Pulley (GT2 3mm, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0665", "url" : "https://wcproducts.com/products/gt2-timing-pulleys-belts", "mass" : 0.120 * pound, "material" : "aluminum", "clear" : false }
                }
            },
            PulleyBore.FALCON : {
                PulleyTeeth.T16_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 16, "belt" : PulleyBelt.GT2_3MM, "rootDiameter" : 12.087 * millimeter, "teethHalfWidth" : 7.5 * millimeter, "halfWidth" : 9.525 * millimeter, "flange" : { "diameter" : 17.5 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 15.45 * millimeter, "rise" : 0.367 * millimeter }, "faces" : [{ "diameter" : 11.6 * millimeter, "height" : 9.525 * millimeter }], "bore" : { "shape" : "falcon" }, "name" : "16t x 9mm Wide Aluminum Pulley (GT2 3mm, Falcon Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0603", "url" : "https://wcproducts.com/products/gt2-timing-pulleys-belts", "mass" : 0.010 * pound, "material" : "aluminum", "clear" : false },
                    PulleyWidth.MM_15 : { "teeth" : 16, "belt" : PulleyBelt.GT2_3MM, "rootDiameter" : 12.087 * millimeter, "teethHalfWidth" : 13.02 * millimeter, "halfWidth" : 15.075 * millimeter, "flange" : { "diameter" : 17.5 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 15.45 * millimeter, "rise" : 0.367 * millimeter }, "faces" : [{ "diameter" : 11.6 * millimeter, "height" : 15.075 * millimeter }], "bore" : { "shape" : "falcon" }, "name" : "16t x 15mm Wide Aluminum Pulley (GT2 3mm, Falcon Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0318", "url" : "https://wcproducts.com/products/gt2-timing-pulleys-belts", "mass" : 0.023 * pound, "material" : "aluminum", "clear" : false }
                }
            },
            PulleyBore.RS550 : {
                PulleyTeeth.T12_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 12, "belt" : PulleyBelt.GT2_3MM, "rootDiameter" : 8.267 * millimeter, "teethHalfWidth" : 6.75 * millimeter, "tipDiameter" : 10.6 * millimeter, "halfWidth" : 8.75 * millimeter, "flange" : { "diameter" : 15 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 12.95 * millimeter, "rise" : 0.367 * millimeter }, "faces" : [{ "diameter" : 8 * millimeter, "height" : 8.75 * millimeter }], "bore" : { "shape" : "round", "diameter" : 3.136 * millimeter }, "name" : "12t x 9mm Wide Aluminum Pulley (GT2 3mm, RS550 Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0614", "url" : "https://wcproducts.com/products/gt2-timing-pulleys-belts", "mass" : 0.010 * pound, "material" : "aluminum", "clear" : false }
                }
            },
            PulleyBore.RS775 : {
                PulleyTeeth.T12_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 12, "belt" : PulleyBelt.GT2_3MM, "rootDiameter" : 8.267 * millimeter, "teethHalfWidth" : 6.75 * millimeter, "tipDiameter" : 10.6 * millimeter, "halfWidth" : 9.75 * millimeter, "flange" : { "diameter" : 15 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 12.95 * millimeter, "rise" : 0.367 * millimeter }, "faces" : [{ "diameter" : 8 * millimeter, "height" : 9.75 * millimeter }], "bore" : { "shape" : "round", "diameter" : 4.96 * millimeter }, "name" : "12t x 9mm Wide Aluminum Pulley (GT2 3mm, RS775 Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0616", "url" : "https://wcproducts.com/products/gt2-timing-pulleys-belts", "mass" : 0.009 * pound, "material" : "aluminum", "clear" : false }
                }
            }
        }
    },
    PulleyVendor.AM : {
        PulleyBelt.HTD_5MM : {
            PulleyBore.HEX_1_2 : {
                PulleyTeeth.T24_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 24, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 33.041 * millimeter, "teethHalfWidth" : 4.75 * millimeter, "halfWidth" : 6.35 * millimeter, "flange" : { "diameter" : 41.275 * millimeter, "thickness" : 0.787 * millimeter }, "faces" : [{ "diameter" : 19.05 * millimeter, "height" : 6.35 * millimeter }, { "diameter" : 28.575 * millimeter, "height" : 6.147 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.7 * millimeter }, "name" : "24 Tooth 0.5 in. Hex Bore 5 mm HTD 9 mm Wide Aluminum Pulley", "vendor" : "AndyMark", "partNumber" : "am-4625 (Discontinued)", "url" : "https://andymark.com/products/24-tooth-0-5-in-hex-bore-5-mm-htd-9-mm-wide-aluminum-pulley", "mass" : 0.074 * pound, "material" : "aluminum", "clear" : true },
                    PulleyWidth.MM_18 : { "teeth" : 24, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 33.041 * millimeter, "teethHalfWidth" : 9.25 * millimeter, "halfWidth" : 11.1125 * millimeter, "flange" : { "diameter" : 41.275 * millimeter, "thickness" : 0.787 * millimeter }, "faces" : [{ "diameter" : 19.05 * millimeter, "height" : 11.1125 * millimeter }, { "diameter" : 28.575 * millimeter, "height" : 10.647 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.7 * millimeter }, "name" : "24 Tooth 0.5 in. Hex Bore 5 mm HTD 18 mm Wide Aluminum Pulley", "vendor" : "AndyMark", "partNumber" : "am-4626 (Discontinued)", "url" : "https://andymark.com/products/24-tooth-0-5-in-hex-bore-5-mm-htd-18-mm-wide-aluminum-pulley", "mass" : 0.119 * pound, "material" : "aluminum", "clear" : true }
                },
                PulleyTeeth.T24_PLASTIC : {
                    PulleyWidth.MM_9 : { "teeth" : 24, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 33.041 * millimeter, "teethHalfWidth" : 5 * millimeter, "halfWidth" : 7.0025 * millimeter, "flange" : { "diameter" : 42 * millimeter, "thickness" : 1.27 * millimeter }, "faces" : [{ "diameter" : 22.8 * millimeter, "height" : 7.0025 * millimeter }], "windows" : [{ "inner" : 11.5 * millimeter, "outer" : 15 * millimeter, "floor" : 2.032 * millimeter, "sweep" : 38 * degree, "angles" : [0 * degree, 45 * degree, 90 * degree, 135 * degree, 180 * degree, 225 * degree, 270 * degree, 315 * degree] }], "bore" : { "shape" : "hex", "across" : 12.7 * millimeter }, "name" : "24T Plastic HTD Pulley, 0.500 in. Hex", "vendor" : "AndyMark", "partNumber" : "am-3403", "url" : "https://andymark.com/products/24t-plastic-htd-pulleys", "mass" : 0.03 * pound, "material" : "polycarbonate", "clear" : false }
                }
            },
            PulleyBore.HEX_3_8 : {
                PulleyTeeth.T14_PLASTIC : {
                    PulleyWidth.MM_9 : { "teeth" : 14, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 17.121 * millimeter, "teethHalfWidth" : 4.496 * millimeter, "halfWidth" : 6.35 * millimeter, "flange" : { "diameter" : 23.876 * millimeter, "thickness" : 0.762 * millimeter, "flatDiameter" : 18.64 * millimeter, "rise" : 0.506 * millimeter }, "faces" : [{ "diameter" : 15.876 * millimeter, "height" : 6.35 * millimeter }], "bore" : { "shape" : "hex", "across" : 9.55 * millimeter }, "name" : "14 Tooth 0.375 in. Hex Bore HTD Pulley", "vendor" : "AndyMark", "partNumber" : "am-4960", "url" : "https://andymark.com/products/14-tooth-0-375-in-hex-bore-htd-pulley", "material" : "polycarbonate", "clear" : false }
                },
                PulleyTeeth.T24_PLASTIC : {
                    PulleyWidth.MM_9 : { "teeth" : 24, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 33.041 * millimeter, "teethHalfWidth" : 5 * millimeter, "halfWidth" : 7.0025 * millimeter, "flange" : { "diameter" : 42 * millimeter, "thickness" : 1.27 * millimeter }, "faces" : [{ "diameter" : 22.8 * millimeter, "height" : 7.0025 * millimeter }], "windows" : [{ "inner" : 11.5 * millimeter, "outer" : 15 * millimeter, "floor" : 2.032 * millimeter, "sweep" : 38 * degree, "angles" : [0 * degree, 45 * degree, 90 * degree, 135 * degree, 180 * degree, 225 * degree, 270 * degree, 315 * degree] }], "bore" : { "shape" : "hex", "across" : 9.55 * millimeter }, "name" : "24T Plastic HTD Pulley, 0.375 in. Hex", "vendor" : "AndyMark", "partNumber" : "am-3402", "url" : "https://andymark.com/products/24t-plastic-htd-pulleys", "mass" : 0.03 * pound, "material" : "polycarbonate", "clear" : false }
                }
            },
            PulleyBore.BEARING : {
                PulleyTeeth.T42_PLASTIC : {
                    PulleyWidth.MM_15 : { "teeth" : 42, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 61.692 * millimeter, "teethHalfWidth" : 8.636 * millimeter, "halfWidth" : 10.795 * millimeter, "flange" : { "diameter" : 74.168 * millimeter, "thickness" : 2.159 * millimeter }, "faces" : [{ "diameter" : 28.575 * millimeter, "height" : 1.918 * millimeter }, { "diameter" : 51.37 * millimeter, "height" : 7.315 * millimeter }], "holes" : [{ "radius" : 23.8125 * millimeter, "diameter" : 5.08 * millimeter, "angles" : [30 * degree, 90 * degree, 150 * degree, 210 * degree, 270 * degree, 330 * degree] }], "bore" : { "shape" : "round", "diameter" : 24.409 * millimeter }, "name" : "42 Tooth 5 mm HTD 15 mm Wide Bearing Bore Pulley", "vendor" : "AndyMark", "partNumber" : "am-2234b", "url" : "https://andymark.com/products/42-tooth-5-mm-htd-15-mm-wide-bearing-bore-pulley", "mass" : 0.12 * pound, "material" : "polycarbonate", "clear" : false }
                },
                PulleyTeeth.T42_PLASTIC_EXTENSION : {
                    PulleyWidth.MM_15 : { "teeth" : 42, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 61.692 * millimeter, "teethHalfWidth" : 7.5 * millimeter, "halfWidth" : 7.5 * millimeter, "faces" : [], "holes" : [{ "radius" : 23.8125 * millimeter, "diameter" : 5.08 * millimeter, "angles" : [30 * degree, 90 * degree, 150 * degree, 210 * degree, 270 * degree, 330 * degree] }], "windows" : [{ "inner" : 19.5 * millimeter, "outer" : 27 * millimeter, "sweep" : 22 * degree, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree] }], "bore" : { "shape" : "round", "diameter" : 24.511 * millimeter }, "name" : "42 Tooth HTD Pulley Extension", "vendor" : "AndyMark", "partNumber" : "am-2813", "url" : "https://andymark.com/products/42-tooth-htd-pulley-extension", "mass" : 0.082 * pound, "material" : "polycarbonate", "clear" : false }
                }
            },
            PulleyBore.HUB : {
                PulleyTeeth.T39_PLASTIC : {
                    PulleyWidth.MM_15_X2 : { "teeth" : 39, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 56.917 * millimeter, "teethHalfWidth" : 16.51 * millimeter, "halfWidth" : 18.669 * millimeter, "flange" : { "diameter" : 66.9925 * millimeter, "thickness" : 2.159 * millimeter }, "faces" : [{ "diameter" : 55.5 * millimeter, "height" : 14.148 * millimeter }], "holes" : [{ "radius" : 23.8125 * millimeter, "diameter" : 4.9 * millimeter, "angles" : [30 * degree, 90 * degree, 150 * degree, 210 * degree, 270 * degree, 330 * degree] }], "windows" : [{ "inner" : 16.06 * millimeter, "outer" : 25.215 * millimeter, "sweep" : 22.4 * degree, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree] }], "bore" : { "shape" : "round", "diameter" : 24.333 * millimeter }, "name" : "39 Tooth HTD Plastic Pulley Kit", "vendor" : "AndyMark", "partNumber" : "am-2361a", "url" : "https://andymark.com/products/39-tooth-htd-plastic-pulley-kit", "mass" : 0.32 * pound, "material" : "polycarbonate", "clear" : false }
                }
            }
        }
    },
    PulleyVendor.LAI : {
        PulleyBelt.HTD_5MM : {
            PulleyBore.HEX_1_2 : {
                PulleyTeeth.T18_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 18, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 23.489 * millimeter, "teethHalfWidth" : 5.5 * millimeter, "halfWidth" : 7.25 * millimeter, "flange" : { "diameter" : 32.152 * millimeter, "thickness" : 1.375 * millimeter }, "faces" : [{ "diameter" : 20 * millimeter, "height" : 7.25 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.751 * millimeter }, "name" : "18T Pulley HTD 5mm - 9mm Wide", "vendor" : "Last Anvil Innovations", "partNumber" : "240107", "url" : "https://lastanvil.com/products/pulley-htd-5-mm", "mass" : 0.54 * ounce, "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T24_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 24, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 33.041 * millimeter, "teethHalfWidth" : 5.5 * millimeter, "halfWidth" : 7.25 * millimeter, "flange" : { "diameter" : 41.702 * millimeter, "thickness" : 1.375 * millimeter }, "faces" : [{ "diameter" : 20 * millimeter, "height" : 7.25 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.751 * millimeter }, "name" : "24T Pulley HTD 5mm - 9mm Wide", "vendor" : "Last Anvil Innovations", "partNumber" : "240108", "url" : "https://lastanvil.com/products/pulley-htd-5-mm", "mass" : 1.18 * ounce, "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T24_ALUMINUM_REINFORCED : {
                    PulleyWidth.MM_9 : { "teeth" : 24, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 33.041 * millimeter, "teethHalfWidth" : 5.5 * millimeter, "halfWidth" : 7.9375 * millimeter, "flange" : { "diameter" : 41.702 * millimeter, "thickness" : 2 * millimeter }, "faces" : [{ "diameter" : 19.05 * millimeter, "height" : 7.9375 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.751 * millimeter }, "name" : "24T Pulley RHTD 5mm", "vendor" : "Last Anvil Innovations", "partNumber" : "240328", "url" : "https://lastanvil.com/products/reinforced-htd-pulley-5mm", "mass" : 1.37 * ounce, "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T30_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 30, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 42.592 * millimeter, "teethHalfWidth" : 5.5 * millimeter, "halfWidth" : 7.25 * millimeter, "flange" : { "diameter" : 51.252 * millimeter, "thickness" : 1.375 * millimeter }, "faces" : [{ "diameter" : 20 * millimeter, "height" : 7.25 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.751 * millimeter }, "name" : "30T Pulley HTD 5mm - 9mm Wide", "vendor" : "Last Anvil Innovations", "partNumber" : "240109", "url" : "https://lastanvil.com/products/pulley-htd-5-mm", "mass" : 2.00 * ounce, "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T30_ALUMINUM_REINFORCED : {
                    PulleyWidth.MM_9 : { "teeth" : 30, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 42.592 * millimeter, "teethHalfWidth" : 5.5 * millimeter, "halfWidth" : 7.9375 * millimeter, "flange" : { "diameter" : 51.252 * millimeter, "thickness" : 2 * millimeter }, "faces" : [{ "diameter" : 19.05 * millimeter, "height" : 7.9375 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.751 * millimeter }, "name" : "30T Pulley RHTD 5mm", "vendor" : "Last Anvil Innovations", "partNumber" : "240329", "url" : "https://lastanvil.com/products/reinforced-htd-pulley-5mm", "mass" : 2.29 * ounce, "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T36_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 36, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 52.142 * millimeter, "teethHalfWidth" : 5.5 * millimeter, "halfWidth" : 7.25 * millimeter, "flange" : { "diameter" : 60.802 * millimeter, "thickness" : 1.375 * millimeter }, "faces" : [{ "diameter" : 20 * millimeter, "height" : 7.25 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.751 * millimeter }, "name" : "36T Pulley HTD 5mm - 9mm Wide", "vendor" : "Last Anvil Innovations", "partNumber" : "240110", "url" : "https://lastanvil.com/products/pulley-htd-5-mm", "mass" : 3.05 * ounce, "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T36_ALUMINUM_REINFORCED : {
                    PulleyWidth.MM_9 : { "teeth" : 36, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 52.142 * millimeter, "teethHalfWidth" : 5.5 * millimeter, "halfWidth" : 7.9375 * millimeter, "flange" : { "diameter" : 60.802 * millimeter, "thickness" : 2 * millimeter }, "faces" : [{ "diameter" : 19.05 * millimeter, "height" : 7.9375 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.751 * millimeter }, "name" : "36T Pulley RHTD 5mm", "vendor" : "Last Anvil Innovations", "partNumber" : "240330", "url" : "https://lastanvil.com/products/reinforced-htd-pulley-5mm", "mass" : 3.34 * ounce, "material" : "aluminum", "clear" : false }
                }
            }
        }
    },
    PulleyVendor.REV : {
        PulleyBelt.GT2_3MM : {
            PulleyBore.KEY_8MM : {
                PulleyTeeth.T16_ALUMINUM : {
                    PulleyWidth.MM_15 : { "teeth" : 16, "belt" : PulleyBelt.GT2_3MM, "rootDiameter" : 12.087 * millimeter, "teethHalfWidth" : 10.7 * millimeter, "halfWidth" : 12.7 * millimeter, "flange" : { "diameter" : 20 * millimeter, "thickness" : 1.5 * millimeter, "flatDiameter" : 17.9 * millimeter, "rise" : 0.35 * millimeter }, "faces" : [{ "diameter" : 11.6 * millimeter, "height" : 12.7 * millimeter }], "bore" : { "shape" : "keyed", "diameter" : 8 * millimeter, "keyWidth" : 2 * millimeter, "keyHeight" : 5 * millimeter }, "name" : "GT2 3mm NEO Pinion Pulley - 8mm Keyed - 16T", "vendor" : "REV Robotics", "partNumber" : "REV-21-1909", "url" : "https://www.revrobotics.com/neo-pinions/", "material" : "aluminum", "clear" : false }
                }
            },
            PulleyBore.RS550 : {
                PulleyTeeth.T12_ALUMINUM : {
                    PulleyWidth.MM_9 : { "teeth" : 12, "belt" : PulleyBelt.GT2_3MM, "rootDiameter" : 8.267 * millimeter, "teethHalfWidth" : 5.94 * millimeter, "tipDiameter" : 10.6 * millimeter, "halfWidth" : 7.9375 * millimeter, "flange" : { "diameter" : 15 * millimeter, "thickness" : 1.5 * millimeter, "flatDiameter" : 12.91 * millimeter, "rise" : 0.35 * millimeter }, "faces" : [{ "diameter" : 8 * millimeter, "height" : 7.9375 * millimeter }], "bore" : { "shape" : "round", "diameter" : 3.15 * millimeter }, "name" : "GT2 3mm 550 Motor Pinion Pulley - 12 Tooth", "vendor" : "REV Robotics", "partNumber" : "REV-21-1908", "url" : "https://www.revrobotics.com/550-motor-pinions/", "material" : "aluminum", "clear" : false }
                }
            }
        },
        PulleyBelt.RT25 : {
            PulleyBore.HEX_1_2 : {
                PulleyTeeth.T12_ALUMINUM : {
                    PulleyWidth.IN_1_2 : { "teeth" : 12, "belt" : PulleyBelt.RT25, "rootDiameter" : 18.312 * millimeter, "teethHalfWidth" : 7.144 * millimeter, "halfWidth" : 9.347 * millimeter, "flange" : { "diameter" : 26.188 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 24.14 * millimeter, "rise" : 0.297 * millimeter }, "faces" : [{ "diameter" : 16.5 * millimeter, "height" : 9.347 * millimeter }, { "diameter" : 17.55 * millimeter, "height" : 8.712 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.7 * millimeter }, "name" : "RT25 Aluminum Pulley - 1/2in Hex - 1/2in Width - 12 Tooth", "vendor" : "REV Robotics", "partNumber" : "REV-21-2201", "url" : "https://www.revrobotics.com/RT25-Pulleys/", "material" : "aluminum", "clear" : false }
                },
                PulleyTeeth.T16_ALUMINUM : {
                    PulleyWidth.IN_1_2 : { "teeth" : 16, "belt" : PulleyBelt.RT25, "rootDiameter" : 26.397 * millimeter, "teethHalfWidth" : 7.144 * millimeter, "halfWidth" : 9.347 * millimeter, "flange" : { "diameter" : 34.27 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 32.23 * millimeter, "rise" : 0.296 * millimeter }, "faces" : [{ "diameter" : 18.9 * millimeter, "height" : 9.347 * millimeter }, { "diameter" : 23.73 * millimeter, "height" : 8.712 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.7 * millimeter }, "name" : "RT25 Aluminum Pulley - 1/2in Hex - 1/2in Width - 16 Tooth", "vendor" : "REV Robotics", "partNumber" : "REV-21-2205", "url" : "https://www.revrobotics.com/RT25-Pulleys/", "material" : "aluminum", "clear" : false },
                    PulleyWidth.IN_1 : { "teeth" : 16, "belt" : PulleyBelt.RT25, "rootDiameter" : 26.397 * millimeter, "teethHalfWidth" : 13.494 * millimeter, "halfWidth" : 15.697 * millimeter, "flange" : { "diameter" : 34.27 * millimeter, "thickness" : 1 * millimeter, "flatDiameter" : 32.23 * millimeter, "rise" : 0.296 * millimeter }, "faces" : [{ "diameter" : 18.9 * millimeter, "height" : 15.697 * millimeter }, { "diameter" : 23.73 * millimeter, "height" : 15.062 * millimeter }], "bore" : { "shape" : "hex", "across" : 12.7 * millimeter }, "name" : "RT25 Aluminum Pulley - 1/2in Hex - 1in Width - 16 Tooth", "vendor" : "REV Robotics", "partNumber" : "REV-21-2206", "url" : "https://www.revrobotics.com/RT25-Pulleys/", "material" : "aluminum", "clear" : false }
                }
            },
            PulleyBore.MAX_SPLINE : {
                PulleyTeeth.T24_PLASTIC : {
                    PulleyWidth.IN_1_2 : { "teeth" : 24, "belt" : PulleyBelt.RT25, "rootDiameter" : 42.567 * millimeter, "teethHalfWidth" : 7.14375 * millimeter, "halfWidth" : 8.7312 * millimeter, "flange" : { "diameter" : 50.439 * millimeter, "thickness" : 1.5874999999999995 * millimeter }, "faces" : [], "bore" : { "shape" : "maxSpline" }, "name" : "RT25 Plastic Pulley Kit - MAXSpline - 24 Tooth", "vendor" : "REV Robotics", "partNumber" : "REV-25-2224", "url" : "https://www.revrobotics.com/RT25-Pulleys/", "mass" : 18 * gram, "material" : "nylon", "clear" : false },
                    PulleyWidth.IN_1 : { "teeth" : 24, "belt" : PulleyBelt.RT25, "rootDiameter" : 42.567 * millimeter, "teethHalfWidth" : 13.49375 * millimeter, "halfWidth" : 15.0813 * millimeter, "flange" : { "diameter" : 50.439 * millimeter, "thickness" : 1.5875000000000004 * millimeter }, "faces" : [], "bore" : { "shape" : "maxSpline" }, "name" : "RT25 Plastic Pulley Kit - MAXSpline - 24 Tooth", "vendor" : "REV Robotics", "partNumber" : "REV-25-2224", "url" : "https://www.revrobotics.com/RT25-Pulleys/", "mass" : 31 * gram, "material" : "nylon", "clear" : false }
                },
                PulleyTeeth.T32_PLASTIC : {
                    PulleyWidth.IN_1_2 : { "teeth" : 32, "belt" : PulleyBelt.RT25, "rootDiameter" : 58.737 * millimeter, "teethHalfWidth" : 7.14375 * millimeter, "halfWidth" : 8.7312 * millimeter, "flange" : { "diameter" : 66.609 * millimeter, "thickness" : 1.5874999999999995 * millimeter }, "faces" : [], "holes" : [{ "radius" : 25.4 * millimeter, "diameter" : 5 * millimeter, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree] }], "bore" : { "shape" : "maxSpline" }, "name" : "RT25 Plastic Pulley Kit - MAXSpline - 32 Tooth", "vendor" : "REV Robotics", "partNumber" : "REV-25-2236", "url" : "https://www.revrobotics.com/RT25-Pulleys/", "mass" : 38 * gram, "material" : "nylon", "clear" : false },
                    PulleyWidth.IN_1 : { "teeth" : 32, "belt" : PulleyBelt.RT25, "rootDiameter" : 58.737 * millimeter, "teethHalfWidth" : 13.49375 * millimeter, "halfWidth" : 15.0813 * millimeter, "flange" : { "diameter" : 66.609 * millimeter, "thickness" : 1.5875000000000004 * millimeter }, "faces" : [], "holes" : [{ "radius" : 25.4 * millimeter, "diameter" : 5 * millimeter, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree] }], "bore" : { "shape" : "maxSpline" }, "name" : "RT25 Plastic Pulley Kit - MAXSpline - 32 Tooth", "vendor" : "REV Robotics", "partNumber" : "REV-25-2236", "url" : "https://www.revrobotics.com/RT25-Pulleys/", "mass" : 64 * gram, "material" : "nylon", "clear" : false }
                },
                PulleyTeeth.T40_PLASTIC : {
                    PulleyWidth.IN_1_2 : { "teeth" : 40, "belt" : PulleyBelt.RT25, "rootDiameter" : 74.907 * millimeter, "teethHalfWidth" : 7.14375 * millimeter, "halfWidth" : 8.7312 * millimeter, "flange" : { "diameter" : 82.779 * millimeter, "thickness" : 1.5874999999999995 * millimeter }, "faces" : [], "holes" : [{ "radius" : 25.4 * millimeter, "diameter" : 5 * millimeter, "nutAcross" : 9.8 * millimeter, "nutFloor" : 3.651249999999999 * millimeter, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree] }, { "radius" : 28.398 * millimeter, "diameter" : 5 * millimeter, "nutAcross" : 9.8 * millimeter, "nutFloor" : 3.651249999999999 * millimeter, "angles" : [33.4349 * degree, 86.5651 * degree, 213.4349 * degree, 266.5651 * degree] }], "bore" : { "shape" : "maxSpline" }, "name" : "RT25 Plastic Pulley Kit - MAXSpline - 40 Tooth", "vendor" : "REV Robotics", "partNumber" : "REV-25-2248", "url" : "https://www.revrobotics.com/RT25-Pulleys/", "mass" : 62 * gram, "material" : "nylon", "clear" : false },
                    PulleyWidth.IN_1 : { "teeth" : 40, "belt" : PulleyBelt.RT25, "rootDiameter" : 74.907 * millimeter, "teethHalfWidth" : 13.49375 * millimeter, "halfWidth" : 15.0813 * millimeter, "flange" : { "diameter" : 82.779 * millimeter, "thickness" : 1.5875000000000004 * millimeter }, "faces" : [], "holes" : [{ "radius" : 25.4 * millimeter, "diameter" : 5 * millimeter, "nutAcross" : 9.8 * millimeter, "nutFloor" : 10.00125 * millimeter, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree] }, { "radius" : 28.398 * millimeter, "diameter" : 5 * millimeter, "nutAcross" : 9.8 * millimeter, "nutFloor" : 10.00125 * millimeter, "angles" : [33.4349 * degree, 86.5651 * degree, 213.4349 * degree, 266.5651 * degree] }], "bore" : { "shape" : "maxSpline" }, "name" : "RT25 Plastic Pulley Kit - MAXSpline - 40 Tooth", "vendor" : "REV Robotics", "partNumber" : "REV-25-2248", "url" : "https://www.revrobotics.com/RT25-Pulleys/", "mass" : 106 * gram, "material" : "nylon", "clear" : false }
                },
                PulleyTeeth.T48_PLASTIC : {
                    PulleyWidth.IN_1_2 : { "teeth" : 48, "belt" : PulleyBelt.RT25, "rootDiameter" : 91.077 * millimeter, "teethHalfWidth" : 7.14375 * millimeter, "halfWidth" : 8.7312 * millimeter, "flange" : { "diameter" : 98.95 * millimeter, "thickness" : 1.5874999999999995 * millimeter }, "faces" : [], "holes" : [{ "radius" : 25.4 * millimeter, "diameter" : 5 * millimeter, "nutAcross" : 9.8 * millimeter, "nutFloor" : 3.651249999999999 * millimeter, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree] }, { "radius" : 38.1 * millimeter, "diameter" : 5 * millimeter, "nutAcross" : 9.8 * millimeter, "nutFloor" : 3.651249999999999 * millimeter, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree] }, { "radius" : 28.398 * millimeter, "diameter" : 5 * millimeter, "nutAcross" : 9.8 * millimeter, "nutFloor" : 3.651249999999999 * millimeter, "angles" : [33.4349 * degree, 86.5651 * degree, 213.4349 * degree, 266.5651 * degree] }], "bore" : { "shape" : "maxSpline" }, "name" : "RT25 Plastic Pulley Kit - MAXSpline - 48 Tooth", "vendor" : "REV Robotics", "partNumber" : "REV-25-2260", "url" : "https://www.revrobotics.com/RT25-Pulleys/", "mass" : 86 * gram, "material" : "nylon", "clear" : false },
                    PulleyWidth.IN_1 : { "teeth" : 48, "belt" : PulleyBelt.RT25, "rootDiameter" : 91.077 * millimeter, "teethHalfWidth" : 13.49375 * millimeter, "halfWidth" : 15.0813 * millimeter, "flange" : { "diameter" : 98.95 * millimeter, "thickness" : 1.5875000000000004 * millimeter }, "faces" : [], "holes" : [{ "radius" : 25.4 * millimeter, "diameter" : 5 * millimeter, "nutAcross" : 9.8 * millimeter, "nutFloor" : 10.00125 * millimeter, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree] }, { "radius" : 38.1 * millimeter, "diameter" : 5 * millimeter, "nutAcross" : 9.8 * millimeter, "nutFloor" : 10.00125 * millimeter, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree] }, { "radius" : 28.398 * millimeter, "diameter" : 5 * millimeter, "nutAcross" : 9.8 * millimeter, "nutFloor" : 10.00125 * millimeter, "angles" : [33.4349 * degree, 86.5651 * degree, 213.4349 * degree, 266.5651 * degree] }], "bore" : { "shape" : "maxSpline" }, "name" : "RT25 Plastic Pulley Kit - MAXSpline - 48 Tooth", "vendor" : "REV Robotics", "partNumber" : "REV-25-2260", "url" : "https://www.revrobotics.com/RT25-Pulleys/", "mass" : 144 * gram, "material" : "nylon", "clear" : false }
                },
                PulleyTeeth.T56_PLASTIC : {
                    PulleyWidth.IN_1_2 : { "teeth" : 56, "belt" : PulleyBelt.RT25, "rootDiameter" : 107.247 * millimeter, "teethHalfWidth" : 7.14375 * millimeter, "halfWidth" : 8.7312 * millimeter, "flange" : { "diameter" : 115.12 * millimeter, "thickness" : 1.5874999999999995 * millimeter }, "faces" : [], "holes" : [{ "radius" : 25.4 * millimeter, "diameter" : 5 * millimeter, "nutAcross" : 9.8 * millimeter, "nutFloor" : 3.651249999999999 * millimeter, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree] }, { "radius" : 38.1 * millimeter, "diameter" : 5 * millimeter, "nutAcross" : 9.8 * millimeter, "nutFloor" : 3.651249999999999 * millimeter, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree] }, { "radius" : 28.398 * millimeter, "diameter" : 5 * millimeter, "nutAcross" : 9.8 * millimeter, "nutFloor" : 3.651249999999999 * millimeter, "angles" : [33.4349 * degree, 86.5651 * degree, 213.4349 * degree, 266.5651 * degree] }], "bore" : { "shape" : "maxSpline" }, "name" : "RT25 Plastic Pulley Kit - MAXSpline - 56 Tooth", "vendor" : "REV Robotics", "partNumber" : "REV-25-2272", "url" : "https://www.revrobotics.com/RT25-Pulleys/", "mass" : 108 * gram, "material" : "nylon", "clear" : false },
                    PulleyWidth.IN_1 : { "teeth" : 56, "belt" : PulleyBelt.RT25, "rootDiameter" : 107.247 * millimeter, "teethHalfWidth" : 13.49375 * millimeter, "halfWidth" : 15.0813 * millimeter, "flange" : { "diameter" : 115.12 * millimeter, "thickness" : 1.5875000000000004 * millimeter }, "faces" : [], "holes" : [{ "radius" : 25.4 * millimeter, "diameter" : 5 * millimeter, "nutAcross" : 9.8 * millimeter, "nutFloor" : 10.00125 * millimeter, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree] }, { "radius" : 38.1 * millimeter, "diameter" : 5 * millimeter, "nutAcross" : 9.8 * millimeter, "nutFloor" : 10.00125 * millimeter, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree] }, { "radius" : 28.398 * millimeter, "diameter" : 5 * millimeter, "nutAcross" : 9.8 * millimeter, "nutFloor" : 10.00125 * millimeter, "angles" : [33.4349 * degree, 86.5651 * degree, 213.4349 * degree, 266.5651 * degree] }], "bore" : { "shape" : "maxSpline" }, "name" : "RT25 Plastic Pulley Kit - MAXSpline - 56 Tooth", "vendor" : "REV Robotics", "partNumber" : "REV-25-2272", "url" : "https://www.revrobotics.com/RT25-Pulleys/", "mass" : 178 * gram, "material" : "nylon", "clear" : false }
                },
                PulleyTeeth.T64_PLASTIC : {
                    PulleyWidth.IN_1_2 : { "teeth" : 64, "belt" : PulleyBelt.RT25, "rootDiameter" : 123.418 * millimeter, "teethHalfWidth" : 7.14375 * millimeter, "halfWidth" : 8.7312 * millimeter, "flange" : { "diameter" : 131.29 * millimeter, "thickness" : 1.5874999999999995 * millimeter }, "faces" : [], "holes" : [{ "radius" : 25.4 * millimeter, "diameter" : 5 * millimeter, "nutAcross" : 9.8 * millimeter, "nutFloor" : 3.651249999999999 * millimeter, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree] }, { "radius" : 38.1 * millimeter, "diameter" : 5 * millimeter, "nutAcross" : 9.8 * millimeter, "nutFloor" : 3.651249999999999 * millimeter, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree] }, { "radius" : 50.8 * millimeter, "diameter" : 5 * millimeter, "nutAcross" : 9.8 * millimeter, "nutFloor" : 3.651249999999999 * millimeter, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree] }, { "radius" : 28.398 * millimeter, "diameter" : 5 * millimeter, "nutAcross" : 9.8 * millimeter, "nutFloor" : 3.651249999999999 * millimeter, "angles" : [33.4349 * degree, 86.5651 * degree, 213.4349 * degree, 266.5651 * degree] }], "bore" : { "shape" : "maxSpline" }, "name" : "RT25 Plastic Pulley Kit - MAXSpline - 64 Tooth", "vendor" : "REV Robotics", "partNumber" : "REV-25-2284", "url" : "https://www.revrobotics.com/RT25-Pulleys/", "mass" : 134 * gram, "material" : "nylon", "clear" : false },
                    PulleyWidth.IN_1 : { "teeth" : 64, "belt" : PulleyBelt.RT25, "rootDiameter" : 123.418 * millimeter, "teethHalfWidth" : 13.49375 * millimeter, "halfWidth" : 15.0813 * millimeter, "flange" : { "diameter" : 131.29 * millimeter, "thickness" : 1.5875000000000004 * millimeter }, "faces" : [], "holes" : [{ "radius" : 25.4 * millimeter, "diameter" : 5 * millimeter, "nutAcross" : 9.8 * millimeter, "nutFloor" : 10.00125 * millimeter, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree] }, { "radius" : 38.1 * millimeter, "diameter" : 5 * millimeter, "nutAcross" : 9.8 * millimeter, "nutFloor" : 10.00125 * millimeter, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree] }, { "radius" : 50.8 * millimeter, "diameter" : 5 * millimeter, "nutAcross" : 9.8 * millimeter, "nutFloor" : 10.00125 * millimeter, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree] }, { "radius" : 28.398 * millimeter, "diameter" : 5 * millimeter, "nutAcross" : 9.8 * millimeter, "nutFloor" : 10.00125 * millimeter, "angles" : [33.4349 * degree, 86.5651 * degree, 213.4349 * degree, 266.5651 * degree] }], "bore" : { "shape" : "maxSpline" }, "name" : "RT25 Plastic Pulley Kit - MAXSpline - 64 Tooth", "vendor" : "REV Robotics", "partNumber" : "REV-25-2284", "url" : "https://www.revrobotics.com/RT25-Pulleys/", "mass" : 225 * gram, "material" : "nylon", "clear" : false }
                }
            }
        }
    },
    PulleyVendor.TTB : {
        PulleyBelt.HTD_5MM : {
            PulleyBore.SPLINE_XS : {
                PulleyTeeth.T11_ALUMINUM : {
                    PulleyWidth.MM_18_5 : { "teeth" : 11, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 12.342 * millimeter, "teethHalfWidth" : 9.25 * millimeter, "halfWidth" : 10.838 * millimeter, "flange" : { "diameter" : 18.364 * millimeter, "thickness" : 1.588 * millimeter }, "faces" : [], "bore" : { "shape" : "splineXs" }, "name" : "18.5mm Wide 11 Tooth Spline XS Pulley", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0125", "url" : "https://www.thethriftybot.com/products/kraken-spline-pulleys", "material" : "aluminum", "clear" : false }
                }
            },
            PulleyBore.BEARING : {
                PulleyTeeth.T48_ALUMINUM : {
                    PulleyWidth.MM_18_5 : { "teeth" : 48, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 71.241 * millimeter, "teethHalfWidth" : 9.25 * millimeter, "halfWidth" : 11.345 * millimeter, "flange" : { "diameter" : 79.25 * millimeter, "thickness" : 2.095 * millimeter }, "faces" : [], "holes" : [{ "radius" : 23.8125 * millimeter, "diameter" : 5.106 * millimeter, "angles" : [0 * degree, 60 * degree, 120 * degree, 180 * degree, 240 * degree, 300 * degree] }, { "radius" : 25.4 * millimeter, "diameter" : 5.106 * millimeter, "angles" : [30 * degree, 90 * degree, 150 * degree, 210 * degree, 270 * degree, 330 * degree] }], "bore" : { "shape" : "round", "diameter" : 28.6 * millimeter }, "name" : "48 Tooth HTD Pulley - Bearing / Hub Bore", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0128", "url" : "https://www.thethriftybot.com/products/qty-1-48-tooth-htd-pulley-bearing-hub-bore", "material" : "aluminum", "clear" : false }
                }
            },
            PulleyBore.FALCON : {
                PulleyTeeth.T11_ALUMINUM : {
                    PulleyWidth.MM_18_5 : { "teeth" : 11, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 12.342 * millimeter, "teethHalfWidth" : 9.25 * millimeter, "halfWidth" : 10.838 * millimeter, "flange" : { "diameter" : 18.364 * millimeter, "thickness" : 1.588 * millimeter }, "faces" : [], "bore" : { "shape" : "falcon" }, "name" : "11 Tooth HTD Falcon Motor Output Pulley", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0062", "url" : "https://www.thethriftybot.com/products/qty-1-11-tooth-htd-falcon-motor-output-pulley", "material" : "aluminum", "clear" : false }
                }
            },
            PulleyBore.KEY_8MM : {
                PulleyTeeth.T11_ALUMINUM : {
                    PulleyWidth.MM_18_5 : { "teeth" : 11, "belt" : PulleyBelt.HTD_5MM, "rootDiameter" : 12.342 * millimeter, "teethHalfWidth" : 9.25 * millimeter, "halfWidth" : 10.838 * millimeter, "flange" : { "diameter" : 18.364 * millimeter, "thickness" : 1.588 * millimeter }, "faces" : [], "bore" : { "shape" : "keyed", "diameter" : 8.025 * millimeter, "keyWidth" : 2.108 * millimeter, "keyHeight" : 5.08 * millimeter }, "name" : "11 Tooth HTD 8mm Keyed Motor Output Pulley", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0061", "url" : "https://www.thethriftybot.com/products/qty-1-11-tooth-htd-8mm-keyed-motor-output-pulley", "material" : "aluminum", "clear" : false }
                }
            }
        }
    }
};

/** The pulleys without teeth each vendor makes, by vendor, type and length. */
export const PLAIN_PULLEYS = {
    PulleyVendor.WCP : {
        PlainPulleyType.BELT_IDLER : {
            PlainPulleyLength.IN_7_8 : { "length" : 0.875 * inch, "outline" : [vector(0.53125 * inch, 0 * inch), vector(0.53125 * inch, 0.0625 * inch), vector(0.366 * inch, 0.0625 * inch), vector(0.366 * inch, 0.8125 * inch), vector(0.53125 * inch, 0.8125 * inch), vector(0.53125 * inch, 0.875 * inch)], "across" : 0.502 * inch, "name" : ".732\" OD x .875\" WD Belt Idler Pulley (1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1472", "url" : "https://wcproducts.com/products/wcp-1472", "clear" : false }
        }
    },
    PulleyVendor.AM : {
        PlainPulleyType.WINCH_SPOOL : {
            PlainPulleyLength.IN_1_3_16 : { "length" : 1.1875 * inch, "outline" : [vector(0.315 * inch, 0 * inch), vector(0.375 * inch, 0.06 * inch), vector(0.375 * inch, 0.1875 * inch), vector(0.8125 * inch, 0.1875 * inch), vector(0.8125 * inch, 0.3125 * inch), vector(0.375 * inch, 0.3125 * inch), vector(0.375 * inch, 0.875 * inch), vector(0.8125 * inch, 0.875 * inch), vector(0.8125 * inch, 1 * inch), vector(0.375 * inch, 1 * inch), vector(0.375 * inch, 1.1275 * inch), vector(0.315 * inch, 1.1875 * inch)], "across" : 0.505 * inch, "holes" : { "circle" : 1.125 * inch, "diameter" : 0.25 * inch }, "name" : "Climber in a Box Winch Spool Pulley (1 Stage)", "vendor" : "AndyMark", "partNumber" : "am-4647_1500", "url" : "https://andymark.com/products/climber-in-a-box-winch-spool-pulley", "clear" : true },
            PlainPulleyLength.IN_1_11_16 : { "length" : 1.6875 * inch, "outline" : [vector(0.315 * inch, 0 * inch), vector(0.375 * inch, 0.06 * inch), vector(0.375 * inch, 0.1875 * inch), vector(0.8125 * inch, 0.1875 * inch), vector(0.8125 * inch, 0.3125 * inch), vector(0.375 * inch, 0.3125 * inch), vector(0.375 * inch, 1.375 * inch), vector(0.8125 * inch, 1.375 * inch), vector(0.8125 * inch, 1.5 * inch), vector(0.375 * inch, 1.5 * inch), vector(0.375 * inch, 1.6275 * inch), vector(0.315 * inch, 1.6875 * inch)], "across" : 0.505 * inch, "holes" : { "circle" : 1.125 * inch, "diameter" : 0.25 * inch }, "name" : "Climber in a Box Winch Spool Pulley (2 Stage)", "vendor" : "AndyMark", "partNumber" : "am-4647_2000", "url" : "https://andymark.com/products/climber-in-a-box-winch-spool-pulley", "clear" : true }
        }
    }
};
