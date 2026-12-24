FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from hatTables.ts by `fs gen` -- DO NOT EDIT */

export enum BearingHatVendor
{
    annotation { "Name" : "WCP" }
    WCP,
    annotation { "Name" : "ThriftyBot" }
    THRIFTYBOT,
    annotation { "Name" : "AndyMark" }
    ANDYMARK,
    annotation { "Name" : "REV" }
    REV
}

export enum BearingHatType
{
    annotation { "Name" : "Retention" }
    RETENTION,
    annotation { "Name" : "Mount" }
    MOUNT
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
    annotation { "Name" : "1 in" }
    IN_1,
    annotation { "Name" : "0.5 in" }
    IN_0_5
}

/** What each vendor makes, by vendor, type, style, size and centers: each plate's sizes and properties, from its STEP file. */
export const BEARING_HATS = {
    BearingHatVendor.WCP : {
        BearingHatType.RETENTION : {
            BearingHatStyle.CENTER : {
                BearingHatSize.OD_0_875 : {
                    BearingHatCenters.IN_1_25 : { "outerDiameter" : 0.875 * inch, "centers" : 1.25 * inch, "holes" : [{ "x" : -0.625 * inch, "lobe" : true, "screw" : true }, { "x" : 0.625 * inch, "lobe" : true, "screw" : true }], "thickness" : 0.1181 * inch, "rim" : 0.125 * inch, "lobeRadius" : 0.25 * inch, "holeDiameter" : 0.196 * inch, "boreDiameter" : 0.875 * inch, "counterboreDiameter" : 1 * inch, "counterboreDepth" : 0.0625 * inch, "name" : "0.875\" OD Bearing Retention Plate (1.25\" C-C)", "vendor" : "West Coast Products", "partNumber" : "WCP-0487", "url" : "https://wcproducts.com/products/wcp-0487", "material" : "ALUMINUM", "appearance" : "LIGHT_GRAY" },
                    BearingHatCenters.IN_2 : { "outerDiameter" : 0.875 * inch, "centers" : 2 * inch, "holes" : [{ "x" : -1 * inch, "lobe" : true, "screw" : true }, { "x" : 1 * inch, "lobe" : true, "screw" : true }], "thickness" : 0.1181 * inch, "rim" : 0.125 * inch, "lobeRadius" : 0.25 * inch, "holeDiameter" : 0.196 * inch, "boreDiameter" : 0.875 * inch, "counterboreDiameter" : 1 * inch, "counterboreDepth" : 0.0625 * inch, "name" : "0.875\" OD Bearing Retention Plate (2\" C-C)", "vendor" : "West Coast Products", "partNumber" : "WCP-0327", "url" : "https://wcproducts.com/products/wcp-0327", "material" : "ALUMINUM", "appearance" : "LIGHT_GRAY" }
                },
                BearingHatSize.OD_1_125 : {
                    BearingHatCenters.IN_1_5 : { "outerDiameter" : 1.125 * inch, "centers" : 1.5 * inch, "holes" : [{ "x" : -0.75 * inch, "lobe" : true, "screw" : true }, { "x" : 0.75 * inch, "lobe" : true, "screw" : true }], "thickness" : 0.1181 * inch, "rim" : 0.125 * inch, "lobeRadius" : 0.25 * inch, "holeDiameter" : 0.196 * inch, "boreDiameter" : 1.125 * inch, "counterboreDiameter" : 1.25 * inch, "counterboreDepth" : 0.0625 * inch, "name" : "1.125\" OD Bearing Retention Plate (1.5\" C-C)", "vendor" : "West Coast Products", "partNumber" : "WCP-0488", "url" : "https://wcproducts.com/products/wcp-0488", "material" : "ALUMINUM", "appearance" : "LIGHT_GRAY" },
                    BearingHatCenters.IN_2 : { "outerDiameter" : 1.125 * inch, "centers" : 2 * inch, "holes" : [{ "x" : -1 * inch, "lobe" : true, "screw" : true }, { "x" : 1 * inch, "lobe" : true, "screw" : true }], "thickness" : 0.1181 * inch, "rim" : 0.125 * inch, "lobeRadius" : 0.25 * inch, "holeDiameter" : 0.196 * inch, "boreDiameter" : 1.125 * inch, "counterboreDiameter" : 1.25 * inch, "counterboreDepth" : 0.0625 * inch, "name" : "1.125\" OD Bearing Retention Plate (2\" C-C)", "vendor" : "West Coast Products", "partNumber" : "WCP-0328", "url" : "https://wcproducts.com/products/wcp-0328", "material" : "ALUMINUM", "appearance" : "LIGHT_GRAY" }
                }
            }
        },
        BearingHatType.MOUNT : {
            BearingHatStyle.CENTER : {
                BearingHatSize.OD_0_875 : {
                    BearingHatCenters.IN_2 : { "outerDiameter" : 0.875 * inch, "centers" : 2 * inch, "holes" : [{ "x" : -1 * inch, "lobe" : true, "screw" : true }, { "x" : 1 * inch, "lobe" : true, "screw" : true }], "thickness" : 0.2362 * inch, "rim" : 0.125 * inch, "lobeRadius" : 0.1875 * inch, "holeDiameter" : 0.159 * inch, "thread" : { "size" : "#10", "pitch" : "32 tpi", "majorDiameter" : 0.19 * inch }, "boreDiameter" : 0.875 * inch, "name" : "0.875\" OD Bearing Roller Center Plate", "vendor" : "West Coast Products", "partNumber" : "WCP-0105", "url" : "https://wcproducts.com/products/wcp-0105", "material" : "ALUMINUM", "appearance" : "LIGHT_GRAY" }
                },
                BearingHatSize.OD_1_125 : {
                    BearingHatCenters.IN_2 : { "outerDiameter" : 1.125 * inch, "centers" : 2 * inch, "holes" : [{ "x" : -1 * inch, "lobe" : true, "screw" : true }, { "x" : 1 * inch, "lobe" : true, "screw" : true }], "thickness" : 0.25 * inch, "rim" : 0.125 * inch, "lobeRadius" : 0.25 * inch, "holeDiameter" : 0.159 * inch, "thread" : { "size" : "#10", "pitch" : "32 tpi", "majorDiameter" : 0.19 * inch }, "boreDiameter" : 1.125 * inch, "name" : "1.125\" OD Bearing Roller Center Plate", "vendor" : "West Coast Products", "partNumber" : "WCP-0476", "url" : "https://wcproducts.com/products/wcp-0476", "material" : "ALUMINUM", "appearance" : "LIGHT_GRAY" }
                }
            },
            BearingHatStyle.END : {
                BearingHatSize.OD_0_875 : {
                    BearingHatCenters.IN_0_5 : { "outerDiameter" : 0.875 * inch, "centers" : 0.5 * inch, "holes" : [{ "x" : 1 * inch, "lobe" : false, "screw" : true }, { "x" : 1.5 * inch, "lobe" : true, "screw" : true }], "thickness" : 0.2362 * inch, "rim" : 0.125 * inch, "lobeRadius" : 0.1875 * inch, "holeDiameter" : 0.159 * inch, "thread" : { "size" : "#10", "pitch" : "32 tpi", "majorDiameter" : 0.19 * inch }, "boreDiameter" : 0.875 * inch, "name" : "0.875\" OD Bearing Roller End Plate", "vendor" : "West Coast Products", "partNumber" : "WCP-0104", "url" : "https://wcproducts.com/products/wcp-0104", "material" : "ALUMINUM", "appearance" : "LIGHT_GRAY" }
                },
                BearingHatSize.OD_1_125 : {
                    BearingHatCenters.IN_1 : { "outerDiameter" : 1.125 * inch, "centers" : 1 * inch, "holes" : [{ "x" : 1 * inch, "lobe" : false, "screw" : true }, { "x" : 2 * inch, "lobe" : true, "screw" : true }], "thickness" : 0.25 * inch, "rim" : 0.125 * inch, "lobeRadius" : 0.25 * inch, "holeDiameter" : 0.159 * inch, "thread" : { "size" : "#10", "pitch" : "32 tpi", "majorDiameter" : 0.19 * inch }, "boreDiameter" : 1.125 * inch, "name" : "1.125\" OD Bearing Roller End Plate", "vendor" : "West Coast Products", "partNumber" : "WCP-0475", "url" : "https://wcproducts.com/products/wcp-0475", "material" : "ALUMINUM", "appearance" : "LIGHT_GRAY" }
                }
            }
        }
    },
    BearingHatVendor.THRIFTYBOT : {
        BearingHatType.RETENTION : {
            BearingHatStyle.CENTER : {
                BearingHatSize.OD_1_125 : {
                    BearingHatCenters.IN_2 : { "outerDiameter" : 1.125 * inch, "centers" : 2 * inch, "holes" : [{ "x" : -1 * inch, "lobe" : true, "screw" : true }, { "x" : 1 * inch, "lobe" : true, "screw" : true }], "thickness" : 0.125 * inch, "rim" : 0.1255 * inch, "lobeRadius" : 0.2205 * inch, "holeDiameter" : 0.191 * inch, "boreDiameter" : 1.126 * inch, "counterboreDiameter" : 1.235 * inch, "counterboreDepth" : 0.065 * inch, "name" : "1.125\" OD Bearing Retention Hat (2\" C-C)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0059", "url" : "https://www.thethriftybot.com/products/qty-4-bearing-retention-hats", "material" : "ALUMINUM", "appearance" : "BLACK" }
                }
            },
            BearingHatStyle.END : {
                BearingHatSize.OD_1_125 : {
                    BearingHatCenters.IN_0_5 : { "outerDiameter" : 1.125 * inch, "centers" : 0.5 * inch, "holes" : [{ "x" : 1 * inch, "lobe" : false, "screw" : true }, { "x" : 1.5 * inch, "lobe" : true, "screw" : true }], "thickness" : 0.125 * inch, "rim" : 0.1255 * inch, "lobeRadius" : 0.181 * inch, "holeDiameter" : 0.1969 * inch, "boreDiameter" : 1.126 * inch, "counterboreDiameter" : 1.235 * inch, "counterboreDepth" : 0.065 * inch, "name" : "1.125\" OD Inline Bearing Hat", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0101", "url" : "https://www.thethriftybot.com/products/qty-4-inline-bearing-hats", "material" : "ALUMINUM", "appearance" : "BLACK" }
                }
            }
        }
    },
    BearingHatVendor.ANDYMARK : {
        BearingHatType.RETENTION : {
            BearingHatStyle.CENTER : {
                BearingHatSize.OD_0_875 : {
                    BearingHatCenters.IN_2 : { "outerDiameter" : 0.875 * inch, "centers" : 2 * inch, "holes" : [{ "x" : -1 * inch, "lobe" : true, "screw" : true }, { "x" : 1 * inch, "lobe" : true, "screw" : true }, { "x" : -0.7071067811865476 * inch, "lobe" : false, "screw" : false }, { "x" : 0.7071067811865476 * inch, "lobe" : false, "screw" : false }], "thickness" : 0.125 * inch, "rim" : 0.125 * inch, "lobeRadius" : 0.25 * inch, "holeDiameter" : 0.196 * inch, "boreDiameter" : 0.875 * inch, "counterboreDiameter" : 1 * inch, "counterboreDepth" : 0.0625 * inch, "name" : "0.875\" OD Bearing Symmetric Retention Plate", "vendor" : "AndyMark", "partNumber" : "am-5669", "url" : "https://andymark.com/products/bearing-retention-and-mount-plates", "material" : "ALUMINUM", "appearance" : "LIGHT_GRAY" }
                },
                BearingHatSize.OD_1_125 : {
                    BearingHatCenters.IN_2 : { "outerDiameter" : 1.125 * inch, "centers" : 2 * inch, "holes" : [{ "x" : -1 * inch, "lobe" : true, "screw" : true }, { "x" : 1 * inch, "lobe" : true, "screw" : true }, { "x" : -0.7071067811865476 * inch, "lobe" : false, "screw" : false }, { "x" : 0.7071067811865476 * inch, "lobe" : false, "screw" : false }], "thickness" : 0.125 * inch, "rim" : 0.125 * inch, "lobeRadius" : 0.25 * inch, "holeDiameter" : 0.196 * inch, "boreDiameter" : 1.125 * inch, "counterboreDiameter" : 1.25 * inch, "counterboreDepth" : 0.0625 * inch, "name" : "1.125\" OD Bearing Symmetric Retention Plate", "vendor" : "AndyMark", "partNumber" : "am-5273a", "url" : "https://andymark.com/products/bearing-retention-and-mount-plates", "material" : "ALUMINUM", "appearance" : "LIGHT_GRAY" }
                }
            },
            BearingHatStyle.END : {
                BearingHatSize.OD_0_875 : {
                    BearingHatCenters.IN_0_5 : { "outerDiameter" : 0.875 * inch, "centers" : 0.5 * inch, "holes" : [{ "x" : 1 * inch, "lobe" : false, "screw" : true }, { "x" : 1.5 * inch, "lobe" : true, "screw" : true }], "thickness" : 0.125 * inch, "rim" : 0.125 * inch, "lobeRadius" : 0.25 * inch, "holeDiameter" : 0.196 * inch, "boreDiameter" : 0.875 * inch, "counterboreDiameter" : 1 * inch, "counterboreDepth" : 0.0625 * inch, "name" : "0.875\" OD Bearing Inline Retention Plate", "vendor" : "AndyMark", "partNumber" : "am-5668", "url" : "https://andymark.com/products/bearing-retention-and-mount-plates", "material" : "ALUMINUM", "appearance" : "LIGHT_GRAY" }
                },
                BearingHatSize.OD_1_125 : {
                    BearingHatCenters.IN_0_5 : { "outerDiameter" : 1.125 * inch, "centers" : 0.5 * inch, "holes" : [{ "x" : 1 * inch, "lobe" : false, "screw" : true }, { "x" : 1.5 * inch, "lobe" : true, "screw" : true }], "thickness" : 0.125 * inch, "rim" : 0.125 * inch, "lobeRadius" : 0.25 * inch, "holeDiameter" : 0.196 * inch, "boreDiameter" : 1.125 * inch, "counterboreDiameter" : 1.25 * inch, "counterboreDepth" : 0.0625 * inch, "name" : "1.125\" OD Bearing Inline Retention Plate", "vendor" : "AndyMark", "partNumber" : "am-5667", "url" : "https://andymark.com/products/bearing-retention-and-mount-plates", "material" : "ALUMINUM", "appearance" : "LIGHT_GRAY" }
                }
            }
        },
        BearingHatType.MOUNT : {
            BearingHatStyle.CENTER : {
                BearingHatSize.OD_0_875 : {
                    BearingHatCenters.IN_2 : { "outerDiameter" : 0.875 * inch, "centers" : 2 * inch, "holes" : [{ "x" : -1 * inch, "lobe" : true, "screw" : true }, { "x" : 1 * inch, "lobe" : true, "screw" : true }, { "x" : -0.7071067811865476 * inch, "lobe" : false, "screw" : false }, { "x" : 0.7071067811865476 * inch, "lobe" : false, "screw" : false }], "thickness" : 0.25 * inch, "rim" : 0.125 * inch, "lobeRadius" : 0.25 * inch, "holeDiameter" : 0.196 * inch, "boreDiameter" : 0.875 * inch, "counterboreDiameter" : 1 * inch, "counterboreDepth" : 0.0625 * inch, "name" : "0.875\" OD Bearing Symmetric Mount Plate", "vendor" : "AndyMark", "partNumber" : "am-5671", "url" : "https://andymark.com/products/bearing-retention-and-mount-plates", "material" : "ALUMINUM", "appearance" : "LIGHT_GRAY" }
                },
                BearingHatSize.OD_1_125 : {
                    BearingHatCenters.IN_2 : { "outerDiameter" : 1.125 * inch, "centers" : 2 * inch, "holes" : [{ "x" : -1 * inch, "lobe" : true, "screw" : true }, { "x" : 1 * inch, "lobe" : true, "screw" : true }, { "x" : -0.7071067811865476 * inch, "lobe" : false, "screw" : false }, { "x" : 0.7071067811865476 * inch, "lobe" : false, "screw" : false }], "thickness" : 0.25 * inch, "rim" : 0.125 * inch, "lobeRadius" : 0.25 * inch, "holeDiameter" : 0.196 * inch, "boreDiameter" : 1.125 * inch, "counterboreDiameter" : 1.25 * inch, "counterboreDepth" : 0.0625 * inch, "name" : "1.125\" OD Bearing Symmetric Mount Plate", "vendor" : "AndyMark", "partNumber" : "am-5670", "url" : "https://andymark.com/products/bearing-retention-and-mount-plates", "material" : "ALUMINUM", "appearance" : "LIGHT_GRAY" }
                }
            }
        }
    },
    BearingHatVendor.REV : {
        BearingHatType.RETENTION : {
            BearingHatStyle.CENTER : {
                BearingHatSize.OD_1_125 : {
                    BearingHatCenters.IN_2 : { "outerDiameter" : 1.125 * inch, "centers" : 2 * inch, "holes" : [{ "x" : -1 * inch, "lobe" : false, "screw" : true }, { "x" : 1 * inch, "lobe" : false, "screw" : true }], "thickness" : 0.125 * inch, "rim" : 0 * inch, "lobeRadius" : 0 * inch, "holeDiameter" : 0.1969 * inch, "slot" : 0.118 * inch, "boreDiameter" : 1.1254 * inch, "counterboreDiameter" : 1.25 * inch, "counterboreDepth" : 0.0625 * inch, "corners" : [{ "location" : vector(1.243 * inch, -0.0719 * inch), "radius" : 0.0625 * inch }, { "location" : vector(1.243 * inch, 0.0719 * inch), "radius" : 0.0625 * inch }, { "location" : vector(0.1855 * inch, 0.6875 * inch), "radius" : 0.0625 * inch }, { "location" : vector(-0.1855 * inch, 0.6875 * inch), "radius" : 0.0625 * inch }, { "location" : vector(-1.243 * inch, 0.0719 * inch), "radius" : 0.0625 * inch }, { "location" : vector(-1.243 * inch, -0.0719 * inch), "radius" : 0.0625 * inch }, { "location" : vector(-0.1855 * inch, -0.6875 * inch), "radius" : 0.0625 * inch }, { "location" : vector(0.1855 * inch, -0.6875 * inch), "radius" : 0.0625 * inch }], "name" : "Bearing Retaining Plate", "vendor" : "REV Robotics", "partNumber" : "REV-21-2286", "url" : "https://www.revrobotics.com/rev-21-2286/", "material" : "NYLON", "appearance" : "BLACK" }
                }
            }
        }
    }
};
