FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from blockPlanetaryTables.ts by `fs gen` -- DO NOT EDIT */

export enum MaxPlanetaryInput
{
    annotation { "Name" : "Standard" }
    STANDARD,
    annotation { "Name" : "Vortex" }
    VORTEX,
    annotation { "Name" : "X44 & Minion" }
    X44_MINION,
    annotation { "Name" : "775 & 550" }
    MOTOR_775_550
}

export enum MaxPlanetaryStages
{
    annotation { "Name" : "1" }
    STAGES_1,
    annotation { "Name" : "2" }
    STAGES_2,
    annotation { "Name" : "3" }
    STAGES_3,
    annotation { "Name" : "4" }
    STAGES_4
}

export enum MaxPlanetaryOutput
{
    annotation { "Name" : "1/2\" Hex Bore" }
    HEX_BORE,
    annotation { "Name" : "MAX 90 Degree Gearbox" }
    MAX_90_DEGREE_GEARBOX
}

export enum PlanetaryXInput
{
    annotation { "Name" : "Motor" }
    MOTOR,
    annotation { "Name" : "1/2\" Hex Male" }
    HEX_MALE,
    annotation { "Name" : "1/2\" Hex Female" }
    HEX_FEMALE,
    annotation { "Name" : "180 Degree Gearbox" }
    GEARBOX_180_DEGREE
}

export enum PlanetaryXStages
{
    annotation { "Name" : "1" }
    STAGES_1,
    annotation { "Name" : "2" }
    STAGES_2,
    annotation { "Name" : "3" }
    STAGES_3
}

/** Each MAXPlanetary input kit's sizes. */
export const MAX_INPUT_KITS = {
    MaxPlanetaryInput.STANDARD : { "height" : 0.75 * inch, "boreDiameter" : 0.75 * inch, "sideHoles" : true },
    MaxPlanetaryInput.VORTEX : { "height" : 0.2756 * inch, "boreDiameter" : 1.125 * inch, "sideHoles" : false },
    MaxPlanetaryInput.X44_MINION : { "height" : 0.75 * inch, "boreDiameter" : 0.75 * inch, "sideHoles" : true, "adapter" : { "width" : 2.1568 * inch, "length" : 2 * inch, "cornerWidth" : 0.3711 * inch, "cornerLength" : 0.53 * inch, "height" : 0.375 * inch } },
    MaxPlanetaryInput.MOTOR_775_550 : { "height" : 0.75 * inch, "boreDiameter" : 0.75 * inch, "sideHoles" : true, "adapter" : { "width" : 1.5748 * inch, "length" : 1.5748 * inch, "cornerWidth" : 0 * inch, "cornerLength" : 0 * inch, "height" : 0.1181 * inch } }
};

/** How many stages each option is. */
export const MAX_STAGE_COUNTS = {
    MaxPlanetaryStages.STAGES_1 : 1,
    MaxPlanetaryStages.STAGES_2 : 2,
    MaxPlanetaryStages.STAGES_3 : 3,
    MaxPlanetaryStages.STAGES_4 : 4
};

/** How many stages each option is. */
export const PX_STAGE_COUNTS = {
    PlanetaryXStages.STAGES_1 : 1,
    PlanetaryXStages.STAGES_2 : 2,
    PlanetaryXStages.STAGES_3 : 3
};
