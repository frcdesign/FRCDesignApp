FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/robotProperties.fs", version : "");

/* Generated from hardwareTables.ts by `fs gen` -- DO NOT EDIT */

export enum HardwareVendor
{
    annotation { "Name" : "Generic" }
    GENERIC,
    annotation { "Name" : "REV" }
    REV,
    annotation { "Name" : "WCP" }
    WCP,
    annotation { "Name" : "ThriftyBot" }
    THRIFTYBOT
}

export enum HardwareThread
{
    annotation { "Name" : "#10-32" }
    NO_10_32,
    annotation { "Name" : "1/4-20" }
    QUARTER_20,
    annotation { "Name" : "1/4-28" }
    QUARTER_28
}

export enum ThreadDirection
{
    annotation { "Name" : "Right-hand" }
    RIGHT,
    annotation { "Name" : "Left-hand" }
    LEFT
}

export enum ShaftEndScrewType
{
    annotation { "Name" : "V2" }
    V2,
    annotation { "Name" : "V1" }
    V1,
    annotation { "Name" : "Heavy duty" }
    HEAVY_DUTY,
    annotation { "Name" : "Standard" }
    STANDARD
}

export enum ShaftEndScrewLength
{
    annotation { "Name" : "1/4 in" }
    IN_0_25,
    annotation { "Name" : "1/2 in" }
    IN_0_5,
    annotation { "Name" : "1 in" }
    IN_1,
    annotation { "Name" : "1-1/4 in" }
    IN_1_25,
    annotation { "Name" : "1-1/2 in" }
    IN_1_5,
    annotation { "Name" : "1-3/4 in" }
    IN_1_75,
    annotation { "Name" : "2 in" }
    IN_2,
    annotation { "Name" : "2-3/4 in" }
    IN_2_75,
    annotation { "Name" : "3 in" }
    IN_3,
    annotation { "Name" : "3-3/4 in" }
    IN_3_75,
    annotation { "Name" : "4 in" }
    IN_4,
    annotation { "Name" : "5 in" }
    IN_5
}

export enum InsertType
{
    annotation { "Name" : "Heat set" }
    HEAT_SET,
    annotation { "Name" : "Screw to expand, front side" }
    EXPAND_FRONT,
    annotation { "Name" : "Screw to expand, back side" }
    EXPAND_BACK,
    annotation { "Name" : "Rivet nut" }
    RIVET_NUT
}

export enum TubeDiameter
{
    annotation { "Name" : "5/8 in" }
    IN_0_625,
    annotation { "Name" : "3/4 in" }
    IN_0_75,
    annotation { "Name" : "7/8 in" }
    IN_0_875,
    annotation { "Name" : "1-1/8 in" }
    IN_1_125
}

/** Each thread, as the fasteners' sizes give theirs. */
export const HARDWARE_THREADS = {
    HardwareThread.NO_10_32 : { "name" : "#10-32", "threadPitch" : inch / 32, "majorDiameter" : 0.19 * inch, "minorDiameter" : 0.1528 * inch, "tapDrillDiameter" : 0.159 * inch },
    HardwareThread.QUARTER_20 : { "name" : "1/4-20", "threadPitch" : inch / 20, "majorDiameter" : 0.25 * inch, "minorDiameter" : 0.1894 * inch, "tapDrillDiameter" : 0.201 * inch },
    HardwareThread.QUARTER_28 : { "name" : "1/4-28", "threadPitch" : inch / 28, "majorDiameter" : 0.25 * inch, "minorDiameter" : 0.2074 * inch, "tapDrillDiameter" : 0.213 * inch }
};

/** The shaft end screws, by vendor, type, and length. */
export const SHAFT_END_SCREWS = {
    HardwareVendor.REV : {
        ShaftEndScrewType.V2 : {
            ShaftEndScrewLength.IN_0_5 : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0, 0.15], [0.25, 0.15], [0.6693, 0.0394], [0.6693, 0.0295], [0.6103, 0, 0.652, 0.0086], [0.19, 0], [0.19, -0.4867], [0.1634, -0.5], [0, -0.5]]], "socket" : { "size" : 0.1562 * inch, "top" : 0.15 * inch, "depth" : 0.09 * inch }, "externalThread" : { "length" : 0.5 * inch, "shank" : 0.5 * inch, "threaded" : 0.5 * inch }, "name" : "#10-32 x 1/2 in Shaft End Screw (V2)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2805", "url" : "https://www.revrobotics.com/10-32-Shaft-End-Screws/", "material" : STEEL, "appearance" : BLACK },
            ShaftEndScrewLength.IN_1_25 : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0, 0.15], [0.25, 0.15], [0.6693, 0.0394], [0.6693, 0.0295], [0.6103, 0, 0.652, 0.0086], [0.19, 0], [0.19, -1.2367], [0.1634, -1.25], [0, -1.25]]], "socket" : { "size" : 0.1562 * inch, "top" : 0.15 * inch, "depth" : 0.09 * inch }, "externalThread" : { "length" : 1.25 * inch, "shank" : 1.25 * inch, "threaded" : 1.25 * inch }, "name" : "#10-32 x 1-1/4 in Shaft End Screw (V2)", "vendor" : "REV Robotics", "partNumber" : "REV-21-3738", "url" : "https://www.revrobotics.com/10-32-Shaft-End-Screws/", "material" : STEEL, "appearance" : BLACK },
            ShaftEndScrewLength.IN_1_75 : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0, 0.15], [0.25, 0.15], [0.6693, 0.0394], [0.6693, 0.0295], [0.6103, 0, 0.652, 0.0086], [0.19, 0], [0.19, -1.7367], [0.1634, -1.75], [0, -1.75]]], "socket" : { "size" : 0.1562 * inch, "top" : 0.15 * inch, "depth" : 0.09 * inch }, "externalThread" : { "length" : 1.75 * inch, "shank" : 1.75 * inch, "threaded" : 1 * inch }, "name" : "#10-32 x 1-3/4 in Shaft End Screw (V2)", "vendor" : "REV Robotics", "partNumber" : "REV-21-3739", "url" : "https://www.revrobotics.com/10-32-Shaft-End-Screws/", "material" : STEEL, "appearance" : BLACK },
            ShaftEndScrewLength.IN_2_75 : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0, 0.15], [0.25, 0.15], [0.6693, 0.0394], [0.6693, 0.0295], [0.6103, 0, 0.652, 0.0086], [0.19, 0], [0.19, -2.7367], [0.1634, -2.75], [0, -2.75]]], "socket" : { "size" : 0.1562 * inch, "top" : 0.15 * inch, "depth" : 0.09 * inch }, "externalThread" : { "length" : 2.75 * inch, "shank" : 2.75 * inch, "threaded" : 1 * inch }, "name" : "#10-32 x 2-3/4 in Shaft End Screw (V2)", "vendor" : "REV Robotics", "partNumber" : "REV-21-3740", "url" : "https://www.revrobotics.com/10-32-Shaft-End-Screws/", "material" : STEEL, "appearance" : BLACK },
            ShaftEndScrewLength.IN_3_75 : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0, 0.15], [0.25, 0.15], [0.6693, 0.0394], [0.6693, 0.0295], [0.6103, 0, 0.652, 0.0086], [0.19, 0], [0.19, -3.7367], [0.1634, -3.75], [0, -3.75]]], "socket" : { "size" : 0.1562 * inch, "top" : 0.15 * inch, "depth" : 0.09 * inch }, "externalThread" : { "length" : 3.75 * inch, "shank" : 3.75 * inch, "threaded" : 1 * inch }, "name" : "#10-32 x 3-3/4 in Shaft End Screw (V2)", "vendor" : "REV Robotics", "partNumber" : "REV-21-3741", "url" : "https://www.revrobotics.com/10-32-Shaft-End-Screws/", "material" : STEEL, "appearance" : BLACK }
        },
        ShaftEndScrewType.V1 : {
            ShaftEndScrewLength.IN_0_5 : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0, 0.101], [0.1898, 0.101], [0.3603, 0.0252, 0.2853, 0.0689], [0.625, 0.0252], [0.625, 0], [0.19, 0], [0.19, -0.4867], [0.1634, -0.5], [0, -0.5]]], "socket" : { "size" : 0.125 * inch, "top" : 0.101 * inch, "depth" : 0.0707 * inch }, "externalThread" : { "length" : 0.5 * inch, "shank" : 0.5 * inch, "threaded" : 0.5 * inch }, "name" : "#10-32 x 1/2 in Shaft End Screw (V1)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2056", "url" : "https://www.revrobotics.com/rev-21-2056/", "material" : STEEL, "appearance" : BLACK }
        }
    },
    HardwareVendor.WCP : {
        ShaftEndScrewType.HEAVY_DUTY : {
            ShaftEndScrewLength.IN_0_25 : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0, 0.118], [0.251, 0.118], [0.625, 0.0394], [0.625, 0.01], [0.605, 0, 0.6191, 0.0029], [0.19, 0], [0.19, -0.2367], [0.1634, -0.25], [0, -0.25]]], "socket" : { "size" : 0.125 * inch, "top" : 0.118 * inch, "depth" : 0.0786 * inch }, "externalThread" : { "length" : 0.25 * inch, "shank" : 0.25 * inch, "threaded" : 0.25 * inch }, "name" : "#10-32 x 1/4 in Shaft End Screw (Heavy duty)", "vendor" : "West Coast Products", "partNumber" : "WCP-2397", "url" : "https://wcproducts.com/products/wcp-2397", "material" : STEEL, "appearance" : BLACK },
            ShaftEndScrewLength.IN_0_5 : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0, 0.118], [0.251, 0.118], [0.625, 0.0394], [0.625, 0.01], [0.605, 0, 0.6191, 0.0029], [0.19, 0], [0.19, -0.4867], [0.1634, -0.5], [0, -0.5]]], "socket" : { "size" : 0.125 * inch, "top" : 0.118 * inch, "depth" : 0.0786 * inch }, "externalThread" : { "length" : 0.5 * inch, "shank" : 0.5 * inch, "threaded" : 0.5 * inch }, "name" : "#10-32 x 1/2 in Shaft End Screw (Heavy duty)", "vendor" : "West Coast Products", "partNumber" : "WCP-2398", "url" : "https://wcproducts.com/products/wcp-2398", "material" : STEEL, "appearance" : BLACK },
            ShaftEndScrewLength.IN_1 : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0, 0.118], [0.251, 0.118], [0.625, 0.0394], [0.625, 0.01], [0.605, 0, 0.6191, 0.0029], [0.19, 0], [0.19, -0.9867], [0.1634, -1], [0, -1]]], "socket" : { "size" : 0.125 * inch, "top" : 0.118 * inch, "depth" : 0.0786 * inch }, "externalThread" : { "length" : 1 * inch, "shank" : 1 * inch, "threaded" : 1 * inch }, "name" : "#10-32 x 1 in Shaft End Screw (Heavy duty)", "vendor" : "West Coast Products", "partNumber" : "WCP-2399", "url" : "https://wcproducts.com/products/wcp-2399", "material" : STEEL, "appearance" : BLACK },
            ShaftEndScrewLength.IN_1_5 : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0, 0.118], [0.251, 0.118], [0.625, 0.0394], [0.625, 0.01], [0.605, 0, 0.6191, 0.0029], [0.19, 0], [0.19, -1.4867], [0.1634, -1.5], [0, -1.5]]], "socket" : { "size" : 0.125 * inch, "top" : 0.118 * inch, "depth" : 0.0786 * inch }, "externalThread" : { "length" : 1.5 * inch, "shank" : 1.5 * inch, "threaded" : 1.5 * inch }, "name" : "#10-32 x 1-1/2 in Shaft End Screw (Heavy duty)", "vendor" : "West Coast Products", "partNumber" : "WCP-2400", "url" : "https://wcproducts.com/products/wcp-2400", "material" : STEEL, "appearance" : BLACK },
            ShaftEndScrewLength.IN_2 : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0, 0.118], [0.251, 0.118], [0.625, 0.0394], [0.625, 0.01], [0.605, 0, 0.6191, 0.0029], [0.19, 0], [0.19, -1.9867], [0.1634, -2], [0, -2]]], "socket" : { "size" : 0.125 * inch, "top" : 0.118 * inch, "depth" : 0.0786 * inch }, "externalThread" : { "length" : 2 * inch, "shank" : 2 * inch, "threaded" : 1 * inch }, "name" : "#10-32 x 2 in Shaft End Screw (Heavy duty)", "vendor" : "West Coast Products", "partNumber" : "WCP-2401", "url" : "https://wcproducts.com/products/wcp-2401", "material" : STEEL, "appearance" : BLACK },
            ShaftEndScrewLength.IN_3 : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0, 0.118], [0.251, 0.118], [0.625, 0.0394], [0.625, 0.01], [0.605, 0, 0.6191, 0.0029], [0.19, 0], [0.19, -2.9867], [0.1634, -3], [0, -3]]], "socket" : { "size" : 0.125 * inch, "top" : 0.118 * inch, "depth" : 0.0786 * inch }, "externalThread" : { "length" : 3 * inch, "shank" : 3 * inch, "threaded" : 1 * inch }, "name" : "#10-32 x 3 in Shaft End Screw (Heavy duty)", "vendor" : "West Coast Products", "partNumber" : "WCP-2402", "url" : "https://wcproducts.com/products/wcp-2402", "material" : STEEL, "appearance" : BLACK },
            ShaftEndScrewLength.IN_4 : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0, 0.118], [0.251, 0.118], [0.625, 0.0394], [0.625, 0.01], [0.605, 0, 0.6191, 0.0029], [0.19, 0], [0.19, -3.9867], [0.1634, -4], [0, -4]]], "socket" : { "size" : 0.125 * inch, "top" : 0.118 * inch, "depth" : 0.0786 * inch }, "externalThread" : { "length" : 4 * inch, "shank" : 4 * inch, "threaded" : 1 * inch }, "name" : "#10-32 x 4 in Shaft End Screw (Heavy duty)", "vendor" : "West Coast Products", "partNumber" : "WCP-2403", "url" : "https://wcproducts.com/products/wcp-2403", "material" : STEEL, "appearance" : BLACK },
            ShaftEndScrewLength.IN_5 : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0, 0.118], [0.251, 0.118], [0.625, 0.0394], [0.625, 0.01], [0.605, 0, 0.6191, 0.0029], [0.19, 0], [0.19, -4.9867], [0.1634, -5], [0, -5]]], "socket" : { "size" : 0.125 * inch, "top" : 0.118 * inch, "depth" : 0.0786 * inch }, "externalThread" : { "length" : 5 * inch, "shank" : 5 * inch, "threaded" : 1 * inch }, "name" : "#10-32 x 5 in Shaft End Screw (Heavy duty)", "vendor" : "West Coast Products", "partNumber" : "WCP-2404", "url" : "https://wcproducts.com/products/wcp-2404", "material" : STEEL, "appearance" : BLACK }
        },
        ShaftEndScrewType.STANDARD : {
            ShaftEndScrewLength.IN_0_25 : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0, 0.118], [0.1897, 0.118], [0.3518, 0.0394, 0.282, 0.0845], [0.625, 0.0394], [0.625, 0], [0.19, 0], [0.19, -0.2367], [0.1634, -0.25], [0, -0.25]]], "socket" : { "size" : 0.125 * inch, "top" : 0.118 * inch, "depth" : 0.0787 * inch }, "externalThread" : { "length" : 0.25 * inch, "shank" : 0.25 * inch, "threaded" : 0.25 * inch }, "name" : "#10-32 x 1/4 in Shaft End Screw (Standard)", "vendor" : "West Coast Products", "partNumber" : "WCP-1740", "url" : "https://wcproducts.com/products/wcp-1740", "material" : STEEL, "appearance" : BLACK },
            ShaftEndScrewLength.IN_0_5 : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0, 0.118], [0.1897, 0.118], [0.3518, 0.0394, 0.282, 0.0845], [0.625, 0.0394], [0.625, 0], [0.19, 0], [0.19, -0.4867], [0.1634, -0.5], [0, -0.5]]], "socket" : { "size" : 0.125 * inch, "top" : 0.118 * inch, "depth" : 0.0787 * inch }, "externalThread" : { "length" : 0.5 * inch, "shank" : 0.5 * inch, "threaded" : 0.5 * inch }, "name" : "#10-32 x 1/2 in Shaft End Screw (Standard)", "vendor" : "West Coast Products", "partNumber" : "WCP-0571", "url" : "https://wcproducts.com/products/wcp-0571", "material" : STEEL, "appearance" : BLACK }
        }
    }
};

/** The threaded inserts, by vendor, type, and thread. */
export const INSERTS = {
    HardwareVendor.WCP : {
        InsertType.HEAT_SET : {
            HardwareThread.NO_10_32 : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0.199, 0], [0.297, 0], [0.297, -0.01], [0.277, -0.01], [0.277, -0.097], [0.251, -0.097], [0.251, -0.14], [0.277, -0.14], [0.277, -0.214], [0.251, -0.227], [0.251, -0.273], [0.277, -0.273], [0.251, -0.286], [0.251, -0.362], [0.277, -0.362], [0.251, -0.375], [0.199, -0.375], [0.159, -0.355], [0.159, -0.02]]], "internalThread" : { "bottom" : -0.355 * inch, "length" : 0.335 * inch }, "bottom" : -0.375 * inch, "name" : "#10-32 x 3/8 in Heat Set Insert", "vendor" : "West Coast Products", "partNumber" : "WCP-0297", "url" : "https://wcproducts.com/products/wcp-0297", "material" : BRASS, "appearance" : BRASS_YELLOW }
        },
        InsertType.EXPAND_FRONT : {
            HardwareThread.NO_10_32 : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0.199, 0.04], [0.3121, 0.04], [0.3121, 0], [0.25, 0], [0.25, -0.0787], [0.262, -0.0787], [0.262, -0.315], [0.222, -0.335], [0.159, -0.335], [0.159, 0.02]]], "slot" : { "width" : 0.0394 * inch, "bottom" : -0.335 * inch, "top" : -0.0787 * inch }, "internalThread" : { "bottom" : -0.335 * inch, "length" : 0.355 * inch }, "top" : 0.04 * inch, "bottom" : -0.335 * inch, "name" : "#10-32 x 3/8 in Front Side Screw to Expand Insert", "vendor" : "West Coast Products", "partNumber" : "WCP-0470", "url" : "https://wcproducts.com/products/wcp-0470", "material" : BRASS, "appearance" : BRASS_YELLOW }
        },
        InsertType.EXPAND_BACK : {
            HardwareThread.NO_10_32 : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0.159, 0.04], [0.3121, 0.04], [0.3121, 0], [0.25, 0], [0.25, -0.03], [0.262, -0.03], [0.262, -0.2503], [0.25, -0.2563], [0.25, -0.315], [0.2269, -0.335], [0.199, -0.335], [0.159, -0.315]]], "slot" : { "width" : 0.0394 * inch, "bottom" : -0.285 * inch, "top" : -0.03 * inch }, "internalThread" : { "bottom" : -0.315 * inch, "length" : 0.355 * inch }, "top" : 0.04 * inch, "bottom" : -0.335 * inch, "name" : "#10-32 x 3/8 in Back Side Screw to Expand Insert", "vendor" : "West Coast Products", "partNumber" : "WCP-0469", "url" : "https://wcproducts.com/products/wcp-0469", "material" : BRASS, "appearance" : BRASS_YELLOW }
        },
        InsertType.RIVET_NUT : {
            HardwareThread.NO_10_32 : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0.253, 0.03], [0.3507, 0.03], [0.415, 0.015], [0.415, 0], [0.2963, 0], [0.2963, -0.54], [0.2163, -0.58], [0.159, -0.58], [0.159, -0.247], [0.253, -0.2]]], "internalThread" : { "bottom" : -0.58 * inch, "length" : 0.333 * inch }, "top" : 0.03 * inch, "bottom" : -0.58 * inch, "name" : "#10-32 Rivet Nut (0.020 to 0.165 in grip)", "vendor" : "West Coast Products", "partNumber" : "WCP-0305", "url" : "https://wcproducts.com/products/wcp-0305", "material" : STEEL, "appearance" : ZINC_COATED_STEEL },
            HardwareThread.QUARTER_20 : { "thread" : HardwareThread.QUARTER_20, "outlines" : [[[0.35, 0.03], [0.4357, 0.03], [0.5, 0.015], [0.5, 0], [0.39, 0], [0.39, -0.54], [0.31, -0.58], [0.201, -0.58], [0.201, -0.2745], [0.35, -0.2]]], "internalThread" : { "bottom" : -0.58 * inch, "length" : 0.3055 * inch }, "top" : 0.03 * inch, "bottom" : -0.58 * inch, "name" : "1/4-20 Rivet Nut (0.020 to 0.165 in grip)", "vendor" : "West Coast Products", "partNumber" : "WCP-0306", "url" : "https://wcproducts.com/products/wcp-0306", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
        }
    },
    HardwareVendor.THRIFTYBOT : {
        InsertType.EXPAND_FRONT : {
            HardwareThread.NO_10_32 : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0.1963, 0.04], [0.307, 0.04], [0.312, 0.0375], [0.312, 0.0025], [0.307, 0], [0.25, 0], [0.25, -0.0256], [0.257, -0.0256], [0.262, -0.0281], [0.262, -0.324], [0.254, -0.335], [0.1963, -0.335], [0.159, -0.3164], [0.159, 0.0214]]], "slot" : { "width" : 0.0394 * inch, "bottom" : -0.335 * inch, "top" : -0.0537 * inch }, "internalThread" : { "bottom" : -0.3164 * inch, "length" : 0.3378 * inch }, "top" : 0.04 * inch, "bottom" : -0.335 * inch, "name" : "#10-32 x 3/8 in Front Side Screw to Expand Insert", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0074", "url" : "https://www.thethriftybot.com/products/qty-25-10-32-brass-flanged-screw-to-expand-inserts-for-plastic", "material" : BRASS, "appearance" : BRASS_YELLOW }
        }
    }
};

/** The tube nuts, by vendor, thread, the inside diameter of the tube they press into, and their thread's direction. */
export const TUBE_NUTS = {
    HardwareVendor.REV : {
        HardwareThread.NO_10_32 : {
            TubeDiameter.IN_0_625 : {
                ThreadDirection.RIGHT : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0.159, -0.0229], [0.4, -0.0229], [0.4, -0.6056], [0.159, -0.6056]], [[0.209, -0.5764], [0.46, -0.5764], [0.75, -0.5169], [0.7135, -0.4984], [0.46, -0.5504], [0.209, -0.5504]], [[0.209, -0.078], [0.46, -0.078], [0.75, -0.0185], [0.7135, 0], [0.46, -0.052], [0.209, -0.052]]], "petals" : { "count" : 6, "slotWidth" : 0.0833 * inch, "radius" : 0.3025 * inch }, "internalThread" : { "bottom" : -0.6056 * inch, "length" : 0.5827 * inch }, "bottom" : -0.6056 * inch, "name" : "#10-32 Tube Nut (5/8 in ID tube)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2382", "url" : "https://www.revrobotics.com/Tube-Nuts-for-3/4in-Dead-Axle-Tube/", "material" : STEEL, "appearance" : ZINC_COATED_STEEL },
                ThreadDirection.LEFT : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0.159, -0.0229], [0.4, -0.0229], [0.4, -0.6056], [0.159, -0.6056]], [[0.209, -0.5764], [0.46, -0.5764], [0.75, -0.5169], [0.7135, -0.4984], [0.46, -0.5504], [0.209, -0.5504]], [[0.209, -0.078], [0.46, -0.078], [0.75, -0.0185], [0.7135, 0], [0.46, -0.052], [0.209, -0.052]]], "petals" : { "count" : 6, "slotWidth" : 0.0833 * inch, "radius" : 0.3025 * inch }, "internalThread" : { "bottom" : -0.6056 * inch, "length" : 0.5827 * inch }, "bottom" : -0.6056 * inch, "name" : "#10-32 Tube Nut (5/8 in ID tube, left-hand)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2383", "url" : "https://www.revrobotics.com/Tube-Nuts-for-3/4in-Dead-Axle-Tube/", "material" : STEEL, "appearance" : BLACK }
            }
        }
    },
    HardwareVendor.WCP : {
        HardwareThread.NO_10_32 : {
            TubeDiameter.IN_0_625 : {
                ThreadDirection.RIGHT : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0.179, -0.0329], [0.47, -0.0329], [0.47, -0.4266], [0.179, -0.4266], [0.159, -0.4166], [0.159, -0.0429]], [[0.209, -0.407], [0.47, -0.407], [0.6496, -0.3334], [0.5986, -0.3283], [0.47, -0.381], [0.209, -0.381]], [[0.209, -0.0787], [0.47, -0.0787], [0.6496, -0.0051], [0.5986, 0], [0.47, -0.0527], [0.209, -0.0527]]], "petals" : { "count" : 6, "slotWidth" : 0.0787 * inch, "radius" : 0.2854 * inch }, "internalThread" : { "bottom" : -0.4166 * inch, "length" : 0.3737 * inch }, "bottom" : -0.4266 * inch, "name" : "#10-32 Tube Nut (5/8 in ID tube)", "vendor" : "West Coast Products", "partNumber" : "WCP-1187", "url" : "https://wcproducts.com/products/wcp-1187", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
            },
            TubeDiameter.IN_0_75 : {
                ThreadDirection.RIGHT : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0.179, -0.0133], [0.47, -0.0133], [0.47, -0.407], [0.179, -0.407], [0.159, -0.397], [0.159, -0.0233]], [[0.209, -0.3873], [0.5512, -0.3873], [0.82, -0.3507], [0.7936, -0.3283], [0.5512, -0.3613], [0.209, -0.3613]], [[0.209, -0.059], [0.5512, -0.059], [0.82, -0.0224], [0.7936, 0], [0.5512, -0.033], [0.209, -0.033]]], "petals" : { "count" : 6, "slotWidth" : 0.0787 * inch, "radius" : 0.3509 * inch }, "internalThread" : { "bottom" : -0.397 * inch, "length" : 0.3737 * inch }, "bottom" : -0.407 * inch, "name" : "#10-32 Tube Nut (3/4 in ID tube)", "vendor" : "West Coast Products", "partNumber" : "WCP-1188", "url" : "https://wcproducts.com/products/wcp-1188", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
            },
            TubeDiameter.IN_0_875 : {
                ThreadDirection.RIGHT : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0.179, -0.0133], [0.47, -0.0133], [0.47, -0.407], [0.179, -0.407], [0.159, -0.397], [0.159, -0.0233]], [[0.209, -0.3874], [0.5512, -0.3874], [0.9, -0.3523], [0.8799, -0.3283], [0.5512, -0.3614], [0.209, -0.3614]], [[0.209, -0.0591], [0.5512, -0.0591], [0.9, -0.024], [0.8799, 0], [0.5512, -0.0331], [0.209, -0.0331]]], "petals" : { "count" : 6, "slotWidth" : 0.0787 * inch, "radius" : 0.3713 * inch }, "internalThread" : { "bottom" : -0.397 * inch, "length" : 0.3737 * inch }, "bottom" : -0.407 * inch, "name" : "#10-32 Tube Nut (7/8 in ID tube)", "vendor" : "West Coast Products", "partNumber" : "WCP-1189", "url" : "https://wcproducts.com/products/wcp-1189", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
            },
            TubeDiameter.IN_1_125 : {
                ThreadDirection.RIGHT : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0.179, -0.0323], [0.47, -0.0323], [0.47, -0.426], [0.179, -0.426], [0.159, -0.416], [0.159, -0.0423]], [[0.209, -0.4063], [0.7086, -0.4063], [1.18, -0.3516], [1.1571, -0.3283], [0.7086, -0.3803], [0.209, -0.3803]], [[0.209, -0.078], [0.7086, -0.078], [1.18, -0.0233], [1.1571, 0], [0.7086, -0.052], [0.209, -0.052]]], "petals" : { "count" : 6, "slotWidth" : 0.084 * inch, "radius" : 0.4722 * inch }, "internalThread" : { "bottom" : -0.416 * inch, "length" : 0.3737 * inch }, "bottom" : -0.426 * inch, "name" : "#10-32 Tube Nut (1-1/8 in ID tube)", "vendor" : "West Coast Products", "partNumber" : "WCP-1190", "url" : "https://wcproducts.com/products/wcp-1190", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
            }
        },
        HardwareThread.QUARTER_20 : {
            TubeDiameter.IN_0_625 : {
                ThreadDirection.RIGHT : { "thread" : HardwareThread.QUARTER_20, "outlines" : [[[0.221, -0.0329], [0.47, -0.0329], [0.47, -0.4266], [0.221, -0.4266], [0.201, -0.4166], [0.201, -0.0429]], [[0.251, -0.407], [0.47, -0.407], [0.6496, -0.3334], [0.5986, -0.3283], [0.47, -0.381], [0.251, -0.381]], [[0.251, -0.0787], [0.47, -0.0787], [0.6496, -0.0051], [0.5986, 0], [0.47, -0.0527], [0.251, -0.0527]]], "petals" : { "count" : 6, "slotWidth" : 0.0787 * inch, "radius" : 0.2854 * inch }, "internalThread" : { "bottom" : -0.4166 * inch, "length" : 0.3737 * inch }, "bottom" : -0.4266 * inch, "name" : "1/4-20 Tube Nut (5/8 in ID tube)", "vendor" : "West Coast Products", "partNumber" : "WCP-0428", "url" : "https://wcproducts.com/products/wcp-0428", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
            },
            TubeDiameter.IN_0_75 : {
                ThreadDirection.RIGHT : { "thread" : HardwareThread.QUARTER_20, "outlines" : [[[0.221, -0.0133], [0.47, -0.0133], [0.47, -0.407], [0.221, -0.407], [0.201, -0.397], [0.201, -0.0233]], [[0.251, -0.3873], [0.5512, -0.3873], [0.82, -0.3507], [0.7936, -0.3283], [0.5512, -0.3613], [0.251, -0.3613]], [[0.251, -0.059], [0.5512, -0.059], [0.82, -0.0224], [0.7936, 0], [0.5512, -0.033], [0.251, -0.033]]], "petals" : { "count" : 6, "slotWidth" : 0.0787 * inch, "radius" : 0.3509 * inch }, "internalThread" : { "bottom" : -0.397 * inch, "length" : 0.3737 * inch }, "bottom" : -0.407 * inch, "name" : "1/4-20 Tube Nut (3/4 in ID tube)", "vendor" : "West Coast Products", "partNumber" : "WCP-0429", "url" : "https://wcproducts.com/products/wcp-0429", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
            },
            TubeDiameter.IN_0_875 : {
                ThreadDirection.RIGHT : { "thread" : HardwareThread.QUARTER_20, "outlines" : [[[0.221, -0.0133], [0.47, -0.0133], [0.47, -0.407], [0.221, -0.407], [0.201, -0.397], [0.201, -0.0233]], [[0.251, -0.3874], [0.5512, -0.3874], [0.9, -0.3523], [0.8799, -0.3283], [0.5512, -0.3614], [0.251, -0.3614]], [[0.251, -0.0591], [0.5512, -0.0591], [0.9, -0.024], [0.8799, 0], [0.5512, -0.0331], [0.251, -0.0331]]], "petals" : { "count" : 6, "slotWidth" : 0.0787 * inch, "radius" : 0.3713 * inch }, "internalThread" : { "bottom" : -0.397 * inch, "length" : 0.3737 * inch }, "bottom" : -0.407 * inch, "name" : "1/4-20 Tube Nut (7/8 in ID tube)", "vendor" : "West Coast Products", "partNumber" : "WCP-0430", "url" : "https://wcproducts.com/products/wcp-0430", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
            },
            TubeDiameter.IN_1_125 : {
                ThreadDirection.RIGHT : { "thread" : HardwareThread.QUARTER_20, "outlines" : [[[0.221, -0.0323], [0.47, -0.0323], [0.47, -0.426], [0.221, -0.426], [0.201, -0.416], [0.201, -0.0423]], [[0.251, -0.4063], [0.7086, -0.4063], [1.18, -0.3516], [1.1571, -0.3283], [0.7086, -0.3803], [0.251, -0.3803]], [[0.251, -0.078], [0.7086, -0.078], [1.18, -0.0233], [1.1571, 0], [0.7086, -0.052], [0.251, -0.052]]], "petals" : { "count" : 6, "slotWidth" : 0.084 * inch, "radius" : 0.4722 * inch }, "internalThread" : { "bottom" : -0.416 * inch, "length" : 0.3737 * inch }, "bottom" : -0.426 * inch, "name" : "1/4-20 Tube Nut (1-1/8 in ID tube)", "vendor" : "West Coast Products", "partNumber" : "WCP-0431", "url" : "https://wcproducts.com/products/wcp-0431", "material" : STEEL, "appearance" : ZINC_COATED_STEEL }
            }
        }
    }
};

/** The rod ends, by vendor, thread, and their thread's direction. */
export const ROD_ENDS = {
    HardwareVendor.REV : {
        HardwareThread.NO_10_32 : {
            ThreadDirection.RIGHT : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0, 0.8125], [0.625, 0.5, 0.4419, 0.721], [0.4261, 0.2714, 0.5731, 0.3753], [0.19, 0, 0.2516, 0.148], [0.19, -0.7367], [0.1634, -0.75], [0, -0.75]]], "eye" : { "center" : 0.5 * inch, "thickness" : 0.2344 * inch }, "ball" : { "diameter" : 0.4374 * inch, "width" : 0.3125 * inch, "bore" : 0.1969 * inch }, "externalThread" : { "length" : 0.75 * inch, "shank" : 0.75 * inch, "threaded" : 0.75 * inch }, "name" : "#10-32 Male Rod End (Right-hand)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2596", "url" : "https://www.revrobotics.com/10-32-Ball-Joint-Rod-Ends/", "material" : STEEL, "appearance" : STEEL_GRAY },
            ThreadDirection.LEFT : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0, 0.8125], [0.625, 0.5, 0.4419, 0.721], [0.4261, 0.2714, 0.5731, 0.3753], [0.19, 0, 0.2516, 0.148], [0.19, -0.7367], [0.1634, -0.75], [0, -0.75]]], "eye" : { "center" : 0.5 * inch, "thickness" : 0.2344 * inch }, "ball" : { "diameter" : 0.4374 * inch, "width" : 0.3125 * inch, "bore" : 0.1969 * inch }, "externalThread" : { "length" : 0.75 * inch, "shank" : 0.75 * inch, "threaded" : 0.75 * inch }, "name" : "#10-32 Male Rod End (Left-hand)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2597", "url" : "https://www.revrobotics.com/10-32-Ball-Joint-Rod-Ends/", "material" : STEEL, "appearance" : STEEL_GRAY }
        }
    },
    HardwareVendor.WCP : {
        HardwareThread.NO_10_32 : {
            ThreadDirection.RIGHT : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0, 0.7091], [0.406, 0.7091], [0.406, 0], [0.159, 0], [0.159, 0.5], [0, 0.5]]], "plate" : [[0, 1.375], [0.625, 1.0625, 0.4419, 1.2835], [0.4068, 0.8253, 0.5678, 0.9319], [0.3, 0.7091, 0.328, 0.773], [0.3, 0.6091], [0, 0.6091]], "eye" : { "center" : 1.0625 * inch, "thickness" : 0.25 * inch, "bodyFlats" : 0.312 * inch }, "ball" : { "diameter" : 0.437 * inch, "width" : 0.3125 * inch, "bore" : 0.1875 * inch }, "internalThread" : { "bottom" : 0 * inch, "length" : 0.5 * inch }, "name" : "#10-32 Female Rod End", "vendor" : "West Coast Products", "partNumber" : "WCP-0019", "url" : "https://wcproducts.com/products/wcp-0019", "material" : ALUMINUM, "appearance" : BLACK }
        },
        HardwareThread.QUARTER_28 : {
            ThreadDirection.RIGHT : { "thread" : HardwareThread.QUARTER_28, "outlines" : [[[0, 0.8755], [0.469, 0.8755], [0.469, 0], [0.213, 0], [0.213, 0.6875], [0, 0.6875]]], "plate" : [[0, 1.6875], [0.75, 1.3125, 0.5303, 1.5777], [0.5009, 1.0334, 0.6849, 1.1597], [0.36, 0.8755, 0.3968, 0.962], [0.36, 0.7755], [0, 0.7755]], "eye" : { "center" : 1.3125 * inch, "thickness" : 0.2812 * inch, "bodyFlats" : 0.375 * inch }, "ball" : { "diameter" : 0.5 * inch, "width" : 0.375 * inch, "bore" : 0.25 * inch }, "internalThread" : { "bottom" : 0 * inch, "length" : 0.6875 * inch }, "name" : "1/4-28 Female Rod End", "vendor" : "West Coast Products", "partNumber" : "WCP-0020", "url" : "https://wcproducts.com/products/wcp-0020", "material" : ALUMINUM, "appearance" : BLACK }
        }
    }
};

/** The cam followers, by vendor and thread. */
export const CAM_FOLLOWERS = {
    HardwareVendor.GENERIC : {
        HardwareThread.NO_10_32 : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0, 0.4687], [0.565, 0.4687], [0.625, 0.4387, 0.6074, 0.4599], [0.625, 0.0612], [0.565, 0.0312, 0.6074, 0.04], [0.5313, 0.0312], [0.5313, 0.0098], [0.5116, 0], [0.248, 0], [0.248, -0.3027], [0.2283, -0.3125], [0.142, -0.3125], [0.142, -0.3716], [0.144, -0.3716], [0.19, -0.3946], [0.19, -0.6742], [0.1634, -0.6875], [0, -0.6875]]], "socket" : { "size" : 0.125 * inch, "top" : 0.4687 * inch, "depth" : 0.088 * inch }, "externalThread" : { "length" : 0.6875 * inch, "shank" : 0.2929 * inch, "threaded" : 0.2929 * inch }, "name" : "5/8 in OD Cam Follower (#10-32 x 11/16 in)", "material" : STEEL, "appearance" : BLACK },
        HardwareThread.QUARTER_28 : { "thread" : HardwareThread.QUARTER_28, "outlines" : [[[0, 0.47], [0.565, 0.47], [0.625, 0.44, 0.6074, 0.4612], [0.625, 0.0625], [0.565, 0.0325, 0.6074, 0.0413], [0.5313, 0.0325], [0.5313, 0.0098], [0.5116, 0], [0.25, 0], [0.25, -0.7325], [0.215, -0.75], [0, -0.75]]], "socket" : { "size" : 0.125 * inch, "top" : 0.47 * inch, "depth" : 0.088 * inch }, "externalThread" : { "length" : 0.75 * inch, "shank" : 0.75 * inch, "threaded" : 0.3125 * inch }, "name" : "5/8 in OD Cam Follower (1/4-28 x 3/4 in)", "material" : STEEL, "appearance" : BLACK }
    },
    HardwareVendor.WCP : {
        HardwareThread.NO_10_32 : { "thread" : HardwareThread.NO_10_32, "outlines" : [[[0, 0.4687], [0.565, 0.4687], [0.625, 0.4387, 0.6074, 0.4599], [0.625, 0.0612], [0.565, 0.0312, 0.6074, 0.04], [0.5313, 0.0312], [0.5313, 0.0098], [0.5116, 0], [0.248, 0], [0.248, -0.3027], [0.2283, -0.3125], [0.142, -0.3125], [0.142, -0.3716], [0.144, -0.3716], [0.19, -0.3946], [0.19, -0.6742], [0.1634, -0.6875], [0, -0.6875]]], "socket" : { "size" : 0.125 * inch, "top" : 0.4687 * inch, "depth" : 0.088 * inch }, "externalThread" : { "length" : 0.6875 * inch, "shank" : 0.2929 * inch, "threaded" : 0.2929 * inch }, "name" : "5/8 in OD Cam Follower (#10-32 x 11/16 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-2073", "url" : "https://wcproducts.com/products/wcp-2073", "material" : STEEL, "appearance" : BLACK }
    }
};
