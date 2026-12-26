FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/location.fs", version : "");
import(path : "core/loop.fs", version : "");
import(path : "core/unitSystemDisplay.fs", version : "");

/**
 * Moving one of a belt's or chain's pulleys, sprockets, or idlers (see `core/loop.fs`) to tension it: along a direction,
 * or on a swing arm, around a pivot: Robot belt's Move a pulley to fit, and Robot chain's Move a sprocket to fit. The one
 * of their array's items clicked moves: its hidden `isMoved`, on the item so it's still that one when they're reordered.
 */

/**
 * How the one chosen moves to fit.
 */
export enum LoopMovement
{
    annotation { "Name" : "Slide" }
    SLIDE,
    annotation { "Name" : "Swing arm" }
    SWING_ARM
}

/**
 * Whether the one to move is being clicked (`selectingMoved`), and whether there's one (`hasMoved`): set with the items'
 * `isMoved`, as predicates can't search an array.
 */
export predicate loopMoveStatePredicate(definition is map)
{
    annotation { "Name" : "Selecting moved", "UIHint" : ["ALWAYS_HIDDEN"] }
    definition.selectingMoved is boolean;

    annotation { "Name" : "Has moved", "UIHint" : ["ALWAYS_HIDDEN"] }
    definition.hasMoved is boolean;
}

/**
 * How the one chosen moves, once it's chosen.
 */
export predicate loopMovementPredicate(definition is map)
{
    if (definition.hasMoved && !definition.selectingMoved)
    {
        annotation { "Name" : "Movement type", "UIHint" : ["SHOW_LABEL", "REMEMBER_PREVIOUS_VALUE"] }
        definition.loopMovement is LoopMovement;

        if (definition.loopMovement == LoopMovement.SLIDE)
        {
            annotation { "Name" : "Direction", "Filter" : QueryFilterCompound.ALLOWS_DIRECTION, "MaxNumberOfPicks" : 1 }
            definition.moveDirection is Query;
        }
        else
        {
            annotation {
                        "Name" : "Pivot",
                        "Filter" : EntityType.VERTEX || BodyType.MATE_CONNECTOR || (EntityType.EDGE && GeometryType.CIRCLE) || (EntityType.FACE && GeometryType.CYLINDER),
                        "MaxNumberOfPicks" : 1
                    }
            definition.movePivot is Query;
        }
    }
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
function slideMove(context is Context, definition is map, loopPlane is Plane, location is Vector) returns map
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
function swingMove(context is Context, definition is map, loopPlane is Plane, location is Vector) returns map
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
function moveString(definition is map, move is map, offset is ValueWithUnits) returns string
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
function showMove(context is Context, loopPlane is Plane, move is map, offset is ValueWithUnits)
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

const SELECT_MOVED_MANIPULATOR = "selectMovedManipulator";

/**
 * A point at each circle's center, to click the one to move.
 */
export function addSelectMovedManipulator(context is Context, id is Id, loopPlane is Plane, circles is array)
{
    addManipulators(context, id, {
                (SELECT_MOVED_MANIPULATOR) : togglePointsManipulator({
                        "points" : mapArray(circles, circle => planeToWorld(loopPlane, circle.location)),
                        "selectedIndices" : [],
                        "suppressedIndices" : []
                    })
            });
}

/**
 * The definition with the item of its array `arrayName` at `index` the one to move, or none for `undefined`.
 */
function setMoved(definition is map, arrayName is string, index) returns map
{
    for (var i, _ in definition[arrayName])
    {
        definition[arrayName][i].isMoved = i == index;
    }
    definition.hasMoved = index != undefined;
    definition.selectingMoved = false;
    return definition;
}

/**
 * Chooses the item of `arrayName` whose point's clicked.
 */
export function selectMovedManipulatorChange(definition is map, arrayName is string, newManipulators is map) returns map
{
    const points = newManipulators[SELECT_MOVED_MANIPULATOR];
    if (points == undefined || points.selectedIndices == [])
    {
        return definition;
    }
    return setMoved(definition, arrayName, points.selectedIndices[0]);
}

/**
 * Editing logic: the `selectMoved` button starts choosing the item of `arrayName` to move, and `clearMoved` moves none.
 */
export function selectMovedEditLogic(definition is map, arrayName is string, clickedButton is string) returns map
{
    if (clickedButton == "clearMoved")
    {
        return setMoved(definition, arrayName, undefined);
    }
    if (clickedButton == "selectMoved")
    {
        definition.selectingMoved = true;
    }
    // It may have been deleted
    definition.hasMoved = any(definition[arrayName], item => item.isMoved);
    return definition;
}

/**
 * Where the item of `arrayName` to move goes: along its Direction, or around its Pivot, as far as makes the path around
 * `circles` as long as it should be, nearest where it's selected. How far is reported as info, with an arrow from where
 * it's selected, and its circle where it's moved to.
 *
 * @param loop {{
 *      @field plane {Plane} : The belt's or chain's.
 *      @field circles {array} : Its `BoundaryCircle`s, where they're selected, each `arrayName`'s item's.
 *      @field length {ValueWithUnits} : The length its path should be.
 *      @field name {string} : What it is, for messages: "belt".
 *      @field itemName {string} : What moves, for messages: "pulley".
 *      @field note {string} : @optional Added to the info.
 * }}
 */
export function moveToFit(context is Context, id is Id, definition is map, arrayName is string, loop is map) returns Vector
{
    const index = indexOf(mapArray(definition[arrayName], item => item.isMoved), true);
    const start = loop.circles[index].location;
    const swings = definition.loopMovement == LoopMovement.SWING_ARM;
    const move = swings ? swingMove(context, definition, loop.plane, start) : slideMove(context, definition, loop.plane, start);

    // How much longer the path is than it should be, with it moved `offset`
    const tooLongBy = function(offset is ValueWithUnits)
        {
            const location = move.locationAt(offset);
            if (location == undefined)
            {
                return undefined;
            }
            var moved = loop.circles;
            moved[index].location = location;
            const pathLength = tryLoopLength(moved, loopCounterClockwise(moved));
            return pathLength == undefined ? undefined : pathLength - loop.length;
        };
    const offset = nearestRoot(tooLongBy, 0.1 * millimeter, TOLERANCE.zeroLength * meter, move.maxStep);
    if (offset == undefined)
    {
        const parameterName = swings ? "movePivot" : "moveDirection";
        // Show them where they're selected
        const entities = qUnion([definition[parameterName], sketchCircles(context, id + "errorCircles", loop.plane, loop.circles)]);
        if (swings)
        {
            throw regenError("Swinging the " ~ loop.itemName ~ " around the pivot doesn't make the " ~ loop.name ~ " fit: try another pivot, or another " ~ loop.name ~ ".",
                [parameterName], entities);
        }
        throw regenError("Moving the " ~ loop.itemName ~ " that way doesn't make the " ~ loop.name ~ " fit: try another direction, or another " ~ loop.name ~ ".",
            [parameterName], entities);
    }

    const end = move.locationAt(offset);
    const note = loop.note ?? "";
    if (withinDisplayPrecision(definition, abs(offset), 0 * meter, true))
    {
        reportFeatureInfo(context, id, "The " ~ loop.itemName ~ " fits the " ~ loop.name ~ "." ~ note);
        return end;
    }
    showMove(context, loop.plane, move, offset);
    const movedCircle = { "location" : end, "radius" : loop.circles[index].radius };
    addDebugEntities(context, sketchCircles(context, id + "moved", loop.plane, [movedCircle]), DebugColor.GREEN);
    opDeleteBodies(context, id + "deleteMoved", { "entities" : qCreatedBy(id + "moved", EntityType.BODY) });
    // The pulley moves 0.1234 in as shown to fit the belt.
    reportFeatureInfo(context, id, "The " ~ loop.itemName ~ " " ~ (swings ? "swings" : "moves") ~ " " ~ moveString(definition, move, offset) ~
            " as shown to fit the " ~ loop.name ~ "." ~ note);
    return end;
}
