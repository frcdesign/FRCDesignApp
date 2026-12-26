FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/** A shaft, a bearing and its housing sketched touching, each revolved into a part of its own. */
export function scene(context is Context, id is Id) returns map
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : plane(vector(0, 0, 0) * inch, -Y_DIRECTION, X_DIRECTION) });
    for (var i, region in [[0, 0.5, 0.9], [0.5, 1, 0.4], [1, 1.5, 0.6]])
    {
        skRectangle(sketch, "region" ~ i, { "firstCorner" : vector(region[0], 0) * inch, "secondCorner" : vector(region[1], region[2]) * inch });
    }
    skSolve(sketch);
    return {
            "entities" : qSketchRegion(id + "sketch"),
            "axis" : sketchEntityQuery(id + "sketch", EntityType.EDGE, "region0.left"),
            "fullRevolve" : false,
            // Open toward the viewer
            "angle" : 270 * degree
        };
}
