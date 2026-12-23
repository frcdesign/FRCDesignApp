FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotFeature.fs", version : "");
// Also exports the enum used for motors
export import(path : "blockMotors/blockMotor.fs", version : "");
import(path : "blockSwerves/wcpX2.fs", version : "");
import(path : "blockSwerves/wcpX2s.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "blockSwerves/blockSwerveTables.gen.fs", version : "");

/**
 * FRCDesign's library block swerve modules, generated for FRCDesignApp: low-detail models, for block CAD, each in a Part
 * Studio whose configuration sets every parameter (see blockSwerveTables.ts), so these dialogs are flat lists.
 */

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
