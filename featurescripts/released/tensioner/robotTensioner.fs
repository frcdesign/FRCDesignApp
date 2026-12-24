FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/unitSystemDisplay.fs", version : "");
export import(path : "core/unitSystem.fs", version : "");
import(path : "core/loop.fs", version : "");
import(path : "core/loopMove.fs", version : "");
import(path : "released/belt/robotPulleyCommon.fs", version : "");
import(path : "chain/chainCommon.fs", version : "");

import(path : "core/robotFeature.fs", version : "");

export enum AdjustmentType
{
    annotation { "Name" : "Move" }
    MOVE,
    annotation { "Name" : "Swing" }
    SWING,
    annotation { "Name" : "Resize" }
    RESIZE
}

/**
 * Finds how far to move a pulley, sprocket, or idler, along a direction or around a pivot, or how big to make an idler, for a belt or
 * chain (made by Robot belt or Robot chain, with their `LOOP_ATTRIBUTE`) to be just the length it should be, and
 * shows the belt's or chain's path then.
 */
annotation {
        "Feature Type Name" : "Robot tensioner",
        "Feature Type Description" : "Find how far to move a pulley, sprocket, or idler, or how big to make an idler, for a belt or chain to fit exactly." ~
        "<br>Works with belts and chains made by the Robot belt and Robot chain FeatureScripts." ~ CREDIT,
        "Icon" : RobotIcon::BLOB_DATA
    }
export const robotBeltTuner = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        unitSystemPredicate(definition);

        annotation { "Name" : "Adjustment type", "UIHint" : ["HORIZONTAL_ENUM", "REMEMBER_PREVIOUS_VALUE"] }
        definition.adjustmentType is AdjustmentType;

        annotation { "Name" : "Belt or chain", "Filter" : EntityType.BODY && BodyType.SOLID, "MaxNumberOfPicks" : 1 }
        definition.loop is Query;

        annotation { "Name" : "Pulley, sprocket, or idler", "Filter" : (EntityType.FACE && GeometryType.CYLINDER) || BodyType.MATE_CONNECTOR || (EntityType.BODY && BodyType.SOLID),
                    "MaxNumberOfPicks" : 1,
                    "Description" : "The one to adjust: the belt's or chain's curved face around it, its mate connector, or a Robot pulley or sprocket." }
        definition.adjust is Query;

        if (definition.adjustmentType == AdjustmentType.MOVE)
        {
            moveDirectionPredicate(definition);
        }
        else if (definition.adjustmentType == AdjustmentType.SWING)
        {
            movePivotPredicate(definition);
        }
    }
    {
        const attribute = getLoop(context, definition);
        const loopPlane = plane(attribute.coordSystem.coordSystem);
        const circles = attribute.circles;
        const counterClockwise = attribute.counterClockwise;
        const index = getAdjustIndex(context, definition, loopPlane, circles);

        // `undefined` if it's resized
        const move = switch (definition.adjustmentType) {
                    AdjustmentType.MOVE : slideMove(context, definition, loopPlane, circles[index].location),
                    AdjustmentType.SWING : swingMove(context, definition, loopPlane, circles[index].location),
                    AdjustmentType.RESIZE : undefined
                };
        var adjusted;
        if (move != undefined)
        {
            adjusted = function(offset is ValueWithUnits)
                {
                    var result = circles;
                    result[index].location = move.locationAt(offset);
                    return result[index].location == undefined ? undefined : result;
                };
        }
        else
        {
            if (circles[index].idlerRadius == undefined)
            {
                throw regenError("Only an idler can be resized: select one, or move this instead.", ["adjust", "adjustmentType"], definition.adjust);
            }
            adjusted = function(offset is ValueWithUnits) returns array
                {
                    var result = circles;
                    result[index].radius += offset;
                    return result;
                };
        }
        // How much longer the path is than the belt or chain, adjusted by `offset`
        const tooShortBy = function(offset is ValueWithUnits)
            {
                const adjustedCircles = adjusted(offset);
                const length = adjustedCircles == undefined ? undefined : tryLoopLength(adjustedCircles, counterClockwise);
                return length == undefined ? undefined : length - attribute.length;
            };

        if (withinDisplayPrecision(definition, attribute.length + tooShortBy(0 * meter), attribute.length, true))
        {
            showLoop(context, id + "loop", loopPlane, circles, counterClockwise, DebugColor.GREEN);
            reportFeatureInfo(context, id, "The " ~ attribute.name ~ " fits already, so this feature can be deleted.");
            return;
        }

        const offset = nearestRoot(tooShortBy, 0.1 * millimeter, TOLERANCE.zeroLength * meter, move == undefined ? inf * meter : move.maxStep);
        if (offset == undefined)
        {
            if (definition.adjustmentType == AdjustmentType.MOVE)
            {
                throw regenError("Moving it that way doesn't make the " ~ attribute.name ~ " fit: try another direction.", ["moveDirection"], definition.moveDirection);
            }
            if (definition.adjustmentType == AdjustmentType.SWING)
            {
                throw regenError("Swinging it around the pivot doesn't make the " ~ attribute.name ~ " fit: try another pivot.", ["movePivot"], definition.movePivot);
            }
            throw regenError("No size of idler makes the " ~ attribute.name ~ " fit: try moving it instead.", ["adjustmentType"]);
        }
        const solved = adjusted(offset);
        showLoop(context, id + "loop", loopPlane, solved, counterClockwise, DebugColor.BLUE);

        if (definition.adjustmentType == AdjustmentType.MOVE)
        {
            showMove(context, loopPlane, move, offset);
            // Move it 0.1234 in as shown (along the direction) to fit the 100T 5mm HTD belt.
            reportFeatureInfo(context, id, "Move it " ~ moveString(definition, move, offset) ~ " as shown (" ~
                    (offset > 0 * meter ? "along" : "against") ~ " the direction) to fit the " ~ attribute.name ~ ".");
        }
        else if (definition.adjustmentType == AdjustmentType.SWING)
        {
            showMove(context, loopPlane, move, offset);
            // Swing it 4.31° as shown to fit the 100T 5mm HTD belt.
            reportFeatureInfo(context, id, "Swing it " ~ moveString(definition, move, offset) ~ " as shown to fit the " ~ attribute.name ~ ".");
        }
        else
        {
            const diameter = 2 * solved[index].idlerRadius + 2 * offset;
            reportFeatureInfo(context, id, "Make the idler " ~ makeValueString(definition.unitSystem, diameter, true) ~ " across to fit the " ~ attribute.name ~ ".");
        }
    });

/**
 * The selected belt's or chain's `LoopAttribute`.
 */
function getLoop(context is Context, definition is map) returns LoopAttribute
{
    verifyNonemptyQuery(context, definition, "loop", "Select a belt or chain to tension.");
    const attribute = getAttribute(context, {
                "entity" : definition.loop,
                "name" : LOOP_ATTRIBUTE
            });
    if (attribute == undefined || !canBeLoopAttribute(attribute))
    {
        throw regenError("Select a belt or chain made by Robot belt or Robot chain (one made by an older Robot belt needs updating first).", ["loop"], definition.loop);
    }
    if (attribute.coordSystem.coordSystem == undefined)
    {
        throw regenError("A mirrored belt or chain can't be tensioned: tension the one it mirrors.", ["loop"], definition.loop);
    }
    return attribute;
}

/**
 * Which of the loop's `circles` the selected face (around it) or mate connector (at its center) is.
 */
function getAdjustIndex(context is Context, definition is map, loopPlane is Plane, circles is array) returns number
{
    verifyNonemptyQuery(context, definition, "adjust", "Select the pulley, sprocket, or idler to adjust: the belt's or chain's curved face around it, or its mate connector.");
    var center;
    // A Robot pulley's or sprocket's center is its attribute's
    var part;
    for (var name in [PULLEY_ATTRIBUTE, SPROCKET_ATTRIBUTE])
    {
        part = part ?? getAttribute(context, { "entity" : definition.adjust, "name" : name });
    }
    if (part != undefined && part.coordSystem is PersistentCoordSystem && part.coordSystem.coordSystem != undefined)
    {
        center = part.coordSystem.coordSystem.origin;
    }
    else if (isMateConnector(context, definition.adjust))
    {
        center = evMateConnector(context, { "mateConnector" : definition.adjust }).origin;
    }
    else if (!isQueryEmpty(context, definition.adjust->qEntityFilter(EntityType.BODY)))
    {
        throw regenError("Select a Robot pulley or sprocket, or the belt's or chain's face around one, or its mate connector.", ["adjust"], definition.adjust);
    }
    else
    {
        if (isQueryEmpty(context, definition.adjust->qIntersection(qOwnedByBody(definition.loop, EntityType.FACE))))
        {
            throw regenError("Select a face of the selected belt or chain.", ["adjust"], definition.adjust);
        }
        center = evSurfaceDefinition(context, { "face" : definition.adjust }).coordSystem.origin;
    }
    const location = worldToPlane(loopPlane, center);
    for (var i, circle in circles)
    {
        if (tolerantEquals(location, circle.location))
        {
            return i;
        }
    }
    throw regenError("The selection isn't around one of the belt's or chain's pulleys, sprockets, or idlers.", ["adjust"], definition.adjust);
}

/**
 * Shows the loop's path around `circles`, in `color`.
 */
function showLoop(context is Context, id is Id, loopPlane is Plane, circles is array, counterClockwise is boolean, color is DebugColor)
{
    // A guard: the path is only shown
    try silent
    {
        addDebugEntities(context, sketchLoop(context, id, loopPlane, circles, counterClockwise).path, color);
    }
    const sketches = qCreatedBy(id, EntityType.BODY);
    if (!isQueryEmpty(context, sketches))
    {
        opDeleteBodies(context, id + "delete", { "entities" : sketches });
    }
}
