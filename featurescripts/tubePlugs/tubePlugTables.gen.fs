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
            TubePlugWall.WALL_1_16 : { "width" : 0.865 * inch, "height" : 0.865 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.1875 * inch, -0.1875 * inch, true], [0.1875 * inch, -0.1875 * inch, true], [-0.1875 * inch, 0.1875 * inch, true], [0.1875 * inch, 0.1875 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "name" : "Tube Plug (1 x 1 in, 1/16 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-2066", "url" : "https://wcproducts.com/products/wcp-2066", "appearance" : "LIGHT_GRAY" },
            TubePlugWall.WALL_3_32 : { "width" : 0.8025 * inch, "height" : 0.8025 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.1875 * inch, -0.1875 * inch, true], [0.1875 * inch, -0.1875 * inch, true], [-0.1875 * inch, 0.1875 * inch, true], [0.1875 * inch, 0.1875 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "name" : "Tube Plug (1 x 1 in, 3/32 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-2065", "url" : "https://wcproducts.com/products/tube-plugs", "appearance" : "LIGHT_GRAY" },
            TubePlugWall.WALL_1_8 : { "width" : 0.74 * inch, "height" : 0.74 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.1875 * inch, -0.1875 * inch, true], [0.1875 * inch, -0.1875 * inch, true], [-0.1875 * inch, 0.1875 * inch, true], [0.1875 * inch, 0.1875 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "name" : "Tube Plug (1 x 1 in, 1/8 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-2064", "url" : "https://wcproducts.com/products/wcp-2064", "appearance" : "LIGHT_GRAY" }
        },
        TubePlugDimensions.TUBE_2X1 : {
            TubePlugWall.WALL_1_16 : { "width" : 1.865 * inch, "height" : 0.865 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true], [-0.25 * inch, -0.25 * inch, true], [0.25 * inch, -0.25 * inch, true], [-0.25 * inch, 0.25 * inch, true], [0.25 * inch, 0.25 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Tube Plug (2 x 1 in, 1/16 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-2069", "url" : "https://wcproducts.com/products/wcp-2069", "appearance" : "LIGHT_GRAY" },
            TubePlugWall.WALL_3_32 : { "width" : 1.8025 * inch, "height" : 0.8025 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true], [-0.25 * inch, -0.25 * inch, true], [0.25 * inch, -0.25 * inch, true], [-0.25 * inch, 0.25 * inch, true], [0.25 * inch, 0.25 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Tube Plug (2 x 1 in, 3/32 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-2068", "url" : "https://wcproducts.com/products/tube-plugs", "appearance" : "LIGHT_GRAY" },
            TubePlugWall.WALL_1_8 : { "width" : 1.74 * inch, "height" : 0.74 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true], [-0.25 * inch, -0.25 * inch, true], [0.25 * inch, -0.25 * inch, true], [-0.25 * inch, 0.25 * inch, true], [0.25 * inch, 0.25 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Tube Plug (2 x 1 in, 1/8 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-2067", "url" : "https://wcproducts.com/products/wcp-2067", "appearance" : "LIGHT_GRAY" }
        },
        TubePlugDimensions.TUBE_1_5X1_5 : {
            TubePlugWall.WALL_1_16 : { "width" : 1.365 * inch, "height" : 1.365 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.25 * inch, -0.25 * inch, true], [0.25 * inch, -0.25 * inch, true], [-0.25 * inch, 0.25 * inch, true], [0.25 * inch, 0.25 * inch, true]], "sideHoles" : [["X", -0.25 * inch], ["X", 0.25 * inch], ["Y", -0.25 * inch], ["Y", 0.25 * inch]], "name" : "Tube Plug (1.5 x 1.5 in, 1/16 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-2071", "url" : "https://wcproducts.com/products/wcp-2071", "appearance" : "LIGHT_GRAY" },
            TubePlugWall.WALL_1_8 : { "width" : 1.24 * inch, "height" : 1.24 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.25 * inch, -0.25 * inch, true], [0.25 * inch, -0.25 * inch, true], [-0.25 * inch, 0.25 * inch, true], [0.25 * inch, 0.25 * inch, true]], "sideHoles" : [["X", -0.25 * inch], ["X", 0.25 * inch], ["Y", -0.25 * inch], ["Y", 0.25 * inch]], "name" : "Tube Plug (1.5 x 1.5 in, 1/8 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-2070", "url" : "https://wcproducts.com/products/wcp-2070", "appearance" : "LIGHT_GRAY" }
        },
        TubePlugDimensions.TUBE_2X2 : {
            TubePlugWall.WALL_1_16 : { "width" : 1.865 * inch, "height" : 1.865 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.5 * inch, -0.5 * inch, true], [0.5 * inch, -0.5 * inch, true], [-0.5 * inch, 0.5 * inch, true], [0.5 * inch, 0.5 * inch, true]], "sideHoles" : [["X", -0.5 * inch], ["X", 0 * inch], ["X", 0.5 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Tube Plug (2 x 2 in, 1/16 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-2109", "url" : "https://wcproducts.com/products/wcp-2109", "appearance" : "LIGHT_GRAY" },
            TubePlugWall.WALL_3_32 : { "width" : 1.8025 * inch, "height" : 1.8025 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.5 * inch, -0.5 * inch, true], [0.5 * inch, -0.5 * inch, true], [-0.5 * inch, 0.5 * inch, true], [0.5 * inch, 0.5 * inch, true]], "sideHoles" : [["X", -0.5 * inch], ["X", 0 * inch], ["X", 0.5 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Tube Plug (2 x 2 in, 3/32 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-2108", "url" : "https://wcproducts.com/products/wcp-2108", "appearance" : "LIGHT_GRAY" },
            TubePlugWall.WALL_1_8 : { "width" : 1.74 * inch, "height" : 1.74 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.5 * inch, -0.5 * inch, true], [0.5 * inch, -0.5 * inch, true], [-0.5 * inch, 0.5 * inch, true], [0.5 * inch, 0.5 * inch, true]], "sideHoles" : [["X", -0.5 * inch], ["X", 0 * inch], ["X", 0.5 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Tube Plug (2 x 2 in, 1/8 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-2107", "url" : "https://wcproducts.com/products/wcp-2107", "appearance" : "LIGHT_GRAY" }
        }
    },
    TubePlugVendor.REV : {
        TubePlugDimensions.TUBE_1X1 : {
            TubePlugWall.MAXTUBE_CLASSIC : { "width" : 0.91 * inch, "height" : 0.91 * inch, "endHoles" : [[0 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "name" : "Tube Plug (1 x 1 in, MAXTube Classic)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2712", "url" : "https://www.revrobotics.com/MAXTube-Endcaps/", "pocket" : [0.255, 0.255], "notched" : true, "mass" : 0.015 * kilogram, "appearance" : "BLACK" },
            TubePlugWall.WALL_1_16 : { "width" : 0.87 * inch, "height" : 0.87 * inch, "endHoles" : [[0 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "name" : "Tube Plug (1 x 1 in, 1/16 in Wall)", "vendor" : "REV Robotics", "partNumber" : "REV-21-3610", "url" : "https://www.revrobotics.com/MAXTube-Endcaps/", "pocket" : [0.255, 0.255], "notched" : false, "mass" : 0.019 * kilogram, "appearance" : "BLACK" },
            TubePlugWall.WALL_1_8 : { "width" : 0.74 * inch, "height" : 0.74 * inch, "endHoles" : [[0 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "name" : "Tube Plug (1 x 1 in, 1/8 in Wall)", "vendor" : "REV Robotics", "partNumber" : "REV-21-3611", "url" : "https://www.revrobotics.com/MAXTube-Endcaps/", "pocket" : [0.255, 0.255], "notched" : false, "mass" : 0.012 * kilogram, "appearance" : "BLACK" }
        },
        TubePlugDimensions.TUBE_2X1 : {
            TubePlugWall.MAXTUBE_CLASSIC_LIGHT : { "width" : 1.91 * inch, "height" : 0.91 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Tube Plug (2 x 1 in, MAXTube Classic Light)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2711", "url" : "https://www.revrobotics.com/MAXTube-Endcaps/", "pocket" : [0.755, 0.255], "notched" : true, "mass" : 0.031 * kilogram, "appearance" : "BLACK" },
            TubePlugWall.MAXTUBE_CLASSIC : { "width" : 1.91 * inch, "height" : 0.74 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Tube Plug (2 x 1 in, MAXTube Classic)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2710", "url" : "https://www.revrobotics.com/MAXTube-Endcaps/", "pocket" : [0.755, 0.17], "notched" : true, "mass" : 0.029 * kilogram, "appearance" : "BLACK" },
            TubePlugWall.WALL_1_16 : { "width" : 1.87 * inch, "height" : 0.87 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Tube Plug (2 x 1 in, 1/16 in Wall)", "vendor" : "REV Robotics", "partNumber" : "REV-21-3612", "url" : "https://www.revrobotics.com/MAXTube-Endcaps/", "pocket" : [0.732, 0.232], "notched" : false, "mass" : 0.036 * kilogram, "appearance" : "BLACK" },
            TubePlugWall.WALL_1_8 : { "width" : 1.74 * inch, "height" : 0.74 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Tube Plug (2 x 1 in, 1/8 in Wall)", "vendor" : "REV Robotics", "partNumber" : "REV-21-3613", "url" : "https://www.revrobotics.com/MAXTube-Endcaps/", "pocket" : [0.67, 0.17], "notched" : false, "mass" : 0.03 * kilogram, "appearance" : "BLACK" },
            TubePlugWall.WALL_3_16 : { "width" : 1.62 * inch, "height" : 0.62 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Tube Plug (2 x 1 in, 3/16 in Wall)", "vendor" : "REV Robotics", "partNumber" : "REV-21-3616", "url" : "https://www.revrobotics.com/MAXTube-Endcaps/", "pocket" : [0.62, 0.12], "notched" : false, "mass" : 0.024 * kilogram, "appearance" : "BLACK" }
        }
    },
    TubePlugVendor.THRIFTYBOT : {
        TubePlugDimensions.TUBE_1X1 : {
            TubePlugWall.MAXTUBE_CLASSIC : { "width" : 0.905 * inch, "height" : 0.905 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.188 * inch, -0.188 * inch, true], [0.188 * inch, 0.188 * inch, true], [-0.188 * inch, 0.188 * inch, false], [0.188 * inch, -0.188 * inch, false]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "name" : "Tube Plug with Sleeve (1 x 1 in, MAXTube Classic)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0259", "url" : "https://www.thethriftybot.com/products/thrifty-multi-tube-plugs", "core" : [0.735 * inch, 0.735 * inch], "appearance" : "BLACK" },
            TubePlugWall.WALL_1_16 : { "width" : 0.86 * inch, "height" : 0.86 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.188 * inch, -0.188 * inch, true], [0.188 * inch, 0.188 * inch, true], [-0.188 * inch, 0.188 * inch, false], [0.188 * inch, -0.188 * inch, false]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "name" : "Tube Plug with Sleeve (1 x 1 in, 1/16 in Wall)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0259", "url" : "https://www.thethriftybot.com/products/thrifty-multi-tube-plugs", "core" : [0.735 * inch, 0.735 * inch], "appearance" : "BLACK" },
            TubePlugWall.WALL_1_8 : { "width" : 0.735 * inch, "height" : 0.735 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.188 * inch, -0.188 * inch, true], [0.188 * inch, 0.188 * inch, true], [-0.188 * inch, 0.188 * inch, false], [0.188 * inch, -0.188 * inch, false]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "name" : "Tube Plug (1 x 1 in, 1/8 in Wall)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0259", "url" : "https://www.thethriftybot.com/products/thrifty-multi-tube-plugs", "appearance" : "BLACK" }
        },
        TubePlugDimensions.TUBE_2X1 : {
            TubePlugWall.MAXTUBE_CLASSIC_LIGHT : { "width" : 1.905 * inch, "height" : 0.905 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Tube Plug with Sleeve (2 x 1 in, MAXTube Classic Light)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0260", "url" : "https://www.thethriftybot.com/products/thrifty-multi-tube-plugs", "core" : [1.735 * inch, 0.735 * inch], "appearance" : "BLACK" },
            TubePlugWall.MAXTUBE_CLASSIC : { "width" : 1.905 * inch, "height" : 0.735 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Tube Plug with Sleeve (2 x 1 in, MAXTube Classic)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0260", "url" : "https://www.thethriftybot.com/products/thrifty-multi-tube-plugs", "core" : [1.735 * inch, 0.735 * inch], "appearance" : "BLACK" },
            TubePlugWall.VERSATUBE_0_05 : { "width" : 1.885 * inch, "height" : 0.885 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Tube Plug with Sleeve (2 x 1 in, VersaTube 0.05 in)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0260", "url" : "https://www.thethriftybot.com/products/thrifty-multi-tube-plugs", "core" : [1.735 * inch, 0.735 * inch], "appearance" : "BLACK" },
            TubePlugWall.WALL_1_16 : { "width" : 1.86 * inch, "height" : 0.86 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Tube Plug with Sleeve (2 x 1 in, 1/16 in Wall)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0260", "url" : "https://www.thethriftybot.com/products/thrifty-multi-tube-plugs", "core" : [1.735 * inch, 0.735 * inch], "appearance" : "BLACK" },
            TubePlugWall.VERSATUBE_0_08 : { "width" : 1.825 * inch, "height" : 0.825 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Tube Plug with Sleeve (2 x 1 in, VersaTube 0.08 in)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0260", "url" : "https://www.thethriftybot.com/products/thrifty-multi-tube-plugs", "core" : [1.735 * inch, 0.735 * inch], "appearance" : "BLACK" },
            TubePlugWall.VERSATUBE_0_1 : { "width" : 1.785 * inch, "height" : 0.785 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Tube Plug with Sleeve (2 x 1 in, VersaTube 0.1 in)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0260", "url" : "https://www.thethriftybot.com/products/thrifty-multi-tube-plugs", "core" : [1.735 * inch, 0.735 * inch], "appearance" : "BLACK" },
            TubePlugWall.WALL_1_8 : { "width" : 1.735 * inch, "height" : 0.735 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Tube Plug (2 x 1 in, 1/8 in Wall)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0260", "url" : "https://www.thethriftybot.com/products/thrifty-multi-tube-plugs", "appearance" : "BLACK" }
        },
        TubePlugDimensions.TUBE_2X2 : {
            TubePlugWall.WALL_1_16 : { "width" : 1.86 * inch, "height" : 1.86 * inch, "endHoles" : [[-0.5 * inch, -0.5 * inch, true], [0 * inch, -0.5 * inch, true], [0.5 * inch, -0.5 * inch, true], [-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true], [-0.5 * inch, 0.5 * inch, true], [0 * inch, 0.5 * inch, true], [0.5 * inch, 0.5 * inch, true]], "sideHoles" : [["X", -0.5 * inch], ["X", 0 * inch], ["X", 0.5 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Tube Plug with Sleeve (2 x 2 in, 1/16 in Wall)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0261", "url" : "https://www.thethriftybot.com/products/thrifty-multi-tube-plugs", "core" : [1.735 * inch, 1.735 * inch], "appearance" : "BLACK" },
            TubePlugWall.WALL_1_8 : { "width" : 1.735 * inch, "height" : 1.735 * inch, "endHoles" : [[-0.5 * inch, -0.5 * inch, true], [0 * inch, -0.5 * inch, true], [0.5 * inch, -0.5 * inch, true], [-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true], [-0.5 * inch, 0.5 * inch, true], [0 * inch, 0.5 * inch, true], [0.5 * inch, 0.5 * inch, true]], "sideHoles" : [["X", -0.5 * inch], ["X", 0 * inch], ["X", 0.5 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Tube Plug (2 x 2 in, 1/8 in Wall)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0261", "url" : "https://www.thethriftybot.com/products/thrifty-multi-tube-plugs", "appearance" : "BLACK" }
        }
    },
    TubePlugVendor.SWYFT : {
        TubePlugDimensions.TUBE_1X1 : {
            TubePlugWall.MAXTUBE_CLASSIC : { "width" : 0.905 * inch, "height" : 0.905 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.1875 * inch, -0.1875 * inch, true], [0.1875 * inch, -0.1875 * inch, true], [-0.1875 * inch, 0.1875 * inch, true], [0.1875 * inch, 0.1875 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "name" : "Tube Plug with Sleeve (1 x 1 in, MAXTube Classic)", "vendor" : "SWYFT Robotics", "partNumber" : "SR-TUBEBLOCK-01", "url" : "https://swyftrobotics.com/structure/swyft-tube-endcaps", "core" : [0.735 * inch, 0.735 * inch], "appearance" : "BLACK" },
            TubePlugWall.WALL_1_16 : { "width" : 0.86 * inch, "height" : 0.86 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.1875 * inch, -0.1875 * inch, true], [0.1875 * inch, -0.1875 * inch, true], [-0.1875 * inch, 0.1875 * inch, true], [0.1875 * inch, 0.1875 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "name" : "Tube Plug with Sleeve (1 x 1 in, 1/16 in Wall)", "vendor" : "SWYFT Robotics", "partNumber" : "SR-TUBEBLOCK-01", "url" : "https://swyftrobotics.com/structure/swyft-tube-endcaps", "core" : [0.735 * inch, 0.735 * inch], "appearance" : "BLACK" },
            TubePlugWall.WALL_1_8 : { "width" : 0.735 * inch, "height" : 0.735 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.1875 * inch, -0.1875 * inch, true], [0.1875 * inch, -0.1875 * inch, true], [-0.1875 * inch, 0.1875 * inch, true], [0.1875 * inch, 0.1875 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "name" : "Tube Plug (1 x 1 in, 1/8 in Wall)", "vendor" : "SWYFT Robotics", "partNumber" : "SR-TUBEBLOCK-01", "url" : "https://swyftrobotics.com/structure/swyft-tube-endcaps", "appearance" : "BLACK" }
        },
        TubePlugDimensions.TUBE_2X1 : {
            TubePlugWall.WALL_0_035 : { "width" : 1.915 * inch, "height" : 0.915 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Lightened Tube Plug (2 x 1 in, 0.035 in Wall)", "vendor" : "SWYFT Robotics", "partNumber" : "SR-TUBEBLOCK-13", "url" : "https://swyftrobotics.com/structure/swyft-tube-endcaps", "appearance" : "BLACK" },
            TubePlugWall.WALL_1_16 : { "width" : 1.86 * inch, "height" : 0.86 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Lightened Tube Plug (2 x 1 in, 1/16 in Wall)", "vendor" : "SWYFT Robotics", "partNumber" : "SR-TUBEBLOCK-12", "url" : "https://swyftrobotics.com/structure/swyft-tube-endcaps", "appearance" : "BLACK" },
            TubePlugWall.WALL_1_8 : { "width" : 1.735 * inch, "height" : 0.735 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Tube Plug (2 x 1 in, 1/8 in Wall)", "vendor" : "SWYFT Robotics", "partNumber" : "SR-TUBEBLOCK-11", "url" : "https://swyftrobotics.com/structure/swyft-tube-endcaps", "appearance" : "BLACK" }
        }
    },
    TubePlugVendor.SDS : {
        TubePlugDimensions.TUBE_1X1 : {
            TubePlugWall.WALL_1_16 : { "width" : 0.86 * inch, "height" : 0.86 * inch, "endHoles" : [[0 * inch, 0 * inch, true]], "sideHoles" : [["Y", 0 * inch]], "name" : "Tube Plug (1 x 1 in, 1/16 in Wall)", "vendor" : "Swerve Drive Specialties", "url" : "https://www.swervedrivespecialties.com/products/tube-plug", "appearance" : "LIGHT_GRAY" }
        },
        TubePlugDimensions.TUBE_2X1 : {
            TubePlugWall.WALL_1_16 : { "width" : 1.86 * inch, "height" : 0.86 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Tube Plug (2 x 1 in, 1/16 in Wall)", "vendor" : "Swerve Drive Specialties", "url" : "https://www.swervedrivespecialties.com/products/tube-plug", "appearance" : "LIGHT_GRAY" }
        }
    },
    TubePlugVendor.LAI : {
        TubePlugDimensions.TUBE_1X1 : {
            TubePlugWall.WALL_1_16 : { "width" : 0.86 * inch, "height" : 0.86 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.1875 * inch, -0.1875 * inch, true], [0.1875 * inch, -0.1875 * inch, true], [-0.1875 * inch, 0.1875 * inch, true], [0.1875 * inch, 0.1875 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "name" : "Tube Plug (1 x 1 in, 1/16 in Wall)", "vendor" : "Last Anvil Innovations", "partNumber" : "240102", "url" : "https://lastanvil.com/products/1-x-1-x-0-0625-end-cap", "appearance" : "LIGHT_GRAY" },
            TubePlugWall.WALL_1_8 : { "width" : 0.735 * inch, "height" : 0.735 * inch, "endHoles" : [[0 * inch, 0 * inch, true], [-0.1875 * inch, -0.1875 * inch, true], [0.1875 * inch, -0.1875 * inch, true], [-0.1875 * inch, 0.1875 * inch, true], [0.1875 * inch, 0.1875 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", 0 * inch]], "name" : "Tube Plug (1 x 1 in, 1/8 in Wall)", "vendor" : "Last Anvil Innovations", "partNumber" : "240103", "url" : "https://lastanvil.com/products/1-x-1-x-0-0625-end-cap", "appearance" : "LIGHT_GRAY" }
        },
        TubePlugDimensions.TUBE_2X1 : {
            TubePlugWall.WALL_1_16 : { "width" : 1.86 * inch, "height" : 0.86 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Tube Plug (2 x 1 in, 1/16 in Wall)", "vendor" : "Last Anvil Innovations", "partNumber" : "240104", "url" : "https://lastanvil.com/products/1-x-1-x-0-0625-end-cap", "appearance" : "LIGHT_GRAY" },
            TubePlugWall.WALL_1_8 : { "width" : 1.735 * inch, "height" : 0.735 * inch, "endHoles" : [[-0.5 * inch, 0 * inch, true], [0 * inch, 0 * inch, true], [0.5 * inch, 0 * inch, true]], "sideHoles" : [["X", 0 * inch], ["Y", -0.5 * inch], ["Y", 0 * inch], ["Y", 0.5 * inch]], "name" : "Tube Plug (2 x 1 in, 1/8 in Wall)", "vendor" : "Last Anvil Innovations", "partNumber" : "240105", "url" : "https://lastanvil.com/products/1-x-1-x-0-0625-end-cap", "appearance" : "LIGHT_GRAY" }
        }
    }
};

/** The sleeves each vendor sells, by vendor, dimensions and wall, in inches. */
export const TUBE_PLUG_SLEEVES = {
    TubePlugVendor.WCP : {
        TubePlugDimensions.TUBE_1X1 : {
            TubePlugWall.MAXTUBE_CLASSIC : { "outside" : [0.4525, 0.4525], "cavity" : [0.3725, 0.3725], "opening" : [0.31, 0.31], "across" : [0], "up" : [0], "name" : "Tube Plug Sleeve (1 x 1 in, MAXTube Classic)", "vendor" : "West Coast Products", "partNumber" : "WCP-0384", "url" : "https://wcproducts.com/products/wcp-0384" },
            TubePlugWall.WALL_1_16 : { "outside" : [0.43, 0.43], "cavity" : [0.3725, 0.3725], "opening" : [0.31, 0.31], "across" : [0], "up" : [0], "name" : "Tube Plug Sleeve (1 x 1 in, 1/16 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-0383", "url" : "https://wcproducts.com/products/wcp-0383" },
            TubePlugWall.WALL_3_32 : { "outside" : [0.3925, 0.3925], "cavity" : [0.3725, 0.3725], "opening" : [0.31, 0.31], "across" : [0], "up" : [0], "name" : "Tube Plug Sleeve (1 x 1 in, 3/32 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-0382", "url" : "https://wcproducts.com/products/wcp-0382" }
        },
        TubePlugDimensions.TUBE_2X1 : {
            TubePlugWall.VERSATUBE_0_05 : { "outside" : [0.9425, 0.4425], "cavity" : [0.8725, 0.3725], "opening" : [0.8125, 0.3125], "across" : [-0.5, 0, 0.5], "up" : [0], "name" : "Tube Plug Sleeve (2 x 1 in, VersaTube 0.05 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-0380", "url" : "https://wcproducts.com/products/wcp-0380" },
            TubePlugWall.WALL_1_16 : { "outside" : [0.93, 0.43], "cavity" : [0.8725, 0.3725], "opening" : [0.805, 0.305], "across" : [-0.5, 0, 0.5], "up" : [0], "name" : "Tube Plug Sleeve (2 x 1 in, 1/16 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-0379", "url" : "https://wcproducts.com/products/wcp-0379" },
            TubePlugWall.WALL_3_32 : { "outside" : [0.895, 0.395], "cavity" : [0.8725, 0.3725], "opening" : [0.8125, 0.3125], "across" : [-0.5, 0, 0.5], "up" : [0], "name" : "Tube Plug Sleeve (2 x 1 in, 3/32 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-0378", "url" : "https://wcproducts.com/products/wcp-0378" }
        },
        TubePlugDimensions.TUBE_1_5X1_5 : {
            TubePlugWall.WALL_1_16 : { "outside" : [0.6825, 0.6825], "cavity" : [0.62, 0.62], "opening" : [0.5575, 0.5575], "across" : [-0.25, 0.25], "up" : [-0.25, 0.25], "name" : "Tube Plug Sleeve (1.5 x 1.5 in, 1/16 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-0381", "url" : "https://wcproducts.com/products/wcp-0381" }
        },
        TubePlugDimensions.TUBE_2X2 : {
            TubePlugWall.WALL_1_16 : { "outside" : [0.93, 0.93], "cavity" : [0.8725, 0.8725], "opening" : [0.805, 0.805], "across" : [-0.5, 0, 0.5], "up" : [-0.5, 0, 0.5], "name" : "Tube Plug Sleeve (2 x 2 in, 1/16 in Wall)", "vendor" : "West Coast Products", "partNumber" : "WCP-0377", "url" : "https://wcproducts.com/products/wcp-0377" }
        }
    }
};

/** The internal supports each vendor sells, by vendor, dimensions and wall, in inches. */
export const TUBE_SUPPORTS = {
    TubePlugVendor.REV : {
        TubePlugDimensions.TUBE_1X1 : {
            TubePlugWall.MAXTUBE_CLASSIC : { "outside" : [0.455, 0.455], "outline" : [[0.455, 0.1855], [0.389, 0.1855], [0.1855, 0.389, 0.3048, 0.3048], [0.1855, 0.455], [-0.1855, 0.455], [-0.1855, 0.389], [-0.389, 0.1855, -0.3048, 0.3048], [-0.455, 0.1855], [-0.455, -0.1855], [-0.389, -0.1855], [-0.1855, -0.389, -0.3048, -0.3048], [-0.1855, -0.455], [0.1855, -0.455], [0.1855, -0.389], [0.389, -0.1855, 0.3048, -0.3048], [0.455, -0.1855]], "across" : [0], "pockets" : [0.29, 0.209], "name" : "Tube Internal Support (1 x 1 in, MAXTube Classic)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2717", "mass" : 0.005 * kilogram, "appearance" : "BLACK", "url" : "https://www.revrobotics.com/maxtube-internal-supports/" },
            TubePlugWall.WALL_1_16 : { "outside" : [0.4325, 0.4325], "outline" : [], "across" : [0], "pockets" : [0.29, 0.209], "name" : "Tube Internal Support (1 x 1 in, 1/16 in Wall)", "vendor" : "REV Robotics", "partNumber" : "REV-21-3717", "mass" : 0.005 * kilogram, "appearance" : "BLACK", "url" : "https://www.revrobotics.com/ION-35-Sprockets/" },
            TubePlugWall.WALL_1_8 : { "outside" : [0.37, 0.37], "outline" : [], "across" : [0], "pockets" : [0.246, 0.205], "name" : "Tube Internal Support (1 x 1 in, 1/8 in Wall)", "vendor" : "REV Robotics", "partNumber" : "REV-21-3618", "mass" : 0.004 * kilogram, "appearance" : "MEDIUM_GRAY", "url" : "https://www.revrobotics.com/maxtube-internal-supports/" }
        },
        TubePlugDimensions.TUBE_2X1 : {
            TubePlugWall.MAXTUBE_CLASSIC_LIGHT : { "outside" : [0.955, 0.455], "outline" : [[0.955, 0.1875], [0.8897, 0.1875], [0.686, 0.3905, 0.8052, 0.3064], [0.686, 0.455], [-0.686, 0.455], [-0.686, 0.3905], [-0.8897, 0.1875, -0.8052, 0.3064], [-0.955, 0.1875], [-0.955, -0.1875], [-0.8897, -0.1875], [-0.686, -0.3905, -0.8052, -0.3064], [-0.686, -0.455], [0.686, -0.455], [0.686, -0.3905], [0.8897, -0.1875, 0.8052, -0.3064], [0.955, -0.1875]], "across" : [-0.5, 0, 0.5], "name" : "Tube Internal Support (2 x 1 in, MAXTube Classic Light)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2716", "mass" : 0.009 * kilogram, "appearance" : "BLACK", "url" : "https://www.revrobotics.com/maxtube-internal-supports/" },
            TubePlugWall.MAXTUBE_CLASSIC : { "outside" : [0.955, 0.37], "outline" : [[0.955, 0.1875], [0.8897, 0.1875], [0.724, 0.37, 0.8201, 0.2908], [-0.724, 0.37], [-0.8897, 0.1875, -0.8201, 0.2908], [-0.955, 0.1875], [-0.955, -0.1875], [-0.8897, -0.1875], [-0.724, -0.37, -0.8201, -0.2908], [0.724, -0.37], [0.8897, -0.1875, 0.8201, -0.2908], [0.955, -0.1875]], "across" : [-0.5, 0, 0.5], "name" : "Tube Internal Support (2 x 1 in, MAXTube Classic)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2715", "mass" : 0.009 * kilogram, "appearance" : "BLACK", "url" : "https://www.revrobotics.com/maxtube-internal-supports/" },
            TubePlugWall.WALL_1_16 : { "outside" : [0.9325, 0.4325], "outline" : [], "across" : [-0.5, 0, 0.5], "name" : "Tube Internal Support (2 x 1 in, 1/16 in Wall)", "vendor" : "REV Robotics", "partNumber" : "REV-21-3619", "mass" : 0.011 * kilogram, "appearance" : "BLACK", "url" : "https://www.revrobotics.com/maxtube-internal-supports/" },
            TubePlugWall.WALL_1_8 : { "outside" : [0.87, 0.37], "outline" : [], "across" : [-0.5, 0, 0.5], "name" : "Tube Internal Support (2 x 1 in, 1/8 in Wall)", "vendor" : "REV Robotics", "partNumber" : "REV-21-3620", "mass" : 0.008 * kilogram, "appearance" : "MEDIUM_GRAY", "url" : "https://www.revrobotics.com/maxtube-internal-supports/" },
            TubePlugWall.WALL_3_16 : { "outside" : [0.8075, 0.3075], "outline" : [], "across" : [-0.5, 0, 0.5], "name" : "Tube Internal Support (2 x 1 in, 3/16 in Wall)", "vendor" : "REV Robotics", "partNumber" : "REV-21-3623", "mass" : 0.007 * kilogram, "appearance" : "LIGHT_GRAY", "url" : "https://www.revrobotics.com/maxtube-internal-supports/" }
        }
    }
};
