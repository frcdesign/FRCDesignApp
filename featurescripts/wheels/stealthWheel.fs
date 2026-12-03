FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/**
 * AndyMark's Stealth wheels: a crowned tread over a grooved hub with drafted pockets, and The Thrifty Bot's 3 in solid
 * wheel, pocketed from both faces; and REV's 2 in ION grip wheels.
 *
 * Not built yet: `lib/stealth.ts` lists no models, so its wheels are built by `buildSlicedWheel`.
 */
export function buildStealthWheel(context is Context, id is Id, model is map) returns Query
{
    throw regenError("This kind of wheel isn't built yet.");
}
