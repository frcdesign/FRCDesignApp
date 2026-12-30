FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/robotFeature.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "swerves/mk5n.fs", version : "");

/**
 * FRCDesign's library swerve modules, generated for FRCDesignApp: vendors' modules in full detail, each in a Part Studio
 * whose configuration sets every parameter (see swerveTables.ts). Their low-detail models are the block swerves, which
 * these sit where. Each module is one part, each piece in its own color, its logos printed on it as decals.
 */
annotation { "Feature Type Name" : "MK5n",
        "Feature Type Description" : "An MK5n swerve module in full detail." ~ CREDIT }
export const mk5nSwerve = defineFeature(function(context is Context, id is Id, definition is map)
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
        buildMk5n(context, id, definition);
    });
