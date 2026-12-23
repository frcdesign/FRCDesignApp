FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from blockSwerveTables.ts by `fs gen` -- DO NOT EDIT */

export enum RevMaxSwerveDriveMotor
{
    annotation { "Name" : "NEO Vortex" }
    NEO_VORTEX,
    annotation { "Name" : "NEO" }
    NEO,
    annotation { "Name" : "Kraken X60" }
    KRAKEN_X60,
    annotation { "Name" : "Falcon 500 V1/V2" }
    FALCON_500_V1_V2
}

export enum RevMaxSwerveDirection
{
    annotation { "Name" : "Left" }
    LEFT,
    annotation { "Name" : "Right" }
    RIGHT
}

export enum ThriftySwerveMotor
{
    annotation { "Name" : "Kraken X60" }
    KRAKEN_X60,
    annotation { "Name" : "Kraken X44" }
    KRAKEN_X44,
    annotation { "Name" : "NEO Vortex" }
    NEO_VORTEX,
    annotation { "Name" : "NEO 1.1" }
    NEO_1_1,
    annotation { "Name" : "NEO 1.0" }
    NEO_1_0,
    annotation { "Name" : "NEO 2.0" }
    NEO_2_0,
    annotation { "Name" : "Thrifty Pulsar 775" }
    THRIFTY_PULSAR
}

export enum ThriftySwerveNarrowSide
{
    annotation { "Name" : "A" }
    A,
    annotation { "Name" : "B" }
    B
}
