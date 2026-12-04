FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from tubePlugTables.ts by `fs gen` -- DO NOT EDIT */

export enum TubePlugVendor
{
    annotation { "Name" : "WCP" }
    WCP,
    annotation { "Name" : "REV" }
    REV,
    annotation { "Name" : "ThriftyBot" }
    TTB,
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
            TubePlugWall.WALL_1_16 : { "width" : 0.87 * inch, "height" : 0.87 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.1875 * inch, -0.1875 * inch, true], [0.1875 * inch, -0.1875 * inch, true], [-0.1875 * inch, 0.1875 * inch, true], [0.1875 * inch, 0.1875 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1 x 1 in, 1/16 in Wall)", "vendor" : "WCP", "partNumber" : "WCP-2066", "color" : [0.902, 0.902, 0.902] },
            TubePlugWall.WALL_3_32 : { "width" : 0.8075 * inch, "height" : 0.8075 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.1875 * inch, -0.1875 * inch, true], [0.1875 * inch, -0.1875 * inch, true], [-0.1875 * inch, 0.1875 * inch, true], [0.1875 * inch, 0.1875 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1 x 1 in, 3/32 in Wall)", "vendor" : "WCP", "partNumber" : "WCP-2065", "color" : [0.902, 0.902, 0.902] },
            TubePlugWall.WALL_1_8 : { "width" : 0.745 * inch, "height" : 0.745 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.1875 * inch, -0.1875 * inch, true], [0.1875 * inch, -0.1875 * inch, true], [-0.1875 * inch, 0.1875 * inch, true], [0.1875 * inch, 0.1875 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1 x 1 in, 1/8 in Wall)", "vendor" : "WCP", "partNumber" : "WCP-2064", "color" : [0.902, 0.902, 0.902] }
        },
        TubePlugDimensions.TUBE_2X1 : {
            TubePlugWall.WALL_1_16 : { "width" : 1.87 * inch, "height" : 0.87 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true], [-0.25 * inch, -0.25 * inch, true], [0.25 * inch, -0.25 * inch, true], [-0.25 * inch, 0.25 * inch, true], [0.25 * inch, 0.25 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, 1/16 in Wall)", "vendor" : "WCP", "partNumber" : "WCP-2069", "color" : [0.902, 0.902, 0.902] },
            TubePlugWall.WALL_3_32 : { "width" : 1.8075 * inch, "height" : 0.8075 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true], [-0.25 * inch, -0.25 * inch, true], [0.25 * inch, -0.25 * inch, true], [-0.25 * inch, 0.25 * inch, true], [0.25 * inch, 0.25 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, 3/32 in Wall)", "vendor" : "WCP", "partNumber" : "WCP-2068", "color" : [0.902, 0.902, 0.902] },
            TubePlugWall.WALL_1_8 : { "width" : 1.745 * inch, "height" : 0.745 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true], [-0.25 * inch, -0.25 * inch, true], [0.25 * inch, -0.25 * inch, true], [-0.25 * inch, 0.25 * inch, true], [0.25 * inch, 0.25 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, 1/8 in Wall)", "vendor" : "WCP", "partNumber" : "WCP-2067", "color" : [0.902, 0.902, 0.902] }
        },
        TubePlugDimensions.TUBE_1_5X1_5 : {
            TubePlugWall.WALL_1_16 : { "width" : 1.37 * inch, "height" : 1.37 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.25 * inch, -0.25 * inch, true], [0.25 * inch, -0.25 * inch, true], [-0.25 * inch, 0.25 * inch, true], [0.25 * inch, 0.25 * inch, true]], "sideHoles" : [["X", -0.25 * inch], ["X", 0.25 * inch], ["Y", -0.25 * inch], ["Y", 0.25 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1.5 x 1.5 in, 1/16 in Wall)", "vendor" : "WCP", "partNumber" : "WCP-2071", "color" : [0.902, 0.902, 0.902] },
            TubePlugWall.WALL_1_8 : { "width" : 1.245 * inch, "height" : 1.245 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.25 * inch, -0.25 * inch, true], [0.25 * inch, -0.25 * inch, true], [-0.25 * inch, 0.25 * inch, true], [0.25 * inch, 0.25 * inch, true]], "sideHoles" : [["X", -0.25 * inch], ["X", 0.25 * inch], ["Y", -0.25 * inch], ["Y", 0.25 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1.5 x 1.5 in, 1/8 in Wall)", "vendor" : "WCP", "partNumber" : "WCP-2070", "color" : [0.902, 0.902, 0.902] }
        },
        TubePlugDimensions.TUBE_2X2 : {
            TubePlugWall.WALL_1_16 : { "width" : 1.87 * inch, "height" : 1.87 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.5 * inch, -0.5 * inch, true], [0.5 * inch, -0.5 * inch, true], [-0.5 * inch, 0.5 * inch, true], [0.5 * inch, 0.5 * inch, true]], "sideHoles" : [["X", -0.5 * inch], ["X", 0 * inch], ["X", 0.5 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 2 in, 1/16 in Wall)", "vendor" : "WCP", "partNumber" : "WCP-2109", "color" : [0.902, 0.902, 0.902] },
            TubePlugWall.WALL_3_32 : { "width" : 1.8075 * inch, "height" : 1.8075 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.5 * inch, -0.5 * inch, true], [0.5 * inch, -0.5 * inch, true], [-0.5 * inch, 0.5 * inch, true], [0.5 * inch, 0.5 * inch, true]], "sideHoles" : [["X", -0.5 * inch], ["X", 0 * inch], ["X", 0.5 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 2 in, 3/32 in Wall)", "vendor" : "WCP", "partNumber" : "WCP-2108", "color" : [0.902, 0.902, 0.902] },
            TubePlugWall.WALL_1_8 : { "width" : 1.745 * inch, "height" : 1.745 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.5 * inch, -0.5 * inch, true], [0.5 * inch, -0.5 * inch, true], [-0.5 * inch, 0.5 * inch, true], [0.5 * inch, 0.5 * inch, true]], "sideHoles" : [["X", -0.5 * inch], ["X", 0 * inch], ["X", 0.5 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 2 in, 1/8 in Wall)", "vendor" : "WCP", "partNumber" : "WCP-2107", "color" : [0.902, 0.902, 0.902] }
        }
    },
    TubePlugVendor.REV : {
        TubePlugDimensions.TUBE_1X1 : {
            TubePlugWall.MAXTUBE_CLASSIC : { "width" : 0.91 * inch, "height" : 0.91 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1 x 1 in, MAXTube Classic)", "vendor" : "REV", "partNumber" : "REV-21-2712", "mass" : 0.015 * kilogram, "color" : [0.2157, 0.2157, 0.2157] },
            TubePlugWall.WALL_1_16 : { "width" : 0.87 * inch, "height" : 0.87 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1 x 1 in, 1/16 in Wall)", "vendor" : "REV", "partNumber" : "REV-21-3610", "mass" : 0.019 * kilogram, "color" : [0.2157, 0.2157, 0.2157] },
            TubePlugWall.WALL_1_8 : { "width" : 0.74 * inch, "height" : 0.74 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1 x 1 in, 1/8 in Wall)", "vendor" : "REV", "partNumber" : "REV-21-3611", "mass" : 0.012 * kilogram, "color" : [0.2157, 0.2157, 0.2157] }
        },
        TubePlugDimensions.TUBE_2X1 : {
            TubePlugWall.MAXTUBE_CLASSIC_LIGHT : { "width" : 1.91 * inch, "height" : 0.91 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, MAXTube Classic Light)", "vendor" : "REV", "partNumber" : "REV-21-2711", "mass" : 0.031 * kilogram, "color" : [0.2157, 0.2157, 0.2157] },
            TubePlugWall.MAXTUBE_CLASSIC : { "width" : 1.91 * inch, "height" : 0.74 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, MAXTube Classic)", "vendor" : "REV", "partNumber" : "REV-21-2710", "mass" : 0.029 * kilogram, "color" : [0.2157, 0.2157, 0.2157] },
            TubePlugWall.WALL_1_16 : { "width" : 1.87 * inch, "height" : 0.87 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, 1/16 in Wall)", "vendor" : "REV", "partNumber" : "REV-21-3612", "mass" : 0.036 * kilogram, "color" : [0.2157, 0.2157, 0.2157] },
            TubePlugWall.WALL_1_8 : { "width" : 1.74 * inch, "height" : 0.74 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, 1/8 in Wall)", "vendor" : "REV", "partNumber" : "REV-21-3613", "mass" : 0.03 * kilogram, "color" : [0.2157, 0.2157, 0.2157] },
            TubePlugWall.WALL_3_16 : { "width" : 1.62 * inch, "height" : 0.62 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, 3/16 in Wall)", "vendor" : "REV", "partNumber" : "REV-21-3616", "mass" : 0.024 * kilogram, "color" : [0.2157, 0.2157, 0.2157] }
        }
    },
    TubePlugVendor.TTB : {
        TubePlugDimensions.TUBE_1X1 : {
            TubePlugWall.MAXTUBE_CLASSIC : { "width" : 0.905 * inch, "height" : 0.905 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.188 * inch, -0.188 * inch, true], [0.188 * inch, 0.188 * inch, true], [-0.188 * inch, 0.188 * inch, false], [0.188 * inch, -0.188 * inch, false]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug with Sleeve (1 x 1 in, MAXTube Classic)", "vendor" : "ThriftyBot", "partNumber" : "TTB-0259", "core" : [0.735 * inch, 0.735 * inch], "color" : [0.2157, 0.2157, 0.2157] },
            TubePlugWall.WALL_1_16 : { "width" : 0.86 * inch, "height" : 0.86 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.188 * inch, -0.188 * inch, true], [0.188 * inch, 0.188 * inch, true], [-0.188 * inch, 0.188 * inch, false], [0.188 * inch, -0.188 * inch, false]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug with Sleeve (1 x 1 in, 1/16 in Wall)", "vendor" : "ThriftyBot", "partNumber" : "TTB-0259", "core" : [0.735 * inch, 0.735 * inch], "color" : [0.2157, 0.2157, 0.2157] },
            TubePlugWall.WALL_1_8 : { "width" : 0.735 * inch, "height" : 0.735 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.188 * inch, -0.188 * inch, true], [0.188 * inch, 0.188 * inch, true], [-0.188 * inch, 0.188 * inch, false], [0.188 * inch, -0.188 * inch, false]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1 x 1 in, 1/8 in Wall)", "vendor" : "ThriftyBot", "partNumber" : "TTB-0259", "color" : [0.2157, 0.2157, 0.2157] }
        },
        TubePlugDimensions.TUBE_2X1 : {
            TubePlugWall.MAXTUBE_CLASSIC_LIGHT : { "width" : 1.905 * inch, "height" : 0.905 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug with Sleeve (2 x 1 in, MAXTube Classic Light)", "vendor" : "ThriftyBot", "partNumber" : "TTB-0260", "core" : [1.735 * inch, 0.735 * inch], "color" : [0.2157, 0.2157, 0.2157] },
            TubePlugWall.MAXTUBE_CLASSIC : { "width" : 1.905 * inch, "height" : 0.735 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug with Sleeve (2 x 1 in, MAXTube Classic)", "vendor" : "ThriftyBot", "partNumber" : "TTB-0260", "core" : [1.735 * inch, 0.735 * inch], "color" : [0.2157, 0.2157, 0.2157] },
            TubePlugWall.VERSATUBE_0_05 : { "width" : 1.885 * inch, "height" : 0.885 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug with Sleeve (2 x 1 in, VersaTube 0.05 in)", "vendor" : "ThriftyBot", "partNumber" : "TTB-0260", "core" : [1.735 * inch, 0.735 * inch], "color" : [0.2157, 0.2157, 0.2157] },
            TubePlugWall.WALL_1_16 : { "width" : 1.86 * inch, "height" : 0.86 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug with Sleeve (2 x 1 in, 1/16 in Wall)", "vendor" : "ThriftyBot", "partNumber" : "TTB-0260", "core" : [1.735 * inch, 0.735 * inch], "color" : [0.2157, 0.2157, 0.2157] },
            TubePlugWall.VERSATUBE_0_08 : { "width" : 1.825 * inch, "height" : 0.825 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug with Sleeve (2 x 1 in, VersaTube 0.08 in)", "vendor" : "ThriftyBot", "partNumber" : "TTB-0260", "core" : [1.735 * inch, 0.735 * inch], "color" : [0.2157, 0.2157, 0.2157] },
            TubePlugWall.VERSATUBE_0_1 : { "width" : 1.785 * inch, "height" : 0.785 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug with Sleeve (2 x 1 in, VersaTube 0.1 in)", "vendor" : "ThriftyBot", "partNumber" : "TTB-0260", "core" : [1.735 * inch, 0.735 * inch], "color" : [0.2157, 0.2157, 0.2157] },
            TubePlugWall.WALL_1_8 : { "width" : 1.735 * inch, "height" : 0.735 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, 1/8 in Wall)", "vendor" : "ThriftyBot", "partNumber" : "TTB-0260", "color" : [0.2157, 0.2157, 0.2157] }
        },
        TubePlugDimensions.TUBE_2X2 : {
            TubePlugWall.WALL_1_16 : { "width" : 1.86 * inch, "height" : 1.86 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, -0.5 * inch, true], [0 * inch, -0.5 * inch, true], [0.5 * inch, -0.5 * inch, true], [-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true], [-0.5 * inch, 0.5 * inch, true], [0 * inch, 0.5 * inch, true], [0.5 * inch, 0.5 * inch, true]], "sideHoles" : [["X", -0.5 * inch], ["X", 0 * inch], ["X", 0.5 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug with Sleeve (2 x 2 in, 1/16 in Wall)", "vendor" : "ThriftyBot", "partNumber" : "TTB-0261", "core" : [1.735 * inch, 1.735 * inch], "color" : [0.2157, 0.2157, 0.2157] },
            TubePlugWall.WALL_1_8 : { "width" : 1.735 * inch, "height" : 1.735 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, -0.5 * inch, true], [0 * inch, -0.5 * inch, true], [0.5 * inch, -0.5 * inch, true], [-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true], [-0.5 * inch, 0.5 * inch, true], [0 * inch, 0.5 * inch, true], [0.5 * inch, 0.5 * inch, true]], "sideHoles" : [["X", -0.5 * inch], ["X", 0 * inch], ["X", 0.5 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 2 in, 1/8 in Wall)", "vendor" : "ThriftyBot", "partNumber" : "TTB-0261", "color" : [0.2157, 0.2157, 0.2157] }
        }
    },
    TubePlugVendor.SWYFT : {
        TubePlugDimensions.TUBE_1X1 : {
            TubePlugWall.MAXTUBE_CLASSIC : { "width" : 0.905 * inch, "height" : 0.905 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.1875 * inch, -0.1875 * inch, true], [0.1875 * inch, -0.1875 * inch, true], [-0.1875 * inch, 0.1875 * inch, true], [0.1875 * inch, 0.1875 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug with Sleeve (1 x 1 in, MAXTube Classic)", "vendor" : "Swyft", "partNumber" : "SR-TUBEBLOCK-01", "core" : [0.735 * inch, 0.735 * inch], "color" : [0.2157, 0.2157, 0.2157] },
            TubePlugWall.WALL_1_16 : { "width" : 0.86 * inch, "height" : 0.86 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.1875 * inch, -0.1875 * inch, true], [0.1875 * inch, -0.1875 * inch, true], [-0.1875 * inch, 0.1875 * inch, true], [0.1875 * inch, 0.1875 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug with Sleeve (1 x 1 in, 1/16 in Wall)", "vendor" : "Swyft", "partNumber" : "SR-TUBEBLOCK-01", "core" : [0.735 * inch, 0.735 * inch], "color" : [0.2157, 0.2157, 0.2157] },
            TubePlugWall.WALL_1_8 : { "width" : 0.735 * inch, "height" : 0.735 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.1875 * inch, -0.1875 * inch, true], [0.1875 * inch, -0.1875 * inch, true], [-0.1875 * inch, 0.1875 * inch, true], [0.1875 * inch, 0.1875 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1 x 1 in, 1/8 in Wall)", "vendor" : "Swyft", "partNumber" : "SR-TUBEBLOCK-01", "color" : [0.2157, 0.2157, 0.2157] }
        },
        TubePlugDimensions.TUBE_2X1 : {
            TubePlugWall.WALL_0_035 : { "width" : 1.915 * inch, "height" : 0.915 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Lightened Tube Plug (2 x 1 in, 0.035 in Wall)", "vendor" : "Swyft", "partNumber" : "SR-TUBEBLOCK-13", "color" : [0.2157, 0.2157, 0.2157] },
            TubePlugWall.WALL_1_16 : { "width" : 1.86 * inch, "height" : 0.86 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Lightened Tube Plug (2 x 1 in, 1/16 in Wall)", "vendor" : "Swyft", "partNumber" : "SR-TUBEBLOCK-12", "color" : [0.2157, 0.2157, 0.2157] },
            TubePlugWall.WALL_1_8 : { "width" : 1.735 * inch, "height" : 0.735 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, 1/8 in Wall)", "vendor" : "Swyft", "partNumber" : "SR-TUBEBLOCK-11", "color" : [0.2157, 0.2157, 0.2157] }
        }
    },
    TubePlugVendor.SDS : {
        TubePlugDimensions.TUBE_1X1 : {
            TubePlugWall.WALL_1_16 : { "width" : 0.86 * inch, "height" : 0.86 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true]], "sideHoles" : [["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1 x 1 in, 1/16 in Wall)", "vendor" : "SDS", "color" : [0.902, 0.902, 0.902] }
        },
        TubePlugDimensions.TUBE_2X1 : {
            TubePlugWall.WALL_1_16 : { "width" : 1.86 * inch, "height" : 0.86 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, 1/16 in Wall)", "vendor" : "SDS", "color" : [0.902, 0.902, 0.902] }
        }
    },
    TubePlugVendor.LAI : {
        TubePlugDimensions.TUBE_1X1 : {
            TubePlugWall.WALL_1_16 : { "width" : 0.86 * inch, "height" : 0.86 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.1875 * inch, -0.1875 * inch, true], [0.1875 * inch, -0.1875 * inch, true], [-0.1875 * inch, 0.1875 * inch, true], [0.1875 * inch, 0.1875 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1 x 1 in, 1/16 in Wall)", "vendor" : "LAI", "partNumber" : "240102", "color" : [0.902, 0.902, 0.902] },
            TubePlugWall.WALL_1_8 : { "width" : 0.735 * inch, "height" : 0.735 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.1875 * inch, -0.1875 * inch, true], [0.1875 * inch, -0.1875 * inch, true], [-0.1875 * inch, 0.1875 * inch, true], [0.1875 * inch, 0.1875 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (1 x 1 in, 1/8 in Wall)", "vendor" : "LAI", "partNumber" : "240103", "color" : [0.902, 0.902, 0.902] }
        },
        TubePlugDimensions.TUBE_2X1 : {
            TubePlugWall.WALL_1_16 : { "width" : 1.86 * inch, "height" : 0.86 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, 1/16 in Wall)", "vendor" : "LAI", "partNumber" : "240104", "color" : [0.902, 0.902, 0.902] },
            TubePlugWall.WALL_1_8 : { "width" : 1.735 * inch, "height" : 0.735 * inch, "length" : 0.75 * inch, "cornerRadius" : 0.06 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "sideHoleDepth" : 0.5 * inch, "name" : "Tube Plug (2 x 1 in, 1/8 in Wall)", "vendor" : "LAI", "partNumber" : "240105", "color" : [0.902, 0.902, 0.902] }
        }
    }
};
