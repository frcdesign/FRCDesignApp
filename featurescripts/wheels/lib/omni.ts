/** Omni wheels, built by `buildOmniWheel` (omniWheel.fs) as `lib/rollers.ts` measures them: REV's ION omni wheels. */

import type { WheelKind } from "./kind.ts";
import { rollerWheelFields } from "./rollers.ts";

export const OMNI: WheelKind = {
    id: "omni",
    models: ["rev/REV-21-2472", "rev/REV-21-2473", "rev/REV-21-2474", "rev/REV-21-2475", "rev/REV-21-2476"],
    fields: rollerWheelFields,
    tolerance: 0.03
};
