FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "released/belt/robotBelt.fs", version : "");

/**
 * A complex Robot belt's three pulleys, the last of them the one to move: along the Y axis, or on a 3 in. arm along X.
 */
export function scene(context is Context, id is Id) returns map
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skPoint(sketch, "one", { "position" : vector(0, 0) * inch });
    skPoint(sketch, "two", { "position" : vector(5, 0) * inch });
    skPoint(sketch, "three", { "position" : vector(2.5, 4) * inch });
    skPoint(sketch, "pivot", { "position" : vector(-0.5, 4) * inch });
    skLineSegment(sketch, "direction", { "start" : vector(8, 0) * inch, "end" : vector(8, 1) * inch });
    skSolve(sketch);
    const point = name => sketchEntityQuery(id + "sketch", EntityType.VERTEX, name);
    const pulley = (name, isMoved) => {
                "selectionType" : SelectionType.GEOMETRY,
                "pulleySelection" : point(name),
                "beltSide" : BeltSide.INSIDE,
                "pulleyTeeth" : 24,
                "idlerDiameter" : 1 * inch,
                "isMoved" : isMoved
            };
    return {
            "beltMode" : BeltMode.COMPLEX,
            "pulleys" : [pulley("one", false), pulley("two", false), pulley("three", true)],
            "movesPulley" : true,
            "pulleyMovement" : PulleyMovement.SLIDE,
            "moveDirection" : sketchEntityQuery(id + "sketch", EntityType.EDGE, "direction"),
            "movePivot" : point("pivot")
        };
}
