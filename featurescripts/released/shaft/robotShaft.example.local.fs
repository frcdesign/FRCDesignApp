FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/** A 3 in. length of 1/2 in. hex shaft, lying down. */
export function scene(context is Context, id is Id) returns map
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : YZ_PLANE });
    skPoint(sketch, "point", { "position" : vector(0, 0) * inch });
    skSolve(sketch);
    return { "location" : sketchEntityQuery(id + "sketch", EntityType.VERTEX, "point"), "depth" : 3 * inch };
}
