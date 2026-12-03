FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/**
 * Star and flap wheels: tapered teeth round a hub, as WCP's and AndyMark's stars, REV's flap wheels and the Entrapption
 * star.
 *
 * Not built yet: `lib/star.ts` lists no models, so its wheels are built by `buildSlicedWheel`.
 */
export function buildStarWheel(context is Context, id is Id, model is map) returns Query
{
    throw regenError("This kind of wheel isn't built yet.");
}
