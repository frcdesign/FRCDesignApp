FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/**
 * Flex wheels: a disc with a ring of filleted windows between straight spokes, as WCP's flex, AndyMark's compliant and
 * The Thrifty Bot's squish wheels; REV's ION compliant wheels with curved spokes, and Swyft's with notches round the
 * rim.
 *
 * Not built yet: `lib/flex.ts` lists no models, so its wheels are built by `buildSlicedWheel`.
 */
export function buildFlexWheel(context is Context, id is Id, model is map) returns Query
{
    throw regenError("This kind of wheel isn't built yet.");
}
