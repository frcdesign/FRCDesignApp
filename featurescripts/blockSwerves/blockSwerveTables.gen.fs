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
    annotation { "Name" : "Below frame + corner block" }
    CORNER_BLOCK,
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

/** From the module's X to the way its wheel rolls. At each of a robot's corners, the default is round its center. */
export const WHEEL_ANGLE_BOUNDS = { (degree) : [-180, 45, 180] } as AngleBoundSpec;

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
    annotation { "Name" : "NEO V2.0" }
    NEO_2_0,
    annotation { "Name" : "Falcon 500 V3" }
    FALCON_500_V3,
    annotation { "Name" : "Falcon 500 V1/2" }
    FALCON_500_V1_V2,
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
    annotation { "Name" : "NEO V2.0" }
    NEO_2_0,
    annotation { "Name" : "Falcon 500 V3" }
    FALCON_500_V3,
    annotation { "Name" : "Falcon 500 V1/2" }
    FALCON_500_V1_V2,
    annotation { "Name" : "Thrifty Pulsar" }
    THRIFTY_PULSAR,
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
    annotation { "Name" : "Thrifty Pulsar" }
    THRIFTY_PULSAR,
    annotation { "Name" : "None" }
    NONE
}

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
