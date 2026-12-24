FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/** A 4 in. square plate, 1/4 in. thick, on the Top plane, with a 1.125 in. bore through its middle, picked by its top edge. */
export function scene(context is Context, id is Id) returns map
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skRectangle(sketch, "plate", { "firstCorner" : vector(-2, -2) * inch, "secondCorner" : vector(2, 2) * inch });
    skCircle(sketch, "bore", { "center" : vector(0, 0) * inch, "radius" : 1.125 * inch / 2 });
    skSolve(sketch);
    opExtrude(context, id + "plate", {
                "entities" : qSketchRegion(id + "sketch", true),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : 0.25 * inch
            });
    return { "bearingEdge" : qCapEntity(id + "plate", CapType.END, EntityType.FACE)->qAdjacent(AdjacencyType.EDGE, EntityType.EDGE)->qGeometry(GeometryType.CIRCLE) };
}
