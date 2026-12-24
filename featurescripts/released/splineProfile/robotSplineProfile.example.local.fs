FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "released/splineProfile/robotSplineProfile.fs", version : "");

/** A MAXSpline cut through a round hub. */
export function scene(context is Context, id is Id) returns map
{
    fCylinder(context, id + "hub", { "bottomCenter" : vector(0, 0, 0) * inch, "topCenter" : vector(0, 0, 0.5) * inch, "radius" : 1 * inch });
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skPoint(sketch, "point", { "position" : vector(0, 0) * inch });
    skSolve(sketch);
    return {
            "operationType" : NewBodyOperationType.REMOVE,
            "location" : sketchEntityQuery(id + "sketch", EntityType.VERTEX, "point"),
            "endBound" : BoundingType.THROUGH_ALL,
            "booleanScope" : qCreatedBy(id + "hub", EntityType.BODY)
        };
}
