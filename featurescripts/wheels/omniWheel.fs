FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/**
 * Omni wheels: hub plates with two rows of barrel rollers, the second turned half a pitch.
 *
 * Not built yet: `lib/omni.ts` lists no models, so its wheels are built by `buildSlicedWheel`.
 */
export function buildOmniWheel(context is Context, id is Id, model is map) returns Query
{
    throw regenError("This kind of wheel isn't built yet.");
}
