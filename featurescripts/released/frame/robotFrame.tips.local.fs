FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/robotProperties.fs", version : "");

/**
 * What FRCDesignApp's tips on Robot frame show it on (see scripts/featurescript-tips.ts, which marks what's selected).
 */

/** An edge a frame runs along. */
export function edgeScene(context is Context, id is Id) returns map
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skLineSegment(sketch, "edge", { "start" : vector(0, 0) * inch, "end" : vector(3.5, 0) * inch });
    skSolve(sketch);
    return { "edge" : sketchEntityQuery(id + "sketch", EntityType.EDGE, "edge") };
}

/** A block's top face, which a frame lies on. */
export function faceScene(context is Context, id is Id) returns map
{
    fCuboid(context, id + "block", { "corner1" : vector(0, -1.5, -0.75) * inch, "corner2" : vector(4, 1.5, 0) * inch });
    const face = qCreatedBy(id + "block", EntityType.FACE)->qContainsPoint(vector(2, 0, 0) * inch);
    setProperty(context, { "entities" : face, "propertyType" : PropertyType.APPEARANCE, "value" : color(1, 0.7, 0.4) });
    return { "face" : face };
}

/** Two plates, each with a hole a frame runs between. */
export function holesScene(context is Context, id is Id) returns map
{
    fCuboid(context, id + "start", { "corner1" : vector(0, -1, -0.25) * inch, "corner2" : vector(1, 1, 0) * inch });
    fCuboid(context, id + "end", { "corner1" : vector(3, -1, -0.25) * inch, "corner2" : vector(4, 1, 0) * inch });
    const holes = mapArray([0.5, 3.5], function(x)
        {
            const holeId = id + ("hole" ~ round(x));
            fCylinder(context, holeId, { "bottomCenter" : vector(x, 0, -1) * inch, "topCenter" : vector(x, 0, 1) * inch, "radius" : 0.1 * inch });
            const target = id + (x < 1 ? "start" : "end");
            opBoolean(context, holeId + "cut", {
                        "tools" : qCreatedBy(holeId, EntityType.BODY),
                        "targets" : qCreatedBy(target, EntityType.BODY),
                        "operationType" : BooleanOperationType.SUBTRACTION
                    });
            return qCreatedBy(target, EntityType.BODY)->qOwnedByBody(EntityType.EDGE)->qGeometry(GeometryType.CIRCLE)->qFarthestAlong(Z_DIRECTION);
        });
    return { "startHole" : holes[0], "endHole" : holes[1] };
}

/** A sketch point a frame is extruded from, along X. */
export function pointScene(context is Context, id is Id) returns map
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(vector(0, 0, 0) * inch, X_DIRECTION, Y_DIRECTION) });
    skPoint(sketch, "point", { "position" : vector(0, 0) * inch });
    skSolve(sketch);
    return { "location" : sketchEntityQuery(id + "sketch", EntityType.VERTEX, "point") };
}

/** A bracket on top of a 1 in. tall frame `length` inches long, with two holes near each of its ends. */
export function tiedBracket(context is Context, id is Id, length is number)
{
    fCuboid(context, id + "bracket", { "corner1" : vector(0.7, -0.3, 0.5) * inch, "corner2" : vector(length - 0.7, 0.3, 0.625) * inch });
    const bracket = qCreatedBy(id + "bracket", EntityType.BODY);
    setProperty(context, { "entities" : bracket, "propertyType" : PropertyType.APPEARANCE, "value" : color(0.71, 0.64, 1) });
}
