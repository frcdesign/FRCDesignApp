FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "released/bearing/robotBearing.fs", version : "");
import(path : "bearings/bearings.fs", version : "");

/** A plate bored for one 1/2 in. hex flanged bearing, with the bearing Auto Assembly places in it. */
export function scene(context is Context, id is Id) returns map
{
    fCuboid(context, id + "plate", { "corner1" : vector(-1, -1, -0.25) * inch, "corner2" : vector(1, 1, 0) * inch });
    libraryBearing(context, id + "bearing", {
                "vendor" : BearingVendor.GENERIC,
                "bearingType" : BearingType.FLANGED,
                "bore" : BearingBore.HEX,
                "size" : BearingSize.IN_1_2,
                "dimensions" : BearingDimensions.OD_1_125_X_0_313,
                "seal" : BearingSeal.SHIELDED,
                "catalog" : BearingCatalog.FRC
            });
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skPoint(sketch, "point", { "position" : vector(0, 0) * inch });
    skSolve(sketch);
    return {
            "boreStyle" : BoreStyle.SIMPLE,
            "bearing" : { "vendor" : "Generic", "type" : "Flanged", "bore" : "Hex", "size" : "1/2 in" } as LookupTablePath,
            "locations" : sketchEntityQuery(id + "sketch", EntityType.VERTEX, "point"),
            "scope" : qCreatedBy(id + "plate", EntityType.BODY)
        };
}
