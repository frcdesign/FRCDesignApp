FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/** A cylinder added to a plate, as a boss. */
export function scene(context is Context, id is Id) returns map
{
    fCuboid(context, id + "plate", { "corner1" : vector(-1, -1, -0.25) * inch, "corner2" : vector(1, 1, 0) * inch });
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skPoint(sketch, "point", { "position" : vector(0, 0) * inch });
    skSolve(sketch);
    return {
            "operationType" : NewBodyOperationType.ADD,
            "location" : sketchEntityQuery(id + "sketch", EntityType.VERTEX, "point"),
            "diameter" : 1 * inch,
            "depth" : 0.75 * inch,
            "booleanScope" : qCreatedBy(id + "plate", EntityType.BODY)
        };
}
