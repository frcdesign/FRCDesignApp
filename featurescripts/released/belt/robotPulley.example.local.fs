FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "released/belt/robotPulley.fs", version : "");

/** A flanged pulley with a hex bore. */
export function scene(context is Context, id is Id) returns map
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skPoint(sketch, "point", { "position" : vector(0, 0) * inch });
    skSolve(sketch);
    return { "creationMethod" : CreationMethod.MANUAL, "location" : sketchEntityQuery(id + "sketch", EntityType.VERTEX, "point"), "addBore" : true, "hexWidth" : 0.5 * inch };
}
