FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotFeature.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "blockSwerves/blockSwerveTables.gen.fs", version : "");
import(path : "blockSwerves/revMaxSwerve.fs", version : "");
import(path : "blockSwerves/thriftySwerve.fs", version : "");
import(path : "blockSwerves/thriftySwerveNarrow.fs", version : "");

/** REV's 3 in MAXSwerve module (see `buildRevMaxSwerve`), in a Part Studio whose configuration sets every parameter. */
annotation { "Feature Type Name" : "Block MAXSwerve",
        "Feature Type Description" : "A low-detail REV MAXSwerve module from FRCDesign's library, its frame corner at the origin." ~ CREDIT }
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
        "Feature Type Description" : "A low-detail Thrifty Swerve module from FRCDesign's library, its frame corner at the origin." ~ CREDIT }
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
        "Feature Type Description" : "A low-detail Thrifty Swerve Narrow module from FRCDesign's library." ~ CREDIT }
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
