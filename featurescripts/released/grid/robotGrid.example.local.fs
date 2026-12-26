FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/** A plate with a grid of holes cut through it. */
export function scene(context is Context, id is Id) returns map
{
    fCuboid(context, id + "plate", { "corner1" : vector(-1.5, -1, -0.125) * inch, "corner2" : vector(1.5, 1, 0) * inch });
    return { "face" : qCreatedBy(id + "plate", EntityType.FACE)->qParallelPlanes(XY_PLANE, false)->qFarthestAlong(Z_DIRECTION), "distance" : 0.5 * inch };
}
