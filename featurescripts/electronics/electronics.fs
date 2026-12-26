FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "electronics/limelightElectronics.fs", version : "");
import(path : "electronics/powerElectronics.fs", version : "");
import(path : "electronics/revElectronics.fs", version : "");
import(path : "electronics/signalElectronics.fs", version : "");
// Also exports the enum used as a parameter type
export import(path : "electronics/electronicTables.gen.fs", version : "");

/**
 * FRCDesign's library electronics, generated for FRCDesignApp: a Part Studio for each device, which sets this feature's
 * one parameter (see electronicTables.ts).
 *
 * Each device is one part: its housing with its mounting holes, and its connectors, levers and lights where they stand,
 * each in its own color. It sits with its mounting face on the XY plane, centered on the origin and up along +Z, and has
 * a mate connector there, pointing up. Each of its power terminals has one too, pointing the way its wire leaves.
 */
annotation { "Feature Type Name" : "Electronic device",
        "Feature Type Description" : "An electronic device." ~ CREDIT }
export const libraryElectronicDevice = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Device", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.device is ElectronicDevice;
    }
    {
        const device = ELECTRONIC_DEVICES[definition.device];

        BUILDERS[device.builder](context, id + "pieces");
        const body = qCreatedBy(id + "pieces", EntityType.BODY)->qBodyType(BodyType.SOLID);
        opBoolean(context, id + "union", { "tools" : body, "operationType" : BooleanOperationType.UNION });

        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        for (var terminal in device.terminals)
        {
            const across = perpendicularVector(terminal.out);
            opMateConnector(context, id + terminal.id, { "coordSystem" : coordSystem(terminal.at, across, terminal.out), "owner" : body });
        }

        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setDeviceProperties(context, body, device);
    });

const BUILDERS = {
        "buildSystemCore" : buildSystemCore,
        "buildPowerDistributionHub" : buildPowerDistributionHub,
        "buildMiniPowerModule" : buildMiniPowerModule,
        "buildSparkMax" : buildSparkMax,
        "buildBattery" : buildBattery,
        "buildMainBreaker" : buildMainBreaker,
        "buildRadio" : buildRadio,
        "buildSignalLight" : buildSignalLight
    };

function setDeviceProperties(context is Context, body is Query, device is map)
{
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : device.name });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.DESCRIPTION, "value" : device.name });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : device.vendor });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : device.partNumber });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : device.material });
    // Its circuit boards and plates aren't modeled, so its volume doesn't give its weight
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MASS_OVERRIDE, "value" : device.mass });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : device.color });
}
