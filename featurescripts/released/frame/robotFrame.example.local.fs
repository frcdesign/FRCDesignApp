FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/** A 6 in. length of 2x1 tube along a sketched edge. */
export function scene(context is Context, id is Id) returns map
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skLineSegment(sketch, "edge", { "start" : vector(0, 0) * inch, "end" : vector(6, 0) * inch });
    skSolve(sketch);
    return {
            "edge" : sketchEntityQuery(id + "sketch", EntityType.EDGE, "edge"),
            "colorTiedHoles" : false,
            "showTiedHoles" : false
        };
}
