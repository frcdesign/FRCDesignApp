FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/loop.fs", version : "");

/**
 * What Robot tensioner reads of a chain around two 1 in. circles 6 in. apart, 1 in. too short for them, with a direction
 * along them, and a pivot half way between them.
 */
export function scene(context is Context, id is Id) returns map
{
    fCuboid(context, id + "chain", { "corner1" : vector(0, 0, 0) * inch, "corner2" : vector(1, 1, 1) * inch });
    const circle = x => { "location" : vector(x, 0) * inch, "radius" : 1 * inch, "flipped" : false } as BoundaryCircle;
    const chain = qCreatedBy(id + "chain", EntityType.BODY);
    setAttribute(context, {
                "entities" : chain,
                "name" : LOOP_ATTRIBUTE,
                "attribute" : loopAttribute("test chain", XY_PLANE, (11 + 2 * PI) * inch, [circle(0), circle(6)], true)
            });
    opMateConnector(context, id + "connector", { "coordSystem" : coordSystem(vector(6, 0, 0) * inch, X_DIRECTION, Z_DIRECTION), "owner" : chain });
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skPoint(sketch, "pivot", { "position" : vector(3, 0) * inch });
    skLineSegment(sketch, "direction", { "start" : vector(8, 0) * inch, "end" : vector(9, 0) * inch });
    skSolve(sketch);
    return {
            "loop" : chain,
            "adjust" : qCreatedBy(id + "connector", EntityType.BODY),
            "moveDirection" : sketchEntityQuery(id + "sketch", EntityType.EDGE, "direction"),
            "movePivot" : sketchEntityQuery(id + "sketch", EntityType.VERTEX, "pivot")
        };
}
