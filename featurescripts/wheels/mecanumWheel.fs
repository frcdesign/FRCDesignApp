FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/**
 * Mecanum and vectored intake wheels: one row of rollers at 45 degrees, left or right handed.
 *
 * Not built yet: `lib/mecanum.ts` lists no models, so its wheels are built by `buildSlicedWheel`.
 */
export function buildMecanumWheel(context is Context, id is Id, model is map) returns Query
{
    throw regenError("This kind of wheel isn't built yet.");
}
