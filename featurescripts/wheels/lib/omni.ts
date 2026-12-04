/**
 * Omni wheels, built by `buildOmniWheel` (omniWheel.fs) as `lib/rollers.ts` measures them: REV's ION omni wheels, and
 * AndyMark's 2 in dualies.
 */

import type { WheelKind } from "./kind.ts";
import { rollerWheelFields, type RollerLayout } from "./rollers.ts";

/**
 * AndyMark's 2 in dualie: two rows of 4 rollers, 18.25 mm out, between posts reaching 23 mm out, round a hex tube. Its
 * reduction holds rollers and hub together; these are read off its sections.
 */
const DUALIE: RollerLayout = {
    roller: { radius: 6.75, endRadius: 4.1, half: 11.25, axleRadius: 1.5, axleHalf: 14.75 },
    rows: [
        { radius: 18.25, z: -6.25, count: 4, angle: 45, tilt: 0 },
        { radius: 18.25, z: 6.25, count: 4, angle: 0, tilt: 0 }
    ],
    hub: [
        { radius: 23, top: 12.1 },
        { radius: 8.7, top: 13.75 }
    ]
};

const LAYOUTS: Record<string, RollerLayout> = { "am/am-3951": DUALIE, "am/am-3952": DUALIE, "am/am-3902": DUALIE, "am/am-4044": DUALIE };

export const OMNI: WheelKind = {
    id: "omni",
    models: ["rev/REV-21-2472", "rev/REV-21-2473", "rev/REV-21-2474", "rev/REV-21-2475", "rev/REV-21-2476", ...Object.keys(LAYOUTS)],
    fields: (measured, wheel) => rollerWheelFields(measured, wheel, { layout: LAYOUTS[wheel.model] }),
    // The dualies are 2–4% under: their hand-read hubs build lighter than their windows are solved for
    tolerance: 0.05
};
