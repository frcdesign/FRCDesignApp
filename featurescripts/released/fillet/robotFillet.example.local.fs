FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/** A plate whose pocket has room for a square corner in each of its corners. */
export function scene(context is Context, id is Id) returns map
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skRectangle(sketch, "plate", { "firstCorner" : vector(-1.5, -1.25) * inch, "secondCorner" : vector(1.5, 1.25) * inch });
    skRectangle(sketch, "pocket", { "firstCorner" : vector(-0.9, -0.65) * inch, "secondCorner" : vector(0.9, 0.65) * inch });
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch", true),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : 0.25 * inch
            });
    return { "entities" : qNonCapEntity(id + "extrude", EntityType.EDGE)->qEdgeConvexityTypeFilter(EdgeConvexityType.CONCAVE) };
}
