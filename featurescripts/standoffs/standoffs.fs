FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "onshape/std/cosmeticThreadUtils.fs", version : "2960.0");
import(path : "onshape/std/hole.fs", version : "2960.0");

import(path : "core/robotFeature.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "standoffs/standoffTables.gen.fs", version : "");
// Choices and properties, as bushings share them
import(path : "bearings/bearings.fs", version : "");

/**
 * FRCDesign's library standoffs, generated for FRCDesignApp: #10-32 aluminum standoffs tapped from both ends, in a Part
 * Studio whose configuration sets every parameter and offers only what's made (see standoffTables.ts), so this dialog is
 * a flat list of enums, with no conditions.
 *
 * Each standoff is built along the Z axis, above the origin, with a mate connector at the origin and one on its top,
 * both pointing up, and one on its bottom pointing down, as the bushings' are.
 */

annotation { "Feature Type Name" : "Standoff",
        "Feature Type Description" : "A standoff from FRCDesign's library, standing on the origin." ~ CREDIT }
export const libraryStandoff = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is StandoffVendor;

        annotation { "Name" : "Size", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.size is StandoffSize;

        annotation { "Name" : "Length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.length is StandoffLength;
    }
    {
        const choices = resolveChoices(STANDOFFS, definition, ["vendor", "size", "length"]);
        if (choices.unmade == "size")
        {
            throw regenError("Selected vendor does not make this standoff in this size, change the size.", ["size"]);
        }
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not make this standoff in this length, change the length.", ["length"]);
        }
        const standoff = choices.made;
        const length = standoff.length;

        // 1. Extrude its cross section up from the origin
        const sketchId = id + "section";
        const sketch = newSketchOnPlane(context, sketchId, { "sketchPlane" : plane(WORLD_ORIGIN, Z_DIRECTION) });
        if (standoff.acrossFlats != undefined)
        {
            skRegularPolygon(sketch, "hex", {
                        "center" : vector(0, 0) * meter,
                        "firstVertex" : vector(standoff.acrossFlats / sqrt(3), 0 * meter),
                        "sides" : 6
                    });
        }
        if (standoff.diameter != undefined)
        {
            skCircle(sketch, "round", { "center" : vector(0, 0) * meter, "radius" : standoff.diameter / 2 });
        }
        skSolve(sketch);
        // Where a round turns a hex's corners, the section is the region both enclose, around the axis
        opExtrude(context, id + "extrude", {
                    "entities" : qSketchRegion(sketchId)->qContainsPoint(WORLD_ORIGIN),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : length
                });
        const body = qCreatedBy(id + "extrude", EntityType.BODY);

        // 2. Bore it, and tap each end
        const thread = STANDOFF_THREAD;
        if (standoff.tapDepth == undefined)
        {
            cutBore(context, id + "bore", body, thread.tapDrillDiameter, 0 * meter, length, length);
            addStandoffThread(context, id + "thread", body, thread, 0 * meter, Z_DIRECTION, length, true);
        }
        else
        {
            // Between its taps, at the thread's minor diameter, so each tapped end is a face of its own
            cutBore(context, id + "bore", body, thread.minorDiameter, 0 * meter, length, length);
            cutBore(context, id + "bottomTap", body, thread.tapDrillDiameter, 0 * meter, standoff.tapDepth, length);
            cutBore(context, id + "topTap", body, thread.tapDrillDiameter, length - standoff.tapDepth, length, length);
            addStandoffThread(context, id + "bottomThread", body, thread, 0 * meter, Z_DIRECTION, standoff.tapDepth, false);
            addStandoffThread(context, id + "topThread", body, thread, length, -Z_DIRECTION, standoff.tapDepth, false);
        }

        // 3. Seat it, and mark its top and bottom, each pointing out of it
        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        opMateConnector(context, id + "topMateConnector", {
                    "coordSystem" : coordSystem(vector(0 * meter, 0 * meter, length), X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        opMateConnector(context, id + "bottomMateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, -Z_DIRECTION),
                    "owner" : body
                });

        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setBearingProperties(context, body, standoff);
    });

/** Cuts a round bore of `diameter` along the axis, from `bottom` up to `top`, out past either end of the standoff. */
function cutBore(context is Context, id is Id, body is Query, diameter is ValueWithUnits, bottom is ValueWithUnits,
    top is ValueWithUnits, length is ValueWithUnits)
{
    // Past an end, so the cut doesn't share the end's face
    const start = tolerantEquals(bottom, 0 * meter) ? -length : bottom;
    const end = tolerantEquals(top, length) ? 2 * length : top;
    const sketchId = id + "sketch";
    const sketch = newSketchOnPlane(context, sketchId, { "sketchPlane" : plane(vector(0 * meter, 0 * meter, start), Z_DIRECTION) });
    skCircle(sketch, "bore", { "center" : vector(0, 0) * meter, "radius" : diameter / 2 });
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(sketchId),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : end - start
            });
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id + "extrude", EntityType.BODY),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

/**
 * Taps the bore from `start` along `direction`, `depth` deep, as std's Hole feature does: its hole attribute, and a
 * cosmetic thread in from the end.
 */
function addStandoffThread(context is Context, id is Id, body is Query, thread is map, start is ValueWithUnits,
    direction is Vector, depth is ValueWithUnits, through is boolean)
{
    const origin = vector(0 * meter, 0 * meter, start);
    const bore = qOwnedByBody(body, EntityType.FACE)->qGeometry(GeometryType.CYLINDER)
        ->qContainsPoint(origin + direction * depth / 2 + vector(thread.tapDrillDiameter / 2, 0 * meter, 0 * meter));

    var attribute = makeHoleAttribute(true, toAttributeId(id), HoleStyle.SIMPLE);
    attribute.endType = through ? HoleEndStyle.THROUGH : HoleEndStyle.BLIND;
    // fs check: ignore keyword-key (std's hole attributes name it "type")
    attribute.sectionFace = { "type" : HoleSectionFaceType.THROUGH_FACE };
    attribute.holeDiameter = thread.tapDrillDiameter;
    attribute.majorDiameter = thread.majorDiameter;
    attribute.isTappedHole = true;
    attribute.isTaperedPipeTapHole = false;
    attribute.isStraightPipeTapHole = false;
    attribute.tappedAngle = 0.0;
    attribute.tapSize = thread.name;
    attribute.isTappedThrough = through;
    // As std's Hole sets a hole tapped through
    attribute.tappedDepth = through ? 0 * meter : depth;
    attribute.holeDepth = depth;
    attribute.threadPitch = thread.threadPitch;
    setAttribute(context, { "entities" : bore, "attribute" : attribute });

    addCosmeticThreadAttribute(context, bore, createCosmeticThreadDataFromEntity(
                coordSystem(origin, X_DIRECTION, direction), depth / meter, thread.threadPitch / meter));
}
