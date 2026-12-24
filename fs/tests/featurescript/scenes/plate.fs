FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/** A 4 in. square plate, 1/2 in. thick, with a sketch point in the middle of its top, for a bearing or bushing's bore. */
export function scene(context is Context, id is Id) returns map
{
    fCuboid(context, id + "plate", { "corner1" : vector(-2, -2, -0.5) * inch, "corner2" : vector(2, 2, 0) * inch });
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skPoint(sketch, "point", { "position" : vector(0, 0) * inch });
    skSolve(sketch);
    return { "locations" : sketchEntityQuery(id + "sketch", EntityType.VERTEX, "point") };
}
