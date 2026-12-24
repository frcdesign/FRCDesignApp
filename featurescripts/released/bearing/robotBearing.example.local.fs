FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "released/bearing/robotBearing.fs", version : "");

/** A gearbox plate, counterbored for a flanged bearing on each of its three shafts. */
export function scene(context is Context, id is Id) returns map
{
    const plate = newSketchOnPlane(context, id + "plate", { "sketchPlane" : XY_PLANE });
    skCircle(plate, "left", { "center" : vector(-2, 0) * inch, "radius" : 1 * inch });
    skCircle(plate, "right", { "center" : vector(2, 0) * inch, "radius" : 1 * inch });
    skRectangle(plate, "middle", { "firstCorner" : vector(-2, -1) * inch, "secondCorner" : vector(2, 1) * inch });
    skSolve(plate);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "plate"),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : 0.25 * inch
            });

    const shafts = newSketchOnPlane(context, id + "shafts", { "sketchPlane" : plane(vector(0, 0, 0.25) * inch, Z_DIRECTION) });
    for (var i, x in [-2, 0, 2])
    {
        skPoint(shafts, "shaft" ~ i, { "position" : vector(x, 0) * inch });
    }
    skSolve(shafts);
    return {
            "boreStyle" : BoreStyle.COUNTERBORE,
            "locations" : qCreatedBy(id + "shafts", EntityType.VERTEX),
            "scope" : qCreatedBy(id + "extrude", EntityType.BODY)
        };
}
