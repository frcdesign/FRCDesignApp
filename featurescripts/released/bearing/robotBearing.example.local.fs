FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "released/bearing/robotBearing.fs", version : "");

/** A plate counterbored for one flanged bearing, with the bearing previewed in it. */
export function scene(context is Context, id is Id) returns map
{
    fCuboid(context, id + "plate", { "corner1" : vector(-1, -1, -0.25) * inch, "corner2" : vector(1, 1, 0) * inch });
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skPoint(sketch, "point", { "position" : vector(0, 0) * inch });
    skSolve(sketch);
    return {
            "boreStyle" : BoreStyle.COUNTERBORE,
            "locations" : sketchEntityQuery(id + "sketch", EntityType.VERTEX, "point"),
            "scope" : qCreatedBy(id + "plate", EntityType.BODY),
            "showPreview" : true
        };
}
