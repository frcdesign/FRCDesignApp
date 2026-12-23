FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/boreProfiles.gen.fs", version : "");
import(path : "core/fit.fs", version : "");
import(path : "core/profileSide.fs", version : "");
import(path : "core/sketchData.fs", version : "");
import(path : "released/splineProfile/splineProfiles.gen.fs", version : "");

/** A sketch point at the origin of the Top plane, for a feature placed at one. */
export function scene(context is Context, id is Id) returns map
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skPoint(sketch, "point", { "position" : vector(0, 0) * inch });
    skSolve(sketch);
    return { "location" : sketchEntityQuery(id + "sketch", EntityType.VERTEX, "point") };
}

/** A sketched profile, 1 in. deep. */
export function extrudeProfile(context is Context, id is Id, profile is SketchDataArray)
{
    createSketchDataArray(context, id, { "sketchDataArray" : profile, "plane" : XY_PLANE });
    opExtrude(context, id + "extrude", {
                "entities" : qCreatedBy(id + "sketch", EntityType.FACE),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : 1 * inch
            });
}
