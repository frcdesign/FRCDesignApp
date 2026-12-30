FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from gussetTables.ts by `fs gen` -- DO NOT EDIT */

export enum GussetVendor
{
    annotation { "Name" : "WCP" }
    WCP,
    annotation { "Name" : "ThriftyBot" }
    THRIFTYBOT,
    annotation { "Name" : "REV" }
    REV
}

export enum GussetShape
{
    annotation { "Name" : "90 degree" }
    DEG_90,
    annotation { "Name" : "90 degree, sharp corner" }
    DEG_90_SHARP,
    annotation { "Name" : "90 degree, elevator corner" }
    DEG_90_ELEVATOR,
    annotation { "Name" : "Large 90 degree" }
    DEG_90_LARGE,
    annotation { "Name" : "T" }
    T,
    annotation { "Name" : "T, sharp corners" }
    T_SHARP,
    annotation { "Name" : "Large T" }
    T_LARGE,
    annotation { "Name" : "Plus" }
    PLUS,
    annotation { "Name" : "Straight" }
    STRAIGHT,
    annotation { "Name" : "Joiner" }
    JOINER,
    annotation { "Name" : "30 degree" }
    DEG_30,
    annotation { "Name" : "45 degree" }
    DEG_45,
    annotation { "Name" : "60 degree" }
    DEG_60,
    annotation { "Name" : "120 degree" }
    DEG_120,
    annotation { "Name" : "135 degree" }
    DEG_135,
    annotation { "Name" : "150 degree" }
    DEG_150,
    annotation { "Name" : "Internal 3-4-5 shallow" }
    INTERNAL_SHALLOW,
    annotation { "Name" : "Internal 3-4-5 steep" }
    INTERNAL_STEEP,
    annotation { "Name" : "External 3-4-5 shallow" }
    EXTERNAL_SHALLOW,
    annotation { "Name" : "External 3-4-5 steep" }
    EXTERNAL_STEEP
}

export enum GussetScrew
{
    annotation { "Name" : "#10" }
    NO_10,
    annotation { "Name" : "#8" }
    NO_8
}

export enum BracketType
{
    annotation { "Name" : "Light duty" }
    LIGHT_DUTY,
    annotation { "Name" : "Inside corner" }
    INSIDE_CORNER,
    annotation { "Name" : "Cone bumper mount" }
    CONE_MOUNT
}

/** The gussets each vendor sells, by the gusset feature's parameters in order, in inches. */
export const GUSSETS = {
    GussetVendor.WCP : {
        GussetShape.DEG_90_SHARP : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-0.5, -0.5], [2.245, -0.5], [2.245, 0.5], [0.5, 0.5], [0.5, 2.245], [-0.5, 2.245]], "radii" : [0.25, 0.25, 0.25, 0, 0.25, 0.25], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [0, 0.5], [0, 1], [0, 1.5], [0, 2]], "hole" : 0.196, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://wcproducts.com/products/wcp-1060", "name" : "90 Degree Sharp Corner Gusset (#10, 0.098\" Thick)", "vendor" : "West Coast Products", "partNumber" : "WCP-1060" }
        },
        GussetShape.DEG_90 : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-0.5, -0.5], [2.245, -0.5], [2.245, 0.5], [0.5, 2.245], [-0.5, 2.245]], "radii" : [0.25, 0.25, 0.25, 0.25, 0.25], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [0, 0.5], [0, 1], [0, 1.5], [0, 2], [1, 1]], "hole" : 0.196, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://wcproducts.com/products/wcp-1061", "name" : "90 Degree Gusset (#10, 0.098\" Thick)", "vendor" : "West Coast Products", "partNumber" : "WCP-1061" }
        },
        GussetShape.DEG_90_ELEVATOR : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-0.1875, -0.1875], [2.245, -0.1875], [2.245, 0.5], [0.5, 0.5], [0.5, 2.245], [-0.1875, 2.245]], "radii" : [0.125, 0.125, 0.125, 0.125, 0.125, 0.125], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [0, 0.5], [0, 1], [0, 1.5], [0, 2]], "hole" : 0.196, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://wcproducts.com/products/wcp-1409", "name" : "90 Degree Elevator Corner Gusset (#10, 0.098\" Thick)", "vendor" : "West Coast Products", "partNumber" : "WCP-1409" }
        },
        GussetShape.T_SHARP : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-1.745, -0.5], [1.745, -0.5], [1.745, 0.5], [0.5, 0.5], [0.5, 2.245], [-0.5, 2.245], [-0.5, 0.5], [-1.745, 0.5]], "radii" : [0.25, 0.25, 0.25, 0, 0.25, 0.25, 0, 0.25], "holes" : [[-1.5, 0], [-1, 0], [-0.5, 0], [0, 0], [0.5, 0], [1, 0], [1.5, 0], [0, 0.5], [0, 1], [0, 1.5], [0, 2]], "hole" : 0.196, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://wcproducts.com/products/wcp-1069", "name" : "T Sharp Corner Gusset (#10, 0.098\" Thick)", "vendor" : "West Coast Products", "partNumber" : "WCP-1069" }
        },
        GussetShape.T : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-1.745, -0.5], [1.745, -0.5], [1.745, 0.5], [0.5, 2.245], [-0.5, 2.245], [-1.745, 0.5]], "radii" : [0.25, 0.25, 0.25, 0.25, 0.25, 0.25], "holes" : [[-1.5, 0], [-1, 0], [-0.5, 0], [0, 0], [0.5, 0], [1, 0], [1.5, 0], [0, 0.5], [0, 1], [0, 1.5], [0, 2], [-1, 1], [1, 1]], "hole" : 0.196, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://wcproducts.com/products/wcp-1070", "name" : "T Gusset (#10, 0.098\" Thick)", "vendor" : "West Coast Products", "partNumber" : "WCP-1070" }
        },
        GussetShape.T_LARGE : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-2.245, -0.5], [2.245, -0.5], [2.245, 0.6015], [0.6015, 2.245], [-0.6015, 2.245], [-2.245, 0.6015]], "radii" : [0.1181, 0.1181, 0.1181, 0.1181, 0.1181, 0.1181], "holes" : [[-2, 0], [-1.5, 0], [-1, 0], [-0.5, 0], [0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [-2, 0.5], [-1.5, 0.5], [-1, 0.5], [-0.5, 0.5], [0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 0.5], [-1.5, 1], [-1, 1], [-0.5, 1], [0, 1], [0.5, 1], [1, 1], [1.5, 1], [-1, 1.5], [-0.5, 1.5], [0, 1.5], [0.5, 1.5], [1, 1.5], [-0.5, 2], [0, 2], [0.5, 2]], "hole" : 0.196, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://wcproducts.com/products/wcp-1562", "name" : "2\" T Gusset (#10, 0.098\" Thick)", "vendor" : "West Coast Products", "partNumber" : "WCP-1562" }
        },
        GussetShape.PLUS : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-2.245, -0.5], [-0.5, -0.5], [-0.5, -2.245], [0.5, -2.245], [0.5, -0.5], [2.245, -0.5], [2.245, 0.5], [0.5, 0.5], [0.5, 2.245], [-0.5, 2.245], [-0.5, 0.5], [-2.245, 0.5]], "radii" : [0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25], "holes" : [[-2, 0], [-1.5, 0], [-1, 0], [-0.5, 0], [0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [0, 0.5], [0, 1], [0, 1.5], [0, 2], [0, -0.5], [0, -1], [0, -1.5], [0, -2]], "hole" : 0.196, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://wcproducts.com/products/wcp-1071", "name" : "Plus Gusset (#10, 0.098\" Thick)", "vendor" : "West Coast Products", "partNumber" : "WCP-1071" }
        },
        GussetShape.STRAIGHT : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-1.745, -0.5], [1.745, -0.5], [1.745, 0.5], [-1.745, 0.5]], "radii" : [0.25, 0.25, 0.25, 0.25], "holes" : [[-1.5, 0], [-1, 0], [-0.5, 0], [0, 0], [0.5, 0], [1, 0], [1.5, 0]], "hole" : 0.196, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://wcproducts.com/products/wcp-1072", "name" : "Straight Gusset (#10, 0.098\" Thick)", "vendor" : "West Coast Products", "partNumber" : "WCP-1072" }
        },
        GussetShape.JOINER : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-2, -1], [2, -1], [2, 1], [-2, 1]], "radii" : [0.25, 0.25, 0.25, 0.25], "holes" : [[-1.5, -0.5], [-1, -0.5], [-0.5, -0.5], [0, -0.5], [0.5, -0.5], [1, -0.5], [1.5, -0.5], [-1.5, 0], [-1, 0], [-0.5, 0], [0, 0], [0.5, 0], [1, 0], [1.5, 0], [-1.5, 0.5], [-1, 0.5], [-0.5, 0.5], [0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 0.5]], "hole" : 0.196, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://wcproducts.com/products/wcp-1256", "name" : "Joiner Gusset (#10, 0.098\" Thick)", "vendor" : "West Coast Products", "partNumber" : "WCP-1256" }
        },
        GussetShape.DEG_30 : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-0.1197, -0.5], [3.245, -0.5], [3.245, 0.5], [1.866, 0.5], [3.0603, 1.1895], [2.5603, 2.0555], [-0.3536, 0.3732]], "radii" : [0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25], "holes" : [[0, 0], [1, 0], [1.5, 0], [2, 0], [2.5, 0], [3, 0], [0.866, 0.5], [1.299, 0.75], [1.7321, 1], [2.1651, 1.25], [2.5981, 1.5]], "slot" : { "radius" : 0.5, "from" : 0, "to" : 30 }, "hole" : 0.196, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://wcproducts.com/products/wcp-1057", "name" : "30 Degree Gusset (#10, 0.098\" Thick)", "vendor" : "West Coast Products", "partNumber" : "WCP-1057" }
        },
        GussetShape.DEG_45 : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-0.0581, -0.5], [2.745, -0.5], [2.745, 0.5], [1.2071, 0.5], [2.2946, 1.5875], [1.5875, 2.2946], [-0.3946, 0.3125]], "radii" : [0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [2.5, 0], [0.3536, 0.3536], [0.7071, 0.7071], [1.0607, 1.0607], [1.4142, 1.4142], [1.7678, 1.7678]], "hole" : 0.196, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://wcproducts.com/products/wcp-1058", "name" : "45 Degree Gusset (#10, 0.098\" Thick)", "vendor" : "West Coast Products", "partNumber" : "WCP-1058" }
        },
        GussetShape.DEG_60 : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[0.0058, -0.5], [2.745, -0.5], [2.745, 0.5], [0.866, 0.5], [1.8055, 2.1272], [0.9395, 2.6272], [-0.4301, 0.255]], "radii" : [0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [2.5, 0], [0.25, 0.433], [0.5, 0.866], [0.75, 1.299], [1, 1.7321], [1.25, 2.1651]], "hole" : 0.196, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://wcproducts.com/products/wcp-1059", "name" : "60 Degree Gusset (#10, 0.098\" Thick)", "vendor" : "West Coast Products", "partNumber" : "WCP-1059" }
        },
        GussetShape.DEG_120 : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-0.2887, -0.5], [2.245, -0.5], [2.245, 0.5], [0.2887, 0.5], [-0.6895, 2.1942], [-1.5555, 1.6942]], "radii" : [0.25, 0.25, 0.25, 0.799, 0.25, 0.25], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [-0.25, 0.433], [-0.5, 0.866], [-0.75, 1.299], [-1, 1.7321]], "hole" : 0.196, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://wcproducts.com/products/wcp-1062", "name" : "120 Degree Gusset (#10, 0.098\" Thick)", "vendor" : "West Coast Products", "partNumber" : "WCP-1062" }
        },
        GussetShape.DEG_135 : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-1.941, 1.2339], [-0.2071, -0.5], [2.245, -0.5], [2.245, 0.5], [0.2071, 0.5], [-1.2339, 1.941]], "radii" : [0.25, 0.25, 0.25, 0.25, 1.3107, 0.25], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [-0.3536, 0.3536], [-0.7071, 0.7071], [-1.0607, 1.0607], [-1.4142, 1.4142]], "hole" : 0.196, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://wcproducts.com/products/wcp-1063", "name" : "135 Degree Gusset (#10, 0.098\" Thick)", "vendor" : "West Coast Products", "partNumber" : "WCP-1063" }
        },
        GussetShape.DEG_150 : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-2.1942, 0.6895], [-0.134, -0.5], [2.245, -0.5], [2.245, 0.5], [0.134, 0.5], [-1.6942, 1.5555]], "radii" : [0.25, 0.25, 0.25, 0.25, 2.299, 0.25], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [-0.433, 0.25], [-0.866, 0.5], [-1.299, 0.75], [-1.7321, 1]], "hole" : 0.196, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://wcproducts.com/products/wcp-1064", "name" : "150 Degree Gusset (#10, 0.098\" Thick)", "vendor" : "West Coast Products", "partNumber" : "WCP-1064" }
        },
        GussetShape.INTERNAL_SHALLOW : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-0.0916, -0.5], [3.245, -0.5], [3.245, 0.5], [1.5, 0.5], [2.896, 1.547], [2.296, 2.347], [-0.3733, 0.345]], "radii" : [0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [2.5, 0], [3, 0], [0.4, 0.3], [0.8, 0.6], [1.2, 0.9], [1.6, 1.2], [2, 1.5], [2.4, 1.8]], "hole" : 0.196, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://wcproducts.com/products/wcp-1065", "name" : "Internal 3-4-5 Shallow Gusset (#10, 0.098\" Thick)", "vendor" : "West Coast Products", "partNumber" : "WCP-1065" }
        },
        GussetShape.INTERNAL_STEEP : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-0.0239, -0.5], [2.745, -0.5], [2.745, 0.5], [1, 0.5], [2.047, 1.896], [1.247, 2.496], [-0.4144, 0.2809]], "radii" : [0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [2.5, 0], [0.3, 0.4], [0.6, 0.8], [0.9, 1.2], [1.2, 1.6], [1.5, 2]], "hole" : 0.196, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://wcproducts.com/products/wcp-1066", "name" : "Internal 3-4-5 Steep Gusset (#10, 0.098\" Thick)", "vendor" : "West Coast Products", "partNumber" : "WCP-1066" }
        },
        GussetShape.EXTERNAL_SHALLOW : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-2.096, 0.947], [-0.1667, -0.5], [2.245, -0.5], [2.245, 0.5], [0.1667, 0.5], [-1.496, 1.747]], "radii" : [0.25, 0.25, 0.25, 0.25, 1.75, 0.25], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [-0.4, 0.3], [-0.8, 0.6], [-1.2, 0.9], [-1.6, 1.2]], "hole" : 0.196, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://wcproducts.com/products/wcp-1067", "name" : "External 3-4-5 Shallow Gusset (#10, 0.098\" Thick)", "vendor" : "West Coast Products", "partNumber" : "WCP-1067" }
        },
        GussetShape.EXTERNAL_STEEP : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-0.25, -0.5], [2.245, -0.5], [2.245, 0.5], [0.25, 0.5], [-0.947, 2.096], [-1.747, 1.496]], "radii" : [0.25, 0.25, 0.25, 1, 0.25, 0.25], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [-0.3, 0.4], [-0.6, 0.8], [-0.9, 1.2], [-1.2, 1.6]], "hole" : 0.196, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://wcproducts.com/products/wcp-1068", "name" : "External 3-4-5 Steep Gusset (#10, 0.098\" Thick)", "vendor" : "West Coast Products", "partNumber" : "WCP-1068" }
        }
    },
    GussetVendor.REV : {
        GussetShape.DEG_90_SHARP : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-0.5, -0.25], [-0.25, -0.5], [1.99, -0.5], [2.24, -0.25], [2.24, 0.25], [1.99, 0.5], [0.5, 0.5], [0.5, 1.99], [0.25, 2.24], [-0.25, 2.24], [-0.5, 1.99]], "radii" : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [0, 0.5], [0, 1], [0, 1.5], [0, 2]], "hole" : 0.1968503937007874, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://www.revrobotics.com/1in-Brackets/", "name" : "90 Degree Sharp Corner Gusset (#10, 0.098\" Thick)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2295" }
        },
        GussetShape.DEG_90 : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-0.5, -0.25], [-0.25, -0.5], [1.99, -0.5], [2.24, -0.25], [2.24, 0.25], [0.25, 2.24], [-0.25, 2.24], [-0.5, 1.99]], "radii" : [0, 0, 0, 0, 0, 0, 0, 0], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 0.5], [0, 1], [0.5, 1], [1, 1], [0, 1.5], [0.5, 1.5], [0, 2]], "hole" : 0.1968503937007874, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://www.revrobotics.com/1in-Brackets/", "name" : "90 Degree Gusset (#10, 0.098\" Thick)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2296" }
        },
        GussetShape.T_SHARP : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-1.74, -0.25], [-1.49, -0.5], [1.49, -0.5], [1.74, -0.25], [1.74, 0.25], [1.49, 0.5], [0.5, 0.5], [0.5, 1.99], [0.25, 2.24], [-0.25, 2.24], [-0.5, 1.99], [-0.5, 0.5], [-1.49, 0.5], [-1.74, 0.25]], "radii" : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], "holes" : [[-1.5, 0], [-1, 0], [-0.5, 0], [0, 0], [0.5, 0], [1, 0], [1.5, 0], [0, 0.5], [0, 1], [0, 1.5], [0, 2]], "hole" : 0.1968503937007874, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://www.revrobotics.com/1in-Brackets/", "name" : "T Sharp Corner Gusset (#10, 0.098\" Thick)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2328" }
        },
        GussetShape.T : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-1.74, -0.25], [-1.49, -0.5], [1.49, -0.5], [1.74, -0.25], [1.74, 0.25], [0.5, 1.49], [0.5, 1.99], [0.25, 2.24], [-0.25, 2.24], [-0.5, 1.99], [-0.5, 1.49], [-1.74, 0.25]], "radii" : [0, 0, 0, 0, 0, 0.125, 0, 0, 0, 0, 0.125, 0], "holes" : [[-1.5, 0], [-1, 0], [-0.5, 0], [0, 0], [0.5, 0], [1, 0], [1.5, 0], [-1, 0.5], [-0.5, 0.5], [0, 0.5], [0.5, 0.5], [1, 0.5], [-0.5, 1], [0, 1], [0.5, 1], [0, 1.5], [0, 2]], "hole" : 0.1968503937007874, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://www.revrobotics.com/1in-Brackets/", "name" : "T Gusset (#10, 0.098\" Thick)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2329" }
        },
        GussetShape.STRAIGHT : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-1.74, -0.25], [-1.49, -0.5], [1.49, -0.5], [1.74, -0.25], [1.74, 0.25], [1.49, 0.5], [-1.49, 0.5], [-1.74, 0.25]], "radii" : [0, 0, 0, 0, 0, 0, 0, 0], "holes" : [[-1.5, 0], [-1, 0], [-0.5, 0], [0, 0], [0.5, 0], [1, 0], [1.5, 0]], "hole" : 0.1968503937007874, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://www.revrobotics.com/1in-Brackets/", "name" : "180 Degree Gusset (#10, 0.098\" Thick)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2302" }
        },
        GussetShape.DEG_30 : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-0.1145, -0.5], [3.49, -0.5], [3.74, -0.25], [3.74, 0.25], [3.3639, 1.6535], [3.1139, 2.0865], [2.7724, 2.178], [-0.3492, 0.3758]], "radii" : [0, 0, 0, 0, 0, 0, 0, 0], "holes" : [[0, 0], [1, 0], [1.5, 0], [2, 0], [2.5, 0], [3, 0], [3.5, 0], [0.866, 0.5], [1.299, 0.75], [1.7321, 1], [2.1651, 1.25], [2.5981, 1.5], [3.0311, 1.75]], "slot" : { "radius" : 0.5, "from" : 0, "to" : 30 }, "hole" : 0.1968503937007874, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://www.revrobotics.com/1in-Brackets/", "name" : "30 Degree Gusset (#10, 0.098\" Thick)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2291" }
        },
        GussetShape.DEG_45 : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-0.0527, -0.5], [2.99, -0.5], [3.24, -0.25], [3.24, 0.25], [2.99, 0.5], [2.1682, 0.5], [1.8867, 1.1796], [2.4678, 1.7607], [2.4678, 2.1142], [2.1142, 2.4678], [1.7607, 2.4678], [-0.3908, 0.3163]], "radii" : [0, 0, 0, 0, 0, 0.125, 0.125, 0, 0, 0, 0, 0], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [2.5, 0], [3, 0], [0.3536, 0.3536], [0.7071, 0.7071], [1.0607, 1.0607], [1.4142, 1.4142], [1.7678, 1.7678], [2.1213, 2.1213]], "hole" : 0.1968503937007874, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://www.revrobotics.com/1in-Brackets/", "name" : "45 Degree Gusset (#10, 0.098\" Thick)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2292" }
        },
        GussetShape.DEG_60 : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[0.0115, -0.5], [2.49, -0.5], [2.74, -0.25], [2.74, 0.25], [2.49, 0.5], [1.5774, 0.5], [1.2217, 1.116], [1.678, 1.9064], [1.5865, 2.2479], [1.1535, 2.4979], [0.812, 2.4064], [-0.4272, 0.26]], "radii" : [0, 0, 0, 0, 0, 0.125, 0.125, 0, 0, 0, 0, 0], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [2.5, 0], [0.25, 0.433], [0.5, 0.866], [0.75, 1.299], [1, 1.7321], [1.25, 2.1651]], "hole" : 0.1968503937007874, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://www.revrobotics.com/1in-Brackets/", "name" : "60 Degree Gusset (#10, 0.098\" Thick)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2293" }
        },
        GussetShape.DEG_120 : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-0.366, -0.366], [-0.134, -0.5], [1.99, -0.5], [2.24, -0.25], [2.24, 0.25], [1.99, 0.5], [-0.562, 1.9734], [-0.9035, 2.0649], [-1.3365, 1.8149], [-1.428, 1.4734]], "radii" : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [-0.25, 0.433], [-0.5, 0.866], [-0.75, 1.299], [-1, 1.7321]], "hole" : 0.1968503937007874, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://www.revrobotics.com/1in-Brackets/", "name" : "120 Degree Gusset (#10, 0.098\" Thick)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2298" }
        },
        GussetShape.DEG_135 : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-0.2832, -0.4239], [-0.0995, -0.5], [1.99, -0.5], [2.24, -0.25], [2.24, 0.25], [1.99, 0.5], [-1.0536, 1.7607], [-1.4071, 1.7607], [-1.7607, 1.4071], [-1.7607, 1.0536]], "radii" : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [-0.3536, 0.3536], [-0.7071, 0.7071], [-1.0607, 1.0607], [-1.4142, 1.4142]], "hole" : 0.1968503937007874, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://www.revrobotics.com/1in-Brackets/", "name" : "135 Degree Gusset (#10, 0.098\" Thick)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2299" }
        },
        GussetShape.DEG_150 : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-1.9734, 0.562], [-0.193, -0.4659], [-0.0658, -0.5], [1.99, -0.5], [2.24, -0.25], [2.24, 0.25], [1.99, 0.5], [-1.4734, 1.428], [-1.8149, 1.3365], [-2.0649, 0.9035]], "radii" : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [-0.433, 0.25], [-0.866, 0.5], [-1.299, 0.75], [-1.7321, 1]], "hole" : 0.1968503937007874, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://www.revrobotics.com/1in-Brackets/", "name" : "150 Degree Gusset (#10, 0.098\" Thick)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2300" }
        },
        GussetShape.INTERNAL_SHALLOW : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-0.0863, -0.5], [2.99, -0.5], [3.24, -0.25], [3.24, 0.25], [2.99, 0.5], [2.2208, 0.5], [2.0766, 0.9325], [2.692, 1.394], [2.742, 1.744], [2.442, 2.144], [2.092, 2.194], [-0.3691, 0.3482]], "radii" : [0, 0, 0, 0, 0, 0.125, 0.125, 0, 0, 0, 0, 0], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [2.5, 0], [3, 0], [0.4, 0.3], [0.8, 0.6], [1.2, 0.9], [1.6, 1.2], [2, 1.5], [2.4, 1.8]], "hole" : 0.1968503937007874, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://www.revrobotics.com/1in-Brackets/", "name" : "Internal 3-4-5 Shallow Gusset (#10, 0.098\" Thick)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2316" }
        },
        GussetShape.INTERNAL_STEEP : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-0.0183, -0.5], [2.49, -0.5], [2.74, -0.25], [2.74, 0.25], [2.49, 0.5], [1.618, 0.5], [1.3708, 0.9944], [1.894, 1.692], [1.844, 2.042], [1.444, 2.342], [1.094, 2.292], [-0.411, 0.2853]], "radii" : [0, 0, 0, 0, 0, 0.125, 0.125, 0, 0, 0, 0, 0], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [2.5, 0], [0.3, 0.4], [0.6, 0.8], [0.9, 1.2], [1.2, 1.6], [1.5, 2]], "hole" : 0.1968503937007874, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://www.revrobotics.com/1in-Brackets/", "name" : "Internal 3-4-5 Steep Gusset (#10, 0.098\" Thick)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2317" }
        },
        GussetShape.EXTERNAL_SHALLOW : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-1.892, 0.794], [-0.2351, -0.4487], [-0.0811, -0.5], [1.99, -0.5], [2.24, -0.25], [2.24, 0.25], [1.99, 0.5], [-1.292, 1.594], [-1.642, 1.544], [-1.942, 1.144]], "radii" : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [-0.4, 0.3], [-0.8, 0.6], [-1.2, 0.9], [-1.6, 1.2]], "hole" : 0.1968503937007874, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://www.revrobotics.com/1in-Brackets/", "name" : "External 3-4-5 Shallow Gusset (#10, 0.098\" Thick)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2320" }
        },
        GussetShape.EXTERNAL_STEEP : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-0.3292, -0.3944], [-0.118, -0.5], [1.99, -0.5], [2.24, -0.25], [2.24, 0.25], [1.99, 0.5], [-0.794, 1.892], [-1.144, 1.942], [-1.544, 1.642], [-1.594, 1.292]], "radii" : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [-0.3, 0.4], [-0.6, 0.8], [-0.9, 1.2], [-1.2, 1.6]], "hole" : 0.1968503937007874, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://www.revrobotics.com/1in-Brackets/", "name" : "External 3-4-5 Steep Gusset (#10, 0.098\" Thick)", "vendor" : "REV Robotics", "partNumber" : "REV-21-2319" }
        }
    },
    GussetVendor.THRIFTYBOT : {
        GussetShape.T_SHARP : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-1.75, -0.5], [1.75, -0.5], [1.75, 0.5], [0.5, 0.5], [0.5, 2.75], [-0.5, 2.75], [-0.5, 0.5], [-1.75, 0.5]], "radii" : [0.1575, 0.1575, 0.1575, 0, 0.1575, 0.1575, 0, 0.1575], "holes" : [[-1.5, 0], [-1, 0], [-0.5, 0], [0, 0], [0.5, 0], [1, 0], [1.5, 0], [0, 1], [0, 1.5], [0, 2], [0, 2.5]], "hole" : 0.1968503937007874, "size" : "#10", "material" : "ALUMINUM", "url" : "https://www.thethriftybot.com/products/qty-8-aluminum-t-gussets-5mm-hole-size", "name" : "T Gusset (#10, 0.098\" Thick)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0083" },
            GussetScrew.NO_8 : { "thickness" : 0.0984, "corners" : [[-1.75, -0.5], [1.75, -0.5], [1.75, 0.5], [0.5, 0.5], [0.5, 2.75], [-0.5, 2.75], [-0.5, 0.5], [-1.75, 0.5]], "radii" : [0, 0, 0, 0, 0, 0, 0, 0], "holes" : [[-1.5, 0], [-1, 0], [-0.5, 0], [0, 0], [0.5, 0], [1, 0], [1.5, 0], [0, 0.5], [0, 1], [0, 1.5], [0, 2], [0, 2.5]], "hole" : 0.163, "size" : "#8", "material" : "ALUMINUM", "url" : "https://www.thethriftybot.com/products/qty-8-aluminum-t-gussets", "name" : "T Gusset (#8, 0.098\" Thick)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0012" }
        },
        GussetShape.DEG_90_SHARP : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-0.5, -0.5], [2.25, -0.5], [2.25, 0.5], [0.5, 0.5], [0.5, 2.25], [-0.5, 2.25]], "radii" : [0.1575, 0.1575, 0.1575, 0, 0.1575, 0.1575], "holes" : [[0, 0], [1, 0], [1.5, 0], [2, 0], [0, 1], [0, 1.5], [0, 2]], "hole" : 0.1968503937007874, "size" : "#10", "material" : "ALUMINUM", "url" : "https://www.thethriftybot.com/products/qty-8-aluminum-l-gussets-5mm-hole-size", "name" : "L Gusset (#10, 0.098\" Thick)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0082" },
            GussetScrew.NO_8 : { "thickness" : 0.0984, "corners" : [[-0.5, -0.5], [2.25, -0.5], [2.25, 0.5], [0.5, 0.5], [0.5, 2.25], [-0.5, 2.25]], "radii" : [0, 0, 0, 0, 0, 0], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [0, 0.5], [0, 1], [0, 1.5], [0, 2]], "hole" : 0.163, "size" : "#8", "material" : "ALUMINUM", "url" : "https://www.thethriftybot.com/products/qty-8-aluminum-l-gussets", "name" : "L Gusset (#8, 0.098\" Thick)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0007" }
        },
        GussetShape.DEG_90_ELEVATOR : {
            GussetScrew.NO_8 : { "thickness" : 0.0984, "corners" : [[-0.188, -0.188], [2.25, -0.188], [2.25, 0.5], [0.5, 0.5], [0.5, 2.25], [-0.188, 2.25]], "radii" : [0.125, 0.125, 0.125, 0, 0.125, 0.125], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [0, 0.5], [0, 1], [0, 1.5], [0, 2]], "hole" : 0.163, "size" : "#8", "material" : "ALUMINUM_5052", "url" : "https://www.thethriftybot.com/products/qty-8-90-degree-elevator-gussets", "name" : "90 Degree Elevator Gusset (#8, 0.098\" Thick)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0041" }
        },
        GussetShape.DEG_90_LARGE : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-0.5, -0.5], [2.25, -0.5], [2.25, 0.5], [0.5, 2.25], [-0.5, 2.25]], "radii" : [0.1575, 0.1575, 0.1575, 0.1575, 0.1575], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 0.5], [0, 1], [0.5, 1], [1, 1], [1.5, 1], [0, 1.5], [0.5, 1.5], [1, 1.5], [0, 2], [0.5, 2]], "hole" : 0.1968503937007874, "size" : "#10", "material" : "ALUMINUM", "url" : "https://www.thethriftybot.com/products/qty-2-aluminum-big-l-gussets-5mm-hole-size", "name" : "Big L Gusset (#10, 0.098\" Thick)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0088" }
        },
        GussetShape.T_LARGE : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-2.25, -0.5], [2.25, -0.5], [2.25, 0.5], [0.5, 2.25], [-0.5, 2.25], [-2.25, 0.5]], "radii" : [0.125, 0.125, 0.125, 0.125, 0.125, 0.125], "holes" : [[-2, 0], [-1.5, 0], [-1, 0], [-0.5, 0], [0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [-2, 0.5], [-1.5, 0.5], [-1, 0.5], [-0.5, 0.5], [0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 0.5], [-1.5, 1], [-1, 1], [-0.5, 1], [0, 1], [0.5, 1], [1, 1], [1.5, 1], [-1, 1.5], [-0.5, 1.5], [0, 1.5], [0.5, 1.5], [1, 1.5], [-0.5, 2], [0, 2], [0.5, 2]], "hole" : 0.1968503937007874, "size" : "#10", "material" : "ALUMINUM", "url" : "https://www.thethriftybot.com/products/qty-2-aluminum-big-t-gussets-5mm-hole-size", "name" : "Big T Gusset (#10, 0.098\" Thick)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0089" }
        },
        GussetShape.JOINER : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-2, -1], [2, -1], [2, 1], [-2, 1]], "radii" : [0.1575, 0.1575, 0.1575, 0.1575], "holes" : [[-1.5, -0.5], [-1, -0.5], [-0.5, -0.5], [0, -0.5], [0.5, -0.5], [1, -0.5], [1.5, -0.5], [-1.5, 0], [-1, 0], [-0.5, 0], [0, 0], [0.5, 0], [1, 0], [1.5, 0], [-1.5, 0.5], [-1, 0.5], [-0.5, 0.5], [0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 0.5]], "hole" : 0.201, "size" : "#10", "material" : "ALUMINUM", "url" : "https://www.thethriftybot.com/products/qty-2-aluminum-180-degree-gussets-5mm-hole-size", "name" : "Joiner Gusset (#10, 0.098\" Thick)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0086" }
        },
        GussetShape.DEG_45 : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-0.1376, -0.5], [2.75, -0.5], [2.75, 0.5], [1.2071, 0.5], [2.2981, 1.591], [1.591, 2.2981], [-0.4508, 0.2563]], "radii" : [0.1575, 0.1575, 0.1575, 0.1575, 0.1575, 0.1575, 0.1575], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [2.5, 0], [0.3536, 0.3536], [0.7071, 0.7071], [1.0607, 1.0607], [1.4142, 1.4142], [1.7678, 1.7678]], "hole" : 0.1968503937007874, "size" : "#10", "material" : "ALUMINUM", "url" : "https://www.thethriftybot.com/products/qty-2-aluminum-45-degree-gussets-5mm-hole-size", "name" : "45 Degree Gusset (#10, 0.098\" Thick)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0084" }
        },
        GussetShape.DEG_135 : {
            GussetScrew.NO_10 : { "thickness" : 0.0984, "corners" : [[-0.2071, -0.5], [2.25, -0.5], [2.25, 0.5], [-1.2374, 1.9445], [-1.9445, 1.2374]], "radii" : [0.1575, 0.1575, 0.1575, 0.1575, 0.1575], "holes" : [[0, 0], [0.5, 0], [1, 0], [1.5, 0], [2, 0], [-0.3536, 0.3536], [-0.7071, 0.7071], [-1.0607, 1.0607], [-1.4142, 1.4142]], "hole" : 0.1968503937007874, "size" : "#10", "material" : "ALUMINUM", "url" : "https://www.thethriftybot.com/products/qty-2-aluminum-135-degree-gussets-5mm-hole-size", "name" : "135 Degree Gusset (#10, 0.098\" Thick)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0085" }
        }
    }
};

/** The motor plates each vendor sells, in inches. */
export const MOTOR_PLATES = {
    GussetVendor.WCP : { "center" : 0.875, "openHoles" : { "hole" : 0.134, "at" : [[0.4921, 0], [-0.4921, 0]] }, "metricHoles" : [{ "size" : "M3", "hole" : 0.134, "at" : [[0.5455, 0.315], [0, 0.6299], [-0.5455, 0.315], [-0.5455, -0.315], [0, -0.6299], [0.5455, -0.315]] }, { "size" : "M4", "hole" : 0.177, "at" : [[0.2854, 0.4944], [-0.2854, 0.4944], [-0.2854, -0.4944], [0.2854, -0.4944]] }], "thickness" : 0.11811023622047245, "corners" : [[-1.25, -2.25], [1.25, -2.25], [1.25, 1.25], [-1.25, 1.25]], "radii" : [0.125, 0.125, 0.125, 0.125], "holes" : [[1, 0], [0.7071, 0.7071], [0, 1], [-0.7071, 0.7071], [-1, 0], [-0.7071, -0.7071], [0, -1], [0.7071, -0.7071], [0.75, 0], [-0.75, 0], [-1, -1.75], [-0.5, -1.75], [0, -1.75], [0.5, -1.75], [1, -1.75], [-1, -1.25], [-0.5, -1.25], [0, -1.25], [0.5, -1.25], [1, -1.25]], "hole" : 0.196, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://wcproducts.com/products/wcp-1410", "name" : "Universal Motor Plate (#10, 0.118\" Thick)", "vendor" : "West Coast Products", "partNumber" : "WCP-1410" }
};

/** The corner brackets each vendor sells, by the bracket feature's parameters in order, in inches. */
export const BRACKETS = {
    GussetVendor.WCP : {
        BracketType.CONE_MOUNT : {
            GussetScrew.NO_10 : { "kind" : "CONE_MOUNT", "hole" : 0.196, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://wcproducts.com/products/wcp-1576", "name" : "Cone Bumper Mount Bracket", "vendor" : "West Coast Products", "partNumber" : "WCP-1576" }
        },
        BracketType.LIGHT_DUTY : {
            GussetScrew.NO_10 : { "kind" : "LIGHT_DUTY", "bent" : { "width" : 0.75, "thickness" : 0.06, "holeAt" : 0.5, "bend" : 0.12 }, "hole" : 0.196, "size" : "#10", "material" : "ALUMINUM_5052", "url" : "https://wcproducts.com/products/wcp-0697", "name" : "90 Degree Mounting Bracket (#10)", "vendor" : "West Coast Products", "partNumber" : "WCP-0697" },
            GussetScrew.NO_8 : { "kind" : "LIGHT_DUTY", "bent" : { "width" : 0.75, "thickness" : 0.06, "holeAt" : 0.5, "bend" : 0.12 }, "hole" : 0.169, "size" : "#8", "material" : "ALUMINUM_5052", "url" : "https://wcproducts.com/products/wcp-0340", "name" : "90 Degree Mounting Bracket (#8)", "vendor" : "West Coast Products", "partNumber" : "WCP-0340" }
        }
    },
    GussetVendor.THRIFTYBOT : {
        BracketType.LIGHT_DUTY : {
            GussetScrew.NO_8 : { "kind" : "LIGHT_DUTY", "bent" : { "width" : 1, "thickness" : 0.05905511811023623, "holeAt" : 0.5, "bend" : 0.1216 }, "hole" : 0.163, "size" : "#8", "material" : "ALUMINUM_5052", "url" : "https://www.thethriftybot.com/products/qty-10-light-duty-90-degree-bracket", "name" : "90 Degree Mounting Bracket (#8)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0019" }
        }
    },
    GussetVendor.REV : {
        BracketType.INSIDE_CORNER : {
            GussetScrew.NO_10 : { "kind" : "INSIDE_CORNER", "hole" : 0.221, "size" : "#10", "material" : "ALUMINUM_6063", "url" : "https://www.revrobotics.com/REV-21-1203/", "name" : "1\" Inside Corner Bracket", "vendor" : "REV Robotics", "partNumber" : "REV-21-1203" }
        }
    }
};
