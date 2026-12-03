FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/**
 * Flywheels: a flat disc with a bore and a bolt circle, and optionally windows, nut pockets, a web set to one side and
 * a chamfer.
 *
 * Not built yet: `lib/flywheel.ts` lists no models, so its wheels are built by `buildSlicedWheel`.
 */
export function buildFlywheel(context is Context, id is Id, model is map) returns Query
{
    throw regenError("This kind of wheel isn't built yet.");
}
