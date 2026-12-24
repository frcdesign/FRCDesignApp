FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/robotProperties.fs", version : "");

/* Generated from bushingTables.ts by `fs gen` -- DO NOT EDIT */

export enum BushingVendor
{
    annotation { "Name" : "Generic" }
    GENERIC,
    annotation { "Name" : "WCP" }
    WCP,
    annotation { "Name" : "ThriftyBot" }
    THRIFTYBOT
}

export enum BushingMaterial
{
    annotation { "Name" : "Bronze" }
    BRONZE,
    annotation { "Name" : "Nylon" }
    NYLON
}

export enum BushingBore
{
    annotation { "Name" : "Rounded hex" }
    ROUNDED_HEX,
    annotation { "Name" : "Round" }
    ROUND
}

export enum BushingSize
{
    annotation { "Name" : "1/2 in" }
    IN_1_2,
    annotation { "Name" : "3/8 in" }
    IN_3_8,
    annotation { "Name" : "1/4 in" }
    IN_1_4,
    annotation { "Name" : "3/4 in" }
    IN_3_4,
    annotation { "Name" : "7/8 in" }
    IN_7_8,
    annotation { "Name" : "1 in" }
    IN_1
}

export enum BushingDimensions
{
    annotation { "Name" : "0.5 in OD x 0.313 in" }
    OD_0_5_X_0_313,
    annotation { "Name" : "0.625 in OD x 0.313 in" }
    OD_0_625_X_0_313,
    annotation { "Name" : "0.625 in OD x 0.375 in" }
    OD_0_625_X_0_375,
    annotation { "Name" : "0.75 in OD x 0.313 in" }
    OD_0_75_X_0_313,
    annotation { "Name" : "0.75 in OD x 0.333 in" }
    OD_0_75_X_0_333,
    annotation { "Name" : "0.75 in OD x 0.375 in" }
    OD_0_75_X_0_375,
    annotation { "Name" : "0.875 in OD x 0.313 in" }
    OD_0_875_X_0_313,
    annotation { "Name" : "1.125 in OD x 0.313 in" }
    OD_1_125_X_0_313,
    annotation { "Name" : "1.125 in OD x 0.333 in" }
    OD_1_125_X_0_333
}

/** Each bore's shape: a round bore's `diameter`, or a rounded hex's `acrossFlats` and the `diameter` its corners are rounded to. */
export const BUSHING_BORES = {
    BushingBore.ROUNDED_HEX : {
        BushingSize.IN_1_2 : { "acrossFlats" : 0.5 * inch, "diameter" : 13.75 * millimeter },
        BushingSize.IN_3_8 : { "acrossFlats" : 0.375 * inch, "diameter" : 10.25 * millimeter }
    },
    BushingBore.ROUND : {
        BushingSize.IN_1_2 : { "diameter" : 0.5 * inch },
        BushingSize.IN_3_8 : { "diameter" : 0.375 * inch },
        BushingSize.IN_1_4 : { "diameter" : 0.25 * inch },
        BushingSize.IN_3_4 : { "diameter" : 0.75 * inch },
        BushingSize.IN_7_8 : { "diameter" : 0.875 * inch },
        BushingSize.IN_1 : { "diameter" : 1 * inch }
    }
};

/** What each vendor makes, by vendor, bore, size, material, and dimensions: each bushing's sizes, its flange, and its properties. */
export const BUSHINGS = {
    BushingVendor.GENERIC : {
        BushingBore.ROUNDED_HEX : {
            BushingSize.IN_1_2 : {
                BushingMaterial.BRONZE : {
                    BushingDimensions.OD_0_75_X_0_313 : { "outerDiameter" : 0.75 * inch, "width" : 0.313 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Rounded Hex Flanged Bronze Bushing (0.75 in OD x 0.313 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                    BushingDimensions.OD_0_75_X_0_333 : { "outerDiameter" : 0.75 * inch, "width" : 0.333 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.083 * inch, "name" : "1/2 in Rounded Hex Flanged Bronze Bushing (0.75 in OD x 0.333 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                },
                BushingMaterial.NYLON : {
                    BushingDimensions.OD_0_75_X_0_375 : { "outerDiameter" : 0.75 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Rounded Hex Flanged Nylon Bushing (0.75 in OD x 0.375 in)", "material" : NYLON, "appearance" : BLACK }
                }
            },
            BushingSize.IN_3_8 : {
                BushingMaterial.BRONZE : {
                    BushingDimensions.OD_0_625_X_0_313 : { "outerDiameter" : 0.625 * inch, "width" : 0.313 * inch, "flangeDiameter" : 0.75 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Rounded Hex Flanged Bronze Bushing (0.625 in OD x 0.313 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                    BushingDimensions.OD_0_625_X_0_375 : { "outerDiameter" : 0.625 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.75 * inch, "flangeThickness" : 0.0825 * inch, "name" : "3/8 in Rounded Hex Flanged Bronze Bushing (0.625 in OD x 0.375 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                }
            }
        },
        BushingBore.ROUND : {
            BushingSize.IN_1_4 : {
                BushingMaterial.BRONZE : {
                    BushingDimensions.OD_0_5_X_0_313 : { "outerDiameter" : 0.5 * inch, "width" : 0.313 * inch, "flangeDiameter" : 0.625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/4 in Round Flanged Bronze Bushing (0.5 in OD x 0.313 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                }
            },
            BushingSize.IN_3_8 : {
                BushingMaterial.BRONZE : {
                    BushingDimensions.OD_0_625_X_0_313 : { "outerDiameter" : 0.625 * inch, "width" : 0.313 * inch, "flangeDiameter" : 0.75 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Bronze Bushing (0.625 in OD x 0.313 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                }
            },
            BushingSize.IN_1_2 : {
                BushingMaterial.BRONZE : {
                    BushingDimensions.OD_0_75_X_0_313 : { "outerDiameter" : 0.75 * inch, "width" : 0.313 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Round Flanged Bronze Bushing (0.75 in OD x 0.313 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                }
            },
            BushingSize.IN_3_4 : {
                BushingMaterial.BRONZE : {
                    BushingDimensions.OD_0_875_X_0_313 : { "outerDiameter" : 0.875 * inch, "width" : 0.313 * inch, "flangeDiameter" : 1 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/4 in Round Flanged Bronze Bushing (0.875 in OD x 0.313 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                    BushingDimensions.OD_1_125_X_0_333 : { "outerDiameter" : 1.125 * inch, "width" : 0.333 * inch, "flangeDiameter" : 1.225 * inch, "flangeThickness" : 0.083 * inch, "name" : "3/4 in Round Flanged Bronze Bushing (1.125 in OD x 0.333 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                }
            },
            BushingSize.IN_7_8 : {
                BushingMaterial.BRONZE : {
                    BushingDimensions.OD_1_125_X_0_333 : { "outerDiameter" : 1.125 * inch, "width" : 0.333 * inch, "flangeDiameter" : 1.225 * inch, "flangeThickness" : 0.083 * inch, "name" : "7/8 in Round Flanged Bronze Bushing (1.125 in OD x 0.333 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                }
            },
            BushingSize.IN_1 : {
                BushingMaterial.BRONZE : {
                    BushingDimensions.OD_1_125_X_0_333 : { "outerDiameter" : 1.125 * inch, "width" : 0.333 * inch, "flangeDiameter" : 1.225 * inch, "flangeThickness" : 0.083 * inch, "name" : "1 in Round Flanged Bronze Bushing (1.125 in OD x 0.333 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                    BushingDimensions.OD_1_125_X_0_313 : { "outerDiameter" : 1.125 * inch, "width" : 0.313 * inch, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1 in Round Flanged Bronze Bushing (1.125 in OD x 0.313 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                }
            }
        }
    },
    BushingVendor.WCP : {
        BushingBore.ROUNDED_HEX : {
            BushingSize.IN_1_2 : {
                BushingMaterial.BRONZE : {
                    BushingDimensions.OD_0_75_X_0_313 : { "outerDiameter" : 0.75 * inch, "width" : 0.313 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Rounded Hex Flanged Bronze Bushing (0.75 in OD x 0.313 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-0999", "url" : "https://wcproducts.com/products/wcp-0999", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                }
            },
            BushingSize.IN_3_8 : {
                BushingMaterial.BRONZE : {
                    BushingDimensions.OD_0_625_X_0_313 : { "outerDiameter" : 0.625 * inch, "width" : 0.313 * inch, "flangeDiameter" : 0.75 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Rounded Hex Flanged Bronze Bushing (0.625 in OD x 0.313 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-0997", "url" : "https://wcproducts.com/products/wcp-0997", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                }
            }
        },
        BushingBore.ROUND : {
            BushingSize.IN_1_4 : {
                BushingMaterial.BRONZE : {
                    BushingDimensions.OD_0_5_X_0_313 : { "outerDiameter" : 0.5 * inch, "width" : 0.313 * inch, "flangeDiameter" : 0.625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/4 in Round Flanged Bronze Bushing (0.5 in OD x 0.313 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-0995", "url" : "https://wcproducts.com/products/wcp-0995", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                }
            },
            BushingSize.IN_3_8 : {
                BushingMaterial.BRONZE : {
                    BushingDimensions.OD_0_625_X_0_313 : { "outerDiameter" : 0.625 * inch, "width" : 0.313 * inch, "flangeDiameter" : 0.75 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Bronze Bushing (0.625 in OD x 0.313 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-0996", "url" : "https://wcproducts.com/products/wcp-0996", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                }
            },
            BushingSize.IN_1_2 : {
                BushingMaterial.BRONZE : {
                    BushingDimensions.OD_0_75_X_0_313 : { "outerDiameter" : 0.75 * inch, "width" : 0.313 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Round Flanged Bronze Bushing (0.75 in OD x 0.313 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-0998", "url" : "https://wcproducts.com/products/wcp-0998", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                }
            },
            BushingSize.IN_3_4 : {
                BushingMaterial.BRONZE : {
                    BushingDimensions.OD_0_875_X_0_313 : { "outerDiameter" : 0.875 * inch, "width" : 0.313 * inch, "flangeDiameter" : 1 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/4 in Round Flanged Bronze Bushing (0.875 in OD x 0.313 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-1000", "url" : "https://wcproducts.com/products/wcp-1000", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                }
            },
            BushingSize.IN_1 : {
                BushingMaterial.BRONZE : {
                    BushingDimensions.OD_1_125_X_0_313 : { "outerDiameter" : 1.125 * inch, "width" : 0.313 * inch, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1 in Round Flanged Bronze Bushing (1.125 in OD x 0.313 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-1004", "url" : "https://wcproducts.com/products/wcp-1004", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                }
            }
        }
    },
    BushingVendor.THRIFTYBOT : {
        BushingBore.ROUNDED_HEX : {
            BushingSize.IN_1_2 : {
                BushingMaterial.BRONZE : {
                    BushingDimensions.OD_0_75_X_0_333 : { "outerDiameter" : 0.75 * inch, "width" : 0.333 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.083 * inch, "name" : "1/2 in Rounded Hex Flanged Bronze Bushing (0.75 in OD x 0.333 in)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0267", "url" : "https://www.thethriftybot.com/products/flanged-bronze-bushings", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                },
                BushingMaterial.NYLON : {
                    BushingDimensions.OD_0_75_X_0_375 : { "outerDiameter" : 0.75 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Rounded Hex Flanged Nylon Bushing (0.75 in OD x 0.375 in)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0004", "url" : "https://www.thethriftybot.com/products/qty-10-the-thrifty-bushing", "material" : NYLON, "appearance" : BLACK }
                }
            },
            BushingSize.IN_3_8 : {
                BushingMaterial.BRONZE : {
                    BushingDimensions.OD_0_625_X_0_375 : { "outerDiameter" : 0.625 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.75 * inch, "flangeThickness" : 0.0825 * inch, "name" : "3/8 in Rounded Hex Flanged Bronze Bushing (0.625 in OD x 0.375 in)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0266", "url" : "https://www.thethriftybot.com/products/flanged-bronze-bushings", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                }
            }
        },
        BushingBore.ROUND : {
            BushingSize.IN_3_4 : {
                BushingMaterial.BRONZE : {
                    BushingDimensions.OD_1_125_X_0_333 : { "outerDiameter" : 1.125 * inch, "width" : 0.333 * inch, "flangeDiameter" : 1.225 * inch, "flangeThickness" : 0.083 * inch, "name" : "3/4 in Round Flanged Bronze Bushing (1.125 in OD x 0.333 in)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0268", "url" : "https://www.thethriftybot.com/products/flanged-bronze-bushings", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                }
            },
            BushingSize.IN_7_8 : {
                BushingMaterial.BRONZE : {
                    BushingDimensions.OD_1_125_X_0_333 : { "outerDiameter" : 1.125 * inch, "width" : 0.333 * inch, "flangeDiameter" : 1.225 * inch, "flangeThickness" : 0.083 * inch, "name" : "7/8 in Round Flanged Bronze Bushing (1.125 in OD x 0.333 in)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0269", "url" : "https://www.thethriftybot.com/products/flanged-bronze-bushings", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                }
            },
            BushingSize.IN_1 : {
                BushingMaterial.BRONZE : {
                    BushingDimensions.OD_1_125_X_0_333 : { "outerDiameter" : 1.125 * inch, "width" : 0.333 * inch, "flangeDiameter" : 1.225 * inch, "flangeThickness" : 0.083 * inch, "name" : "1 in Round Flanged Bronze Bushing (1.125 in OD x 0.333 in)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0270", "url" : "https://www.thethriftybot.com/products/flanged-bronze-bushings", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                }
            }
        }
    }
};
