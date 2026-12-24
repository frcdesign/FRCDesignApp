FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/location.fs", version : "");
import(path : "core/unitSystemDisplay.fs", version : "");

/**
 * Moving one of a belt's or chain's pulleys, sprockets, or idlers (see `core/loop.fs`) to tension it: along a direction,
 * or on a swing arm, around a pivot. Robot belt and Robot tensioner use it.
 */

/**
 * What one slides along.
 */
export predicate moveDirectionPredicate(definition is map)
{
    annotation { "Name" : "Direction", "Filter" : QueryFilterCompound.ALLOWS_DIRECTION, "MaxNumberOfPicks" : 1 }
    definition.moveDirection is Query;
}

/**
 * What a swing arm turns around.
 */
export predicate movePivotPredicate(definition is map)
{
    annotation {
                "Name" : "Pivot",
                "Filter" : EntityType.VERTEX || BodyType.MATE_CONNECTOR || (EntityType.EDGE && GeometryType.CIRCLE) || (EntityType.FACE && GeometryType.CYLINDER),
                "MaxNumberOfPicks" : 1
            }
    definition.movePivot is Query;
}

/**
 * The move of what's at `location` (in `loopPlane`) along Direction.
 *
 * @returns {{
 *      @field locationAt {function} : Where it is, moved a length: `undefined` for one it can't be moved.
 *      @field maxStep {ValueWithUnits} : The most to step by to not miss where it fits (for `nearestRoot`).
 *      @field pivot {Vector} : @optional What a swing arm turns around, in `loopPlane`.
 * }}
 */
export function slideMove(context is Context, definition is map, loopPlane is Plane, location is Vector) returns map
{
    verifyNonemptyQuery(context, definition, "moveDirection", "Select a direction to move it in.");
    const worldDirection = extractDirection(context, definition.moveDirection);
    if (worldDirection == undefined)
    {
        throw regenError("Select an edge, axis, or face to move it along (or a face to move it out of).", ["moveDirection"], definition.moveDirection);
    }
    const inPlane = worldToPlane(loopPlane, loopPlane.origin + worldDirection * meter) / meter;
    if (tolerantEqualsZero(norm(inPlane)))
    {
        throw regenError("The direction can't be across the belt or chain: it has to move in its plane.", ["moveDirection"], definition.moveDirection);
    }
    const direction = normalize(inPlane);
    return {
            "locationAt" : function(offset is ValueWithUnits)
                {
                    return location + direction * offset;
                },
            "maxStep" : inf * meter
        };
}

/**
 * The move of what's at `location` (in `loopPlane`) on a swing arm around Pivot, as `slideMove`'s: its lengths are along
 * its arc, counter clockwise around the plane's normal, up to half way around.
 */
export function swingMove(context is Context, definition is map, loopPlane is Plane, location is Vector) returns map
{
    verifyNonemptyQuery(context, definition, "movePivot", "Select what the swing arm turns around.");
    const pivotPlane = selectionPlane(context, definition.movePivot);
    if (pivotPlane == undefined)
    {
        throw regenError("Select a point, mate connector, circle, or cylinder for the pivot.", ["movePivot"], definition.movePivot);
    }
    const pivot = worldToPlane(loopPlane, pivotPlane.origin);
    const arm = location - pivot;
    const armLength = norm(arm);
    if (tolerantEqualsZero(armLength))
    {
        throw regenError("The pivot can't be at the center of what it moves.", ["movePivot"], definition.movePivot);
    }
    return {
            "locationAt" : function(offset is ValueWithUnits)
                {
                    const angle = offset / armLength * radian;
                    if (abs(angle) > PI * radian)
                    {
                        return undefined;
                    }
                    return pivot + cos(angle) * arm + sin(angle) * vector(-arm[1], arm[0]);
                },
            "maxStep" : armLength * (5 * degree / radian),
            "pivot" : pivot
        };
}

/**
 * How far a move of `offset` is, for messages: a swing arm's in degrees.
 */
export function moveString(definition is map, move is map, offset is ValueWithUnits) returns string
{
    if (move.pivot == undefined)
    {
        return makeValueString(definition.unitSystem, abs(offset), true);
    }
    const armLength = norm(move.locationAt(0 * meter) - move.pivot);
    return roundToPrecision(abs(offset) / armLength * radian / degree, 2) ~ "°";
}

/**
 * Shows an arrow from where it is to where a move of `offset` puts it, and a swing arm's line to each.
 */
export function showMove(context is Context, loopPlane is Plane, move is map, offset is ValueWithUnits)
{
    const start = planeToWorld(loopPlane, move.locationAt(0 * meter));
    const end = planeToWorld(loopPlane, move.locationAt(offset));
    if (tolerantEquals(start, end))
    {
        return;
    }
    addDebugArrow(context, start, end, norm(end - start) * 0.2, DebugColor.GREEN);
    if (move.pivot != undefined)
    {
        const pivot = planeToWorld(loopPlane, move.pivot);
        addDebugLine(context, pivot, start, DebugColor.ORANGE);
        addDebugLine(context, pivot, end, DebugColor.GREEN);
    }
}
