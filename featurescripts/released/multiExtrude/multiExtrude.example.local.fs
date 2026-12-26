FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/** Three sketch regions side by side, each a part of its own. */
export function scene(context is Context, id is Id) returns map
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    for (var i, x in [0, 1, 2])
    {
        skRectangle(sketch, "region" ~ i, { "firstCorner" : vector(x, 0) * inch, "secondCorner" : vector(x + 1, 2) * inch });
    }
    skSolve(sketch);
    return { "entities" : qSketchRegion(id + "sketch"), "depth" : 0.75 * inch };
}
