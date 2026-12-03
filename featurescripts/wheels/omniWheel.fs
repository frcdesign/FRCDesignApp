FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "wheels/rollerWheel.fs", version : "");

/**
 * Omni wheels (`lib/omni.ts`): a hub with rows of barrel rollers across it, each row turned from the last, as
 * `buildRollerWheel` builds them.
 */
export function buildOmniWheel(context is Context, id is Id, model is map) returns Query
{
    return buildRollerWheel(context, id, model);
}
