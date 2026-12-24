FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "chain/chainCommon.fs", version : "");
import(path : "chain/robotChain.fs", version : "");

/** A complex Robot chain's sprockets, one inside the other. */
export function scene(context is Context, id is Id) returns map
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : XY_PLANE });
    skPoint(sketch, "one", { "position" : vector(0, 0) * inch });
    skPoint(sketch, "two", { "position" : vector(0.5, 0) * inch });
    skSolve(sketch);
    const sprocket = function(name is string, teeth is number) returns map
        {
            return {
                    "location" : sketchEntityQuery(id + "sketch", EntityType.VERTEX, name),
                    "selectionType" : SprocketSelectionType.CENTER,
                    "sprocketType" : SprocketType.SPROCKET,
                    "teeth" : teeth,
                    "chainSide" : ChainSide.INSIDE,
                "isMoved" : false
                };
        };
    return { "chainMode" : ChainMode.COMPLEX, "sprockets" : [sprocket("one", 60), sprocket("two", 16)] };
}
