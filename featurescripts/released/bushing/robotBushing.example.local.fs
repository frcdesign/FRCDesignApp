FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/** A plate bored for one flanged bushing, with the bushing previewed in it. */
export function scene(context is Context, id is Id) returns map
{
    fCuboid(context, id + "plate", { "corner1" : vector(-0.75, -0.75, -0.25) * inch, "corner2" : vector(0.75, 0.75, 0) * inch });
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skPoint(sketch, "point", { "position" : vector(0, 0) * inch });
    skSolve(sketch);
    return {
            "locations" : sketchEntityQuery(id + "sketch", EntityType.VERTEX, "point"),
            "scope" : qCreatedBy(id + "plate", EntityType.BODY),
            // The preview shows it instead, as Robot bearing's does
            "autoAssemblyBody" : false,
            "showPreview" : true
        };
}
