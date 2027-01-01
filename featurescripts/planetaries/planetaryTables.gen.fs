FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from planetaryTables.ts by `fs gen` -- DO NOT EDIT */

export enum MaxCartridge
{
    annotation { "Name" : "2:1" }
    RATIO_2,
    annotation { "Name" : "3:1" }
    RATIO_3,
    annotation { "Name" : "4:1" }
    RATIO_4,
    annotation { "Name" : "5:1" }
    RATIO_5,
    annotation { "Name" : "9:1" }
    RATIO_9
}

export enum SportRatio
{
    annotation { "Name" : "4:1" }
    RATIO_4,
    annotation { "Name" : "12:1" }
    RATIO_12,
    annotation { "Name" : "16:1" }
    RATIO_16,
    annotation { "Name" : "20:1" }
    RATIO_20
}

export enum SportShaft
{
    annotation { "Name" : "1 in" }
    IN_1,
    annotation { "Name" : "2 in" }
    IN_2,
    annotation { "Name" : "3 in" }
    IN_3
}

export enum Max180Ratio
{
    annotation { "Name" : "1:1" }
    RATIO_1,
    annotation { "Name" : "2:1" }
    RATIO_2
}

export enum ThroughBoreRatio
{
    annotation { "Name" : "1:1" }
    RATIO_1,
    annotation { "Name" : "2:1" }
    RATIO_2,
    annotation { "Name" : "3:1" }
    RATIO_3,
    annotation { "Name" : "5:1" }
    RATIO_5,
    annotation { "Name" : "6:1" }
    RATIO_6
}

export enum UltraStages
{
    annotation { "Name" : "1" }
    STAGES_1,
    annotation { "Name" : "2" }
    STAGES_2,
    annotation { "Name" : "3" }
    STAGES_3
}

export enum UltraCartridge
{
    annotation { "Name" : "3:1" }
    RATIO_3,
    annotation { "Name" : "4:1" }
    RATIO_4,
    annotation { "Name" : "5:1" }
    RATIO_5
}

export enum UltraOutput
{
    annotation { "Name" : "1/2\" hex shaft" }
    HEX_1_2,
    annotation { "Name" : "5 mm hex bore" }
    HEX_5MM
}

export enum PlanetaryXStageCount
{
    annotation { "Name" : "1" }
    STAGES_1,
    annotation { "Name" : "2" }
    STAGES_2,
    annotation { "Name" : "3" }
    STAGES_3
}

export enum PlanetaryXRatio
{
    annotation { "Name" : "3:1" }
    RATIO_3,
    annotation { "Name" : "4:1" }
    RATIO_4,
    annotation { "Name" : "5:1" }
    RATIO_5
}

export enum CycloidalOutput
{
    annotation { "Name" : "Face" }
    FACE,
    annotation { "Name" : "Adapter" }
    ADAPTER
}

/** Each MAX 180 Degree Gearbox's motor, in millimeters from its output, and its weight without it. */
export const MAX_180_RATIOS = {
    Max180Ratio.RATIO_1 : { "name" : "1:1", "center" : 76.2, "mass" : 0.324 * kilogram },
    Max180Ratio.RATIO_2 : { "name" : "2:1", "center" : 68.78, "mass" : 0.292 * kilogram }
};
export const MAX_180_PAGE = "https://www.revrobotics.com/rev-25-2741/";

/** Each Through Bore Gearbox's teeth. */
export const THROUGH_BORE_RATIOS = {
    ThroughBoreRatio.RATIO_1 : { "name" : "1:1", "motor" : 36, "output" : 36 },
    ThroughBoreRatio.RATIO_2 : { "name" : "2:1", "motor" : 24, "output" : 48 },
    ThroughBoreRatio.RATIO_3 : { "name" : "3:1", "motor" : 18, "output" : 54 },
    ThroughBoreRatio.RATIO_5 : { "name" : "5:1", "motor" : 12, "output" : 60 },
    ThroughBoreRatio.RATIO_6 : { "name" : "6:1", "motor" : 10, "output" : 60 }
};
export const THROUGH_BORE_MASS = 0.31 * kilogram;
export const THROUGH_BORE_PAGE = "https://www.revrobotics.com/rev-21-2099/";

/** Each Sport Gearbox's ratio, stages and weight, without its motor. */
export const SPORT_RATIOS = {
    SportRatio.RATIO_4 : { "name" : "4:1", "code" : "004", "stages" : 1, "mass" : 0.2948 * kilogram },
    SportRatio.RATIO_12 : { "name" : "12:1", "code" : "012", "stages" : 2, "mass" : 0.3992 * kilogram },
    SportRatio.RATIO_16 : { "name" : "16:1", "code" : "016", "stages" : 2, "mass" : 0.3992 * kilogram },
    SportRatio.RATIO_20 : { "name" : "20:1", "code" : "020", "stages" : 2, "mass" : 0.3992 * kilogram }
};

/** How far its shaft stands out, in inches. */
export const SPORT_SHAFTS = { SportShaft.IN_1 : 1, SportShaft.IN_2 : 2, SportShaft.IN_3 : 3 };

/** What each further inch of its shaft weighs. */
export const SPORT_SHAFT_MASS = 0.0272 * kilogram;
export const SPORT_PAGE = "https://andymark.com/products/sport-gearbox";

/** Each cartridge's reduction, and its label's size and middle, from the middle of its side. */
export const MAX_CARTRIDGES = {
    MaxCartridge.RATIO_2 : { "ratio" : 2, "label" : { "width" : 10.4 * millimeter, "height" : 7.7 * millimeter, "center" : vector(0, -0.34) * millimeter } },
    MaxCartridge.RATIO_3 : { "ratio" : 3, "label" : { "width" : 10.4 * millimeter, "height" : 7.7 * millimeter, "center" : vector(0, -0.34) * millimeter } },
    MaxCartridge.RATIO_4 : { "ratio" : 4, "label" : { "width" : 10.4 * millimeter, "height" : 7.65 * millimeter, "center" : vector(0, -0.375) * millimeter } },
    MaxCartridge.RATIO_5 : { "ratio" : 5, "label" : { "width" : 10.4 * millimeter, "height" : 7.65 * millimeter, "center" : vector(0, -0.375) * millimeter } },
    MaxCartridge.RATIO_9 : { "ratio" : 9, "label" : { "width" : 10.4 * millimeter, "height" : 7.75 * millimeter, "center" : vector(0, -0.355) * millimeter } }
};

/** Each UltraPlanetary cartridge's ratio, as sold and as it is, and its label's size and middle. */
export const ULTRA_CARTRIDGES = {
    UltraCartridge.RATIO_3 : { "ratio" : 3, "actual" : 84 / 29, "label" : { "width" : 6.6 * millimeter, "height" : 3.75 * millimeter, "center" : vector(-0.02, 0.955) * millimeter } },
    UltraCartridge.RATIO_4 : { "ratio" : 4, "actual" : 76 / 21, "label" : { "width" : 6.75 * millimeter, "height" : 3.7 * millimeter, "center" : vector(-0.015, 0.93) * millimeter } },
    UltraCartridge.RATIO_5 : { "ratio" : 5, "actual" : 68 / 13, "label" : { "width" : 6.5 * millimeter, "height" : 3.7 * millimeter, "center" : vector(0.01, 0.93) * millimeter } }
};
/** What each cartridge weighs, what its output and motor plate do, and what its 1/2 in hex shaft does. */
export const ULTRA_CARTRIDGE_MASS = 0.0355 * kilogram;
export const ULTRA_MASS = 0.1 * kilogram;
export const ULTRA_HEX_MASS = 0.018 * kilogram;
export const ULTRA_PAGE = "https://www.revrobotics.com/frc/motion/ultraplanetary/";

/** Each PlanetaryX gear set's ratio, and what a stage and the rest weigh. */
export const PLANETARY_X_RATIOS = { PlanetaryXRatio.RATIO_3 : 3, PlanetaryXRatio.RATIO_4 : 4, PlanetaryXRatio.RATIO_5 : 5 };
export const PLANETARY_X_STAGE_MASS = 0.31 * pound;
export const PLANETARY_X_MASS = 0.57 * pound;
export const PLANETARY_X_PAGE = "https://wcproducts.com/products/wcp-planetaryx";

/** The Thrifty Cycloidal's weight, and what its adapter and motor plate add. */
export const CYCLOIDAL_MASS = 0.91 * pound;
export const CYCLOIDAL_ADAPTER_MASS = 0.16 * pound;
export const CYCLOIDAL_PLATE_MASS = 0.1 * pound;
export const CYCLOIDAL_PAGE = "https://www.thethriftybot.com/products/thrifty-cycloidal-gearbox";

/** The MAX 90 Degree Gearbox's label, from the middle of its bottom. */
export const MAX_90_LABEL = { "width" : 24 * millimeter, "height" : 38.95 * millimeter, "center" : vector(0.07, 34.185) * millimeter };
export const MAX_90_PAGE = "https://www.revrobotics.com/rev-21-2120/";
