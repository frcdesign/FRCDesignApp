FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/** A 12 in. line in a sketch on the Top plane, for Robot frame's edge. */
export function scene(context is Context, id is Id) returns map
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skLineSegment(sketch, "line", { "start" : vector(0, 0) * inch, "end" : vector(12, 0) * inch });
    skSolve(sketch);
    return { "edge" : sketchEntityQuery(id + "sketch", EntityType.EDGE, "line") };
}
