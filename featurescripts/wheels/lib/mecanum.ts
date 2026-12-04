/**
 * Mecanum and vectored intake wheels, built by `buildMecanumWheel` (mecanumWheel.fs) as `lib/rollers.ts` measures them:
 * AndyMark's HD and SR mecanum wheels, and its vectored intake wheels.
 */

import type { WheelKind } from "./kind.ts";
import { rollerWheelFields } from "./rollers.ts";

export const MECANUM: WheelKind = {
    id: "mecanum",
    models: ["am/am-3918L", "am/am-4763R", "am/am-3479L", "am/am-3479R", "am/am-4418L", "am/am-4418R", "am/am-3340L"],
    fields: rollerWheelFields,
    // The SR wheels are 4–5% over: their bands holding axles are as light as windows make them
    tolerance: 0.06
};
