FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/robotProperties.fs", version : "");

/* Generated from tubePlugTables.ts by `fs gen` -- DO NOT EDIT */

export enum TubePlugVendor
{
    annotation { "Name" : "WCP" }
    WCP,
    annotation { "Name" : "REV" }
    REV,
    annotation { "Name" : "ThriftyBot" }
    THRIFTYBOT,
    annotation { "Name" : "Swyft" }
    SWYFT,
    annotation { "Name" : "SDS" }
    SDS,
    annotation { "Name" : "LAI" }
    LAI
}

export enum TubePlugDimensions
{
    annotation { "Name" : "1 x 1 in" }
    TUBE_1X1,
    annotation { "Name" : "2 x 1 in" }
    TUBE_2X1,
    annotation { "Name" : "1.5 x 1.5 in" }
    TUBE_1_5X1_5,
    annotation { "Name" : "2 x 2 in" }
    TUBE_2X2
}

export enum TubePlugWall
{
    annotation { "Name" : "0.035 in" }
    WALL_0_035,
    annotation { "Name" : "MAXTube Classic Light" }
    MAXTUBE_CLASSIC_LIGHT,
    annotation { "Name" : "MAXTube Classic" }
    MAXTUBE_CLASSIC,
    annotation { "Name" : "VersaTube 0.05 in" }
    VERSATUBE_0_05,
    annotation { "Name" : "1/16 in" }
    WALL_1_16,
    annotation { "Name" : "VersaTube 0.08 in" }
    VERSATUBE_0_08,
    annotation { "Name" : "3/32 in" }
    WALL_3_32,
    annotation { "Name" : "VersaTube 0.1 in" }
    VERSATUBE_0_1,
    annotation { "Name" : "1/8 in" }
    WALL_1_8,
    annotation { "Name" : "3/16 in" }
    WALL_3_16
}

/** What each vendor makes, by vendor, dimensions, and wall: each plug's block, its holes, and its properties. */
export const TUBE_PLUGS = {
    TubePlugVendor.WCP : {
        TubePlugDimensions.TUBE_1X1 : {
            TubePlugWall.WALL_1_16 : { "width" : 0.87 * inch, "height" : 0.87 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.1875 * inch, -0.1875 * inch, true], [0.1875 * inch, -0.1875 * inch, true], [-0.1875 * inch, 0.1875 * inch, true], [0.1875 * inch, 0.1875 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1 x 1 in, 1/16 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-2066", "appearance" : LIGHT_GRAY },
            TubePlugWall.WALL_3_32 : { "width" : 0.8075 * inch, "height" : 0.8075 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.1875 * inch, -0.1875 * inch, true], [0.1875 * inch, -0.1875 * inch, true], [-0.1875 * inch, 0.1875 * inch, true], [0.1875 * inch, 0.1875 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1 x 1 in, 3/32 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-2065", "appearance" : LIGHT_GRAY },
            TubePlugWall.WALL_1_8 : { "width" : 0.745 * inch, "height" : 0.745 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.1875 * inch, -0.1875 * inch, true], [0.1875 * inch, -0.1875 * inch, true], [-0.1875 * inch, 0.1875 * inch, true], [0.1875 * inch, 0.1875 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1 x 1 in, 1/8 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-2064", "appearance" : LIGHT_GRAY }
        },
        TubePlugDimensions.TUBE_2X1 : {
            TubePlugWall.WALL_1_16 : { "width" : 1.87 * inch, "height" : 0.87 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true], [-0.25 * inch, -0.25 * inch, true], [0.25 * inch, -0.25 * inch, true], [-0.25 * inch, 0.25 * inch, true], [0.25 * inch, 0.25 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, 1/16 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-2069", "appearance" : LIGHT_GRAY },
            TubePlugWall.WALL_3_32 : { "width" : 1.8075 * inch, "height" : 0.8075 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true], [-0.25 * inch, -0.25 * inch, true], [0.25 * inch, -0.25 * inch, true], [-0.25 * inch, 0.25 * inch, true], [0.25 * inch, 0.25 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, 3/32 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-2068", "appearance" : LIGHT_GRAY },
            TubePlugWall.WALL_1_8 : { "width" : 1.745 * inch, "height" : 0.745 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true], [-0.25 * inch, -0.25 * inch, true], [0.25 * inch, -0.25 * inch, true], [-0.25 * inch, 0.25 * inch, true], [0.25 * inch, 0.25 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, 1/8 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-2067", "appearance" : LIGHT_GRAY }
        },
        TubePlugDimensions.TUBE_1_5X1_5 : {
            TubePlugWall.WALL_1_16 : { "width" : 1.37 * inch, "height" : 1.37 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.25 * inch, -0.25 * inch, true], [0.25 * inch, -0.25 * inch, true], [-0.25 * inch, 0.25 * inch, true], [0.25 * inch, 0.25 * inch, true]], "sideHoles" : [["X", -0.25 * inch], ["X", 0.25 * inch], ["Y", -0.25 * inch], ["Y", 0.25 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1.5 x 1.5 in, 1/16 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-2071", "appearance" : LIGHT_GRAY },
            TubePlugWall.WALL_1_8 : { "width" : 1.245 * inch, "height" : 1.245 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.25 * inch, -0.25 * inch, true], [0.25 * inch, -0.25 * inch, true], [-0.25 * inch, 0.25 * inch, true], [0.25 * inch, 0.25 * inch, true]], "sideHoles" : [["X", -0.25 * inch], ["X", 0.25 * inch], ["Y", -0.25 * inch], ["Y", 0.25 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1.5 x 1.5 in, 1/8 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-2070", "appearance" : LIGHT_GRAY }
        },
        TubePlugDimensions.TUBE_2X2 : {
            TubePlugWall.WALL_1_16 : { "width" : 1.87 * inch, "height" : 1.87 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.5 * inch, -0.5 * inch, true], [0.5 * inch, -0.5 * inch, true], [-0.5 * inch, 0.5 * inch, true], [0.5 * inch, 0.5 * inch, true]], "sideHoles" : [["X", -0.5 * inch], ["X", 0 * inch], ["X", 0.5 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 2 in, 1/16 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-2109", "appearance" : LIGHT_GRAY },
            TubePlugWall.WALL_3_32 : { "width" : 1.8075 * inch, "height" : 1.8075 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.5 * inch, -0.5 * inch, true], [0.5 * inch, -0.5 * inch, true], [-0.5 * inch, 0.5 * inch, true], [0.5 * inch, 0.5 * inch, true]], "sideHoles" : [["X", -0.5 * inch], ["X", 0 * inch], ["X", 0.5 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 2 in, 3/32 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-2108", "appearance" : LIGHT_GRAY },
            TubePlugWall.WALL_1_8 : { "width" : 1.745 * inch, "height" : 1.745 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.5 * inch, -0.5 * inch, true], [0.5 * inch, -0.5 * inch, true], [-0.5 * inch, 0.5 * inch, true], [0.5 * inch, 0.5 * inch, true]], "sideHoles" : [["X", -0.5 * inch], ["X", 0 * inch], ["X", 0.5 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 2 in, 1/8 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-2107", "appearance" : LIGHT_GRAY }
        }
    },
    TubePlugVendor.REV : {
        TubePlugDimensions.TUBE_1X1 : {
            TubePlugWall.MAXTUBE_CLASSIC : { "width" : 0.91 * inch, "height" : 0.91 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1 x 1 in, MAXTube Classic)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2712", "appearance" : BLACK },
            TubePlugWall.WALL_1_16 : { "width" : 0.87 * inch, "height" : 0.87 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1 x 1 in, 1/16 in Wall)", "vendor" : "REV Robotics", "partNumber" : "REV-21-3610", "appearance" : BLACK },
            TubePlugWall.WALL_1_8 : { "width" : 0.74 * inch, "height" : 0.74 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1 x 1 in, 1/8 in Wall)", "vendor" : "REV Robotics", "partNumber" : "REV-21-3611", "appearance" : BLACK }
        },
        TubePlugDimensions.TUBE_2X1 : {
            TubePlugWall.MAXTUBE_CLASSIC_LIGHT : { "width" : 1.91 * inch, "height" : 0.91 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, MAXTube Classic Light)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2711", "appearance" : BLACK },
            TubePlugWall.MAXTUBE_CLASSIC : { "width" : 1.91 * inch, "height" : 0.74 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, MAXTube Classic)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2710", "appearance" : BLACK },
            TubePlugWall.WALL_1_16 : { "width" : 1.87 * inch, "height" : 0.87 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, 1/16 in Wall)", "vendor" : "REV Robotics", "partNumber" : "REV-21-3612", "appearance" : BLACK },
            TubePlugWall.WALL_1_8 : { "width" : 1.74 * inch, "height" : 0.74 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, 1/8 in Wall)", "vendor" : "REV Robotics", "partNumber" : "REV-21-3613", "appearance" : BLACK },
            TubePlugWall.WALL_3_16 : { "width" : 1.62 * inch, "height" : 0.62 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, 3/16 in Wall)", "vendor" : "REV Robotics", "partNumber" : "REV-21-3616", "appearance" : BLACK }
        }
    },
    TubePlugVendor.THRIFTYBOT : {
        TubePlugDimensions.TUBE_1X1 : {
            TubePlugWall.MAXTUBE_CLASSIC : { "width" : 0.905 * inch, "height" : 0.905 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.188 * inch, -0.188 * inch, true], [0.188 * inch, 0.188 * inch, true], [-0.188 * inch, 0.188 * inch, false], [0.188 * inch, -0.188 * inch, false]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug with Sleeve (1 x 1 in, MAXTube Classic)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0259", "appearance" : BLACK },
            TubePlugWall.WALL_1_16 : { "width" : 0.86 * inch, "height" : 0.86 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.188 * inch, -0.188 * inch, true], [0.188 * inch, 0.188 * inch, true], [-0.188 * inch, 0.188 * inch, false], [0.188 * inch, -0.188 * inch, false]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug with Sleeve (1 x 1 in, 1/16 in Wall)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0259", "appearance" : BLACK },
            TubePlugWall.WALL_1_8 : { "width" : 0.735 * inch, "height" : 0.735 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.188 * inch, -0.188 * inch, true], [0.188 * inch, 0.188 * inch, true], [-0.188 * inch, 0.188 * inch, false], [0.188 * inch, -0.188 * inch, false]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1 x 1 in, 1/8 in Wall)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0259", "appearance" : BLACK }
        },
        TubePlugDimensions.TUBE_2X1 : {
            TubePlugWall.MAXTUBE_CLASSIC_LIGHT : { "width" : 1.905 * inch, "height" : 0.905 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug with Sleeve (2 x 1 in, MAXTube Classic Light)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0260", "appearance" : BLACK },
            TubePlugWall.MAXTUBE_CLASSIC : { "width" : 1.905 * inch, "height" : 0.735 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug with Sleeve (2 x 1 in, MAXTube Classic)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0260", "appearance" : BLACK },
            TubePlugWall.VERSATUBE_0_05 : { "width" : 1.885 * inch, "height" : 0.885 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug with Sleeve (2 x 1 in, VersaTube 0.05 in)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0260", "appearance" : BLACK },
            TubePlugWall.WALL_1_16 : { "width" : 1.86 * inch, "height" : 0.86 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug with Sleeve (2 x 1 in, 1/16 in Wall)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0260", "appearance" : BLACK },
            TubePlugWall.VERSATUBE_0_08 : { "width" : 1.825 * inch, "height" : 0.825 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug with Sleeve (2 x 1 in, VersaTube 0.08 in)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0260", "appearance" : BLACK },
            TubePlugWall.VERSATUBE_0_1 : { "width" : 1.785 * inch, "height" : 0.785 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug with Sleeve (2 x 1 in, VersaTube 0.1 in)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0260", "appearance" : BLACK },
            TubePlugWall.WALL_1_8 : { "width" : 1.735 * inch, "height" : 0.735 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, 1/8 in Wall)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0260", "appearance" : BLACK }
        },
        TubePlugDimensions.TUBE_2X2 : {
            TubePlugWall.WALL_1_16 : { "width" : 1.86 * inch, "height" : 1.86 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, -0.5 * inch, true], [0 * inch, -0.5 * inch, true], [0.5 * inch, -0.5 * inch, true], [-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true], [-0.5 * inch, 0.5 * inch, true], [0 * inch, 0.5 * inch, true], [0.5 * inch, 0.5 * inch, true]], "sideHoles" : [["X", -0.5 * inch], ["X", 0 * inch], ["X", 0.5 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug with Sleeve (2 x 2 in, 1/16 in Wall)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0261", "appearance" : BLACK },
            TubePlugWall.WALL_1_8 : { "width" : 1.735 * inch, "height" : 1.735 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, -0.5 * inch, true], [0 * inch, -0.5 * inch, true], [0.5 * inch, -0.5 * inch, true], [-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true], [-0.5 * inch, 0.5 * inch, true], [0 * inch, 0.5 * inch, true], [0.5 * inch, 0.5 * inch, true]], "sideHoles" : [["X", -0.5 * inch], ["X", 0 * inch], ["X", 0.5 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 2 in, 1/8 in Wall)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0261", "appearance" : BLACK }
        }
    },
    TubePlugVendor.SWYFT : {
        TubePlugDimensions.TUBE_1X1 : {
            TubePlugWall.MAXTUBE_CLASSIC : { "width" : 0.905 * inch, "height" : 0.905 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.1875 * inch, -0.1875 * inch, true], [0.1875 * inch, -0.1875 * inch, true], [-0.1875 * inch, 0.1875 * inch, true], [0.1875 * inch, 0.1875 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug with Sleeve (1 x 1 in, MAXTube Classic)", "vendor" : "Swyft Robotics", "partNumber" : "SR-TUBEBLOCK-01", "appearance" : BLACK },
            TubePlugWall.WALL_1_16 : { "width" : 0.86 * inch, "height" : 0.86 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.1875 * inch, -0.1875 * inch, true], [0.1875 * inch, -0.1875 * inch, true], [-0.1875 * inch, 0.1875 * inch, true], [0.1875 * inch, 0.1875 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug with Sleeve (1 x 1 in, 1/16 in Wall)", "vendor" : "Swyft Robotics", "partNumber" : "SR-TUBEBLOCK-01", "appearance" : BLACK },
            TubePlugWall.WALL_1_8 : { "width" : 0.735 * inch, "height" : 0.735 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.1875 * inch, -0.1875 * inch, true], [0.1875 * inch, -0.1875 * inch, true], [-0.1875 * inch, 0.1875 * inch, true], [0.1875 * inch, 0.1875 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1 x 1 in, 1/8 in Wall)", "vendor" : "Swyft Robotics", "partNumber" : "SR-TUBEBLOCK-01", "appearance" : BLACK }
        },
        TubePlugDimensions.TUBE_2X1 : {
            TubePlugWall.WALL_0_035 : { "width" : 1.915 * inch, "height" : 0.915 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Lightened Tube Plug (2 x 1 in, 0.035 in Wall)", "vendor" : "Swyft Robotics", "partNumber" : "SR-TUBEBLOCK-13", "appearance" : BLACK },
            TubePlugWall.WALL_1_16 : { "width" : 1.86 * inch, "height" : 0.86 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Lightened Tube Plug (2 x 1 in, 1/16 in Wall)", "vendor" : "Swyft Robotics", "partNumber" : "SR-TUBEBLOCK-12", "appearance" : BLACK },
            TubePlugWall.WALL_1_8 : { "width" : 1.735 * inch, "height" : 0.735 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, 1/8 in Wall)", "vendor" : "Swyft Robotics", "partNumber" : "SR-TUBEBLOCK-11", "appearance" : BLACK }
        }
    },
    TubePlugVendor.SDS : {
        TubePlugDimensions.TUBE_1X1 : {
            TubePlugWall.WALL_1_16 : { "width" : 0.86 * inch, "height" : 0.86 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true]], "sideHoles" : [["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1 x 1 in, 1/16 in Wall)", "vendor" : "Swerve Drive Specialties", "appearance" : LIGHT_GRAY }
        },
        TubePlugDimensions.TUBE_2X1 : {
            TubePlugWall.WALL_1_16 : { "width" : 1.86 * inch, "height" : 0.86 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, 1/16 in Wall)", "vendor" : "Swerve Drive Specialties", "appearance" : LIGHT_GRAY }
        }
    },
    TubePlugVendor.LAI : {
        TubePlugDimensions.TUBE_1X1 : {
            TubePlugWall.WALL_1_16 : { "width" : 0.86 * inch, "height" : 0.86 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.1875 * inch, -0.1875 * inch, true], [0.1875 * inch, -0.1875 * inch, true], [-0.1875 * inch, 0.1875 * inch, true], [0.1875 * inch, 0.1875 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1 x 1 in, 1/16 in Wall)", "vendor" : "Last Anvil Innovations", "partNumber" : "240102", "appearance" : LIGHT_GRAY },
            TubePlugWall.WALL_1_8 : { "width" : 0.735 * inch, "height" : 0.735 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.1875 * inch, -0.1875 * inch, true], [0.1875 * inch, -0.1875 * inch, true], [-0.1875 * inch, 0.1875 * inch, true], [0.1875 * inch, 0.1875 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1 x 1 in, 1/8 in Wall)", "vendor" : "Last Anvil Innovations", "partNumber" : "240103", "appearance" : LIGHT_GRAY }
        },
        TubePlugDimensions.TUBE_2X1 : {
            TubePlugWall.WALL_1_16 : { "width" : 1.86 * inch, "height" : 0.86 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, 1/16 in Wall)", "vendor" : "Last Anvil Innovations", "partNumber" : "240104", "appearance" : LIGHT_GRAY },
            TubePlugWall.WALL_1_8 : { "width" : 1.735 * inch, "height" : 0.735 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, 1/8 in Wall)", "vendor" : "Last Anvil Innovations", "partNumber" : "240105", "appearance" : LIGHT_GRAY }
        }
    }
};
