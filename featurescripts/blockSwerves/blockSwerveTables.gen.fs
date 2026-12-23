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

export enum WcpX2Configuration
{
    annotation { "Name" : "X2" }
    X2,
    annotation { "Name" : "X2 Right" }
    X2_RIGHT,
    annotation { "Name" : "X2 Left" }
    X2_LEFT,
    annotation { "Name" : "X2i" }
    X2I,
    annotation { "Name" : "X2t Right" }
    X2T_RIGHT,
    annotation { "Name" : "X2t Left" }
    X2T_LEFT,
    annotation { "Name" : "X2c Right" }
    X2C_RIGHT,
    annotation { "Name" : "X2c Left" }
    X2C_LEFT
}

export enum WcpX2Mount
{
    annotation { "Name" : "Corner" }
    CORNER,
    annotation { "Name" : "Tube" }
    TUBE
}

export enum WcpX2EncoderOrientation
{
    annotation { "Name" : "Straight" }
    STRAIGHT,
    annotation { "Name" : "Diagonal" }
    DIAGONAL
}

export enum WcpX2sStyle
{
    annotation { "Name" : "X2S (Left)" }
    X2S_LEFT,
    annotation { "Name" : "X2S (Right)" }
    X2S_RIGHT,
    annotation { "Name" : "X2St (Left)" }
    X2ST_LEFT,
    annotation { "Name" : "X2St (Right)" }
    X2ST_RIGHT
}

export enum WcpX2sMounting
{
    annotation { "Name" : "Standard" }
    STANDARD,
    annotation { "Name" : "Lower Support" }
    LOWER_SUPPORT
}
