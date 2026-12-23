FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotFeature.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "wheels/wheelTables.gen.fs", version : "");
import(path : "core/choices.fs", version : "");
import(path : "wheels/colsonWheel.fs", version : "");
import(path : "wheels/flexWheel.fs", version : "");
import(path : "wheels/flywheel.fs", version : "");
import(path : "wheels/moldedWheel.fs", version : "");
import(path : "wheels/performanceWheel.fs", version : "");
import(path : "wheels/pneumaticWheel.fs", version : "");
import(path : "wheels/revolvedWheel.fs", version : "");
import(path : "wheels/rollerWheel.fs", version : "");
import(path : "wheels/starWheel.fs", version : "");
import(path : "wheels/stealthWheel.fs", version : "");

/**
 * FRCDesign's library wheels, generated for FRCDesignApp: each vendor's wheels, in a Part Studio whose configuration
 * sets every parameter and offers only what's made (see wheelTables.ts), so this dialog is a flat list of enums.
 *
 * Each wheel is centered on the origin along the Z axis, as one part, built by its model's kind (`buildWheel`) from
 * dimensions measured off its vendor's model. It has a mate connector at the origin pointing up, and one on each face,
 * pointing out.
 */
annotation { "Feature Type Name" : "Wheel",
        "Feature Type Description" : "A wheel from FRCDesign's library, centered on the origin." ~ CREDIT }
export const libraryWheel = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is WheelVendor;

        annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.wheelType is WheelType;

        annotation { "Name" : "Bore", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bore is WheelBore;

        annotation { "Name" : "Size", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.size is WheelSize;

        annotation { "Name" : "Durometer", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.durometer is WheelDurometer;
    }
    {
        const choices = resolveChoices(WHEELS, definition, ["vendor", "wheelType", "bore", "size", "durometer"]);
        if (choices.unmade == "wheelType")
        {
            throw regenError("Selected vendor does not make this type of wheel, change the type.", ["wheelType"]);
        }
        if (choices.unmade == "bore")
        {
            throw regenError("Selected vendor does not make this wheel with this bore, change the bore.", ["bore"]);
        }
        if (choices.unmade == "size")
        {
            throw regenError("Selected vendor does not make this wheel in this size, change the size.", ["size"]);
        }
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make this wheel in this durometer, change the durometer.", ["durometer"]);
        }
        const wheel = choices.made;
        const model = WHEEL_MODELS[wheel.model];

        const body = buildWheel(context, id + "wheel", model);

        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        opMateConnector(context, id + "topMateConnector", {
                    "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, model.halfWidth), X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        opMateConnector(context, id + "bottomMateConnector", {
                    "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, -model.halfWidth), X_DIRECTION, -Z_DIRECTION),
                    "owner" : body
                });

        setWheelProperties(context, body, wheel);
        if (model.treadDiameter != undefined)
        {
            setTreadAppearance(context, body, model, wheel);
        }
        if (model.rollers != undefined)
        {
            setRollerAppearance(context, id + "wheel", wheel);
        }
    });

/** Builds a model by its kind's builder (see lib/kinds.ts): one solid body, centered on the origin along Z. */
export function buildWheel(context is Context, id is Id, model is map) returns Query
{
    if (model.kind == "revolved")
    {
        return buildRevolvedWheel(context, id, model);
    }
    if (model.kind == "flex")
    {
        return buildFlexWheel(context, id, model);
    }
    if (model.kind == "star")
    {
        return buildStarWheel(context, id, model);
    }
    if (model.kind == "stealth")
    {
        return buildStealthWheel(context, id, model);
    }
    if (model.kind == "colson")
    {
        return buildColsonWheel(context, id, model);
    }
    if (model.kind == "flywheel")
    {
        return buildFlywheel(context, id, model);
    }
    if (model.kind == "molded")
    {
        return buildMoldedWheel(context, id, model);
    }
    if (model.kind == "performance")
    {
        return buildPerformanceWheel(context, id, model);
    }
    if (model.kind == "pneumatic")
    {
        return buildPneumaticWheel(context, id, model);
    }
    if (model.kind == "omni" || model.kind == "mecanum")
    {
        return buildRollerWheel(context, id, model);
    }
    throw regenError("Wheel has no builder.");
}

function setWheelProperties(context is Context, body is Query, wheel is map)
{
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : wheel.name });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : wheel.vendor });
    if (wheel.partNumber != undefined)
    {
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : wheel.partNumber });
    }
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : wheel.material });
    if (wheel.mass != undefined)
    {
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.MASS_OVERRIDE, "value" : wheel.mass });
    }
    setProperty(context, {
                "entities" : body,
                "propertyType" : PropertyType.APPEARANCE,
                "value" : wheel.hubAppearance != undefined ? wheel.hubAppearance : wheel.appearance
            });
}

/**
 * Colors a roller wheel's rollers, built under `id + "rollers"` by `buildRollerWheel`, over a hub of another color, and
 * its molded hub between metal plates, built under `id + "molded"`.
 */
function setRollerAppearance(context is Context, id is Id, wheel is map)
{
    setProperty(context, { "entities" : qCreatedBy(id + "rollers", EntityType.FACE), "propertyType" : PropertyType.APPEARANCE, "value" : wheel.appearance });
    if (wheel.moldedAppearance != undefined)
    {
        setProperty(context, { "entities" : qCreatedBy(id + "molded", EntityType.FACE), "propertyType" : PropertyType.APPEARANCE, "value" : wheel.moldedAppearance });
    }
}

/**
 * Colors a tread over a hub of another color: its faces past `treadDiameter`, the ring on each side and its crown. Its
 * sides are the wheel's faces, unless it has a `treadHalfWidth`.
 */
function setTreadAppearance(context is Context, body is Query, model is map, wheel is map)
{
    const faces = qOwnedByBody(body, EntityType.FACE);
    const side = model.treadHalfWidth == undefined ? model.halfWidth : model.treadHalfWidth;
    const ring = min(model.treadDiameter / 2 + 0.5 * millimeter, (model.treadDiameter + model.diameter) / 4);
    setProperty(context, {
                "entities" : qUnion([
                        faces->qContainsPoint(vector(ring, 0 * meter, -side)),
                        faces->qContainsPoint(vector(ring, 0 * meter, side)),
                        faces->qContainsPoint(vector(model.diameter / 2, 0 * meter, 0 * meter))
                    ]),
                "propertyType" : PropertyType.APPEARANCE,
                "value" : wheel.appearance
            });
}
