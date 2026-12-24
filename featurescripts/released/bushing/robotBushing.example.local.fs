FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/** A length of 2x1 tube with a flanged bushing at each end, for a shaft through each. */
export function scene(context is Context, id is Id) returns map
{
    const profile = newSketchOnPlane(context, id + "profile", { "sketchPlane" : YZ_PLANE });
    skRectangle(profile, "outer", { "firstCorner" : vector(-1, 0) * inch, "secondCorner" : vector(1, 1) * inch });
    skRectangle(profile, "inner", { "firstCorner" : vector(-0.875, 0.125) * inch, "secondCorner" : vector(0.875, 0.875) * inch });
    skSolve(profile);
    opExtrude(context, id + "tube", {
                "entities" : qSketchRegion(id + "profile", true),
                "direction" : X_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : 5 * inch
            });

    const shafts = newSketchOnPlane(context, id + "shafts", { "sketchPlane" : plane(vector(0, 0, 1) * inch, Z_DIRECTION) });
    for (var i, x in [1, 4])
    {
        skPoint(shafts, "shaft" ~ i, { "position" : vector(x, 0) * inch });
    }
    skSolve(shafts);
    return {
            "locations" : qCreatedBy(id + "shafts", EntityType.VERTEX),
            "scope" : qCreatedBy(id + "tube", EntityType.BODY)
        };
}
