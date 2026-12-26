FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/**
 * The shapes SDS's block modules are built from: outlines of lines and arcs, extruded between two heights, and cylinders.
 *
 * An outline is an array of its corners in order, each a 2D point, or an arc to one (`arcTo`); it closes itself. Heights and points are from `origin`,
 * the module's frame corner: the outside corner of its plate, where it sits on the frame. The module is in the quadrant
 * with x negative and y positive, and most outlines are symmetric across that quadrant's diagonal.
 */

/** Each of `values`, in inches. */
export function inches(values is array) returns array
{
    return mapArray(values, value => value * inch);
}

/** The shorter arc about `center` from the outline's last point to `end`. */
export function arcTo(center is Vector, end is Vector) returns map
{
    return { "center" : center, "end" : end };
}

/** The arc from the outline's last point through `through` to `end`. */
export function arcThrough(through is Vector, end is Vector) returns map
{
    return { "through" : through, "end" : end };
}

/** Its mirror image across the module's diagonal. */
export const mirrorPoint = function(point is Vector) returns Vector
    {
        return vector(-point[1], -point[0]);
    };

/** `points`, then their mirror images. */
export function withMirrored(points is array) returns array
{
    return concatenateArrays([points, mapArray(points, mirrorPoint)]);
}

/** An outline's mirror image across the module's diagonal. */
export function mirrorOutline(outline is array) returns array
{
    return mapArray(outline, function(corner)
        {
            if (corner is Vector)
            {
                return mirrorPoint(corner);
            }
            const end = mirrorPoint(corner.end);
            return corner.center == undefined ? arcThrough(mirrorPoint(corner.through), end) : arcTo(mirrorPoint(corner.center), end);
        });
}

/**
 * The outline symmetric across the module's diagonal with `half` on one side.
 * @param joints {{
 *      @field join {map} : @optional The arc joining `half`'s end to its mirror image's, without its `end`: a line, without.
 *      @field close {map} : @optional The arc joining their starts.
 * }}
 */
export function symmetricOutline(half is array, joints is map) returns array
{
    const mirrored = mirrorOutline(half);
    var outline = half;
    var joint = joints.join;
    for (var i = size(mirrored) - 1; i >= 0; i -= 1)
    {
        const end = endOf(mirrored[i]);
        outline = append(outline, joint == undefined ? end : mergeMaps(joint, { "end" : end }));
        joint = mirrored[i] is Vector ? undefined : withoutEnd(mirrored[i]);
    }
    return joints.close == undefined ? outline : append(outline, mergeMaps(joints.close, { "end" : endOf(half[0]) }));
}

/** A rectangle between two opposite corners. */
export function rectangle(corner1 is Vector, corner2 is Vector) returns array
{
    return [corner1, vector(corner2[0], corner1[1]), corner2, vector(corner1[0], corner2[1])];
}

/** Extrudes an outline from `bottom` up to `top`. */
export function extrudeOutline(context is Context, id is Id, origin is Vector, outline is array, bottom is ValueWithUnits, top is ValueWithUnits)
{
    extrudeOnPlane(context, id, planeAt(origin, bottom), top - bottom, function(sketch)
        {
            sketchOutline(sketch, outline);
        });
}

/** Extrudes a cylinder of `radius` about each of `centers` from `bottom` up to `top`. */
export function extrudeCylinders(context is Context, id is Id, origin is Vector, centers is array, radius is ValueWithUnits, bottom is ValueWithUnits, top is ValueWithUnits)
{
    extrudeOnPlane(context, id, planeAt(origin, bottom), top - bottom, function(sketch)
        {
            for (var i, center in centers)
            {
                skCircle(sketch, "circle" ~ i, { "center" : center, "radius" : radius });
            }
        });
}

/** Extrudes what `draw` sketches on `sketchPlane` by `depth` along its normal. */
export function extrudeOnPlane(context is Context, id is Id, sketchPlane is Plane, depth is ValueWithUnits, draw is function)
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
}

/** Sketches an outline's lines and arcs. */
export function sketchOutline(sketch is Sketch, outline is array)
{
    var start = endOf(outline[size(outline) - 1]);
    for (var i, corner in outline)
    {
        const end = endOf(corner);
        if (corner is map)
        {
            skArc(sketch, "side" ~ i, { "start" : start, "mid" : arcMiddle(start, corner), "end" : end });
        }
        else if (!tolerantEquals(start, end))
        {
            skLineSegment(sketch, "side" ~ i, { "start" : start, "end" : end });
        }
        start = end;
    }
}

/** The solid bodies made under `id`. */
export function solidsOf(id is Id) returns Query
{
    return qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
}

/** Cuts the solids made under `toolId` out of `targets`. */
export function subtractSolids(context is Context, id is Id, targets is Query, toolId is Id)
{
    opBoolean(context, id, {
                "tools" : solidsOf(toolId),
                "targets" : targets,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

/** Joins `solids` into one. */
export function uniteSolids(context is Context, id is Id, solids is Query)
{
    opBoolean(context, id, {
                "tools" : solids,
                "operationType" : BooleanOperationType.UNION
            });
}

/** The horizontal plane at `height`, X along the frame. */
function planeAt(origin is Vector, height is ValueWithUnits) returns Plane
{
    return plane(origin + Z_DIRECTION * height, Z_DIRECTION, X_DIRECTION);
}

function endOf(corner) returns Vector
{
    return corner is Vector ? corner : corner.end;
}

// An arc of an outline, without where it ends
function withoutEnd(arc is map) returns map
{
    return arc.center == undefined ? { "through" : arc.through } : { "center" : arc.center };
}

function arcMiddle(start is Vector, arc is map) returns Vector
{
    if (arc.through != undefined)
    {
        return arc.through;
    }
    return arc.center + normalize(start + arc.end - 2 * arc.center) * norm(start - arc.center);
}
