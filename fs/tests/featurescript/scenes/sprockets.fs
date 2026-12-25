FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/** Two points 10 in. apart in a sketch on the Top plane, for a simple Robot chain's sprockets. */
export function scene(context is Context, id is Id) returns map
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skPoint(sketch, "one", { "position" : vector(0, 0) * inch });
    skPoint(sketch, "two", { "position" : vector(10, 0) * inch });
    skSolve(sketch);
    return {
            "sprocketOneLocation" : sketchEntityQuery(id + "sketch", EntityType.VERTEX, "one"),
            "sprocketTwoLocation" : sketchEntityQuery(id + "sketch", EntityType.VERTEX, "two")
        };
}
