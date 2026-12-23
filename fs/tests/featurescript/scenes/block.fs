FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/** A 1 in. cube on the Top plane, with a sketch point in the middle of its bottom, for a feature that cuts it there. */
export function scene(context is Context, id is Id) returns map
{
    fCuboid(context, id + "block", { "corner1" : vector(-0.5, -0.5, 0) * inch, "corner2" : vector(0.5, 0.5, 1) * inch });
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skPoint(sketch, "point", { "position" : vector(0, 0) * inch });
    skSolve(sketch);
    return {
            "location" : sketchEntityQuery(id + "sketch", EntityType.VERTEX, "point"),
            "booleanScope" : qCreatedBy(id + "block", EntityType.BODY)
        };
}
