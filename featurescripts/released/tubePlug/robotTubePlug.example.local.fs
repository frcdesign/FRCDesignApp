FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "operations/robotOperations.fs", version : "");

/** A short 2x1 tube with a plug in its end. */
export function scene(context is Context, id is Id) returns map
{
    opRobotFrame(context, id + "tube", {
                "location" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                "frame" : { "vendor" : "WCP", "profile" : "Tube", "size" : "2x1", "pattern" : "Full", "wall" : "1/8 in." } as LookupTablePath,
                "length" : 2.25 * inch
            });
    return { "tubeEnds" : qCreatedBy(id + "tube", EntityType.FACE)->qParallelPlanes(XY_PLANE, false)->qFarthestAlong(Z_DIRECTION) };
}
