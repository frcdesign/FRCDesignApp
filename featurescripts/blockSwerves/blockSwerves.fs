FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/robotFeature.fs", version : "");
// These also export the enums used as parameter types
export import(path : "blockMotors/blockMotor.fs", version : "");
export import(path : "blockSwerves/blockSwerveTables.gen.fs", version : "");
import(path : "blockSwerves/revMaxSwerve.fs", version : "");
import(path : "blockSwerves/sdsMk4.fs", version : "");
import(path : "blockSwerves/sdsMk4c.fs", version : "");
import(path : "blockSwerves/sdsMk4i.fs", version : "");
import(path : "blockSwerves/sdsMk4n.fs", version : "");
import(path : "blockSwerves/sdsMk5i.fs", version : "");
import(path : "blockSwerves/sdsMk5n.fs", version : "");
import(path : "blockSwerves/thriftySwerve.fs", version : "");
import(path : "blockSwerves/thriftySwerveNarrow.fs", version : "");
import(path : "blockSwerves/wcpX2.fs", version : "");
import(path : "blockSwerves/wcpX2s.fs", version : "");

/**
 * FRCDesign's library block swerve modules, generated for FRCDesignApp: low-detail models for block CAD, each in a Part
 * Studio whose configuration sets every parameter (see blockSwerveTables.ts), so each dialog is a flat list, with no
 * conditions. Each module is built in its own file.
 */

annotation { "Feature Type Name" : "Block MK4i",
        "Feature Type Description" : "A low-detail MK4i swerve module." ~ CREDIT }
export const sdsMk4iBlock = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Drive motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.driveMotor is BlockMotorType;

        annotation { "Name" : "Drive powerpole board", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.drivePowerpoleBoard is boolean;

        annotation { "Name" : "Steer motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.steerMotor is BlockMotorType;

        annotation { "Name" : "Steer powerpole board", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.steerPowerpoleBoard is boolean;

        annotation { "Name" : "L plate", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.lPlate is SdsLPlate;

        annotation { "Name" : "Custom L plate spacing", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.lPlateSpacing, SDS_L_PLATE_SPACING_BOUNDS);

        annotation { "Name" : "Wheel angle", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isAngle(definition.wheelAngle, WHEEL_ANGLE_BOUNDS);
    }
    {
        buildSdsMk4i(context, id, definition);
    });

annotation { "Feature Type Name" : "Block MK4n",
        "Feature Type Description" : "A low-detail MK4n swerve module." ~ CREDIT }
export const sdsMk4nBlock = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Module type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.moduleType is SdsMk4nType;

        annotation { "Name" : "Drive motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.driveMotor is BlockMotorType;

        annotation { "Name" : "Drive powerpole board", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.drivePowerpoleBoard is boolean;

        annotation { "Name" : "Steer motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.steerMotor is BlockMotorType;

        annotation { "Name" : "Steer powerpole board", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.steerPowerpoleBoard is boolean;

        annotation { "Name" : "L plate", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.lPlate is SdsLPlate;

        annotation { "Name" : "Custom L plate spacing", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.lPlateSpacing, SDS_L_PLATE_SPACING_BOUNDS);

        annotation { "Name" : "Wheel angle", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isAngle(definition.wheelAngle, WHEEL_ANGLE_BOUNDS);
    }
    {
        buildSdsMk4n(context, id, definition);
    });

annotation { "Feature Type Name" : "Block MK4c",
        "Feature Type Description" : "A low-detail MK4c swerve module." ~ CREDIT }
export const sdsMk4cBlock = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Drive motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.driveMotor is BlockMotorType;

        annotation { "Name" : "Steer motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.steerMotor is BlockMotorType;

        annotation { "Name" : "L plate", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.lPlate is SdsLPlate;

        annotation { "Name" : "Custom L plate spacing", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.lPlateSpacing, SDS_L_PLATE_SPACING_BOUNDS);

        annotation { "Name" : "Wheel angle", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isAngle(definition.wheelAngle, WHEEL_ANGLE_BOUNDS);
    }
    {
        buildSdsMk4c(context, id, definition);
    });

annotation { "Feature Type Name" : "Block MK4",
        "Feature Type Description" : "A low-detail MK4 swerve module." ~ CREDIT }
export const sdsMk4Block = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Drive motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.driveMotor is BlockMotorType;

        annotation { "Name" : "Steer motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.steerMotor is BlockMotorType;

        annotation { "Name" : "Wheel angle", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isAngle(definition.wheelAngle, WHEEL_ANGLE_BOUNDS);
    }
    {
        buildSdsMk4(context, id, definition);
    });

annotation { "Feature Type Name" : "Block MK5i",
        "Feature Type Description" : "A low-detail MK5i swerve module." ~ CREDIT }
export const sdsMk5iBlock = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Drive motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.driveMotor is SdsMk5DriveMotor;

        annotation { "Name" : "Steer motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.steerMotor is SdsMk5iSteerMotor;

        annotation { "Name" : "L plate", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.lPlate is SdsLPlate;

        annotation { "Name" : "Custom L plate spacing", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.lPlateSpacing, SDS_L_PLATE_SPACING_BOUNDS);

        annotation { "Name" : "Wheel angle", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isAngle(definition.wheelAngle, WHEEL_ANGLE_BOUNDS);
    }
    {
        buildSdsMk5i(context, id, definition);
    });

annotation { "Feature Type Name" : "Block MK5n",
        "Feature Type Description" : "A low-detail MK5n swerve module." ~ CREDIT }
export const sdsMk5nBlock = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Module type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.moduleType is SdsMk5nType;

        annotation { "Name" : "Drive motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.driveMotor is SdsMk5DriveMotor;

        annotation { "Name" : "Drive powerpole board", "Default" : true, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.drivePowerpoleBoard is boolean;

        annotation { "Name" : "Steer motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.steerMotor is SdsMk5nSteerMotor;

        annotation { "Name" : "Steer powerpole board", "Default" : true, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.steerPowerpoleBoard is boolean;

        annotation { "Name" : "L plate", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.lPlate is SdsLPlate;

        annotation { "Name" : "Custom L plate spacing", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.lPlateSpacing, SDS_L_PLATE_SPACING_BOUNDS);

        annotation { "Name" : "Wheel angle", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isAngle(definition.wheelAngle, WHEEL_ANGLE_BOUNDS);
    }
    {
        buildSdsMk5n(context, id, definition);
    });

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

        annotation { "Name" : "Wheel angle", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isAngle(definition.wheelAngle, WHEEL_ANGLE_BOUNDS);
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

        annotation { "Name" : "Wheel angle", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isAngle(definition.wheelAngle, WHEEL_ANGLE_BOUNDS);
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

        annotation { "Name" : "Wheel angle", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isAngle(definition.wheelAngle, WHEEL_ANGLE_BOUNDS);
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

        annotation { "Name" : "Wheel angle", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isAngle(definition.wheelAngle, WHEEL_ANGLE_BOUNDS);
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

        annotation { "Name" : "Wheel angle", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isAngle(definition.wheelAngle, WHEEL_ANGLE_BOUNDS);
    }
    {
        buildWcpX2s(context, id, definition);
    });
