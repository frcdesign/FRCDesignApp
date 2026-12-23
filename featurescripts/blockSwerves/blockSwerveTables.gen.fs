FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
export import(path : "blockMotors/blockMotorTables.gen.fs", version : "");

/* Generated from blockSwerveTables.ts by `fs gen` -- DO NOT EDIT */

export enum SdsLPlate
{
    annotation { "Name" : "Below frame" }
    BELOW_FRAME,
    annotation { "Name" : "Below frame + TTB corner block" }
    TTB_CORNER_BLOCK,
    annotation { "Name" : "Below frame + lowering kit" }
    LOWERING_KIT,
    annotation { "Name" : "Above frame" }
    ABOVE_FRAME,
    annotation { "Name" : "Below frame custom" }
    CUSTOM,
    annotation { "Name" : "None" }
    NONE
}

/** From an SDS module's plate to its L plate: a 2 in. tube, by default. */
export const SDS_L_PLATE_SPACING_BOUNDS = { (inch) : [0, 2, 100], (millimeter) : 50 } as LengthBoundSpec;

export enum SdsMk4nType
{
    annotation { "Name" : "A" }
    A,
    annotation { "Name" : "B" }
    B
}

export enum SdsMk5DriveMotor
{
    annotation { "Name" : "Kraken X60" }
    KRAKEN_X60,
    annotation { "Name" : "NEO Vortex" }
    NEO_VORTEX,
    annotation { "Name" : "NEO V1.1" }
    NEO,
    annotation { "Name" : "None" }
    NONE
}

export enum SdsMk5iSteerMotor
{
    annotation { "Name" : "Kraken X60" }
    KRAKEN_X60,
    annotation { "Name" : "Kraken X44" }
    KRAKEN_X44,
    annotation { "Name" : "NEO Vortex" }
    NEO_VORTEX,
    annotation { "Name" : "NEO V1.1" }
    NEO,
    annotation { "Name" : "None" }
    NONE
}

export enum SdsMk5nType
{
    annotation { "Name" : "A" }
    A,
    annotation { "Name" : "B" }
    B
}

export enum SdsMk5nSteerMotor
{
    annotation { "Name" : "Kraken X44" }
    KRAKEN_X44,
    annotation { "Name" : "None" }
    NONE
}
