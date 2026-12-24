FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/** A belt on its own, around two sizes of pulley. */
export function scene(context is Context, id is Id) returns map
{
    return { "isStandaloneBelt" : true, "pulleyOneTeeth" : 18, "pulleyTwoTeeth" : 36, "beltTeeth" : 70 };
}
