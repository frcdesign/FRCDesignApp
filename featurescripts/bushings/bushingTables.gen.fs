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
    THRIFTYBOT,
    annotation { "Name" : "AndyMark" }
    ANDYMARK,
    annotation { "Name" : "REV" }
    REV,
    annotation { "Name" : "McMaster-Carr" }
    MCMASTER
}

export enum BushingType
{
    annotation { "Name" : "Flanged" }
    FLANGED,
    annotation { "Name" : "Sleeve" }
    SLEEVE,
    annotation { "Name" : "Thrust" }
    THRUST,
    annotation { "Name" : "Drill" }
    DRILL,
    annotation { "Name" : "Concentric (for V-groove bearings)" }
    CONCENTRIC,
    annotation { "Name" : "Eccentric (for V-groove bearings)" }
    ECCENTRIC
}

export enum BushingMaterial
{
    annotation { "Name" : "Bronze" }
    BRONZE,
    annotation { "Name" : "Nylon" }
    NYLON,
    annotation { "Name" : "Plastic" }
    PLASTIC,
    annotation { "Name" : "Acetal" }
    ACETAL,
    annotation { "Name" : "Iron-copper" }
    IRON_COPPER,
    annotation { "Name" : "Steel" }
    STEEL,
    annotation { "Name" : "Aluminum" }
    ALUMINUM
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
    annotation { "Name" : "0.159 in" }
    IN_0_159,
    annotation { "Name" : "3/16 in" }
    IN_3_16,
    annotation { "Name" : "0.191 in" }
    IN_0_191,
    annotation { "Name" : "0.196 in" }
    IN_0_196,
    annotation { "Name" : "1/4 in" }
    IN_1_4,
    annotation { "Name" : "0.257 in (1/4 in clearance)" }
    IN_0_257,
    annotation { "Name" : "5/16 in" }
    IN_5_16,
    annotation { "Name" : "0.425 in (3/8 in hex)" }
    IN_0_425,
    annotation { "Name" : "3/4 in" }
    IN_3_4,
    annotation { "Name" : "7/8 in" }
    IN_7_8,
    annotation { "Name" : "1 in" }
    IN_1,
    annotation { "Name" : "1 1/4 in" }
    IN_1_1_4,
    annotation { "Name" : "1 1/2 in" }
    IN_1_1_2,
    annotation { "Name" : "2 in" }
    IN_2,
    annotation { "Name" : "2 1/2 in" }
    IN_2_1_2,
    annotation { "Name" : "3 in" }
    IN_3,
    annotation { "Name" : "5 mm" }
    MM_5,
    annotation { "Name" : "6 mm" }
    MM_6,
    annotation { "Name" : "8 mm" }
    MM_8,
    annotation { "Name" : "10 mm" }
    MM_10,
    annotation { "Name" : "12 mm" }
    MM_12,
    annotation { "Name" : "16 mm" }
    MM_16
}

export enum BushingDimensions
{
    annotation { "Name" : "0.25 in OD x 0.25 in" }
    OD_0_25_X_0_25,
    annotation { "Name" : "0.25 in OD x 0.375 in" }
    OD_0_25_X_0_375,
    annotation { "Name" : "0.25 in OD x 0.5 in" }
    OD_0_25_X_0_5,
    annotation { "Name" : "0.3125 in OD x 0.25 in" }
    OD_0_3125_X_0_25,
    annotation { "Name" : "0.3125 in OD x 0.375 in" }
    OD_0_3125_X_0_375,
    annotation { "Name" : "0.3125 in OD x 0.5 in" }
    OD_0_3125_X_0_5,
    annotation { "Name" : "0.3125 in OD x 0.625 in" }
    OD_0_3125_X_0_625,
    annotation { "Name" : "0.3125 in OD x 0.75 in" }
    OD_0_3125_X_0_75,
    annotation { "Name" : "0.315 in OD x 0.25 in" }
    OD_0_315_X_0_25,
    annotation { "Name" : "0.375 in OD x 0.0625 in" }
    OD_0_375_X_0_0625,
    annotation { "Name" : "0.375 in OD x 0.25 in" }
    OD_0_375_X_0_25,
    annotation { "Name" : "0.375 in OD x 0.3125 in" }
    OD_0_375_X_0_3125,
    annotation { "Name" : "0.375 in OD x 0.375 in" }
    OD_0_375_X_0_375,
    annotation { "Name" : "0.375 in OD x 0.435 in" }
    OD_0_375_X_0_435,
    annotation { "Name" : "0.375 in OD x 0.5 in" }
    OD_0_375_X_0_5,
    annotation { "Name" : "0.375 in OD x 0.625 in" }
    OD_0_375_X_0_625,
    annotation { "Name" : "0.375 in OD x 0.75 in" }
    OD_0_375_X_0_75,
    annotation { "Name" : "0.375 in OD x 0.812 in" }
    OD_0_375_X_0_812,
    annotation { "Name" : "0.375 in OD x 1 in" }
    OD_0_375_X_1,
    annotation { "Name" : "0.4375 in OD x 0.0625 in" }
    OD_0_4375_X_0_0625,
    annotation { "Name" : "0.4375 in OD x 0.25 in" }
    OD_0_4375_X_0_25,
    annotation { "Name" : "0.4375 in OD x 0.375 in" }
    OD_0_4375_X_0_375,
    annotation { "Name" : "0.4375 in OD x 0.4375 in" }
    OD_0_4375_X_0_4375,
    annotation { "Name" : "0.4375 in OD x 0.5 in" }
    OD_0_4375_X_0_5,
    annotation { "Name" : "0.4375 in OD x 0.625 in" }
    OD_0_4375_X_0_625,
    annotation { "Name" : "0.4375 in OD x 0.75 in" }
    OD_0_4375_X_0_75,
    annotation { "Name" : "0.4375 in OD x 0.875 in" }
    OD_0_4375_X_0_875,
    annotation { "Name" : "0.4375 in OD x 1 in" }
    OD_0_4375_X_1,
    annotation { "Name" : "0.5 in OD x 0.0625 in" }
    OD_0_5_X_0_0625,
    annotation { "Name" : "0.5 in OD x 0.25 in" }
    OD_0_5_X_0_25,
    annotation { "Name" : "0.5 in OD x 0.313 in" }
    OD_0_5_X_0_313,
    annotation { "Name" : "0.5 in OD x 0.375 in" }
    OD_0_5_X_0_375,
    annotation { "Name" : "0.5 in OD x 0.5 in" }
    OD_0_5_X_0_5,
    annotation { "Name" : "0.5 in OD x 0.625 in" }
    OD_0_5_X_0_625,
    annotation { "Name" : "0.5 in OD x 0.75 in" }
    OD_0_5_X_0_75,
    annotation { "Name" : "0.5 in OD x 0.875 in" }
    OD_0_5_X_0_875,
    annotation { "Name" : "0.5 in OD x 1 in" }
    OD_0_5_X_1,
    annotation { "Name" : "0.5625 in OD x 0.5 in" }
    OD_0_5625_X_0_5,
    annotation { "Name" : "0.5625 in OD x 0.75 in" }
    OD_0_5625_X_0_75,
    annotation { "Name" : "0.625 in OD x 0.0625 in" }
    OD_0_625_X_0_0625,
    annotation { "Name" : "0.625 in OD x 0.25 in" }
    OD_0_625_X_0_25,
    annotation { "Name" : "0.625 in OD x 0.313 in" }
    OD_0_625_X_0_313,
    annotation { "Name" : "0.625 in OD x 0.375 in" }
    OD_0_625_X_0_375,
    annotation { "Name" : "0.625 in OD x 0.5 in" }
    OD_0_625_X_0_5,
    annotation { "Name" : "0.625 in OD x 0.625 in" }
    OD_0_625_X_0_625,
    annotation { "Name" : "0.625 in OD x 0.75 in" }
    OD_0_625_X_0_75,
    annotation { "Name" : "0.625 in OD x 1 in" }
    OD_0_625_X_1,
    annotation { "Name" : "0.6875 in OD x 0.5 in" }
    OD_0_6875_X_0_5,
    annotation { "Name" : "0.6875 in OD x 0.75 in" }
    OD_0_6875_X_0_75,
    annotation { "Name" : "0.75 in OD x 0.03125 in" }
    OD_0_75_X_0_03125,
    annotation { "Name" : "0.75 in OD x 0.0625 in" }
    OD_0_75_X_0_0625,
    annotation { "Name" : "0.75 in OD x 0.125 in" }
    OD_0_75_X_0_125,
    annotation { "Name" : "0.75 in OD x 0.313 in" }
    OD_0_75_X_0_313,
    annotation { "Name" : "0.75 in OD x 0.333 in" }
    OD_0_75_X_0_333,
    annotation { "Name" : "0.75 in OD x 0.375 in" }
    OD_0_75_X_0_375,
    annotation { "Name" : "0.75 in OD x 0.4375 in" }
    OD_0_75_X_0_4375,
    annotation { "Name" : "0.75 in OD x 0.5 in" }
    OD_0_75_X_0_5,
    annotation { "Name" : "0.75 in OD x 0.625 in" }
    OD_0_75_X_0_625,
    annotation { "Name" : "0.75 in OD x 0.75 in" }
    OD_0_75_X_0_75,
    annotation { "Name" : "0.75 in OD x 1 in" }
    OD_0_75_X_1,
    annotation { "Name" : "0.875 in OD x 0.1875 in" }
    OD_0_875_X_0_1875,
    annotation { "Name" : "0.875 in OD x 0.313 in" }
    OD_0_875_X_0_313,
    annotation { "Name" : "0.875 in OD x 0.375 in" }
    OD_0_875_X_0_375,
    annotation { "Name" : "0.875 in OD x 0.5 in" }
    OD_0_875_X_0_5,
    annotation { "Name" : "0.875 in OD x 0.625 in" }
    OD_0_875_X_0_625,
    annotation { "Name" : "0.875 in OD x 0.75 in" }
    OD_0_875_X_0_75,
    annotation { "Name" : "0.875 in OD x 1 in" }
    OD_0_875_X_1,
    annotation { "Name" : "0.9375 in OD x 0.75 in" }
    OD_0_9375_X_0_75,
    annotation { "Name" : "1 in OD x 0.0625 in" }
    OD_1_X_0_0625,
    annotation { "Name" : "1 in OD x 0.09375 in" }
    OD_1_X_0_09375,
    annotation { "Name" : "1 in OD x 0.125 in" }
    OD_1_X_0_125,
    annotation { "Name" : "1 in OD x 0.375 in" }
    OD_1_X_0_375,
    annotation { "Name" : "1 in OD x 0.5 in" }
    OD_1_X_0_5,
    annotation { "Name" : "1 in OD x 0.563 in (1.125 in OD step)" }
    OD_1_X_0_563_STEPPED,
    annotation { "Name" : "1 in OD x 0.625 in" }
    OD_1_X_0_625,
    annotation { "Name" : "1 in OD x 0.75 in" }
    OD_1_X_0_75,
    annotation { "Name" : "1 in OD x 1 in" }
    OD_1_X_1,
    annotation { "Name" : "1.125 in OD x 0.313 in" }
    OD_1_125_X_0_313,
    annotation { "Name" : "1.125 in OD x 0.333 in" }
    OD_1_125_X_0_333,
    annotation { "Name" : "1.125 in OD x 0.375 in" }
    OD_1_125_X_0_375,
    annotation { "Name" : "1.125 in OD x 0.5 in" }
    OD_1_125_X_0_5,
    annotation { "Name" : "1.125 in OD x 0.75 in" }
    OD_1_125_X_0_75,
    annotation { "Name" : "1.125 in OD x 1 in" }
    OD_1_125_X_1,
    annotation { "Name" : "1.125 in OD x 1.125 in" }
    OD_1_125_X_1_125,
    annotation { "Name" : "1.125 in OD x 1.25 in" }
    OD_1_125_X_1_25,
    annotation { "Name" : "1.25 in OD x 0.0625 in" }
    OD_1_25_X_0_0625,
    annotation { "Name" : "1.25 in OD x 0.125 in" }
    OD_1_25_X_0_125,
    annotation { "Name" : "1.25 in OD x 0.5 in" }
    OD_1_25_X_0_5,
    annotation { "Name" : "1.25 in OD x 0.75 in" }
    OD_1_25_X_0_75,
    annotation { "Name" : "1.25 in OD x 1 in" }
    OD_1_25_X_1,
    annotation { "Name" : "1.375 in OD x 0.0625 in" }
    OD_1_375_X_0_0625,
    annotation { "Name" : "1.375 in OD x 0.125 in" }
    OD_1_375_X_0_125,
    annotation { "Name" : "1.375 in OD x 0.25 in" }
    OD_1_375_X_0_25,
    annotation { "Name" : "1.375 in OD x 0.75 in" }
    OD_1_375_X_0_75,
    annotation { "Name" : "1.5 in OD x 0.0625 in" }
    OD_1_5_X_0_0625,
    annotation { "Name" : "1.5 in OD x 0.125 in" }
    OD_1_5_X_0_125,
    annotation { "Name" : "1.5 in OD x 0.1875 in" }
    OD_1_5_X_0_1875,
    annotation { "Name" : "1.5 in OD x 0.375 in" }
    OD_1_5_X_0_375,
    annotation { "Name" : "1.5625 in OD x 0.09375 in" }
    OD_1_5625_X_0_09375,
    annotation { "Name" : "1.625 in OD x 0.0625 in" }
    OD_1_625_X_0_0625,
    annotation { "Name" : "1.625 in OD x 0.125 in" }
    OD_1_625_X_0_125,
    annotation { "Name" : "1.625 in OD x 0.25 in" }
    OD_1_625_X_0_25,
    annotation { "Name" : "1.75 in OD x 0.0625 in" }
    OD_1_75_X_0_0625,
    annotation { "Name" : "1.75 in OD x 0.125 in" }
    OD_1_75_X_0_125,
    annotation { "Name" : "1.75 in OD x 0.375 in" }
    OD_1_75_X_0_375,
    annotation { "Name" : "2 in OD x 0.125 in" }
    OD_2_X_0_125,
    annotation { "Name" : "2 in OD x 0.1875 in" }
    OD_2_X_0_1875,
    annotation { "Name" : "2.25 in OD x 0.375 in" }
    OD_2_25_X_0_375,
    annotation { "Name" : "2.75 in OD x 0.375 in" }
    OD_2_75_X_0_375,
    annotation { "Name" : "3.25 in OD x 0.375 in" }
    OD_3_25_X_0_375,
    annotation { "Name" : "0.5 in hex OD x 0.313 in" }
    HEX_0_5_X_0_313,
    annotation { "Name" : "1 in hex OD x 0.5 in" }
    HEX_1_X_0_5,
    annotation { "Name" : "1.125 in hex OD x 0.375 in" }
    HEX_1_125_X_0_375,
    annotation { "Name" : "10 mm OD x 1.5 mm" }
    MM_10_X_1_5,
    annotation { "Name" : "12 mm OD x 1.5 mm" }
    MM_12_X_1_5,
    annotation { "Name" : "16 mm OD x 1.5 mm" }
    MM_16_X_1_5,
    annotation { "Name" : "18 mm OD x 1.5 mm" }
    MM_18_X_1_5,
    annotation { "Name" : "18 mm OD x 2 mm" }
    MM_18_X_2,
    annotation { "Name" : "24 mm OD x 2 mm" }
    MM_24_X_2,
    annotation { "Name" : "24 mm OD x 3 mm" }
    MM_24_X_3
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
        BushingSize.IN_0_159 : { "diameter" : 0.159 * inch },
        BushingSize.IN_3_16 : { "diameter" : 0.1875 * inch },
        BushingSize.IN_0_191 : { "diameter" : 0.191 * inch },
        BushingSize.IN_0_196 : { "diameter" : 0.196 * inch },
        BushingSize.IN_1_4 : { "diameter" : 0.25 * inch },
        BushingSize.IN_0_257 : { "diameter" : 0.257 * inch },
        BushingSize.IN_5_16 : { "diameter" : 0.3125 * inch },
        BushingSize.IN_0_425 : { "diameter" : 0.425 * inch },
        BushingSize.IN_3_4 : { "diameter" : 0.75 * inch },
        BushingSize.IN_7_8 : { "diameter" : 0.875 * inch },
        BushingSize.IN_1 : { "diameter" : 1 * inch },
        BushingSize.IN_1_1_4 : { "diameter" : 1.25 * inch },
        BushingSize.IN_1_1_2 : { "diameter" : 1.5 * inch },
        BushingSize.IN_2 : { "diameter" : 2 * inch },
        BushingSize.IN_2_1_2 : { "diameter" : 2.5 * inch },
        BushingSize.IN_3 : { "diameter" : 3 * inch },
        BushingSize.MM_5 : { "diameter" : 5 * millimeter },
        BushingSize.MM_6 : { "diameter" : 6 * millimeter },
        BushingSize.MM_8 : { "diameter" : 8 * millimeter },
        BushingSize.MM_10 : { "diameter" : 10 * millimeter },
        BushingSize.MM_12 : { "diameter" : 12 * millimeter },
        BushingSize.MM_16 : { "diameter" : 16 * millimeter }
    }
};

/** What each vendor makes, by vendor, type, bore, size, material, and dimensions: each bushing's sizes, any flange or step, and its properties. An `outerDiameter` is across the flats where `hexOutside`, a `flangeDiameter` where `hexFlange`. */
export const BUSHINGS = {
    BushingVendor.GENERIC : {
        BushingType.FLANGED : {
            BushingBore.ROUNDED_HEX : {
                BushingSize.IN_1_2 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_75_X_0_313 : { "outerDiameter" : 0.75 * inch, "width" : 0.313 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Rounded Hex Flanged Bronze Bushing (0.75 in OD x 0.313 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_0_333 : { "outerDiameter" : 0.75 * inch, "width" : 0.333 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.083 * inch, "name" : "1/2 in Rounded Hex Flanged Bronze Bushing (0.75 in OD x 0.333 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.NYLON : {
                        BushingDimensions.OD_0_75_X_0_375 : { "outerDiameter" : 0.75 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Rounded Hex Flanged Nylon Bushing (0.75 in OD x 0.375 in)", "material" : NYLON, "appearance" : BLACK }
                    },
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.HEX_1_X_0_5 : { "outerDiameter" : 1 * inch, "width" : 0.5 * inch, "hexOutside" : true, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Rounded Hex Flanged Plastic Bushing (1 in hex OD x 0.5 in)", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_3_8 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_625_X_0_313 : { "outerDiameter" : 0.625 * inch, "width" : 0.313 * inch, "flangeDiameter" : 0.75 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Rounded Hex Flanged Bronze Bushing (0.625 in OD x 0.313 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_375 : { "outerDiameter" : 0.625 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.75 * inch, "flangeThickness" : 0.0825 * inch, "name" : "3/8 in Rounded Hex Flanged Bronze Bushing (0.625 in OD x 0.375 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.HEX_1_X_0_5 : { "outerDiameter" : 1 * inch, "width" : 0.5 * inch, "hexOutside" : true, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/8 in Rounded Hex Flanged Plastic Bushing (1 in hex OD x 0.5 in)", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                }
            },
            BushingBore.ROUND : {
                BushingSize.IN_1_2 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_625_X_0_375 : { "outerDiameter" : 0.625 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Round Flanged Bronze Bushing (0.625 in OD x 0.375 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_5 : { "outerDiameter" : 0.625 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Round Flanged Bronze Bushing (0.625 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_75 : { "outerDiameter" : 0.625 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Round Flanged Bronze Bushing (0.625 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_1 : { "outerDiameter" : 0.625 * inch, "width" : 1 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Round Flanged Bronze Bushing (0.625 in OD x 1 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_6875_X_0_5 : { "outerDiameter" : 0.6875 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Round Flanged Bronze Bushing (0.6875 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_6875_X_0_75 : { "outerDiameter" : 0.6875 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Round Flanged Bronze Bushing (0.6875 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_0_313 : { "outerDiameter" : 0.75 * inch, "width" : 0.313 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Round Flanged Bronze Bushing (0.75 in OD x 0.313 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_0_5 : { "outerDiameter" : 0.75 * inch, "width" : 0.5 * inch, "flangeDiameter" : 1 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Round Flanged Bronze Bushing (0.75 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_0_75 : { "outerDiameter" : 0.75 * inch, "width" : 0.75 * inch, "flangeDiameter" : 1 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Round Flanged Bronze Bushing (0.75 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_1 : { "outerDiameter" : 0.75 * inch, "width" : 1 * inch, "flangeDiameter" : 1 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Round Flanged Bronze Bushing (0.75 in OD x 1 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.NYLON : {
                        BushingDimensions.OD_0_625_X_0_25 : { "outerDiameter" : 0.625 * inch, "width" : 0.25 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Round Flanged Nylon Bushing (0.625 in OD x 0.25 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_625_X_0_375 : { "outerDiameter" : 0.625 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Round Flanged Nylon Bushing (0.625 in OD x 0.375 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_625_X_0_5 : { "outerDiameter" : 0.625 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.75 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Round Flanged Nylon Bushing (0.625 in OD x 0.5 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_625_X_0_625 : { "outerDiameter" : 0.625 * inch, "width" : 0.625 * inch, "flangeDiameter" : 0.75 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Round Flanged Nylon Bushing (0.625 in OD x 0.625 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_625_X_0_75 : { "outerDiameter" : 0.625 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.75 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Round Flanged Nylon Bushing (0.625 in OD x 0.75 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_625_X_1 : { "outerDiameter" : 0.625 * inch, "width" : 1 * inch, "flangeDiameter" : 0.75 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Round Flanged Nylon Bushing (0.625 in OD x 1 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_75_X_0_4375 : { "outerDiameter" : 0.75 * inch, "width" : 0.4375 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Round Flanged Nylon Bushing (0.75 in OD x 0.4375 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_75_X_0_5 : { "outerDiameter" : 0.75 * inch, "width" : 0.5 * inch, "flangeDiameter" : 1 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Round Flanged Nylon Bushing (0.75 in OD x 0.5 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_75_X_0_75 : { "outerDiameter" : 0.75 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Round Flanged Nylon Bushing (0.75 in OD x 0.75 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_75_X_1 : { "outerDiameter" : 0.75 * inch, "width" : 1 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Round Flanged Nylon Bushing (0.75 in OD x 1 in)", "material" : NYLON, "appearance" : BLACK }
                    },
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.HEX_1_X_0_5 : { "outerDiameter" : 1 * inch, "width" : 0.5 * inch, "hexOutside" : true, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Round Flanged Plastic Bushing (1 in hex OD x 0.5 in)", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_3_8 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_5_X_0_25 : { "outerDiameter" : 0.5 * inch, "width" : 0.25 * inch, "flangeDiameter" : 0.6875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Bronze Bushing (0.5 in OD x 0.25 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_5 : { "outerDiameter" : 0.5 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.6875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Bronze Bushing (0.5 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_75 : { "outerDiameter" : 0.5 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.6875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Bronze Bushing (0.5 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5625_X_0_5 : { "outerDiameter" : 0.5625 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.6875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Bronze Bushing (0.5625 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5625_X_0_75 : { "outerDiameter" : 0.5625 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.6875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Bronze Bushing (0.5625 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_313 : { "outerDiameter" : 0.625 * inch, "width" : 0.313 * inch, "flangeDiameter" : 0.75 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Bronze Bushing (0.625 in OD x 0.313 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_5 : { "outerDiameter" : 0.625 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Bronze Bushing (0.625 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_75 : { "outerDiameter" : 0.625 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Bronze Bushing (0.625 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_1 : { "outerDiameter" : 0.625 * inch, "width" : 1 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Bronze Bushing (0.625 in OD x 1 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.HEX_0_5_X_0_313 : { "outerDiameter" : 0.5 * inch, "width" : 0.313 * inch, "hexOutside" : true, "flangeDiameter" : 0.625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Bronze Bushing (0.5 in hex OD x 0.313 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.NYLON : {
                        BushingDimensions.OD_0_5_X_0_375 : { "outerDiameter" : 0.5 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Nylon Bushing (0.5 in OD x 0.375 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_5_X_0_5 : { "outerDiameter" : 0.5 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Nylon Bushing (0.5 in OD x 0.5 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_5_X_0_75 : { "outerDiameter" : 0.5 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Nylon Bushing (0.5 in OD x 0.75 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_5_X_0_875 : { "outerDiameter" : 0.5 * inch, "width" : 0.875 * inch, "flangeDiameter" : 0.625 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/8 in Round Flanged Nylon Bushing (0.5 in OD x 0.875 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_625_X_0_5 : { "outerDiameter" : 0.625 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/8 in Round Flanged Nylon Bushing (0.625 in OD x 0.5 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_625_X_0_75 : { "outerDiameter" : 0.625 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/8 in Round Flanged Nylon Bushing (0.625 in OD x 0.75 in)", "material" : NYLON, "appearance" : BLACK }
                    },
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.HEX_1_X_0_5 : { "outerDiameter" : 1 * inch, "width" : 0.5 * inch, "hexOutside" : true, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/8 in Round Flanged Plastic Bushing (1 in hex OD x 0.5 in)", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_3_16 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_3125_X_0_25 : { "outerDiameter" : 0.3125 * inch, "width" : 0.25 * inch, "flangeDiameter" : 0.4375 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/16 in Round Flanged Bronze Bushing (0.3125 in OD x 0.25 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_3125_X_0_375 : { "outerDiameter" : 0.3125 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.4375 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/16 in Round Flanged Bronze Bushing (0.3125 in OD x 0.375 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_3125_X_0_5 : { "outerDiameter" : 0.3125 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.4375 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/16 in Round Flanged Bronze Bushing (0.3125 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_375 : { "outerDiameter" : 0.375 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.4375 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/16 in Round Flanged Bronze Bushing (0.375 in OD x 0.375 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.NYLON : {
                        BushingDimensions.OD_0_3125_X_0_25 : { "outerDiameter" : 0.3125 * inch, "width" : 0.25 * inch, "flangeDiameter" : 0.375 * inch, "flangeThickness" : 0.046875 * inch, "name" : "3/16 in Round Flanged Nylon Bushing (0.3125 in OD x 0.25 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_3125_X_0_5 : { "outerDiameter" : 0.3125 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.375 * inch, "flangeThickness" : 0.046875 * inch, "name" : "3/16 in Round Flanged Nylon Bushing (0.3125 in OD x 0.5 in)", "material" : NYLON, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_1_4 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_375_X_0_25 : { "outerDiameter" : 0.375 * inch, "width" : 0.25 * inch, "flangeDiameter" : 0.5 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/4 in Round Flanged Bronze Bushing (0.375 in OD x 0.25 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_375 : { "outerDiameter" : 0.375 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.5 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/4 in Round Flanged Bronze Bushing (0.375 in OD x 0.375 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_5 : { "outerDiameter" : 0.375 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.5 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/4 in Round Flanged Bronze Bushing (0.375 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_75 : { "outerDiameter" : 0.375 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.5 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/4 in Round Flanged Bronze Bushing (0.375 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_4375_X_0_5 : { "outerDiameter" : 0.4375 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.5 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/4 in Round Flanged Bronze Bushing (0.4375 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_313 : { "outerDiameter" : 0.5 * inch, "width" : 0.313 * inch, "flangeDiameter" : 0.625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/4 in Round Flanged Bronze Bushing (0.5 in OD x 0.313 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_625 : { "outerDiameter" : 0.5 * inch, "width" : 0.625 * inch, "flangeDiameter" : 0.625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/4 in Round Flanged Bronze Bushing (0.5 in OD x 0.625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_75 : { "outerDiameter" : 0.5 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/4 in Round Flanged Bronze Bushing (0.5 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.NYLON : {
                        BushingDimensions.OD_0_375_X_0_25 : { "outerDiameter" : 0.375 * inch, "width" : 0.25 * inch, "flangeDiameter" : 0.56 * inch, "flangeThickness" : 0.05 * inch, "name" : "1/4 in Round Flanged Nylon Bushing (0.375 in OD x 0.25 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_375_X_0_3125 : { "outerDiameter" : 0.375 * inch, "width" : 0.3125 * inch, "flangeDiameter" : 0.5 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/4 in Round Flanged Nylon Bushing (0.375 in OD x 0.3125 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_375_X_0_375 : { "outerDiameter" : 0.375 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.5 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/4 in Round Flanged Nylon Bushing (0.375 in OD x 0.375 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_375_X_0_5 : { "outerDiameter" : 0.375 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.5 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/4 in Round Flanged Nylon Bushing (0.375 in OD x 0.5 in)", "material" : NYLON, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_5_16 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_4375_X_0_375 : { "outerDiameter" : 0.4375 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.5625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "5/16 in Round Flanged Bronze Bushing (0.4375 in OD x 0.375 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_4375_X_0_4375 : { "outerDiameter" : 0.4375 * inch, "width" : 0.4375 * inch, "flangeDiameter" : 0.5625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "5/16 in Round Flanged Bronze Bushing (0.4375 in OD x 0.4375 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_4375_X_0_5 : { "outerDiameter" : 0.4375 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.5625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "5/16 in Round Flanged Bronze Bushing (0.4375 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_4375_X_0_75 : { "outerDiameter" : 0.4375 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.5625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "5/16 in Round Flanged Bronze Bushing (0.4375 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_4375_X_0_875 : { "outerDiameter" : 0.4375 * inch, "width" : 0.875 * inch, "flangeDiameter" : 0.5625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "5/16 in Round Flanged Bronze Bushing (0.4375 in OD x 0.875 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5625_X_0_5 : { "outerDiameter" : 0.5625 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.6875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "5/16 in Round Flanged Bronze Bushing (0.5625 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5625_X_0_75 : { "outerDiameter" : 0.5625 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.6875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "5/16 in Round Flanged Bronze Bushing (0.5625 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_75 : { "outerDiameter" : 0.625 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.125 * inch, "name" : "5/16 in Round Flanged Bronze Bushing (0.625 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.NYLON : {
                        BushingDimensions.OD_0_4375_X_0_375 : { "outerDiameter" : 0.4375 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.5625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "5/16 in Round Flanged Nylon Bushing (0.4375 in OD x 0.375 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_4375_X_0_4375 : { "outerDiameter" : 0.4375 * inch, "width" : 0.4375 * inch, "flangeDiameter" : 0.5625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "5/16 in Round Flanged Nylon Bushing (0.4375 in OD x 0.4375 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_4375_X_0_5 : { "outerDiameter" : 0.4375 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.5625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "5/16 in Round Flanged Nylon Bushing (0.4375 in OD x 0.5 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_4375_X_0_625 : { "outerDiameter" : 0.4375 * inch, "width" : 0.625 * inch, "flangeDiameter" : 0.56 * inch, "flangeThickness" : 0.06 * inch, "name" : "5/16 in Round Flanged Nylon Bushing (0.4375 in OD x 0.625 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_5_X_0_25 : { "outerDiameter" : 0.5 * inch, "width" : 0.25 * inch, "flangeDiameter" : 0.6875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "5/16 in Round Flanged Nylon Bushing (0.5 in OD x 0.25 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_5_X_0_375 : { "outerDiameter" : 0.5 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.6875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "5/16 in Round Flanged Nylon Bushing (0.5 in OD x 0.375 in)", "material" : NYLON, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_0_425 : {
                    BushingMaterial.ACETAL : {
                        BushingDimensions.OD_0_6875_X_0_5 : { "outerDiameter" : 0.6875 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.25 * inch, "name" : "0.425 in Round Flanged Acetal Bushing (0.6875 in OD x 0.5 in)", "material" : ACETAL, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_3_4 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_875_X_0_313 : { "outerDiameter" : 0.875 * inch, "width" : 0.313 * inch, "flangeDiameter" : 1 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/4 in Round Flanged Bronze Bushing (0.875 in OD x 0.313 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_875_X_0_5 : { "outerDiameter" : 0.875 * inch, "width" : 0.5 * inch, "flangeDiameter" : 1.125 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/4 in Round Flanged Bronze Bushing (0.875 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_875_X_0_75 : { "outerDiameter" : 0.875 * inch, "width" : 0.75 * inch, "flangeDiameter" : 1.125 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/4 in Round Flanged Bronze Bushing (0.875 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_9375_X_0_75 : { "outerDiameter" : 0.9375 * inch, "width" : 0.75 * inch, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/4 in Round Flanged Bronze Bushing (0.9375 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_5 : { "outerDiameter" : 1 * inch, "width" : 0.5 * inch, "flangeDiameter" : 1.125 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/4 in Round Flanged Bronze Bushing (1 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_563_STEPPED : { "outerDiameter" : 1 * inch, "width" : 0.563 * inch, "stepDiameter" : 1.125 * inch, "stepThickness" : 0.125 * inch, "flangeDiameter" : 1.225 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/4 in Round Flanged Bronze Bushing (1 in OD x 0.563 in (1.125 in OD step))", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_625 : { "outerDiameter" : 1 * inch, "width" : 0.625 * inch, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.1875 * inch, "name" : "3/4 in Round Flanged Bronze Bushing (1 in OD x 0.625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_75 : { "outerDiameter" : 1 * inch, "width" : 0.75 * inch, "flangeDiameter" : 1.125 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/4 in Round Flanged Bronze Bushing (1 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_1 : { "outerDiameter" : 1 * inch, "width" : 1 * inch, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.1875 * inch, "name" : "3/4 in Round Flanged Bronze Bushing (1 in OD x 1 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_125_X_0_333 : { "outerDiameter" : 1.125 * inch, "width" : 0.333 * inch, "flangeDiameter" : 1.225 * inch, "flangeThickness" : 0.083 * inch, "name" : "3/4 in Round Flanged Bronze Bushing (1.125 in OD x 0.333 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.NYLON : {
                        BushingDimensions.OD_1_X_0_5 : { "outerDiameter" : 1 * inch, "width" : 0.5 * inch, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.16 * inch, "name" : "3/4 in Round Flanged Nylon Bushing (1 in OD x 0.5 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_1_X_0_75 : { "outerDiameter" : 1 * inch, "width" : 0.75 * inch, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.15625 * inch, "name" : "3/4 in Round Flanged Nylon Bushing (1 in OD x 0.75 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_1_X_1 : { "outerDiameter" : 1 * inch, "width" : 1 * inch, "flangeDiameter" : 1.1875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/4 in Round Flanged Nylon Bushing (1 in OD x 1 in)", "material" : NYLON, "appearance" : BLACK }
                    },
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.OD_1_125_X_0_375 : { "outerDiameter" : 1.125 * inch, "width" : 0.375 * inch, "flangeDiameter" : 1.375 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/4 in Round Flanged Plastic Bushing (1.125 in OD x 0.375 in)", "material" : SLS_PLASTIC, "appearance" : BLACK },
                        BushingDimensions.HEX_1_X_0_5 : { "outerDiameter" : 1 * inch, "width" : 0.5 * inch, "hexOutside" : true, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/4 in Round Flanged Plastic Bushing (1 in hex OD x 0.5 in)", "material" : SLS_PLASTIC, "appearance" : BLACK },
                        BushingDimensions.HEX_1_125_X_0_375 : { "outerDiameter" : 1.125 * inch, "width" : 0.375 * inch, "hexOutside" : true, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/4 in Round Flanged Plastic Bushing (1.125 in hex OD x 0.375 in)", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_7_8 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_1_X_0_5 : { "outerDiameter" : 1 * inch, "width" : 0.5 * inch, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.1875 * inch, "name" : "7/8 in Round Flanged Bronze Bushing (1 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_1 : { "outerDiameter" : 1 * inch, "width" : 1 * inch, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.1875 * inch, "name" : "7/8 in Round Flanged Bronze Bushing (1 in OD x 1 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_125_X_0_333 : { "outerDiameter" : 1.125 * inch, "width" : 0.333 * inch, "flangeDiameter" : 1.225 * inch, "flangeThickness" : 0.083 * inch, "name" : "7/8 in Round Flanged Bronze Bushing (1.125 in OD x 0.333 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_125_X_0_75 : { "outerDiameter" : 1.125 * inch, "width" : 0.75 * inch, "flangeDiameter" : 1.5 * inch, "flangeThickness" : 0.125 * inch, "name" : "7/8 in Round Flanged Bronze Bushing (1.125 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_125_X_1 : { "outerDiameter" : 1.125 * inch, "width" : 1 * inch, "flangeDiameter" : 1.5 * inch, "flangeThickness" : 0.125 * inch, "name" : "7/8 in Round Flanged Bronze Bushing (1.125 in OD x 1 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.NYLON : {
                        BushingDimensions.OD_1_125_X_1_125 : { "outerDiameter" : 1.125 * inch, "width" : 1.125 * inch, "flangeDiameter" : 1.3125 * inch, "flangeThickness" : 0.0625 * inch, "name" : "7/8 in Round Flanged Nylon Bushing (1.125 in OD x 1.125 in)", "material" : NYLON, "appearance" : BLACK }
                    },
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.OD_1_X_0_375 : { "outerDiameter" : 1 * inch, "width" : 0.375 * inch, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.125 * inch, "name" : "7/8 in Round Flanged Plastic Bushing (1 in OD x 0.375 in)", "material" : SLS_PLASTIC, "appearance" : BLACK },
                        BushingDimensions.OD_1_125_X_0_375 : { "outerDiameter" : 1.125 * inch, "width" : 0.375 * inch, "flangeDiameter" : 1.375 * inch, "flangeThickness" : 0.125 * inch, "name" : "7/8 in Round Flanged Plastic Bushing (1.125 in OD x 0.375 in)", "material" : SLS_PLASTIC, "appearance" : BLACK },
                        BushingDimensions.HEX_1_125_X_0_375 : { "outerDiameter" : 1.125 * inch, "width" : 0.375 * inch, "hexOutside" : true, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.125 * inch, "name" : "7/8 in Round Flanged Plastic Bushing (1.125 in hex OD x 0.375 in)", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    },
                    BushingMaterial.IRON_COPPER : {
                        BushingDimensions.OD_1_125_X_1_25 : { "outerDiameter" : 1.125 * inch, "width" : 1.25 * inch, "flangeDiameter" : 1.5 * inch, "flangeThickness" : 0.125 * inch, "name" : "7/8 in Round Flanged Iron-copper Bushing (1.125 in OD x 1.25 in)", "material" : IRON_COPPER, "appearance" : UNCOATED_STEEL_GRAY }
                    }
                },
                BushingSize.IN_1 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_1_125_X_0_313 : { "outerDiameter" : 1.125 * inch, "width" : 0.313 * inch, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1 in Round Flanged Bronze Bushing (1.125 in OD x 0.313 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_125_X_0_333 : { "outerDiameter" : 1.125 * inch, "width" : 0.333 * inch, "flangeDiameter" : 1.225 * inch, "flangeThickness" : 0.083 * inch, "name" : "1 in Round Flanged Bronze Bushing (1.125 in OD x 0.333 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_25_X_0_75 : { "outerDiameter" : 1.25 * inch, "width" : 0.75 * inch, "flangeDiameter" : 1.5 * inch, "flangeThickness" : 0.125 * inch, "name" : "1 in Round Flanged Bronze Bushing (1.25 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_25_X_1 : { "outerDiameter" : 1.25 * inch, "width" : 1 * inch, "flangeDiameter" : 1.5 * inch, "flangeThickness" : 0.125 * inch, "name" : "1 in Round Flanged Bronze Bushing (1.25 in OD x 1 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_375_X_0_75 : { "outerDiameter" : 1.375 * inch, "width" : 0.75 * inch, "flangeDiameter" : 1.625 * inch, "flangeThickness" : 0.1875 * inch, "name" : "1 in Round Flanged Bronze Bushing (1.375 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.NYLON : {
                        BushingDimensions.OD_1_125_X_1 : { "outerDiameter" : 1.125 * inch, "width" : 1 * inch, "flangeDiameter" : 1.375 * inch, "flangeThickness" : 0.06 * inch, "name" : "1 in Round Flanged Nylon Bushing (1.125 in OD x 1 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_1_25_X_0_75 : { "outerDiameter" : 1.25 * inch, "width" : 0.75 * inch, "flangeDiameter" : 1.5 * inch, "flangeThickness" : 0.19 * inch, "name" : "1 in Round Flanged Nylon Bushing (1.25 in OD x 0.75 in)", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_1_25_X_1 : { "outerDiameter" : 1.25 * inch, "width" : 1 * inch, "flangeDiameter" : 1.4375 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1 in Round Flanged Nylon Bushing (1.25 in OD x 1 in)", "material" : NYLON, "appearance" : BLACK }
                    },
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.HEX_1_125_X_0_375 : { "outerDiameter" : 1.125 * inch, "width" : 0.375 * inch, "hexOutside" : true, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.125 * inch, "name" : "1 in Round Flanged Plastic Bushing (1.125 in hex OD x 0.375 in)", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_1_1_4 : {
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.OD_1_5_X_0_375 : { "outerDiameter" : 1.5 * inch, "width" : 0.375 * inch, "flangeDiameter" : 1.75 * inch, "flangeThickness" : 0.125 * inch, "name" : "1 1/4 in Round Flanged Plastic Bushing (1.5 in OD x 0.375 in)", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_1_1_2 : {
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.OD_1_75_X_0_375 : { "outerDiameter" : 1.75 * inch, "width" : 0.375 * inch, "flangeDiameter" : 2 * inch, "flangeThickness" : 0.125 * inch, "name" : "1 1/2 in Round Flanged Plastic Bushing (1.75 in OD x 0.375 in)", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_2 : {
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.OD_2_25_X_0_375 : { "outerDiameter" : 2.25 * inch, "width" : 0.375 * inch, "flangeDiameter" : 2.5 * inch, "flangeThickness" : 0.125 * inch, "name" : "2 in Round Flanged Plastic Bushing (2.25 in OD x 0.375 in)", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_2_1_2 : {
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.OD_2_75_X_0_375 : { "outerDiameter" : 2.75 * inch, "width" : 0.375 * inch, "flangeDiameter" : 3 * inch, "flangeThickness" : 0.125 * inch, "name" : "2 1/2 in Round Flanged Plastic Bushing (2.75 in OD x 0.375 in)", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_3 : {
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.OD_3_25_X_0_375 : { "outerDiameter" : 3.25 * inch, "width" : 0.375 * inch, "flangeDiameter" : 3.5 * inch, "flangeThickness" : 0.125 * inch, "name" : "3 in Round Flanged Plastic Bushing (3.25 in OD x 0.375 in)", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                },
                BushingSize.MM_16 : {
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.OD_0_875_X_0_375 : { "outerDiameter" : 0.875 * inch, "width" : 0.375 * inch, "flangeDiameter" : 1.125 * inch, "flangeThickness" : 0.125 * inch, "name" : "16 mm Round Flanged Plastic Bushing (0.875 in OD x 0.375 in)", "material" : SLS_PLASTIC, "appearance" : BLACK },
                        BushingDimensions.HEX_1_X_0_5 : { "outerDiameter" : 1 * inch, "width" : 0.5 * inch, "hexOutside" : true, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.125 * inch, "name" : "16 mm Round Flanged Plastic Bushing (1 in hex OD x 0.5 in)", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                }
            }
        },
        BushingType.SLEEVE : {
            BushingBore.ROUND : {
                BushingSize.IN_1_2 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_625_X_0_375 : { "outerDiameter" : 0.625 * inch, "width" : 0.375 * inch, "name" : "1/2 in Round Bronze Sleeve Bushing (0.625 in OD x 0.375 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_5 : { "outerDiameter" : 0.625 * inch, "width" : 0.5 * inch, "name" : "1/2 in Round Bronze Sleeve Bushing (0.625 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_625 : { "outerDiameter" : 0.625 * inch, "width" : 0.625 * inch, "name" : "1/2 in Round Bronze Sleeve Bushing (0.625 in OD x 0.625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_75 : { "outerDiameter" : 0.625 * inch, "width" : 0.75 * inch, "name" : "1/2 in Round Bronze Sleeve Bushing (0.625 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_1 : { "outerDiameter" : 0.625 * inch, "width" : 1 * inch, "name" : "1/2 in Round Bronze Sleeve Bushing (0.625 in OD x 1 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_0_375 : { "outerDiameter" : 0.75 * inch, "width" : 0.375 * inch, "name" : "1/2 in Round Bronze Sleeve Bushing (0.75 in OD x 0.375 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_0_5 : { "outerDiameter" : 0.75 * inch, "width" : 0.5 * inch, "name" : "1/2 in Round Bronze Sleeve Bushing (0.75 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_0_625 : { "outerDiameter" : 0.75 * inch, "width" : 0.625 * inch, "name" : "1/2 in Round Bronze Sleeve Bushing (0.75 in OD x 0.625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_0_75 : { "outerDiameter" : 0.75 * inch, "width" : 0.75 * inch, "name" : "1/2 in Round Bronze Sleeve Bushing (0.75 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_1 : { "outerDiameter" : 0.75 * inch, "width" : 1 * inch, "name" : "1/2 in Round Bronze Sleeve Bushing (0.75 in OD x 1 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_3_8 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_5_X_0_25 : { "outerDiameter" : 0.5 * inch, "width" : 0.25 * inch, "name" : "3/8 in Round Bronze Sleeve Bushing (0.5 in OD x 0.25 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_375 : { "outerDiameter" : 0.5 * inch, "width" : 0.375 * inch, "name" : "3/8 in Round Bronze Sleeve Bushing (0.5 in OD x 0.375 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_5 : { "outerDiameter" : 0.5 * inch, "width" : 0.5 * inch, "name" : "3/8 in Round Bronze Sleeve Bushing (0.5 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_625 : { "outerDiameter" : 0.5 * inch, "width" : 0.625 * inch, "name" : "3/8 in Round Bronze Sleeve Bushing (0.5 in OD x 0.625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_75 : { "outerDiameter" : 0.5 * inch, "width" : 0.75 * inch, "name" : "3/8 in Round Bronze Sleeve Bushing (0.5 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_1 : { "outerDiameter" : 0.5 * inch, "width" : 1 * inch, "name" : "3/8 in Round Bronze Sleeve Bushing (0.5 in OD x 1 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_5 : { "outerDiameter" : 0.625 * inch, "width" : 0.5 * inch, "name" : "3/8 in Round Bronze Sleeve Bushing (0.625 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_625 : { "outerDiameter" : 0.625 * inch, "width" : 0.625 * inch, "name" : "3/8 in Round Bronze Sleeve Bushing (0.625 in OD x 0.625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_75 : { "outerDiameter" : 0.625 * inch, "width" : 0.75 * inch, "name" : "3/8 in Round Bronze Sleeve Bushing (0.625 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_1 : { "outerDiameter" : 0.625 * inch, "width" : 1 * inch, "name" : "3/8 in Round Bronze Sleeve Bushing (0.625 in OD x 1 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_3_16 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_25_X_0_25 : { "outerDiameter" : 0.25 * inch, "width" : 0.25 * inch, "name" : "3/16 in Round Bronze Sleeve Bushing (0.25 in OD x 0.25 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_25_X_0_375 : { "outerDiameter" : 0.25 * inch, "width" : 0.375 * inch, "name" : "3/16 in Round Bronze Sleeve Bushing (0.25 in OD x 0.375 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_25_X_0_5 : { "outerDiameter" : 0.25 * inch, "width" : 0.5 * inch, "name" : "3/16 in Round Bronze Sleeve Bushing (0.25 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_3125_X_0_25 : { "outerDiameter" : 0.3125 * inch, "width" : 0.25 * inch, "name" : "3/16 in Round Bronze Sleeve Bushing (0.3125 in OD x 0.25 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_3125_X_0_375 : { "outerDiameter" : 0.3125 * inch, "width" : 0.375 * inch, "name" : "3/16 in Round Bronze Sleeve Bushing (0.3125 in OD x 0.375 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_3125_X_0_5 : { "outerDiameter" : 0.3125 * inch, "width" : 0.5 * inch, "name" : "3/16 in Round Bronze Sleeve Bushing (0.3125 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_3125_X_0_625 : { "outerDiameter" : 0.3125 * inch, "width" : 0.625 * inch, "name" : "3/16 in Round Bronze Sleeve Bushing (0.3125 in OD x 0.625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_3125_X_0_75 : { "outerDiameter" : 0.3125 * inch, "width" : 0.75 * inch, "name" : "3/16 in Round Bronze Sleeve Bushing (0.3125 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_1_4 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_3125_X_0_25 : { "outerDiameter" : 0.3125 * inch, "width" : 0.25 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.3125 in OD x 0.25 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_3125_X_0_375 : { "outerDiameter" : 0.3125 * inch, "width" : 0.375 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.3125 in OD x 0.375 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_3125_X_0_5 : { "outerDiameter" : 0.3125 * inch, "width" : 0.5 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.3125 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_3125_X_0_75 : { "outerDiameter" : 0.3125 * inch, "width" : 0.75 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.3125 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_25 : { "outerDiameter" : 0.375 * inch, "width" : 0.25 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.375 in OD x 0.25 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_375 : { "outerDiameter" : 0.375 * inch, "width" : 0.375 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.375 in OD x 0.375 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_5 : { "outerDiameter" : 0.375 * inch, "width" : 0.5 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.375 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_625 : { "outerDiameter" : 0.375 * inch, "width" : 0.625 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.375 in OD x 0.625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_75 : { "outerDiameter" : 0.375 * inch, "width" : 0.75 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.375 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_1 : { "outerDiameter" : 0.375 * inch, "width" : 1 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.375 in OD x 1 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_5 : { "outerDiameter" : 0.5 * inch, "width" : 0.5 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.5 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_75 : { "outerDiameter" : 0.5 * inch, "width" : 0.75 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.5 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_1 : { "outerDiameter" : 0.5 * inch, "width" : 1 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.5 in OD x 1 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.STEEL : {
                        BushingDimensions.OD_0_315_X_0_25 : { "outerDiameter" : 0.315 * inch, "width" : 0.25 * inch, "name" : "1/4 in Round Steel Sleeve Bushing (0.315 in OD x 0.25 in)", "material" : STEEL, "appearance" : STEEL_GRAY }
                    }
                },
                BushingSize.IN_5_16 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_375_X_0_25 : { "outerDiameter" : 0.375 * inch, "width" : 0.25 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.375 in OD x 0.25 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_375 : { "outerDiameter" : 0.375 * inch, "width" : 0.375 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.375 in OD x 0.375 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_5 : { "outerDiameter" : 0.375 * inch, "width" : 0.5 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.375 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_625 : { "outerDiameter" : 0.375 * inch, "width" : 0.625 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.375 in OD x 0.625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_75 : { "outerDiameter" : 0.375 * inch, "width" : 0.75 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.375 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_1 : { "outerDiameter" : 0.375 * inch, "width" : 1 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.375 in OD x 1 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_4375_X_0_25 : { "outerDiameter" : 0.4375 * inch, "width" : 0.25 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.4375 in OD x 0.25 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_4375_X_0_375 : { "outerDiameter" : 0.4375 * inch, "width" : 0.375 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.4375 in OD x 0.375 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_4375_X_0_5 : { "outerDiameter" : 0.4375 * inch, "width" : 0.5 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.4375 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_4375_X_0_625 : { "outerDiameter" : 0.4375 * inch, "width" : 0.625 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.4375 in OD x 0.625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_4375_X_0_75 : { "outerDiameter" : 0.4375 * inch, "width" : 0.75 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.4375 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_4375_X_1 : { "outerDiameter" : 0.4375 * inch, "width" : 1 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.4375 in OD x 1 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_375 : { "outerDiameter" : 0.5 * inch, "width" : 0.375 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.5 in OD x 0.375 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_5 : { "outerDiameter" : 0.5 * inch, "width" : 0.5 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.5 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_75 : { "outerDiameter" : 0.5 * inch, "width" : 0.75 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.5 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_1 : { "outerDiameter" : 0.5 * inch, "width" : 1 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.5 in OD x 1 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_3_4 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_875_X_0_5 : { "outerDiameter" : 0.875 * inch, "width" : 0.5 * inch, "name" : "3/4 in Round Bronze Sleeve Bushing (0.875 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_875_X_0_625 : { "outerDiameter" : 0.875 * inch, "width" : 0.625 * inch, "name" : "3/4 in Round Bronze Sleeve Bushing (0.875 in OD x 0.625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_875_X_0_75 : { "outerDiameter" : 0.875 * inch, "width" : 0.75 * inch, "name" : "3/4 in Round Bronze Sleeve Bushing (0.875 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_875_X_1 : { "outerDiameter" : 0.875 * inch, "width" : 1 * inch, "name" : "3/4 in Round Bronze Sleeve Bushing (0.875 in OD x 1 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_375 : { "outerDiameter" : 1 * inch, "width" : 0.375 * inch, "name" : "3/4 in Round Bronze Sleeve Bushing (1 in OD x 0.375 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_5 : { "outerDiameter" : 1 * inch, "width" : 0.5 * inch, "name" : "3/4 in Round Bronze Sleeve Bushing (1 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_625 : { "outerDiameter" : 1 * inch, "width" : 0.625 * inch, "name" : "3/4 in Round Bronze Sleeve Bushing (1 in OD x 0.625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_75 : { "outerDiameter" : 1 * inch, "width" : 0.75 * inch, "name" : "3/4 in Round Bronze Sleeve Bushing (1 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_1 : { "outerDiameter" : 1 * inch, "width" : 1 * inch, "name" : "3/4 in Round Bronze Sleeve Bushing (1 in OD x 1 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_7_8 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_1_X_0_5 : { "outerDiameter" : 1 * inch, "width" : 0.5 * inch, "name" : "7/8 in Round Bronze Sleeve Bushing (1 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_625 : { "outerDiameter" : 1 * inch, "width" : 0.625 * inch, "name" : "7/8 in Round Bronze Sleeve Bushing (1 in OD x 0.625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_75 : { "outerDiameter" : 1 * inch, "width" : 0.75 * inch, "name" : "7/8 in Round Bronze Sleeve Bushing (1 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_1 : { "outerDiameter" : 1 * inch, "width" : 1 * inch, "name" : "7/8 in Round Bronze Sleeve Bushing (1 in OD x 1 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_125_X_0_75 : { "outerDiameter" : 1.125 * inch, "width" : 0.75 * inch, "name" : "7/8 in Round Bronze Sleeve Bushing (1.125 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_125_X_1 : { "outerDiameter" : 1.125 * inch, "width" : 1 * inch, "name" : "7/8 in Round Bronze Sleeve Bushing (1.125 in OD x 1 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_1 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_1_125_X_0_5 : { "outerDiameter" : 1.125 * inch, "width" : 0.5 * inch, "name" : "1 in Round Bronze Sleeve Bushing (1.125 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_125_X_0_75 : { "outerDiameter" : 1.125 * inch, "width" : 0.75 * inch, "name" : "1 in Round Bronze Sleeve Bushing (1.125 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_125_X_1 : { "outerDiameter" : 1.125 * inch, "width" : 1 * inch, "name" : "1 in Round Bronze Sleeve Bushing (1.125 in OD x 1 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_25_X_0_5 : { "outerDiameter" : 1.25 * inch, "width" : 0.5 * inch, "name" : "1 in Round Bronze Sleeve Bushing (1.25 in OD x 0.5 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_25_X_0_75 : { "outerDiameter" : 1.25 * inch, "width" : 0.75 * inch, "name" : "1 in Round Bronze Sleeve Bushing (1.25 in OD x 0.75 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_25_X_1 : { "outerDiameter" : 1.25 * inch, "width" : 1 * inch, "name" : "1 in Round Bronze Sleeve Bushing (1.25 in OD x 1 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                }
            }
        },
        BushingType.THRUST : {
            BushingBore.ROUND : {
                BushingSize.IN_1_2 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_75_X_0_0625 : { "outerDiameter" : 0.75 * inch, "width" : 0.0625 * inch, "name" : "1/2 in Round Bronze Thrust Bushing (0.75 in OD x 0.0625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_875_X_0_1875 : { "outerDiameter" : 0.875 * inch, "width" : 0.1875 * inch, "name" : "1/2 in Round Bronze Thrust Bushing (0.875 in OD x 0.1875 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_0625 : { "outerDiameter" : 1 * inch, "width" : 0.0625 * inch, "name" : "1/2 in Round Bronze Thrust Bushing (1 in OD x 0.0625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_09375 : { "outerDiameter" : 1 * inch, "width" : 0.09375 * inch, "name" : "1/2 in Round Bronze Thrust Bushing (1 in OD x 0.09375 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_125 : { "outerDiameter" : 1 * inch, "width" : 0.125 * inch, "name" : "1/2 in Round Bronze Thrust Bushing (1 in OD x 0.125 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_3_8 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_625_X_0_0625 : { "outerDiameter" : 0.625 * inch, "width" : 0.0625 * inch, "name" : "3/8 in Round Bronze Thrust Bushing (0.625 in OD x 0.0625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_0_03125 : { "outerDiameter" : 0.75 * inch, "width" : 0.03125 * inch, "name" : "3/8 in Round Bronze Thrust Bushing (0.75 in OD x 0.03125 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_0_0625 : { "outerDiameter" : 0.75 * inch, "width" : 0.0625 * inch, "name" : "3/8 in Round Bronze Thrust Bushing (0.75 in OD x 0.0625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_0_125 : { "outerDiameter" : 0.75 * inch, "width" : 0.125 * inch, "name" : "3/8 in Round Bronze Thrust Bushing (0.75 in OD x 0.125 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_3_16 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_375_X_0_0625 : { "outerDiameter" : 0.375 * inch, "width" : 0.0625 * inch, "name" : "3/16 in Round Bronze Thrust Bushing (0.375 in OD x 0.0625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_1_4 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_4375_X_0_0625 : { "outerDiameter" : 0.4375 * inch, "width" : 0.0625 * inch, "name" : "1/4 in Round Bronze Thrust Bushing (0.4375 in OD x 0.0625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_0625 : { "outerDiameter" : 0.5 * inch, "width" : 0.0625 * inch, "name" : "1/4 in Round Bronze Thrust Bushing (0.5 in OD x 0.0625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_0625 : { "outerDiameter" : 0.625 * inch, "width" : 0.0625 * inch, "name" : "1/4 in Round Bronze Thrust Bushing (0.625 in OD x 0.0625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_5_16 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_625_X_0_0625 : { "outerDiameter" : 0.625 * inch, "width" : 0.0625 * inch, "name" : "5/16 in Round Bronze Thrust Bushing (0.625 in OD x 0.0625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_0_0625 : { "outerDiameter" : 0.75 * inch, "width" : 0.0625 * inch, "name" : "5/16 in Round Bronze Thrust Bushing (0.75 in OD x 0.0625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_3_4 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_1_25_X_0_0625 : { "outerDiameter" : 1.25 * inch, "width" : 0.0625 * inch, "name" : "3/4 in Round Bronze Thrust Bushing (1.25 in OD x 0.0625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_25_X_0_125 : { "outerDiameter" : 1.25 * inch, "width" : 0.125 * inch, "name" : "3/4 in Round Bronze Thrust Bushing (1.25 in OD x 0.125 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_375_X_0_0625 : { "outerDiameter" : 1.375 * inch, "width" : 0.0625 * inch, "name" : "3/4 in Round Bronze Thrust Bushing (1.375 in OD x 0.0625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_375_X_0_125 : { "outerDiameter" : 1.375 * inch, "width" : 0.125 * inch, "name" : "3/4 in Round Bronze Thrust Bushing (1.375 in OD x 0.125 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_375_X_0_25 : { "outerDiameter" : 1.375 * inch, "width" : 0.25 * inch, "name" : "3/4 in Round Bronze Thrust Bushing (1.375 in OD x 0.25 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_5625_X_0_09375 : { "outerDiameter" : 1.5625 * inch, "width" : 0.09375 * inch, "name" : "3/4 in Round Bronze Thrust Bushing (1.5625 in OD x 0.09375 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_75_X_0_125 : { "outerDiameter" : 1.75 * inch, "width" : 0.125 * inch, "name" : "3/4 in Round Bronze Thrust Bushing (1.75 in OD x 0.125 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_7_8 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_1_5_X_0_0625 : { "outerDiameter" : 1.5 * inch, "width" : 0.0625 * inch, "name" : "7/8 in Round Bronze Thrust Bushing (1.5 in OD x 0.0625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_5_X_0_125 : { "outerDiameter" : 1.5 * inch, "width" : 0.125 * inch, "name" : "7/8 in Round Bronze Thrust Bushing (1.5 in OD x 0.125 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_2_X_0_125 : { "outerDiameter" : 2 * inch, "width" : 0.125 * inch, "name" : "7/8 in Round Bronze Thrust Bushing (2 in OD x 0.125 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_1 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_1_5_X_0_0625 : { "outerDiameter" : 1.5 * inch, "width" : 0.0625 * inch, "name" : "1 in Round Bronze Thrust Bushing (1.5 in OD x 0.0625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_5_X_0_125 : { "outerDiameter" : 1.5 * inch, "width" : 0.125 * inch, "name" : "1 in Round Bronze Thrust Bushing (1.5 in OD x 0.125 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_5_X_0_1875 : { "outerDiameter" : 1.5 * inch, "width" : 0.1875 * inch, "name" : "1 in Round Bronze Thrust Bushing (1.5 in OD x 0.1875 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_625_X_0_0625 : { "outerDiameter" : 1.625 * inch, "width" : 0.0625 * inch, "name" : "1 in Round Bronze Thrust Bushing (1.625 in OD x 0.0625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_625_X_0_125 : { "outerDiameter" : 1.625 * inch, "width" : 0.125 * inch, "name" : "1 in Round Bronze Thrust Bushing (1.625 in OD x 0.125 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_625_X_0_25 : { "outerDiameter" : 1.625 * inch, "width" : 0.25 * inch, "name" : "1 in Round Bronze Thrust Bushing (1.625 in OD x 0.25 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_75_X_0_0625 : { "outerDiameter" : 1.75 * inch, "width" : 0.0625 * inch, "name" : "1 in Round Bronze Thrust Bushing (1.75 in OD x 0.0625 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_75_X_0_125 : { "outerDiameter" : 1.75 * inch, "width" : 0.125 * inch, "name" : "1 in Round Bronze Thrust Bushing (1.75 in OD x 0.125 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_2_X_0_125 : { "outerDiameter" : 2 * inch, "width" : 0.125 * inch, "name" : "1 in Round Bronze Thrust Bushing (2 in OD x 0.125 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_2_X_0_1875 : { "outerDiameter" : 2 * inch, "width" : 0.1875 * inch, "name" : "1 in Round Bronze Thrust Bushing (2 in OD x 0.1875 in)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.MM_5 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.MM_10_X_1_5 : { "outerDiameter" : 10 * millimeter, "width" : 1.5 * millimeter, "name" : "5 mm Round Bronze Thrust Bushing (10 mm OD x 1.5 mm)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.MM_6 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.MM_12_X_1_5 : { "outerDiameter" : 12 * millimeter, "width" : 1.5 * millimeter, "name" : "6 mm Round Bronze Thrust Bushing (12 mm OD x 1.5 mm)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.MM_8 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.MM_16_X_1_5 : { "outerDiameter" : 16 * millimeter, "width" : 1.5 * millimeter, "name" : "8 mm Round Bronze Thrust Bushing (16 mm OD x 1.5 mm)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.MM_10 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.MM_18_X_1_5 : { "outerDiameter" : 18 * millimeter, "width" : 1.5 * millimeter, "name" : "10 mm Round Bronze Thrust Bushing (18 mm OD x 1.5 mm)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.MM_18_X_2 : { "outerDiameter" : 18 * millimeter, "width" : 2 * millimeter, "name" : "10 mm Round Bronze Thrust Bushing (18 mm OD x 2 mm)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.MM_12 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.MM_24_X_2 : { "outerDiameter" : 24 * millimeter, "width" : 2 * millimeter, "name" : "12 mm Round Bronze Thrust Bushing (24 mm OD x 2 mm)", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.MM_24_X_3 : { "outerDiameter" : 24 * millimeter, "width" : 3 * millimeter, "name" : "12 mm Round Bronze Thrust Bushing (24 mm OD x 3 mm)", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                }
            }
        },
        BushingType.DRILL : {
            BushingBore.ROUND : {
                BushingSize.IN_0_159 : {
                    BushingMaterial.STEEL : {
                        BushingDimensions.OD_0_3125_X_0_5 : { "outerDiameter" : 0.3125 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.4219 * inch, "flangeThickness" : 0.125 * inch, "name" : "0.159 in Round Steel Drill Bushing (0.3125 in OD x 0.5 in)", "material" : STEEL, "appearance" : STEEL_GRAY },
                        BushingDimensions.OD_0_375_X_0_435 : { "outerDiameter" : 0.375 * inch, "width" : 0.435 * inch, "flangeDiameter" : 0.4724 * inch, "flangeThickness" : 0.06 * inch, "chamfer" : 0.02 * inch, "name" : "0.159 in Round Steel Drill Bushing (0.375 in OD x 0.435 in)", "material" : STEEL, "appearance" : STEEL_GRAY }
                    }
                },
                BushingSize.IN_0_191 : {
                    BushingMaterial.STEEL : {
                        BushingDimensions.OD_0_3125_X_0_5 : { "outerDiameter" : 0.3125 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.4219 * inch, "flangeThickness" : 0.125 * inch, "name" : "0.191 in Round Steel Drill Bushing (0.3125 in OD x 0.5 in)", "material" : STEEL, "appearance" : STEEL_GRAY }
                    }
                },
                BushingSize.IN_0_196 : {
                    BushingMaterial.STEEL : {
                        BushingDimensions.OD_0_375_X_0_435 : { "outerDiameter" : 0.375 * inch, "width" : 0.435 * inch, "flangeDiameter" : 0.4724 * inch, "flangeThickness" : 0.06 * inch, "chamfer" : 0.02 * inch, "name" : "0.196 in Round Steel Drill Bushing (0.375 in OD x 0.435 in)", "material" : STEEL, "appearance" : STEEL_GRAY }
                    }
                },
                BushingSize.IN_1_4 : {
                    BushingMaterial.STEEL : {
                        BushingDimensions.OD_0_375_X_0_435 : { "outerDiameter" : 0.375 * inch, "width" : 0.435 * inch, "flangeDiameter" : 0.4724 * inch, "flangeThickness" : 0.06 * inch, "chamfer" : 0.02 * inch, "name" : "1/4 in Round Steel Drill Bushing (0.375 in OD x 0.435 in)", "material" : STEEL, "appearance" : STEEL_GRAY }
                    }
                },
                BushingSize.MM_5 : {
                    BushingMaterial.STEEL : {
                        BushingDimensions.OD_0_3125_X_0_5 : { "outerDiameter" : 0.3125 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.4219 * inch, "flangeThickness" : 0.125 * inch, "name" : "5 mm Round Steel Drill Bushing (0.3125 in OD x 0.5 in)", "material" : STEEL, "appearance" : STEEL_GRAY }
                    }
                }
            }
        },
        BushingType.CONCENTRIC : {
            BushingBore.ROUND : {
                BushingSize.IN_0_257 : {
                    BushingMaterial.ALUMINUM : {
                        BushingDimensions.OD_0_375_X_0_812 : { "outerDiameter" : 0.375 * inch, "width" : 0.812 * inch, "flangeDiameter" : 0.499 * inch, "flangeThickness" : 0.375 * inch, "hexFlange" : true, "name" : "0.257 in Round Aluminum Concentric Bushing (0.375 in OD x 0.812 in)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY }
                    }
                }
            }
        },
        BushingType.ECCENTRIC : {
            BushingBore.ROUND : {
                BushingSize.IN_0_257 : {
                    BushingMaterial.ALUMINUM : {
                        BushingDimensions.OD_0_375_X_0_812 : { "outerDiameter" : 0.375 * inch, "width" : 0.812 * inch, "flangeDiameter" : 0.499 * inch, "flangeThickness" : 0.375 * inch, "hexFlange" : true, "eccentricity" : 0.04 * inch, "name" : "0.257 in Round Aluminum Eccentric Bushing (0.375 in OD x 0.812 in)", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY }
                    }
                }
            }
        }
    },
    BushingVendor.WCP : {
        BushingType.FLANGED : {
            BushingBore.ROUNDED_HEX : {
                BushingSize.IN_1_2 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_75_X_0_313 : { "outerDiameter" : 0.75 * inch, "width" : 0.313 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Rounded Hex Flanged Bronze Bushing (0.75 in OD x 0.313 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-0999", "url" : "https://wcproducts.com/products/wcp-0999", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.HEX_1_X_0_5 : { "outerDiameter" : 1 * inch, "width" : 0.5 * inch, "hexOutside" : true, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Rounded Hex Flanged Plastic Bushing (1 in hex OD x 0.5 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-2461", "url" : "https://wcproducts.com/products/wcp-2461", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_3_8 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_625_X_0_313 : { "outerDiameter" : 0.625 * inch, "width" : 0.313 * inch, "flangeDiameter" : 0.75 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Rounded Hex Flanged Bronze Bushing (0.625 in OD x 0.313 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-0997", "url" : "https://wcproducts.com/products/wcp-0997", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.HEX_1_X_0_5 : { "outerDiameter" : 1 * inch, "width" : 0.5 * inch, "hexOutside" : true, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/8 in Rounded Hex Flanged Plastic Bushing (1 in hex OD x 0.5 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-2459", "url" : "https://wcproducts.com/products/wcp-2459", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                }
            },
            BushingBore.ROUND : {
                BushingSize.IN_1_2 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_75_X_0_313 : { "outerDiameter" : 0.75 * inch, "width" : 0.313 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Round Flanged Bronze Bushing (0.75 in OD x 0.313 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-0998", "url" : "https://wcproducts.com/products/wcp-0998", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.HEX_1_X_0_5 : { "outerDiameter" : 1 * inch, "width" : 0.5 * inch, "hexOutside" : true, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Round Flanged Plastic Bushing (1 in hex OD x 0.5 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-2460", "url" : "https://wcproducts.com/products/wcp-2460", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_3_8 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_625_X_0_313 : { "outerDiameter" : 0.625 * inch, "width" : 0.313 * inch, "flangeDiameter" : 0.75 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Bronze Bushing (0.625 in OD x 0.313 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-0996", "url" : "https://wcproducts.com/products/wcp-0996", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.HEX_0_5_X_0_313 : { "outerDiameter" : 0.5 * inch, "width" : 0.313 * inch, "hexOutside" : true, "flangeDiameter" : 0.625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Bronze Bushing (0.5 in hex OD x 0.313 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-0567", "url" : "https://wcproducts.com/products/wcp-0567", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.HEX_1_X_0_5 : { "outerDiameter" : 1 * inch, "width" : 0.5 * inch, "hexOutside" : true, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/8 in Round Flanged Plastic Bushing (1 in hex OD x 0.5 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-2458", "url" : "https://wcproducts.com/products/wcp-2458", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_1_4 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_5_X_0_313 : { "outerDiameter" : 0.5 * inch, "width" : 0.313 * inch, "flangeDiameter" : 0.625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/4 in Round Flanged Bronze Bushing (0.5 in OD x 0.313 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-0995", "url" : "https://wcproducts.com/products/wcp-0995", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_3_4 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_875_X_0_313 : { "outerDiameter" : 0.875 * inch, "width" : 0.313 * inch, "flangeDiameter" : 1 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/4 in Round Flanged Bronze Bushing (0.875 in OD x 0.313 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-1000", "url" : "https://wcproducts.com/products/wcp-1000", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.OD_1_125_X_0_375 : { "outerDiameter" : 1.125 * inch, "width" : 0.375 * inch, "flangeDiameter" : 1.375 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/4 in Round Flanged Plastic Bushing (1.125 in OD x 0.375 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-1002", "url" : "https://wcproducts.com/products/wcp-1002", "material" : SLS_PLASTIC, "appearance" : BLACK },
                        BushingDimensions.HEX_1_X_0_5 : { "outerDiameter" : 1 * inch, "width" : 0.5 * inch, "hexOutside" : true, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/4 in Round Flanged Plastic Bushing (1 in hex OD x 0.5 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-2463", "url" : "https://wcproducts.com/products/wcp-2463", "material" : SLS_PLASTIC, "appearance" : BLACK },
                        BushingDimensions.HEX_1_125_X_0_375 : { "outerDiameter" : 1.125 * inch, "width" : 0.375 * inch, "hexOutside" : true, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/4 in Round Flanged Plastic Bushing (1.125 in hex OD x 0.375 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-2050", "url" : "https://wcproducts.com/products/wcp-2050", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_7_8 : {
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.OD_1_X_0_375 : { "outerDiameter" : 1 * inch, "width" : 0.375 * inch, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.125 * inch, "name" : "7/8 in Round Flanged Plastic Bushing (1 in OD x 0.375 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-1001", "url" : "https://wcproducts.com/products/wcp-1001", "material" : SLS_PLASTIC, "appearance" : BLACK },
                        BushingDimensions.OD_1_125_X_0_375 : { "outerDiameter" : 1.125 * inch, "width" : 0.375 * inch, "flangeDiameter" : 1.375 * inch, "flangeThickness" : 0.125 * inch, "name" : "7/8 in Round Flanged Plastic Bushing (1.125 in OD x 0.375 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-2469", "url" : "https://wcproducts.com/products/wcp-2469", "material" : SLS_PLASTIC, "appearance" : BLACK },
                        BushingDimensions.HEX_1_125_X_0_375 : { "outerDiameter" : 1.125 * inch, "width" : 0.375 * inch, "hexOutside" : true, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.125 * inch, "name" : "7/8 in Round Flanged Plastic Bushing (1.125 in hex OD x 0.375 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-2049", "url" : "https://wcproducts.com/products/wcp-2049", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_1 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_1_125_X_0_313 : { "outerDiameter" : 1.125 * inch, "width" : 0.313 * inch, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1 in Round Flanged Bronze Bushing (1.125 in OD x 0.313 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-1004", "url" : "https://wcproducts.com/products/wcp-1004", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.HEX_1_125_X_0_375 : { "outerDiameter" : 1.125 * inch, "width" : 0.375 * inch, "hexOutside" : true, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.125 * inch, "name" : "1 in Round Flanged Plastic Bushing (1.125 in hex OD x 0.375 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-2048", "url" : "https://wcproducts.com/products/wcp-2048", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_1_1_4 : {
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.OD_1_5_X_0_375 : { "outerDiameter" : 1.5 * inch, "width" : 0.375 * inch, "flangeDiameter" : 1.75 * inch, "flangeThickness" : 0.125 * inch, "name" : "1 1/4 in Round Flanged Plastic Bushing (1.5 in OD x 0.375 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-2470", "url" : "https://wcproducts.com/products/wcp-2470", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_1_1_2 : {
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.OD_1_75_X_0_375 : { "outerDiameter" : 1.75 * inch, "width" : 0.375 * inch, "flangeDiameter" : 2 * inch, "flangeThickness" : 0.125 * inch, "name" : "1 1/2 in Round Flanged Plastic Bushing (1.75 in OD x 0.375 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-2471", "url" : "https://wcproducts.com/products/wcp-2471", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_2 : {
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.OD_2_25_X_0_375 : { "outerDiameter" : 2.25 * inch, "width" : 0.375 * inch, "flangeDiameter" : 2.5 * inch, "flangeThickness" : 0.125 * inch, "name" : "2 in Round Flanged Plastic Bushing (2.25 in OD x 0.375 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-2472", "url" : "https://wcproducts.com/products/wcp-2472", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_2_1_2 : {
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.OD_2_75_X_0_375 : { "outerDiameter" : 2.75 * inch, "width" : 0.375 * inch, "flangeDiameter" : 3 * inch, "flangeThickness" : 0.125 * inch, "name" : "2 1/2 in Round Flanged Plastic Bushing (2.75 in OD x 0.375 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-2473", "url" : "https://wcproducts.com/products/wcp-2473", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_3 : {
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.OD_3_25_X_0_375 : { "outerDiameter" : 3.25 * inch, "width" : 0.375 * inch, "flangeDiameter" : 3.5 * inch, "flangeThickness" : 0.125 * inch, "name" : "3 in Round Flanged Plastic Bushing (3.25 in OD x 0.375 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-2474", "url" : "https://wcproducts.com/products/wcp-2474", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                },
                BushingSize.MM_16 : {
                    BushingMaterial.PLASTIC : {
                        BushingDimensions.OD_0_875_X_0_375 : { "outerDiameter" : 0.875 * inch, "width" : 0.375 * inch, "flangeDiameter" : 1.125 * inch, "flangeThickness" : 0.125 * inch, "name" : "16 mm Round Flanged Plastic Bushing (0.875 in OD x 0.375 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-2468", "url" : "https://wcproducts.com/products/wcp-2468", "material" : SLS_PLASTIC, "appearance" : BLACK },
                        BushingDimensions.HEX_1_X_0_5 : { "outerDiameter" : 1 * inch, "width" : 0.5 * inch, "hexOutside" : true, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.125 * inch, "name" : "16 mm Round Flanged Plastic Bushing (1 in hex OD x 0.5 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-2462", "url" : "https://wcproducts.com/products/wcp-2462", "material" : SLS_PLASTIC, "appearance" : BLACK }
                    }
                }
            }
        },
        BushingType.DRILL : {
            BushingBore.ROUND : {
                BushingSize.IN_0_159 : {
                    BushingMaterial.STEEL : {
                        BushingDimensions.OD_0_375_X_0_435 : { "outerDiameter" : 0.375 * inch, "width" : 0.435 * inch, "flangeDiameter" : 0.4724 * inch, "flangeThickness" : 0.06 * inch, "chamfer" : 0.02 * inch, "name" : "0.159 in Round Steel Drill Bushing (0.375 in OD x 0.435 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-0320", "url" : "https://wcproducts.com/products/wcp-0320", "material" : STEEL, "appearance" : STEEL_GRAY }
                    }
                },
                BushingSize.IN_0_196 : {
                    BushingMaterial.STEEL : {
                        BushingDimensions.OD_0_375_X_0_435 : { "outerDiameter" : 0.375 * inch, "width" : 0.435 * inch, "flangeDiameter" : 0.4724 * inch, "flangeThickness" : 0.06 * inch, "chamfer" : 0.02 * inch, "name" : "0.196 in Round Steel Drill Bushing (0.375 in OD x 0.435 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-0321", "url" : "https://wcproducts.com/products/wcp-0321", "material" : STEEL, "appearance" : STEEL_GRAY }
                    }
                },
                BushingSize.IN_1_4 : {
                    BushingMaterial.STEEL : {
                        BushingDimensions.OD_0_375_X_0_435 : { "outerDiameter" : 0.375 * inch, "width" : 0.435 * inch, "flangeDiameter" : 0.4724 * inch, "flangeThickness" : 0.06 * inch, "chamfer" : 0.02 * inch, "name" : "1/4 in Round Steel Drill Bushing (0.375 in OD x 0.435 in)", "vendor" : "West Coast Products", "partNumber" : "WCP-0322", "url" : "https://wcproducts.com/products/wcp-0322", "material" : STEEL, "appearance" : STEEL_GRAY }
                    }
                }
            }
        }
    },
    BushingVendor.THRIFTYBOT : {
        BushingType.FLANGED : {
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
        },
        BushingType.DRILL : {
            BushingBore.ROUND : {
                BushingSize.IN_0_159 : {
                    BushingMaterial.STEEL : {
                        BushingDimensions.OD_0_3125_X_0_5 : { "outerDiameter" : 0.3125 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.4219 * inch, "flangeThickness" : 0.125 * inch, "name" : "0.159 in Round Steel Drill Bushing (0.3125 in OD x 0.5 in)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0016-5/32", "url" : "https://www.thethriftybot.com/products/thrifty-press-fit-drill-bushings", "material" : STEEL, "appearance" : STEEL_GRAY }
                    }
                },
                BushingSize.IN_0_191 : {
                    BushingMaterial.STEEL : {
                        BushingDimensions.OD_0_3125_X_0_5 : { "outerDiameter" : 0.3125 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.4219 * inch, "flangeThickness" : 0.125 * inch, "name" : "0.191 in Round Steel Drill Bushing (0.3125 in OD x 0.5 in)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0016-3/16", "url" : "https://www.thethriftybot.com/products/thrifty-press-fit-drill-bushings", "material" : STEEL, "appearance" : STEEL_GRAY }
                    }
                },
                BushingSize.MM_5 : {
                    BushingMaterial.STEEL : {
                        BushingDimensions.OD_0_3125_X_0_5 : { "outerDiameter" : 0.3125 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.4219 * inch, "flangeThickness" : 0.125 * inch, "name" : "5 mm Round Steel Drill Bushing (0.3125 in OD x 0.5 in)", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0016-No.10", "url" : "https://www.thethriftybot.com/products/thrifty-press-fit-drill-bushings", "material" : STEEL, "appearance" : STEEL_GRAY }
                    }
                }
            }
        }
    },
    BushingVendor.ANDYMARK : {
        BushingType.FLANGED : {
            BushingBore.ROUND : {
                BushingSize.IN_0_425 : {
                    BushingMaterial.ACETAL : {
                        BushingDimensions.OD_0_6875_X_0_5 : { "outerDiameter" : 0.6875 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.25 * inch, "name" : "0.425 in Round Flanged Acetal Bushing (0.6875 in OD x 0.5 in)", "vendor" : "AndyMark", "partNumber" : "am-5021", "url" : "https://andymark.com/products/0-425-in-id-0-688-in-od-robits-flanged-bushing-for-0-375-in-hex-shaft", "material" : ACETAL, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_7_8 : {
                    BushingMaterial.IRON_COPPER : {
                        BushingDimensions.OD_1_125_X_1_25 : { "outerDiameter" : 1.125 * inch, "width" : 1.25 * inch, "flangeDiameter" : 1.5 * inch, "flangeThickness" : 0.125 * inch, "name" : "7/8 in Round Flanged Iron-copper Bushing (1.125 in OD x 1.25 in)", "vendor" : "AndyMark", "partNumber" : "am-1725", "url" : "https://andymark.com/products/0-875-in-id-1-125-in-od-bushing", "material" : IRON_COPPER, "appearance" : UNCOATED_STEEL_GRAY }
                    }
                }
            }
        },
        BushingType.SLEEVE : {
            BushingBore.ROUND : {
                BushingSize.IN_1_4 : {
                    BushingMaterial.STEEL : {
                        BushingDimensions.OD_0_315_X_0_25 : { "outerDiameter" : 0.315 * inch, "width" : 0.25 * inch, "name" : "1/4 in Round Steel Sleeve Bushing (0.315 in OD x 0.25 in)", "vendor" : "AndyMark", "partNumber" : "am-0603", "url" : "https://andymark.com/products/0-25-in-id-0-25-in-long-self-lubricated-bushing", "material" : STEEL, "appearance" : STEEL_GRAY }
                    }
                }
            }
        }
    },
    BushingVendor.REV : {
        BushingType.FLANGED : {
            BushingBore.ROUND : {
                BushingSize.IN_3_4 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_1_X_0_563_STEPPED : { "outerDiameter" : 1 * inch, "width" : 0.563 * inch, "stepDiameter" : 1.125 * inch, "stepThickness" : 0.125 * inch, "flangeDiameter" : 1.225 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/4 in Round Flanged Bronze Bushing (1 in OD x 0.563 in (1.125 in OD step))", "vendor" : "REV Robotics", "partNumber" : "REV-21-2396", "url" : "https://www.revrobotics.com/rev-21-2396/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                }
            }
        },
        BushingType.CONCENTRIC : {
            BushingBore.ROUND : {
                BushingSize.IN_0_257 : {
                    BushingMaterial.ALUMINUM : {
                        BushingDimensions.OD_0_375_X_0_812 : { "outerDiameter" : 0.375 * inch, "width" : 0.812 * inch, "flangeDiameter" : 0.499 * inch, "flangeThickness" : 0.375 * inch, "hexFlange" : true, "name" : "0.257 in Round Aluminum Concentric Bushing (0.375 in OD x 0.812 in)", "vendor" : "REV Robotics", "partNumber" : "REV-21-1030", "url" : "https://www.revrobotics.com/rev-21-1030/", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY }
                    }
                }
            }
        },
        BushingType.ECCENTRIC : {
            BushingBore.ROUND : {
                BushingSize.IN_0_257 : {
                    BushingMaterial.ALUMINUM : {
                        BushingDimensions.OD_0_375_X_0_812 : { "outerDiameter" : 0.375 * inch, "width" : 0.812 * inch, "flangeDiameter" : 0.499 * inch, "flangeThickness" : 0.375 * inch, "hexFlange" : true, "eccentricity" : 0.04 * inch, "name" : "0.257 in Round Aluminum Eccentric Bushing (0.375 in OD x 0.812 in)", "vendor" : "REV Robotics", "partNumber" : "REV-21-1029", "url" : "https://www.revrobotics.com/rev-21-1029/", "material" : ALUMINUM, "appearance" : MEDIUM_GRAY }
                    }
                }
            }
        }
    },
    BushingVendor.MCMASTER : {
        BushingType.FLANGED : {
            BushingBore.ROUND : {
                BushingSize.IN_1_2 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_625_X_0_375 : { "outerDiameter" : 0.625 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Round Flanged Bronze Bushing (0.625 in OD x 0.375 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K417", "url" : "https://www.mcmaster.com/6338K417/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_5 : { "outerDiameter" : 0.625 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Round Flanged Bronze Bushing (0.625 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K572", "url" : "https://www.mcmaster.com/6338K572/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_75 : { "outerDiameter" : 0.625 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Round Flanged Bronze Bushing (0.625 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K419", "url" : "https://www.mcmaster.com/6338K419/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_1 : { "outerDiameter" : 0.625 * inch, "width" : 1 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Round Flanged Bronze Bushing (0.625 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K421", "url" : "https://www.mcmaster.com/6338K421/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_6875_X_0_5 : { "outerDiameter" : 0.6875 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Round Flanged Bronze Bushing (0.6875 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K573", "url" : "https://www.mcmaster.com/6338K573/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_6875_X_0_75 : { "outerDiameter" : 0.6875 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Round Flanged Bronze Bushing (0.6875 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K574", "url" : "https://www.mcmaster.com/6338K574/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_0_5 : { "outerDiameter" : 0.75 * inch, "width" : 0.5 * inch, "flangeDiameter" : 1 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Round Flanged Bronze Bushing (0.75 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K422", "url" : "https://www.mcmaster.com/6338K422/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_0_75 : { "outerDiameter" : 0.75 * inch, "width" : 0.75 * inch, "flangeDiameter" : 1 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Round Flanged Bronze Bushing (0.75 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K423", "url" : "https://www.mcmaster.com/6338K423/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_1 : { "outerDiameter" : 0.75 * inch, "width" : 1 * inch, "flangeDiameter" : 1 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Round Flanged Bronze Bushing (0.75 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K424", "url" : "https://www.mcmaster.com/6338K424/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.NYLON : {
                        BushingDimensions.OD_0_625_X_0_25 : { "outerDiameter" : 0.625 * inch, "width" : 0.25 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Round Flanged Nylon Bushing (0.625 in OD x 0.25 in)", "vendor" : "McMaster-Carr", "partNumber" : "6294K444", "url" : "https://www.mcmaster.com/6294K444/", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_625_X_0_375 : { "outerDiameter" : 0.625 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Round Flanged Nylon Bushing (0.625 in OD x 0.375 in)", "vendor" : "McMaster-Carr", "partNumber" : "6294K445", "url" : "https://www.mcmaster.com/6294K445/", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_625_X_0_5 : { "outerDiameter" : 0.625 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.75 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Round Flanged Nylon Bushing (0.625 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6389K623", "url" : "https://www.mcmaster.com/6389K623/", "material" : NYLON, "appearance" : WHITE },
                        BushingDimensions.OD_0_625_X_0_625 : { "outerDiameter" : 0.625 * inch, "width" : 0.625 * inch, "flangeDiameter" : 0.75 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Round Flanged Nylon Bushing (0.625 in OD x 0.625 in)", "vendor" : "McMaster-Carr", "partNumber" : "6389K446", "url" : "https://www.mcmaster.com/6389K446/", "material" : NYLON, "appearance" : WHITE },
                        BushingDimensions.OD_0_625_X_0_75 : { "outerDiameter" : 0.625 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.75 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Round Flanged Nylon Bushing (0.625 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6389K622", "url" : "https://www.mcmaster.com/6389K622/", "material" : NYLON, "appearance" : WHITE },
                        BushingDimensions.OD_0_625_X_1 : { "outerDiameter" : 0.625 * inch, "width" : 1 * inch, "flangeDiameter" : 0.75 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Round Flanged Nylon Bushing (0.625 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6389K447", "url" : "https://www.mcmaster.com/6389K447/", "material" : NYLON, "appearance" : WHITE },
                        BushingDimensions.OD_0_75_X_0_4375 : { "outerDiameter" : 0.75 * inch, "width" : 0.4375 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Round Flanged Nylon Bushing (0.75 in OD x 0.4375 in)", "vendor" : "McMaster-Carr", "partNumber" : "6389K233", "url" : "https://www.mcmaster.com/6389K233/", "material" : NYLON, "appearance" : WHITE },
                        BushingDimensions.OD_0_75_X_0_5 : { "outerDiameter" : 0.75 * inch, "width" : 0.5 * inch, "flangeDiameter" : 1 * inch, "flangeThickness" : 0.125 * inch, "name" : "1/2 in Round Flanged Nylon Bushing (0.75 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6389K426", "url" : "https://www.mcmaster.com/6389K426/", "material" : NYLON, "appearance" : WHITE },
                        BushingDimensions.OD_0_75_X_0_75 : { "outerDiameter" : 0.75 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Round Flanged Nylon Bushing (0.75 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6389K448", "url" : "https://www.mcmaster.com/6389K448/", "material" : NYLON, "appearance" : WHITE },
                        BushingDimensions.OD_0_75_X_1 : { "outerDiameter" : 0.75 * inch, "width" : 1 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/2 in Round Flanged Nylon Bushing (0.75 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6389K449", "url" : "https://www.mcmaster.com/6389K449/", "material" : NYLON, "appearance" : WHITE }
                    }
                },
                BushingSize.IN_3_8 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_5_X_0_25 : { "outerDiameter" : 0.5 * inch, "width" : 0.25 * inch, "flangeDiameter" : 0.6875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Bronze Bushing (0.5 in OD x 0.25 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K414", "url" : "https://www.mcmaster.com/6338K414/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_5 : { "outerDiameter" : 0.5 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.6875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Bronze Bushing (0.5 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K415", "url" : "https://www.mcmaster.com/6338K415/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_75 : { "outerDiameter" : 0.5 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.6875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Bronze Bushing (0.5 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K416", "url" : "https://www.mcmaster.com/6338K416/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5625_X_0_5 : { "outerDiameter" : 0.5625 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.6875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Bronze Bushing (0.5625 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K569", "url" : "https://www.mcmaster.com/6338K569/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5625_X_0_75 : { "outerDiameter" : 0.5625 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.6875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Bronze Bushing (0.5625 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K571", "url" : "https://www.mcmaster.com/6338K571/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_5 : { "outerDiameter" : 0.625 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Bronze Bushing (0.625 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K461", "url" : "https://www.mcmaster.com/6338K461/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_75 : { "outerDiameter" : 0.625 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Bronze Bushing (0.625 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K463", "url" : "https://www.mcmaster.com/6338K463/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_1 : { "outerDiameter" : 0.625 * inch, "width" : 1 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Bronze Bushing (0.625 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K465", "url" : "https://www.mcmaster.com/6338K465/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.NYLON : {
                        BushingDimensions.OD_0_5_X_0_375 : { "outerDiameter" : 0.5 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Nylon Bushing (0.5 in OD x 0.375 in)", "vendor" : "McMaster-Carr", "partNumber" : "6389K625", "url" : "https://www.mcmaster.com/6389K625/", "material" : NYLON, "appearance" : WHITE },
                        BushingDimensions.OD_0_5_X_0_5 : { "outerDiameter" : 0.5 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Nylon Bushing (0.5 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6389K445", "url" : "https://www.mcmaster.com/6389K445/", "material" : NYLON, "appearance" : WHITE },
                        BushingDimensions.OD_0_5_X_0_75 : { "outerDiameter" : 0.5 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/8 in Round Flanged Nylon Bushing (0.5 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6389K624", "url" : "https://www.mcmaster.com/6389K624/", "material" : NYLON, "appearance" : WHITE },
                        BushingDimensions.OD_0_5_X_0_875 : { "outerDiameter" : 0.5 * inch, "width" : 0.875 * inch, "flangeDiameter" : 0.625 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/8 in Round Flanged Nylon Bushing (0.5 in OD x 0.875 in)", "vendor" : "McMaster-Carr", "partNumber" : "6389K458", "url" : "https://www.mcmaster.com/6389K458/", "material" : NYLON, "appearance" : WHITE },
                        BushingDimensions.OD_0_625_X_0_5 : { "outerDiameter" : 0.625 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/8 in Round Flanged Nylon Bushing (0.625 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6389K414", "url" : "https://www.mcmaster.com/6389K414/", "material" : NYLON, "appearance" : WHITE },
                        BushingDimensions.OD_0_625_X_0_75 : { "outerDiameter" : 0.625 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/8 in Round Flanged Nylon Bushing (0.625 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6389K415", "url" : "https://www.mcmaster.com/6389K415/", "material" : NYLON, "appearance" : WHITE }
                    }
                },
                BushingSize.IN_3_16 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_3125_X_0_25 : { "outerDiameter" : 0.3125 * inch, "width" : 0.25 * inch, "flangeDiameter" : 0.4375 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/16 in Round Flanged Bronze Bushing (0.3125 in OD x 0.25 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K563", "url" : "https://www.mcmaster.com/6338K563/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_3125_X_0_375 : { "outerDiameter" : 0.3125 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.4375 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/16 in Round Flanged Bronze Bushing (0.3125 in OD x 0.375 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K564", "url" : "https://www.mcmaster.com/6338K564/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_3125_X_0_5 : { "outerDiameter" : 0.3125 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.4375 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/16 in Round Flanged Bronze Bushing (0.3125 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K311", "url" : "https://www.mcmaster.com/6338K311/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_375 : { "outerDiameter" : 0.375 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.4375 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/16 in Round Flanged Bronze Bushing (0.375 in OD x 0.375 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K565", "url" : "https://www.mcmaster.com/6338K565/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.NYLON : {
                        BushingDimensions.OD_0_3125_X_0_25 : { "outerDiameter" : 0.3125 * inch, "width" : 0.25 * inch, "flangeDiameter" : 0.375 * inch, "flangeThickness" : 0.046875 * inch, "name" : "3/16 in Round Flanged Nylon Bushing (0.3125 in OD x 0.25 in)", "vendor" : "McMaster-Carr", "partNumber" : "6294K432", "url" : "https://www.mcmaster.com/6294K432/", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_3125_X_0_5 : { "outerDiameter" : 0.3125 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.375 * inch, "flangeThickness" : 0.046875 * inch, "name" : "3/16 in Round Flanged Nylon Bushing (0.3125 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6294K433", "url" : "https://www.mcmaster.com/6294K433/", "material" : NYLON, "appearance" : BLACK }
                    }
                },
                BushingSize.IN_1_4 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_375_X_0_25 : { "outerDiameter" : 0.375 * inch, "width" : 0.25 * inch, "flangeDiameter" : 0.5 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/4 in Round Flanged Bronze Bushing (0.375 in OD x 0.25 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K411", "url" : "https://www.mcmaster.com/6338K411/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_375 : { "outerDiameter" : 0.375 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.5 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/4 in Round Flanged Bronze Bushing (0.375 in OD x 0.375 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K412", "url" : "https://www.mcmaster.com/6338K412/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_5 : { "outerDiameter" : 0.375 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.5 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/4 in Round Flanged Bronze Bushing (0.375 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K413", "url" : "https://www.mcmaster.com/6338K413/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_75 : { "outerDiameter" : 0.375 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.5 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/4 in Round Flanged Bronze Bushing (0.375 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K451", "url" : "https://www.mcmaster.com/6338K451/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_4375_X_0_5 : { "outerDiameter" : 0.4375 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.5 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/4 in Round Flanged Bronze Bushing (0.4375 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K566", "url" : "https://www.mcmaster.com/6338K566/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_625 : { "outerDiameter" : 0.5 * inch, "width" : 0.625 * inch, "flangeDiameter" : 0.625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/4 in Round Flanged Bronze Bushing (0.5 in OD x 0.625 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K567", "url" : "https://www.mcmaster.com/6338K567/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_75 : { "outerDiameter" : 0.5 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/4 in Round Flanged Bronze Bushing (0.5 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K568", "url" : "https://www.mcmaster.com/6338K568/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.NYLON : {
                        BushingDimensions.OD_0_375_X_0_25 : { "outerDiameter" : 0.375 * inch, "width" : 0.25 * inch, "flangeDiameter" : 0.56 * inch, "flangeThickness" : 0.05 * inch, "name" : "1/4 in Round Flanged Nylon Bushing (0.375 in OD x 0.25 in)", "vendor" : "McMaster-Carr", "partNumber" : "6294K513", "url" : "https://www.mcmaster.com/6294K513/", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_375_X_0_3125 : { "outerDiameter" : 0.375 * inch, "width" : 0.3125 * inch, "flangeDiameter" : 0.5 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/4 in Round Flanged Nylon Bushing (0.375 in OD x 0.3125 in)", "vendor" : "McMaster-Carr", "partNumber" : "6389K231", "url" : "https://www.mcmaster.com/6389K231/", "material" : NYLON, "appearance" : WHITE },
                        BushingDimensions.OD_0_375_X_0_375 : { "outerDiameter" : 0.375 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.5 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/4 in Round Flanged Nylon Bushing (0.375 in OD x 0.375 in)", "vendor" : "McMaster-Carr", "partNumber" : "6389K627", "url" : "https://www.mcmaster.com/6389K627/", "material" : NYLON, "appearance" : WHITE },
                        BushingDimensions.OD_0_375_X_0_5 : { "outerDiameter" : 0.375 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.5 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1/4 in Round Flanged Nylon Bushing (0.375 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6389K443", "url" : "https://www.mcmaster.com/6389K443/", "material" : NYLON, "appearance" : WHITE }
                    }
                },
                BushingSize.IN_5_16 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_4375_X_0_375 : { "outerDiameter" : 0.4375 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.5625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "5/16 in Round Flanged Bronze Bushing (0.4375 in OD x 0.375 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K453", "url" : "https://www.mcmaster.com/6338K453/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_4375_X_0_4375 : { "outerDiameter" : 0.4375 * inch, "width" : 0.4375 * inch, "flangeDiameter" : 0.5625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "5/16 in Round Flanged Bronze Bushing (0.4375 in OD x 0.4375 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K107", "url" : "https://www.mcmaster.com/6338K107/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_4375_X_0_5 : { "outerDiameter" : 0.4375 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.5625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "5/16 in Round Flanged Bronze Bushing (0.4375 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K452", "url" : "https://www.mcmaster.com/6338K452/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_4375_X_0_75 : { "outerDiameter" : 0.4375 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.5625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "5/16 in Round Flanged Bronze Bushing (0.4375 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K454", "url" : "https://www.mcmaster.com/6338K454/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_4375_X_0_875 : { "outerDiameter" : 0.4375 * inch, "width" : 0.875 * inch, "flangeDiameter" : 0.5625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "5/16 in Round Flanged Bronze Bushing (0.4375 in OD x 0.875 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K108", "url" : "https://www.mcmaster.com/6338K108/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5625_X_0_5 : { "outerDiameter" : 0.5625 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.6875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "5/16 in Round Flanged Bronze Bushing (0.5625 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K455", "url" : "https://www.mcmaster.com/6338K455/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5625_X_0_75 : { "outerDiameter" : 0.5625 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.6875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "5/16 in Round Flanged Bronze Bushing (0.5625 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K456", "url" : "https://www.mcmaster.com/6338K456/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_75 : { "outerDiameter" : 0.625 * inch, "width" : 0.75 * inch, "flangeDiameter" : 0.875 * inch, "flangeThickness" : 0.125 * inch, "name" : "5/16 in Round Flanged Bronze Bushing (0.625 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K457", "url" : "https://www.mcmaster.com/6338K457/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.NYLON : {
                        BushingDimensions.OD_0_4375_X_0_375 : { "outerDiameter" : 0.4375 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.5625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "5/16 in Round Flanged Nylon Bushing (0.4375 in OD x 0.375 in)", "vendor" : "McMaster-Carr", "partNumber" : "6294K436", "url" : "https://www.mcmaster.com/6294K436/", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_4375_X_0_4375 : { "outerDiameter" : 0.4375 * inch, "width" : 0.4375 * inch, "flangeDiameter" : 0.5625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "5/16 in Round Flanged Nylon Bushing (0.4375 in OD x 0.4375 in)", "vendor" : "McMaster-Carr", "partNumber" : "6389K232", "url" : "https://www.mcmaster.com/6389K232/", "material" : NYLON, "appearance" : WHITE },
                        BushingDimensions.OD_0_4375_X_0_5 : { "outerDiameter" : 0.4375 * inch, "width" : 0.5 * inch, "flangeDiameter" : 0.5625 * inch, "flangeThickness" : 0.0625 * inch, "name" : "5/16 in Round Flanged Nylon Bushing (0.4375 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6389K626", "url" : "https://www.mcmaster.com/6389K626/", "material" : NYLON, "appearance" : WHITE },
                        BushingDimensions.OD_0_4375_X_0_625 : { "outerDiameter" : 0.4375 * inch, "width" : 0.625 * inch, "flangeDiameter" : 0.56 * inch, "flangeThickness" : 0.06 * inch, "name" : "5/16 in Round Flanged Nylon Bushing (0.4375 in OD x 0.625 in)", "vendor" : "McMaster-Carr", "partNumber" : "6294K514", "url" : "https://www.mcmaster.com/6294K514/", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_0_5_X_0_25 : { "outerDiameter" : 0.5 * inch, "width" : 0.25 * inch, "flangeDiameter" : 0.6875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "5/16 in Round Flanged Nylon Bushing (0.5 in OD x 0.25 in)", "vendor" : "McMaster-Carr", "partNumber" : "6389K457", "url" : "https://www.mcmaster.com/6389K457/", "material" : NYLON, "appearance" : WHITE },
                        BushingDimensions.OD_0_5_X_0_375 : { "outerDiameter" : 0.5 * inch, "width" : 0.375 * inch, "flangeDiameter" : 0.6875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "5/16 in Round Flanged Nylon Bushing (0.5 in OD x 0.375 in)", "vendor" : "McMaster-Carr", "partNumber" : "6389K409", "url" : "https://www.mcmaster.com/6389K409/", "material" : NYLON, "appearance" : WHITE }
                    }
                },
                BushingSize.IN_3_4 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_875_X_0_5 : { "outerDiameter" : 0.875 * inch, "width" : 0.5 * inch, "flangeDiameter" : 1.125 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/4 in Round Flanged Bronze Bushing (0.875 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K429", "url" : "https://www.mcmaster.com/6338K429/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_875_X_0_75 : { "outerDiameter" : 0.875 * inch, "width" : 0.75 * inch, "flangeDiameter" : 1.125 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/4 in Round Flanged Bronze Bushing (0.875 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K472", "url" : "https://www.mcmaster.com/6338K472/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_9375_X_0_75 : { "outerDiameter" : 0.9375 * inch, "width" : 0.75 * inch, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/4 in Round Flanged Bronze Bushing (0.9375 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K578", "url" : "https://www.mcmaster.com/6338K578/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_5 : { "outerDiameter" : 1 * inch, "width" : 0.5 * inch, "flangeDiameter" : 1.125 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/4 in Round Flanged Bronze Bushing (1 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K579", "url" : "https://www.mcmaster.com/6338K579/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_625 : { "outerDiameter" : 1 * inch, "width" : 0.625 * inch, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.1875 * inch, "name" : "3/4 in Round Flanged Bronze Bushing (1 in OD x 0.625 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K431", "url" : "https://www.mcmaster.com/6338K431/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_75 : { "outerDiameter" : 1 * inch, "width" : 0.75 * inch, "flangeDiameter" : 1.125 * inch, "flangeThickness" : 0.125 * inch, "name" : "3/4 in Round Flanged Bronze Bushing (1 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K581", "url" : "https://www.mcmaster.com/6338K581/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_1 : { "outerDiameter" : 1 * inch, "width" : 1 * inch, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.1875 * inch, "name" : "3/4 in Round Flanged Bronze Bushing (1 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K433", "url" : "https://www.mcmaster.com/6338K433/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.NYLON : {
                        BushingDimensions.OD_1_X_0_5 : { "outerDiameter" : 1 * inch, "width" : 0.5 * inch, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.16 * inch, "name" : "3/4 in Round Flanged Nylon Bushing (1 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6294K515", "url" : "https://www.mcmaster.com/6294K515/", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_1_X_0_75 : { "outerDiameter" : 1 * inch, "width" : 0.75 * inch, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.15625 * inch, "name" : "3/4 in Round Flanged Nylon Bushing (1 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6294K451", "url" : "https://www.mcmaster.com/6294K451/", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_1_X_1 : { "outerDiameter" : 1 * inch, "width" : 1 * inch, "flangeDiameter" : 1.1875 * inch, "flangeThickness" : 0.0625 * inch, "name" : "3/4 in Round Flanged Nylon Bushing (1 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6389K556", "url" : "https://www.mcmaster.com/6389K556/", "material" : NYLON, "appearance" : WHITE }
                    }
                },
                BushingSize.IN_7_8 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_1_X_0_5 : { "outerDiameter" : 1 * inch, "width" : 0.5 * inch, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.1875 * inch, "name" : "7/8 in Round Flanged Bronze Bushing (1 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K584", "url" : "https://www.mcmaster.com/6338K584/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_1 : { "outerDiameter" : 1 * inch, "width" : 1 * inch, "flangeDiameter" : 1.25 * inch, "flangeThickness" : 0.1875 * inch, "name" : "7/8 in Round Flanged Bronze Bushing (1 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K585", "url" : "https://www.mcmaster.com/6338K585/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_125_X_0_75 : { "outerDiameter" : 1.125 * inch, "width" : 0.75 * inch, "flangeDiameter" : 1.5 * inch, "flangeThickness" : 0.125 * inch, "name" : "7/8 in Round Flanged Bronze Bushing (1.125 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K479", "url" : "https://www.mcmaster.com/6338K479/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_125_X_1 : { "outerDiameter" : 1.125 * inch, "width" : 1 * inch, "flangeDiameter" : 1.5 * inch, "flangeThickness" : 0.125 * inch, "name" : "7/8 in Round Flanged Bronze Bushing (1.125 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K435", "url" : "https://www.mcmaster.com/6338K435/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.NYLON : {
                        BushingDimensions.OD_1_125_X_1_125 : { "outerDiameter" : 1.125 * inch, "width" : 1.125 * inch, "flangeDiameter" : 1.3125 * inch, "flangeThickness" : 0.0625 * inch, "name" : "7/8 in Round Flanged Nylon Bushing (1.125 in OD x 1.125 in)", "vendor" : "McMaster-Carr", "partNumber" : "6389K557", "url" : "https://www.mcmaster.com/6389K557/", "material" : NYLON, "appearance" : WHITE }
                    }
                },
                BushingSize.IN_1 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_1_25_X_0_75 : { "outerDiameter" : 1.25 * inch, "width" : 0.75 * inch, "flangeDiameter" : 1.5 * inch, "flangeThickness" : 0.125 * inch, "name" : "1 in Round Flanged Bronze Bushing (1.25 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K436", "url" : "https://www.mcmaster.com/6338K436/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_25_X_1 : { "outerDiameter" : 1.25 * inch, "width" : 1 * inch, "flangeDiameter" : 1.5 * inch, "flangeThickness" : 0.125 * inch, "name" : "1 in Round Flanged Bronze Bushing (1.25 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K437", "url" : "https://www.mcmaster.com/6338K437/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_375_X_0_75 : { "outerDiameter" : 1.375 * inch, "width" : 0.75 * inch, "flangeDiameter" : 1.625 * inch, "flangeThickness" : 0.1875 * inch, "name" : "1 in Round Flanged Bronze Bushing (1.375 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6338K588", "url" : "https://www.mcmaster.com/6338K588/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    },
                    BushingMaterial.NYLON : {
                        BushingDimensions.OD_1_125_X_1 : { "outerDiameter" : 1.125 * inch, "width" : 1 * inch, "flangeDiameter" : 1.375 * inch, "flangeThickness" : 0.06 * inch, "name" : "1 in Round Flanged Nylon Bushing (1.125 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6294K517", "url" : "https://www.mcmaster.com/6294K517/", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_1_25_X_0_75 : { "outerDiameter" : 1.25 * inch, "width" : 0.75 * inch, "flangeDiameter" : 1.5 * inch, "flangeThickness" : 0.19 * inch, "name" : "1 in Round Flanged Nylon Bushing (1.25 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6294K518", "url" : "https://www.mcmaster.com/6294K518/", "material" : NYLON, "appearance" : BLACK },
                        BushingDimensions.OD_1_25_X_1 : { "outerDiameter" : 1.25 * inch, "width" : 1 * inch, "flangeDiameter" : 1.4375 * inch, "flangeThickness" : 0.0625 * inch, "name" : "1 in Round Flanged Nylon Bushing (1.25 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6389K559", "url" : "https://www.mcmaster.com/6389K559/", "material" : NYLON, "appearance" : WHITE }
                    }
                }
            }
        },
        BushingType.SLEEVE : {
            BushingBore.ROUND : {
                BushingSize.IN_1_2 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_625_X_0_375 : { "outerDiameter" : 0.625 * inch, "width" : 0.375 * inch, "name" : "1/2 in Round Bronze Sleeve Bushing (0.625 in OD x 0.375 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K211", "url" : "https://www.mcmaster.com/6391K211/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_5 : { "outerDiameter" : 0.625 * inch, "width" : 0.5 * inch, "name" : "1/2 in Round Bronze Sleeve Bushing (0.625 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K212", "url" : "https://www.mcmaster.com/6391K212/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_625 : { "outerDiameter" : 0.625 * inch, "width" : 0.625 * inch, "name" : "1/2 in Round Bronze Sleeve Bushing (0.625 in OD x 0.625 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K216", "url" : "https://www.mcmaster.com/6391K216/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_75 : { "outerDiameter" : 0.625 * inch, "width" : 0.75 * inch, "name" : "1/2 in Round Bronze Sleeve Bushing (0.625 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K214", "url" : "https://www.mcmaster.com/6391K214/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_1 : { "outerDiameter" : 0.625 * inch, "width" : 1 * inch, "name" : "1/2 in Round Bronze Sleeve Bushing (0.625 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K215", "url" : "https://www.mcmaster.com/6391K215/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_0_375 : { "outerDiameter" : 0.75 * inch, "width" : 0.375 * inch, "name" : "1/2 in Round Bronze Sleeve Bushing (0.75 in OD x 0.375 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K521", "url" : "https://www.mcmaster.com/6391K521/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_0_5 : { "outerDiameter" : 0.75 * inch, "width" : 0.5 * inch, "name" : "1/2 in Round Bronze Sleeve Bushing (0.75 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K221", "url" : "https://www.mcmaster.com/6391K221/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_0_625 : { "outerDiameter" : 0.75 * inch, "width" : 0.625 * inch, "name" : "1/2 in Round Bronze Sleeve Bushing (0.75 in OD x 0.625 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K222", "url" : "https://www.mcmaster.com/6391K222/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_0_75 : { "outerDiameter" : 0.75 * inch, "width" : 0.75 * inch, "name" : "1/2 in Round Bronze Sleeve Bushing (0.75 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K223", "url" : "https://www.mcmaster.com/6391K223/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_1 : { "outerDiameter" : 0.75 * inch, "width" : 1 * inch, "name" : "1/2 in Round Bronze Sleeve Bushing (0.75 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K225", "url" : "https://www.mcmaster.com/6391K225/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_3_8 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_5_X_0_25 : { "outerDiameter" : 0.5 * inch, "width" : 0.25 * inch, "name" : "3/8 in Round Bronze Sleeve Bushing (0.5 in OD x 0.25 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K171", "url" : "https://www.mcmaster.com/6391K171/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_375 : { "outerDiameter" : 0.5 * inch, "width" : 0.375 * inch, "name" : "3/8 in Round Bronze Sleeve Bushing (0.5 in OD x 0.375 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K172", "url" : "https://www.mcmaster.com/6391K172/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_5 : { "outerDiameter" : 0.5 * inch, "width" : 0.5 * inch, "name" : "3/8 in Round Bronze Sleeve Bushing (0.5 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K173", "url" : "https://www.mcmaster.com/6391K173/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_625 : { "outerDiameter" : 0.5 * inch, "width" : 0.625 * inch, "name" : "3/8 in Round Bronze Sleeve Bushing (0.5 in OD x 0.625 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K174", "url" : "https://www.mcmaster.com/6391K174/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_75 : { "outerDiameter" : 0.5 * inch, "width" : 0.75 * inch, "name" : "3/8 in Round Bronze Sleeve Bushing (0.5 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K176", "url" : "https://www.mcmaster.com/6391K176/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_1 : { "outerDiameter" : 0.5 * inch, "width" : 1 * inch, "name" : "3/8 in Round Bronze Sleeve Bushing (0.5 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K178", "url" : "https://www.mcmaster.com/6391K178/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_5 : { "outerDiameter" : 0.625 * inch, "width" : 0.5 * inch, "name" : "3/8 in Round Bronze Sleeve Bushing (0.625 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K186", "url" : "https://www.mcmaster.com/6391K186/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_625 : { "outerDiameter" : 0.625 * inch, "width" : 0.625 * inch, "name" : "3/8 in Round Bronze Sleeve Bushing (0.625 in OD x 0.625 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K187", "url" : "https://www.mcmaster.com/6391K187/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_75 : { "outerDiameter" : 0.625 * inch, "width" : 0.75 * inch, "name" : "3/8 in Round Bronze Sleeve Bushing (0.625 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K188", "url" : "https://www.mcmaster.com/6391K188/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_1 : { "outerDiameter" : 0.625 * inch, "width" : 1 * inch, "name" : "3/8 in Round Bronze Sleeve Bushing (0.625 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K189", "url" : "https://www.mcmaster.com/6391K189/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_3_16 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_25_X_0_25 : { "outerDiameter" : 0.25 * inch, "width" : 0.25 * inch, "name" : "3/16 in Round Bronze Sleeve Bushing (0.25 in OD x 0.25 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K122", "url" : "https://www.mcmaster.com/6391K122/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_25_X_0_375 : { "outerDiameter" : 0.25 * inch, "width" : 0.375 * inch, "name" : "3/16 in Round Bronze Sleeve Bushing (0.25 in OD x 0.375 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K125", "url" : "https://www.mcmaster.com/6391K125/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_25_X_0_5 : { "outerDiameter" : 0.25 * inch, "width" : 0.5 * inch, "name" : "3/16 in Round Bronze Sleeve Bushing (0.25 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K124", "url" : "https://www.mcmaster.com/6391K124/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_3125_X_0_25 : { "outerDiameter" : 0.3125 * inch, "width" : 0.25 * inch, "name" : "3/16 in Round Bronze Sleeve Bushing (0.3125 in OD x 0.25 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K114", "url" : "https://www.mcmaster.com/6391K114/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_3125_X_0_375 : { "outerDiameter" : 0.3125 * inch, "width" : 0.375 * inch, "name" : "3/16 in Round Bronze Sleeve Bushing (0.3125 in OD x 0.375 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K115", "url" : "https://www.mcmaster.com/6391K115/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_3125_X_0_5 : { "outerDiameter" : 0.3125 * inch, "width" : 0.5 * inch, "name" : "3/16 in Round Bronze Sleeve Bushing (0.3125 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K116", "url" : "https://www.mcmaster.com/6391K116/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_3125_X_0_625 : { "outerDiameter" : 0.3125 * inch, "width" : 0.625 * inch, "name" : "3/16 in Round Bronze Sleeve Bushing (0.3125 in OD x 0.625 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K616", "url" : "https://www.mcmaster.com/6391K616/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_3125_X_0_75 : { "outerDiameter" : 0.3125 * inch, "width" : 0.75 * inch, "name" : "3/16 in Round Bronze Sleeve Bushing (0.3125 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K856", "url" : "https://www.mcmaster.com/6391K856/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_1_4 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_3125_X_0_25 : { "outerDiameter" : 0.3125 * inch, "width" : 0.25 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.3125 in OD x 0.25 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K126", "url" : "https://www.mcmaster.com/6391K126/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_3125_X_0_375 : { "outerDiameter" : 0.3125 * inch, "width" : 0.375 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.3125 in OD x 0.375 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K33", "url" : "https://www.mcmaster.com/6391K33/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_3125_X_0_5 : { "outerDiameter" : 0.3125 * inch, "width" : 0.5 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.3125 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K127", "url" : "https://www.mcmaster.com/6391K127/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_3125_X_0_75 : { "outerDiameter" : 0.3125 * inch, "width" : 0.75 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.3125 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K401", "url" : "https://www.mcmaster.com/6391K401/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_25 : { "outerDiameter" : 0.375 * inch, "width" : 0.25 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.375 in OD x 0.25 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K131", "url" : "https://www.mcmaster.com/6391K131/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_375 : { "outerDiameter" : 0.375 * inch, "width" : 0.375 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.375 in OD x 0.375 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K136", "url" : "https://www.mcmaster.com/6391K136/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_5 : { "outerDiameter" : 0.375 * inch, "width" : 0.5 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.375 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K132", "url" : "https://www.mcmaster.com/6391K132/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_625 : { "outerDiameter" : 0.375 * inch, "width" : 0.625 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.375 in OD x 0.625 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K133", "url" : "https://www.mcmaster.com/6391K133/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_75 : { "outerDiameter" : 0.375 * inch, "width" : 0.75 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.375 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K748", "url" : "https://www.mcmaster.com/6391K748/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_1 : { "outerDiameter" : 0.375 * inch, "width" : 1 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.375 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K135", "url" : "https://www.mcmaster.com/6391K135/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_5 : { "outerDiameter" : 0.5 * inch, "width" : 0.5 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.5 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K141", "url" : "https://www.mcmaster.com/6391K141/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_75 : { "outerDiameter" : 0.5 * inch, "width" : 0.75 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.5 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K142", "url" : "https://www.mcmaster.com/6391K142/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_1 : { "outerDiameter" : 0.5 * inch, "width" : 1 * inch, "name" : "1/4 in Round Bronze Sleeve Bushing (0.5 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K143", "url" : "https://www.mcmaster.com/6391K143/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_5_16 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_375_X_0_25 : { "outerDiameter" : 0.375 * inch, "width" : 0.25 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.375 in OD x 0.25 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K403", "url" : "https://www.mcmaster.com/6391K403/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_375 : { "outerDiameter" : 0.375 * inch, "width" : 0.375 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.375 in OD x 0.375 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K152", "url" : "https://www.mcmaster.com/6391K152/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_5 : { "outerDiameter" : 0.375 * inch, "width" : 0.5 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.375 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K153", "url" : "https://www.mcmaster.com/6391K153/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_625 : { "outerDiameter" : 0.375 * inch, "width" : 0.625 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.375 in OD x 0.625 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K154", "url" : "https://www.mcmaster.com/6391K154/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_0_75 : { "outerDiameter" : 0.375 * inch, "width" : 0.75 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.375 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K155", "url" : "https://www.mcmaster.com/6391K155/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_375_X_1 : { "outerDiameter" : 0.375 * inch, "width" : 1 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.375 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K156", "url" : "https://www.mcmaster.com/6391K156/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_4375_X_0_25 : { "outerDiameter" : 0.4375 * inch, "width" : 0.25 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.4375 in OD x 0.25 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K161", "url" : "https://www.mcmaster.com/6391K161/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_4375_X_0_375 : { "outerDiameter" : 0.4375 * inch, "width" : 0.375 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.4375 in OD x 0.375 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K162", "url" : "https://www.mcmaster.com/6391K162/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_4375_X_0_5 : { "outerDiameter" : 0.4375 * inch, "width" : 0.5 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.4375 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K163", "url" : "https://www.mcmaster.com/6391K163/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_4375_X_0_625 : { "outerDiameter" : 0.4375 * inch, "width" : 0.625 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.4375 in OD x 0.625 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K164", "url" : "https://www.mcmaster.com/6391K164/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_4375_X_0_75 : { "outerDiameter" : 0.4375 * inch, "width" : 0.75 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.4375 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K165", "url" : "https://www.mcmaster.com/6391K165/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_4375_X_1 : { "outerDiameter" : 0.4375 * inch, "width" : 1 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.4375 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K166", "url" : "https://www.mcmaster.com/6391K166/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_375 : { "outerDiameter" : 0.5 * inch, "width" : 0.375 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.5 in OD x 0.375 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K404", "url" : "https://www.mcmaster.com/6391K404/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_5 : { "outerDiameter" : 0.5 * inch, "width" : 0.5 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.5 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K405", "url" : "https://www.mcmaster.com/6391K405/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_75 : { "outerDiameter" : 0.5 * inch, "width" : 0.75 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.5 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K406", "url" : "https://www.mcmaster.com/6391K406/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_1 : { "outerDiameter" : 0.5 * inch, "width" : 1 * inch, "name" : "5/16 in Round Bronze Sleeve Bushing (0.5 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K443", "url" : "https://www.mcmaster.com/6391K443/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_3_4 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_875_X_0_5 : { "outerDiameter" : 0.875 * inch, "width" : 0.5 * inch, "name" : "3/4 in Round Bronze Sleeve Bushing (0.875 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K256", "url" : "https://www.mcmaster.com/6391K256/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_875_X_0_625 : { "outerDiameter" : 0.875 * inch, "width" : 0.625 * inch, "name" : "3/4 in Round Bronze Sleeve Bushing (0.875 in OD x 0.625 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K257", "url" : "https://www.mcmaster.com/6391K257/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_875_X_0_75 : { "outerDiameter" : 0.875 * inch, "width" : 0.75 * inch, "name" : "3/4 in Round Bronze Sleeve Bushing (0.875 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K258", "url" : "https://www.mcmaster.com/6391K258/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_875_X_1 : { "outerDiameter" : 0.875 * inch, "width" : 1 * inch, "name" : "3/4 in Round Bronze Sleeve Bushing (0.875 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K259", "url" : "https://www.mcmaster.com/6391K259/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_375 : { "outerDiameter" : 1 * inch, "width" : 0.375 * inch, "name" : "3/4 in Round Bronze Sleeve Bushing (1 in OD x 0.375 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K261", "url" : "https://www.mcmaster.com/6391K261/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_5 : { "outerDiameter" : 1 * inch, "width" : 0.5 * inch, "name" : "3/4 in Round Bronze Sleeve Bushing (1 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K262", "url" : "https://www.mcmaster.com/6391K262/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_625 : { "outerDiameter" : 1 * inch, "width" : 0.625 * inch, "name" : "3/4 in Round Bronze Sleeve Bushing (1 in OD x 0.625 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K266", "url" : "https://www.mcmaster.com/6391K266/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_75 : { "outerDiameter" : 1 * inch, "width" : 0.75 * inch, "name" : "3/4 in Round Bronze Sleeve Bushing (1 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K263", "url" : "https://www.mcmaster.com/6391K263/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_1 : { "outerDiameter" : 1 * inch, "width" : 1 * inch, "name" : "3/4 in Round Bronze Sleeve Bushing (1 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K265", "url" : "https://www.mcmaster.com/6391K265/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_7_8 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_1_X_0_5 : { "outerDiameter" : 1 * inch, "width" : 0.5 * inch, "name" : "7/8 in Round Bronze Sleeve Bushing (1 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K948", "url" : "https://www.mcmaster.com/6391K948/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_625 : { "outerDiameter" : 1 * inch, "width" : 0.625 * inch, "name" : "7/8 in Round Bronze Sleeve Bushing (1 in OD x 0.625 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K949", "url" : "https://www.mcmaster.com/6391K949/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_75 : { "outerDiameter" : 1 * inch, "width" : 0.75 * inch, "name" : "7/8 in Round Bronze Sleeve Bushing (1 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K645", "url" : "https://www.mcmaster.com/6391K645/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_1 : { "outerDiameter" : 1 * inch, "width" : 1 * inch, "name" : "7/8 in Round Bronze Sleeve Bushing (1 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K947", "url" : "https://www.mcmaster.com/6391K947/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_125_X_0_75 : { "outerDiameter" : 1.125 * inch, "width" : 0.75 * inch, "name" : "7/8 in Round Bronze Sleeve Bushing (1.125 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K271", "url" : "https://www.mcmaster.com/6391K271/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_125_X_1 : { "outerDiameter" : 1.125 * inch, "width" : 1 * inch, "name" : "7/8 in Round Bronze Sleeve Bushing (1.125 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K273", "url" : "https://www.mcmaster.com/6391K273/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_1 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_1_125_X_0_5 : { "outerDiameter" : 1.125 * inch, "width" : 0.5 * inch, "name" : "1 in Round Bronze Sleeve Bushing (1.125 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K422", "url" : "https://www.mcmaster.com/6391K422/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_125_X_0_75 : { "outerDiameter" : 1.125 * inch, "width" : 0.75 * inch, "name" : "1 in Round Bronze Sleeve Bushing (1.125 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K723", "url" : "https://www.mcmaster.com/6391K723/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_125_X_1 : { "outerDiameter" : 1.125 * inch, "width" : 1 * inch, "name" : "1 in Round Bronze Sleeve Bushing (1.125 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K423", "url" : "https://www.mcmaster.com/6391K423/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_25_X_0_5 : { "outerDiameter" : 1.25 * inch, "width" : 0.5 * inch, "name" : "1 in Round Bronze Sleeve Bushing (1.25 in OD x 0.5 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K281", "url" : "https://www.mcmaster.com/6391K281/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_25_X_0_75 : { "outerDiameter" : 1.25 * inch, "width" : 0.75 * inch, "name" : "1 in Round Bronze Sleeve Bushing (1.25 in OD x 0.75 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K282", "url" : "https://www.mcmaster.com/6391K282/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_25_X_1 : { "outerDiameter" : 1.25 * inch, "width" : 1 * inch, "name" : "1 in Round Bronze Sleeve Bushing (1.25 in OD x 1 in)", "vendor" : "McMaster-Carr", "partNumber" : "6391K283", "url" : "https://www.mcmaster.com/6391K283/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                }
            }
        },
        BushingType.THRUST : {
            BushingBore.ROUND : {
                BushingSize.IN_1_2 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_75_X_0_0625 : { "outerDiameter" : 0.75 * inch, "width" : 0.0625 * inch, "name" : "1/2 in Round Bronze Thrust Bushing (0.75 in OD x 0.0625 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K512", "url" : "https://www.mcmaster.com/5906K512/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_875_X_0_1875 : { "outerDiameter" : 0.875 * inch, "width" : 0.1875 * inch, "name" : "1/2 in Round Bronze Thrust Bushing (0.875 in OD x 0.1875 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K411", "url" : "https://www.mcmaster.com/5906K411/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_0625 : { "outerDiameter" : 1 * inch, "width" : 0.0625 * inch, "name" : "1/2 in Round Bronze Thrust Bushing (1 in OD x 0.0625 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K513", "url" : "https://www.mcmaster.com/5906K513/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_09375 : { "outerDiameter" : 1 * inch, "width" : 0.09375 * inch, "name" : "1/2 in Round Bronze Thrust Bushing (1 in OD x 0.09375 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K535", "url" : "https://www.mcmaster.com/5906K535/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_X_0_125 : { "outerDiameter" : 1 * inch, "width" : 0.125 * inch, "name" : "1/2 in Round Bronze Thrust Bushing (1 in OD x 0.125 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K514", "url" : "https://www.mcmaster.com/5906K514/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_3_8 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_625_X_0_0625 : { "outerDiameter" : 0.625 * inch, "width" : 0.0625 * inch, "name" : "3/8 in Round Bronze Thrust Bushing (0.625 in OD x 0.0625 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K565", "url" : "https://www.mcmaster.com/5906K565/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_0_03125 : { "outerDiameter" : 0.75 * inch, "width" : 0.03125 * inch, "name" : "3/8 in Round Bronze Thrust Bushing (0.75 in OD x 0.03125 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K601", "url" : "https://www.mcmaster.com/5906K601/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_0_0625 : { "outerDiameter" : 0.75 * inch, "width" : 0.0625 * inch, "name" : "3/8 in Round Bronze Thrust Bushing (0.75 in OD x 0.0625 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K511", "url" : "https://www.mcmaster.com/5906K511/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_0_125 : { "outerDiameter" : 0.75 * inch, "width" : 0.125 * inch, "name" : "3/8 in Round Bronze Thrust Bushing (0.75 in OD x 0.125 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K533", "url" : "https://www.mcmaster.com/5906K533/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_3_16 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_375_X_0_0625 : { "outerDiameter" : 0.375 * inch, "width" : 0.0625 * inch, "name" : "3/16 in Round Bronze Thrust Bushing (0.375 in OD x 0.0625 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K614", "url" : "https://www.mcmaster.com/5906K614/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_1_4 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_4375_X_0_0625 : { "outerDiameter" : 0.4375 * inch, "width" : 0.0625 * inch, "name" : "1/4 in Round Bronze Thrust Bushing (0.4375 in OD x 0.0625 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K561", "url" : "https://www.mcmaster.com/5906K561/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_5_X_0_0625 : { "outerDiameter" : 0.5 * inch, "width" : 0.0625 * inch, "name" : "1/4 in Round Bronze Thrust Bushing (0.5 in OD x 0.0625 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K562", "url" : "https://www.mcmaster.com/5906K562/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_625_X_0_0625 : { "outerDiameter" : 0.625 * inch, "width" : 0.0625 * inch, "name" : "1/4 in Round Bronze Thrust Bushing (0.625 in OD x 0.0625 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K531", "url" : "https://www.mcmaster.com/5906K531/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_5_16 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_0_625_X_0_0625 : { "outerDiameter" : 0.625 * inch, "width" : 0.0625 * inch, "name" : "5/16 in Round Bronze Thrust Bushing (0.625 in OD x 0.0625 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K563", "url" : "https://www.mcmaster.com/5906K563/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_0_75_X_0_0625 : { "outerDiameter" : 0.75 * inch, "width" : 0.0625 * inch, "name" : "5/16 in Round Bronze Thrust Bushing (0.75 in OD x 0.0625 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K564", "url" : "https://www.mcmaster.com/5906K564/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_3_4 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_1_25_X_0_0625 : { "outerDiameter" : 1.25 * inch, "width" : 0.0625 * inch, "name" : "3/4 in Round Bronze Thrust Bushing (1.25 in OD x 0.0625 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K517", "url" : "https://www.mcmaster.com/5906K517/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_25_X_0_125 : { "outerDiameter" : 1.25 * inch, "width" : 0.125 * inch, "name" : "3/4 in Round Bronze Thrust Bushing (1.25 in OD x 0.125 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K518", "url" : "https://www.mcmaster.com/5906K518/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_375_X_0_0625 : { "outerDiameter" : 1.375 * inch, "width" : 0.0625 * inch, "name" : "3/4 in Round Bronze Thrust Bushing (1.375 in OD x 0.0625 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K603", "url" : "https://www.mcmaster.com/5906K603/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_375_X_0_125 : { "outerDiameter" : 1.375 * inch, "width" : 0.125 * inch, "name" : "3/4 in Round Bronze Thrust Bushing (1.375 in OD x 0.125 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K519", "url" : "https://www.mcmaster.com/5906K519/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_375_X_0_25 : { "outerDiameter" : 1.375 * inch, "width" : 0.25 * inch, "name" : "3/4 in Round Bronze Thrust Bushing (1.375 in OD x 0.25 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K569", "url" : "https://www.mcmaster.com/5906K569/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_5625_X_0_09375 : { "outerDiameter" : 1.5625 * inch, "width" : 0.09375 * inch, "name" : "3/4 in Round Bronze Thrust Bushing (1.5625 in OD x 0.09375 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K549", "url" : "https://www.mcmaster.com/5906K549/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_75_X_0_125 : { "outerDiameter" : 1.75 * inch, "width" : 0.125 * inch, "name" : "3/4 in Round Bronze Thrust Bushing (1.75 in OD x 0.125 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K521", "url" : "https://www.mcmaster.com/5906K521/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_7_8 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_1_5_X_0_0625 : { "outerDiameter" : 1.5 * inch, "width" : 0.0625 * inch, "name" : "7/8 in Round Bronze Thrust Bushing (1.5 in OD x 0.0625 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K551", "url" : "https://www.mcmaster.com/5906K551/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_5_X_0_125 : { "outerDiameter" : 1.5 * inch, "width" : 0.125 * inch, "name" : "7/8 in Round Bronze Thrust Bushing (1.5 in OD x 0.125 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K522", "url" : "https://www.mcmaster.com/5906K522/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_2_X_0_125 : { "outerDiameter" : 2 * inch, "width" : 0.125 * inch, "name" : "7/8 in Round Bronze Thrust Bushing (2 in OD x 0.125 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K571", "url" : "https://www.mcmaster.com/5906K571/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.IN_1 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.OD_1_5_X_0_0625 : { "outerDiameter" : 1.5 * inch, "width" : 0.0625 * inch, "name" : "1 in Round Bronze Thrust Bushing (1.5 in OD x 0.0625 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K412", "url" : "https://www.mcmaster.com/5906K412/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_5_X_0_125 : { "outerDiameter" : 1.5 * inch, "width" : 0.125 * inch, "name" : "1 in Round Bronze Thrust Bushing (1.5 in OD x 0.125 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K523", "url" : "https://www.mcmaster.com/5906K523/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_5_X_0_1875 : { "outerDiameter" : 1.5 * inch, "width" : 0.1875 * inch, "name" : "1 in Round Bronze Thrust Bushing (1.5 in OD x 0.1875 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K604", "url" : "https://www.mcmaster.com/5906K604/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_625_X_0_0625 : { "outerDiameter" : 1.625 * inch, "width" : 0.0625 * inch, "name" : "1 in Round Bronze Thrust Bushing (1.625 in OD x 0.0625 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K605", "url" : "https://www.mcmaster.com/5906K605/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_625_X_0_125 : { "outerDiameter" : 1.625 * inch, "width" : 0.125 * inch, "name" : "1 in Round Bronze Thrust Bushing (1.625 in OD x 0.125 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K606", "url" : "https://www.mcmaster.com/5906K606/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_625_X_0_25 : { "outerDiameter" : 1.625 * inch, "width" : 0.25 * inch, "name" : "1 in Round Bronze Thrust Bushing (1.625 in OD x 0.25 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K572", "url" : "https://www.mcmaster.com/5906K572/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_75_X_0_0625 : { "outerDiameter" : 1.75 * inch, "width" : 0.0625 * inch, "name" : "1 in Round Bronze Thrust Bushing (1.75 in OD x 0.0625 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K573", "url" : "https://www.mcmaster.com/5906K573/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_1_75_X_0_125 : { "outerDiameter" : 1.75 * inch, "width" : 0.125 * inch, "name" : "1 in Round Bronze Thrust Bushing (1.75 in OD x 0.125 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K574", "url" : "https://www.mcmaster.com/5906K574/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_2_X_0_125 : { "outerDiameter" : 2 * inch, "width" : 0.125 * inch, "name" : "1 in Round Bronze Thrust Bushing (2 in OD x 0.125 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K524", "url" : "https://www.mcmaster.com/5906K524/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.OD_2_X_0_1875 : { "outerDiameter" : 2 * inch, "width" : 0.1875 * inch, "name" : "1 in Round Bronze Thrust Bushing (2 in OD x 0.1875 in)", "vendor" : "McMaster-Carr", "partNumber" : "5906K555", "url" : "https://www.mcmaster.com/5906K555/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.MM_5 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.MM_10_X_1_5 : { "outerDiameter" : 10 * millimeter, "width" : 1.5 * millimeter, "name" : "5 mm Round Bronze Thrust Bushing (10 mm OD x 1.5 mm)", "vendor" : "McMaster-Carr", "partNumber" : "2011N138", "url" : "https://www.mcmaster.com/2011N138/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.MM_6 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.MM_12_X_1_5 : { "outerDiameter" : 12 * millimeter, "width" : 1.5 * millimeter, "name" : "6 mm Round Bronze Thrust Bushing (12 mm OD x 1.5 mm)", "vendor" : "McMaster-Carr", "partNumber" : "2011N111", "url" : "https://www.mcmaster.com/2011N111/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.MM_8 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.MM_16_X_1_5 : { "outerDiameter" : 16 * millimeter, "width" : 1.5 * millimeter, "name" : "8 mm Round Bronze Thrust Bushing (16 mm OD x 1.5 mm)", "vendor" : "McMaster-Carr", "partNumber" : "2011N112", "url" : "https://www.mcmaster.com/2011N112/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.MM_10 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.MM_18_X_1_5 : { "outerDiameter" : 18 * millimeter, "width" : 1.5 * millimeter, "name" : "10 mm Round Bronze Thrust Bushing (18 mm OD x 1.5 mm)", "vendor" : "McMaster-Carr", "partNumber" : "2011N113", "url" : "https://www.mcmaster.com/2011N113/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.MM_18_X_2 : { "outerDiameter" : 18 * millimeter, "width" : 2 * millimeter, "name" : "10 mm Round Bronze Thrust Bushing (18 mm OD x 2 mm)", "vendor" : "McMaster-Carr", "partNumber" : "2011N114", "url" : "https://www.mcmaster.com/2011N114/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                },
                BushingSize.MM_12 : {
                    BushingMaterial.BRONZE : {
                        BushingDimensions.MM_24_X_2 : { "outerDiameter" : 24 * millimeter, "width" : 2 * millimeter, "name" : "12 mm Round Bronze Thrust Bushing (24 mm OD x 2 mm)", "vendor" : "McMaster-Carr", "partNumber" : "2011N115", "url" : "https://www.mcmaster.com/2011N115/", "material" : BRONZE, "appearance" : BRASS_YELLOW },
                        BushingDimensions.MM_24_X_3 : { "outerDiameter" : 24 * millimeter, "width" : 3 * millimeter, "name" : "12 mm Round Bronze Thrust Bushing (24 mm OD x 3 mm)", "vendor" : "McMaster-Carr", "partNumber" : "2011N116", "url" : "https://www.mcmaster.com/2011N116/", "material" : BRONZE, "appearance" : BRASS_YELLOW }
                    }
                }
            }
        }
    }
};
