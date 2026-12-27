FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
// Also exports the specs a module marks its holes with
export import(path : "core/tappedHole.fs", version : "");
import(path : "blockMotors/blockMotor.fs", version : "");

/**
 * What WCP's block modules are built from: outlines extruded between two heights, cylinders, motors and a wheel.
 *
 * A module is drawn once, for one hand, in its own coordinates, and placed by its `frame`. An outline is its corners in
 * order, each a 2D point or an arc to one (`arcTo`), and closes itself.
 */

export const WCP_TAP_DIAMETER = TAPPED_HOLE_10_32.holeDiameter;
// Past any motor's shaft
const SHAFT_CUT_SIZE = 1 * inch;
export const WCP_CLEARANCE_DIAMETER = 0.196 * inch;
export const WCP_CLEARANCE_HOLE = mergeMaps(CLEARANCE_HOLE_10, { "holeDiameter" : WCP_CLEARANCE_DIAMETER });

/**
 * Where a module's coordinates are in its Part Studio.
 * @param definition {{
 *      @field mirrored {boolean} : Across the module's diagonal, y = -x.
 *      @field offset {Vector} : @optional What it's moved by, once mirrored.
 * }}
 */
export function moduleFrame(definition is map) returns map
{
    return mergeMaps(definition, { "offset" : definition.offset == undefined ? vector(0, 0) * inch : definition.offset });
}

/** `point`'s mirror image across y = -x. */
export const acrossDiagonal = function(point is Vector) returns Vector
    {
        return vector(-point[1], -point[0]);
    };

/** `points`, then their mirror images. */
export function withMirrorImages(points is array) returns array
{
    return concatenateArrays([points, mapArray(points, acrossDiagonal)]);
}

/** The point of a circle nearest `point`. Parts cut round one circle need theirs exactly on it to join. */
export function pointOnCircle(center is Vector, radius is ValueWithUnits, point is Vector) returns Vector
{
    return center + normalize(point - center) * radius;
}

/** The shorter arc about `center`, from the outline's last corner to `end`. */
export function arcTo(center is Vector, end is Vector) returns map
{
    return { "center" : center, "end" : end };
}

/**
 * The outline along `side`, then back along `farSide`'s mirror image across y = -x.
 * @param centers {{
 *      @field far {Vector} : @optional The center of the arc between the sides' ends. A line joins them without.
 *      @field near {Vector} : @optional The center of the arc between their starts.
 * }}
 */
export function joinSides(side is array, farSide is array, centers is map) returns array
{
    var outline = side;
    var center = centers.far;
    for (var i = size(farSide) - 1; i >= 0; i -= 1)
    {
        const corner = farSide[i];
        outline = append(outline, cornerTo(center, acrossDiagonal(endOf(corner))));
        center = corner is map ? acrossDiagonal(corner.center) : undefined;
    }
    return centers.near == undefined ? outline : append(outline, arcTo(centers.near, endOf(side[0])));
}

/** The direction out of the line tangent to two circles, along it from the first to the second, on its right. */
export function tangentDirection(center1 is Vector, radius1 is ValueWithUnits, center2 is Vector, radius2 is ValueWithUnits) returns Vector
{
    const between = center2 - center1;
    const distance = norm(between);
    const along = between / distance;
    const lean = (radius1 - radius2) / distance;
    return along * lean + vector(along[1], -along[0]) * sqrt(1 - lean ^ 2);
}

/** Extrudes an outline from `bottom` up to `top`. */
export function extrudeOutline(context is Context, id is Id, frame is map, outline is array, bottom is ValueWithUnits, top is ValueWithUnits) returns Query
{
    return extrudeSketch(context, id, plane(Z_DIRECTION * bottom, Z_DIRECTION, X_DIRECTION), top - bottom, function(sketch)
        {
            var start = placed(frame, endOf(outline[size(outline) - 1]));
            for (var i, corner in outline)
            {
                const end = placed(frame, endOf(corner));
                if (corner is map)
                {
                    const center = placed(frame, corner.center);
                    const middle = center + normalize(start + end - 2 * center) * norm(start - center);
                    skArc(sketch, "side" ~ i, { "start" : start, "mid" : middle, "end" : end });
                }
                else if (!tolerantEquals(start, end))
                {
                    skLineSegment(sketch, "side" ~ i, { "start" : start, "end" : end });
                }
                start = end;
            }
        });
}

/** Extrudes a cylinder about each of `centers` from `bottom` up to `top`. */
export function extrudeCylinders(context is Context, id is Id, frame is map, centers is array, diameter is ValueWithUnits, bottom is ValueWithUnits, top is ValueWithUnits) returns Query
{
    return extrudeSketch(context, id, plane(Z_DIRECTION * bottom, Z_DIRECTION, X_DIRECTION), top - bottom, function(sketch)
        {
            for (var i, center in centers)
            {
                skCircle(sketch, "circle" ~ i, { "center" : placed(frame, center), "radius" : diameter / 2 });
            }
        });
}

/** Cuts a hole at each of `centers` from `bottom` up to `top`. */
export function cutHoles(context is Context, id is Id, frame is map, body is Query, centers is array, diameter is ValueWithUnits, bottom is ValueWithUnits, top is ValueWithUnits)
{
    subtract(context, id + "cut", body, extrudeCylinders(context, id, frame, centers, diameter, bottom, top));
}

/** The holes at `centers` up from `bottom` to `top`, for `finishModule` to mark. */
export function holesThrough(frame is map, centers is array, bottom is ValueWithUnits, top is ValueWithUnits) returns array
{
    return mapArray(centers, center => { "start" : at(placed(frame, center), bottom), "direction" : Z_DIRECTION, "length" : top - bottom });
}

/** The holes at `centers` down from `top`, `depth` deep, for `finishModule` to mark. */
export function holesDownFrom(frame is map, centers is array, top is ValueWithUnits, depth is ValueWithUnits) returns array
{
    return mapArray(centers, center => { "start" : at(placed(frame, center), top), "direction" : -Z_DIRECTION, "length" : depth, "blind" : true });
}

/**
 * The plane across an axle through `axis` pointing along `direction`, `distance` along it: its X is horizontal, and its
 * Y is up.
 */
export function axlePlane(frame is map, axis is Vector, direction is Vector, distance is ValueWithUnits) returns Plane
{
    const normal = placedDirection(frame, direction);
    return plane(at(placed(frame, axis), 0 * inch) + normal * distance, normal, cross(Z_DIRECTION, normal));
}

/** Extrudes what `draw` sketches on `sketchPlane` by `depth` along its normal. */
export function extrudeSketch(context is Context, id is Id, sketchPlane is Plane, depth is ValueWithUnits, draw is function) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : sketchPlane });
    draw(sketch);
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch"),
                "direction" : sketchPlane.normal,
                "endBound" : BoundingType.BLIND,
                "endDepth" : depth
            });
    return qCreatedBy(id + "extrude", EntityType.BODY);
}

/**
 * Adds a motor.
 * @param motor {{
 *      @field motorType {BlockMotorType}
 *      @field center {Vector}
 *      @field height {ValueWithUnits} : Its mounting face's.
 *      @field shaftUp {boolean}
 *      @field bump {Vector} : The direction a Kraken's bump faces.
 *      @field shaftTop {ValueWithUnits} : @optional Where to cut its shaft off.
 *      @field pinion {map} : @optional `buildBlockMotor`'s, on a shaft with its spacer.
 * }}
 */
export function addMotor(context is Context, id is Id, frame is map, motor is map)
{
    const body = buildBlockMotor(context, id + "motor", {
                "motor" : motor.motorType,
                "powerpoleBoard" : false,
                "spacer" : motor.pinion != undefined,
                "pinion" : motor.pinion
            });
    const seat = coordSystem(at(placed(frame, motor.center), motor.height), placedDirection(frame, motor.bump), motor.shaftUp ? Z_DIRECTION : -Z_DIRECTION);
    opTransform(context, id + "place", { "bodies" : body, "transform" : toWorld(seat) });
    if (motor.shaftTop != undefined)
    {
        cutHoles(context, id + "shorten", frame, body, [motor.center], SHAFT_CUT_SIZE, motor.shaftTop, motor.shaftTop + SHAFT_CUT_SIZE);
    }
}

/** Joins every solid made under `id` into one. */
export function uniteAll(context is Context, id is Id, operation is string)
{
    opBoolean(context, id + operation, {
                "tools" : solidsOf(id),
                "operationType" : BooleanOperationType.UNION
            });
}

export function subtract(context is Context, id is Id, targets is Query, tools is Query)
{
    opBoolean(context, id, { "tools" : tools, "targets" : targets, "operationType" : BooleanOperationType.SUBTRACTION });
}

/** The solids made under `id`. */
export function solidsOf(id is Id) returns Query
{
    return qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
}

/**
 * Adds a module's mate connectors and properties, and marks its mounting holes.
 * @param definition {{
 *      @field name {string}
 *      @field url {string} : The page selling it.
 *      @field mount {map} : Where the frame's tube sits on it: its `point` {Vector}, `height` {ValueWithUnits}, and
 *          `normal` {Vector}, out of the module. Its X is along the tube.
 *      @field holeGroups {array} : The holes a team mounts to: maps of `holes` and their `spec`, as `markHolesAt` takes them.
 * }}
 */
export function finishModule(context is Context, id is Id, frame is map, definition is map)
{
    const body = solidsOf(id);
    const mount = definition.mount;
    opMateConnector(context, id + "frameMateConnector", {
                "coordSystem" : coordSystem(at(placed(frame, mount.point), mount.height), placedDirection(frame, vector(0, 1)), mount.normal),
                "owner" : body
            });
    opMateConnector(context, id + "mateConnector", {
                "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                "owner" : body
            });
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    for (var i, group in definition.holeGroups)
    {
        markHolesAt(context, id + ("mountingHoles" ~ i), body, group.holes, group.spec);
    }

    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : definition.name });
    setDescription(context, body, definition);
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : "West Coast Products" });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : ALUMINUM });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : BLACK });
}

function cornerTo(center, end is Vector)
{
    return center == undefined ? end : arcTo(center, end);
}

function endOf(corner) returns Vector
{
    return corner is map ? corner.end : corner;
}

function placed(frame is map, point is Vector) returns Vector
{
    return (frame.mirrored ? acrossDiagonal(point) : point) + frame.offset;
}

function placedDirection(frame is map, direction is Vector) returns Vector
{
    const turned = frame.mirrored ? acrossDiagonal(direction) : direction;
    return normalize(vector(turned[0], turned[1], 0));
}

function at(point is Vector, height is ValueWithUnits) returns Vector
{
    return vector(point[0], point[1], height);
}
