FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "wheels/rollerWheel.fs", version : "");

/**
 * Mecanum and vectored intake wheels (`lib/mecanum.ts`): a hub with one row of rollers at 45 degrees, left or right
 * handed, as `buildRollerWheel` builds them.
 */
export function buildMecanumWheel(context is Context, id is Id, model is map) returns Query
{
    return buildRollerWheel(context, id, model);
}
