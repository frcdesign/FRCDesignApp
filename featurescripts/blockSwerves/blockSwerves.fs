FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotFeature.fs", version : "");
// These also export the enums used as parameter types
export import(path : "blockMotors/blockMotor.fs", version : "");
export import(path : "blockSwerves/blockSwerveTables.gen.fs", version : "");
import(path : "blockSwerves/revMaxSwerve.fs", version : "");
import(path : "blockSwerves/thriftySwerve.fs", version : "");
import(path : "blockSwerves/thriftySwerveNarrow.fs", version : "");
import(path : "blockSwerves/wcpX2.fs", version : "");
import(path : "blockSwerves/wcpX2s.fs", version : "");

/** REV's 3 in MAXSwerve module (see `buildRevMaxSwerve`), in a Part Studio whose configuration sets every parameter. */
annotation { "Feature Type Name" : "Block MAXSwerve",
        "Feature Type Description" : "A low-detail MAXSwerve module." ~ CREDIT }
export const revMaxSwerveBlock = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Drive motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.driveMotor is RevMaxSwerveDriveMotor;

        annotation { "Name" : "Assembly direction", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.assemblyDirection is RevMaxSwerveDirection;

        annotation { "Name" : "Motor controller bracket" }
        definition.motorControllerBracket is boolean;
    }
    {
        buildRevMaxSwerve(context, id, definition);
    });

/** The Thrifty Bot's Thrifty Swerve module (see `buildThriftySwerve`), in a Part Studio whose configuration sets every parameter. */
annotation { "Feature Type Name" : "Block Thrifty Swerve",
        "Feature Type Description" : "A low-detail Thrifty Swerve module." ~ CREDIT }
export const thriftySwerveBlock = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Drive motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.driveMotor is ThriftySwerveMotor;

        annotation { "Name" : "Steer motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.steerMotor is ThriftySwerveMotor;

        annotation { "Name" : "Corner block", "Default" : true }
        definition.cornerBlock is boolean;

        annotation { "Name" : "Bottom plate", "Default" : true }
        definition.bottomPlate is boolean;
    }
    {
        buildThriftySwerve(context, id, definition);
    });

/** The Thrifty Bot's Thrifty Swerve Narrow module (see `buildThriftySwerveNarrow`), in a Part Studio whose configuration sets every parameter. */
annotation { "Feature Type Name" : "Block Thrifty Swerve Narrow",
        "Feature Type Description" : "A low-detail Thrifty Swerve Narrow module." ~ CREDIT }
export const thriftySwerveNarrowBlock = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Side", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.moduleSide is ThriftySwerveNarrowSide;

        annotation { "Name" : "Drive motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.driveMotor is ThriftySwerveMotor;

        annotation { "Name" : "Steer motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"], "Default" : ThriftySwerveMotor.KRAKEN_X44 }
        definition.steerMotor is ThriftySwerveMotor;

        annotation { "Name" : "Bottom plate", "Default" : true }
        definition.bottomPlate is boolean;

        annotation { "Name" : "Encoder cover", "Default" : true }
        definition.encoderCover is boolean;
    }
    {
        buildThriftySwerveNarrow(context, id, definition);
    });

/** WCP's Swerve X2, X2i, X2t and X2c modules (see `buildWcpX2`), in a Part Studio whose configuration sets every parameter. */
annotation { "Feature Type Name" : "Block Swerve X2",
        "Feature Type Description" : "A low-detail Swerve X2, X2i, X2t or X2c module." ~ CREDIT }
export const wcpX2Block = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Configuration", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.configuration is WcpX2Configuration;

        annotation { "Name" : "Mount", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.mount is WcpX2Mount;

        annotation { "Name" : "Bottom support plate", "Default" : true, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bottomSupportPlate is boolean;

        annotation { "Name" : "Plate offset", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.plateOffset, WCP_X2_PLATE_OFFSET_BOUNDS);

        annotation { "Name" : "Drive motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.driveMotor is BlockMotorType;

        annotation { "Name" : "Steer motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.steerMotor is BlockMotorType;

        annotation { "Name" : "Encoder orientation", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.encoderOrientation is WcpX2EncoderOrientation;
    }
    {
        buildWcpX2(context, id, definition);
    });

/** WCP's Swerve X2S and X2St modules (see `buildWcpX2s`), in a Part Studio whose configuration sets every parameter. */
annotation { "Feature Type Name" : "Block Swerve X2S",
        "Feature Type Description" : "A low-detail Swerve X2S or X2St module." ~ CREDIT }
export const wcpX2sBlock = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Style", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.style is WcpX2sStyle;

        annotation { "Name" : "Drive motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.driveMotor is BlockMotorType;

        annotation { "Name" : "Steer motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.steerMotor is BlockMotorType;

        annotation { "Name" : "Mounting", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.mounting is WcpX2sMounting;
    }
    {
        buildWcpX2s(context, id, definition);
    });
