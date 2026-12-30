FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "motors/krakenMotor.fs", version : "");
// Also exports the enum used as a parameter type
export import(path : "motors/libraryMotorTables.gen.fs", version : "");

/**
 * FRCDesign's library motors, generated for FRCDesignApp: a Part Studio for each motor in full detail, which sets this
 * feature's one parameter (see libraryMotorTables.ts).
 *
 * Each motor is one part, each piece in its own color, its logos printed on it as decals. It sits with its mounting
 * face on the XY plane, centered on the origin and its shaft up along +Z, and has a mate connector there.
 */
annotation { "Feature Type Name" : "Motor",
        "Feature Type Description" : "A motor in full detail." ~ CREDIT }
export const libraryMotor = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Motor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.motor is LibraryMotor;
    }
    {
        const body = BUILDERS[definition.motor](context, id + "motor");
        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setMotorProperties(context, body, LIBRARY_MOTORS[definition.motor]);
    });

const BUILDERS = {
        LibraryMotor.KRAKEN_X60 : buildKraken
    };

function setMotorProperties(context is Context, body is Query, motor is map)
{
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : motor.name });
    setDescription(context, body, motor);
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : motor.vendor });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : motor.partNumber });
    // Its housing's; its published weight overrides what that would weigh
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : ALUMINUM });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MASS_OVERRIDE, "value" : motor.mass });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : BLACK });
}
