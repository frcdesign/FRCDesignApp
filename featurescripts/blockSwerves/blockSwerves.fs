FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/robotFeature.fs", version : "");
import(path : "blockSwerves/sdsMk4.fs", version : "");
import(path : "blockSwerves/sdsMk4c.fs", version : "");
import(path : "blockSwerves/sdsMk4i.fs", version : "");
import(path : "blockSwerves/sdsMk4n.fs", version : "");
import(path : "blockSwerves/sdsMk5i.fs", version : "");
import(path : "blockSwerves/sdsMk5n.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "blockSwerves/blockSwerveTables.gen.fs", version : "");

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

        annotation { "Name" : "Drive powerpole board", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.drivePowerpoleBoard is boolean;

        annotation { "Name" : "Steer motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.steerMotor is SdsMk5nSteerMotor;

        annotation { "Name" : "Steer powerpole board", "Default" : true, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.steerPowerpoleBoard is boolean;

        annotation { "Name" : "L plate", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.lPlate is SdsLPlate;

        annotation { "Name" : "Custom L plate spacing", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        isLength(definition.lPlateSpacing, SDS_L_PLATE_SPACING_BOUNDS);
    }
    {
        buildSdsMk5n(context, id, definition);
    });
