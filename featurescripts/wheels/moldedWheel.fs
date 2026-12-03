FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/**
 * AndyMark's molded Plaction and SmoothGrip wheels: a bearing hub, a web with windows, and a grooved rim.
 *
 * Not built yet: `lib/molded.ts` lists no models, so its wheels are built by `buildSlicedWheel`.
 */
export function buildMoldedWheel(context is Context, id is Id, model is map) returns Query
{
    throw regenError("This kind of wheel isn't built yet.");
}
