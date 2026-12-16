FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/robotFeature.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "spacers/spacerTables.gen.fs", version : "");
// Choices, bores, and properties, as bushings share them
import(path : "bearings/bearings.fs", version : "");

/**
 * FRCDesign's library spacers, generated for FRCDesignApp: round and hex spacers, in a Part Studio whose configuration
 * sets every parameter and offers only what's made (see spacerTables.ts), so this dialog is a flat list of enums, with no
 * conditions.
 *
 * Each spacer is built along the Z axis, above the origin, with a mate connector at the origin and one on its top, both
 * pointing up, and one on its bottom pointing down, as the bushings' are.
 */

// The XZ plane, with the sketch's X along the radius and its Y along the axis
const PROFILE_PLANE = plane(WORLD_ORIGIN, -Y_DIRECTION, X_DIRECTION);

annotation { "Feature Type Name" : "Spacer",
        "Feature Type Description" : "A spacer from FRCDesign's library, standing on the origin." ~ CREDIT }
export const librarySpacer = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is SpacerVendor;

        annotation { "Name" : "Bore", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bore is SpacerBore;

        annotation { "Name" : "Size", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.size is SpacerSize;

        annotation { "Name" : "Material", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.material is SpacerMaterial;

        annotation { "Name" : "Outer diameter", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.outerDiameter is SpacerOuterDiameter;

        annotation { "Name" : "Length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.length is SpacerLength;
    }
    {
        const choices = resolveChoices(SPACERS, definition, ["vendor", "bore", "size", "material", "outerDiameter", "length"]);
        if (choices.unmade == "bore")
        {
            throw regenError("Selected vendor does not make this spacer with this bore, change the bore.", ["bore"]);
        }
        if (choices.unmade == "size")
        {
            throw regenError("Selected vendor does not make this spacer in this size, change the size.", ["size"]);
        }
        if (choices.unmade == "material")
        {
            throw regenError("Selected vendor does not make this spacer in this material, change the material.", ["material"]);
        }
        if (choices.unmade == "outerDiameter")
        {
            throw regenError("Selected vendor does not make this spacer with this outer diameter, change the outer diameter.", ["outerDiameter"]);
        }
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make this spacer in this length, change the length.", ["length"]);
        }
        definition = choices.definition;
        const spacer = choices.made;

        // 1. Revolve its section, from the axis out
        const sketchId = id + "profile";
        const sketch = newSketchOnPlane(context, sketchId, { "sketchPlane" : PROFILE_PLANE });
        skPolyline(sketch, "profile", { "points" : spacerProfile(spacer) });
        skSolve(sketch);
        opRevolve(context, id + "revolve", {
                    "entities" : qSketchRegion(sketchId),
                    "axis" : line(WORLD_ORIGIN, Z_DIRECTION),
                    "angleForward" : 2 * PI * radian
                });
        const body = qCreatedBy(id + "revolve", EntityType.BODY);

        // 2. Cut its bore through
        cutBore(context, id + "bore", body, spacer.boreShape, 0 * meter, spacer.length);

        // 3. Seat it, and mark its top and bottom, each pointing out of it
        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        opMateConnector(context, id + "topMateConnector", {
                    "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, spacer.length), X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        opMateConnector(context, id + "bottomMateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, -Z_DIRECTION),
                    "owner" : body
                });

        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setBearingProperties(context, body, spacer);
    });

/** The spacer's half section, revolved about the axis: a rectangle from the axis out to its outer diameter, as long as it. */
export function spacerProfile(spacer is map) returns array
{
    const zero = 0 * meter;
    const radius = spacer.outerDiameter / 2;
    return [vector(zero, zero), vector(radius, zero), vector(radius, spacer.length), vector(zero, spacer.length), vector(zero, zero)];
}
