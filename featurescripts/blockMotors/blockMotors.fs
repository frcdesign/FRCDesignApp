FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
// Also exports the enum used as a parameter type
export import(path : "blockMotors/blockMotor.fs", version : "");

/**
 * FRCDesign's library block motors, generated for FRCDesignApp: low-detail models of FRC's motors, in a Part Studio
 * whose configuration sets every parameter (see blockMotorTables.ts), so this dialog is a flat list, with no conditions.
 *
 * Each has a mate connector at the center of its mounting face, pointing along its shaft.
 */
annotation { "Feature Type Name" : "Block motor",
        "Feature Type Description" : "A low-detail motor." ~ CREDIT }
export const blockMotor = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.motor is BlockMotorType;

        annotation { "Name" : "Powerpole board" }
        definition.powerpoleBoard is boolean;

        annotation { "Name" : "Spacer", "Default" : true }
        definition.spacer is boolean;

        annotation { "Name" : "Pinion", "Default" : true }
        definition.hasPinion is boolean;

        annotation { "Name" : "Pinion offset" }
        isLength(definition.pinionOffset, PINION_OFFSET_BOUNDS);

        annotation { "Name" : "Pinion effective teeth" }
        isInteger(definition.pinionTeeth, PINION_TEETH_BOUNDS);

        annotation { "Name" : "Pinion length" }
        isLength(definition.pinionLength, PINION_LENGTH_BOUNDS);
    }
    {
        const pinion = definition.hasPinion ?
            { "offset" : definition.pinionOffset, "teeth" : definition.pinionTeeth, "length" : definition.pinionLength } :
            undefined;
        const body = buildBlockMotor(context, id + "motor", {
                    "motor" : definition.motor,
                    "powerpoleBoard" : definition.powerpoleBoard,
                    "spacer" : definition.spacer,
                    "pinion" : pinion,
                    "mountingHoles" : true
                });
        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        for (var lead in motorLeads(BLOCK_MOTORS[definition.motor]))
        {
            opMateConnector(context, id + lead.id, { "coordSystem" : coordSystem(lead.at, Z_DIRECTION, lead.out), "owner" : body });
        }
        setMotorProperties(context, body, BLOCK_MOTORS[definition.motor], definition.powerpoleBoard);
    });

function setMotorProperties(context is Context, body is Query, motor is map, powerpoleBoard is boolean)
{
    const boardMass = powerpoleBoard && motor.boardMass != undefined ? motor.boardMass : 0 * kilogram;
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : motor.name });
    setDescription(context, body, motor);
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : motor.vendor });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : motor.partNumber });
    // Its housing's; its published weight overrides what that would weigh
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : ALUMINUM });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MASS_OVERRIDE, "value" : motor.mass + boardMass });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : BLACK });
}
