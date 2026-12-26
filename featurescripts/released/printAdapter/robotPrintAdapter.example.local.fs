FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/** A 3D printed roller hub, cut for an adapter and the shaft through it. */
export function scene(context is Context, id is Id) returns map
{
    fCylinder(context, id + "hub", { "bottomCenter" : vector(0, 0, -1) * inch, "topCenter" : vector(0, 0, 0) * inch, "radius" : 1 * inch });
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skPoint(sketch, "point", { "position" : vector(0, 0) * inch });
    skSolve(sketch);
    return {
            "location" : sketchEntityQuery(id + "sketch", EntityType.VERTEX, "point"),
            "scope" : qCreatedBy(id + "hub", EntityType.BODY),
            "addBore" : true
        };
}
