FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "chain/chainCommon.fs", version : "");
import(path : "chain/robotChain.fs", version : "");

/**
 * A complex Robot chain's three sprockets, the last of them the one to move: along the Y axis, or on a 3 in. arm along X.
 */
export function scene(context is Context, id is Id) returns map
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skPoint(sketch, "one", { "position" : vector(0, 0) * inch });
    skPoint(sketch, "two", { "position" : vector(10, 0) * inch });
    skPoint(sketch, "three", { "position" : vector(5, 6) * inch });
    skPoint(sketch, "pivot", { "position" : vector(2, 6) * inch });
    skLineSegment(sketch, "direction", { "start" : vector(12, 0) * inch, "end" : vector(12, 1) * inch });
    skSolve(sketch);
    const point = name => sketchEntityQuery(id + "sketch", EntityType.VERTEX, name);
    const sprocket = (name, isMoved) => {
                "location" : point(name),
                "selectionType" : SprocketSelectionType.CENTER,
                "sprocketType" : SprocketType.SPROCKET,
                "teeth" : 16,
                "chainSide" : ChainSide.INSIDE,
                "isMoved" : isMoved
            };
    return {
            "chainMode" : ChainMode.COMPLEX,
            "sprockets" : [sprocket("one", false), sprocket("two", false), sprocket("three", true)],
            "links" : 116,
            "hasMoved" : true,
            "loopMovement" : LoopMovement.SLIDE,
            "moveDirection" : sketchEntityQuery(id + "sketch", EntityType.EDGE, "direction"),
            "movePivot" : point("pivot")
        };
}
