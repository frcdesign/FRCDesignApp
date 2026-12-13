/**
 * Omni wheels, built by `buildOmniWheel` (omniWheel.fs) as `lib/rollers.ts` measures them: REV's ION omni wheels, and
 * AndyMark's 2 in dualies, 3 in omni wheels and DuraOmni wheels.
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

/**
 * AndyMark's 3 in omni wheels, aluminum and plastic: one row of 6 rollers, 28.5 mm out, in plates 6.35 mm each side of
 * the middle, with a hex insert and standoffs out to the faces. Read off their solids, measured one at a time
 * (`fs/src/cli/measure-solids.ts`), with each disc their volume there.
 */
const THREE_IN_ALUMINUM: RollerLayout = {
    roller: { radius: 9.36, endRadius: 8.2, half: 8.9, axleRadius: 1.5875, axleHalf: 12.7 },
    rows: [{ radius: 28.45, z: 0, count: 6, angle: 0, tilt: 0 }],
    hub: [
        { radius: 34.9, top: 1.5875, volume: 2607 },
        { radius: 33, top: 6.35, volume: 7585 },
        { radius: 15.82, top: 11.938, volume: 2008 }
    ]
};
const THREE_IN_PLASTIC: RollerLayout = {
    roller: { radius: 9.525, endRadius: 8.2, half: 9, axleRadius: 1.5875, axleHalf: 12.7 },
    rows: [{ radius: 28.575, z: 0, count: 6, angle: 0, tilt: 0 }],
    hub: [
        { radius: 35.1, top: 6.35, volume: 8715 },
        { radius: 15.82, top: 11.938, volume: 2008 }
    ]
};

/**
 * AndyMark's DuraOmni wheels: two rows of rollers, each profiled to the wheel's circle, in a hub between two plates.
 * Read off their solids, as the 3 in omni wheels are.
 */
const DURAOMNI_4: RollerLayout = {
    roller: { radius: 11.43, endRadius: 7.63, half: 19.29, axleRadius: 1.5875, axleHalf: 23.81 },
    rows: [
        { radius: 39.37, z: -8.89, count: 4, angle: 45, tilt: 0 },
        { radius: 39.37, z: 8.89, count: 4, angle: 0, tilt: 0 }
    ],
    hub: [
        { radius: 48.9, top: 12.065, volume: 20937 },
        { radius: 48.9, top: 25.4, volume: 28878 }
    ]
};
const DURAOMNI_6: RollerLayout = {
    roller: { radius: 11.43, endRadius: 6.76, half: 26.25, axleRadius: 1.5875, axleHalf: 30.1 },
    rows: [
        { radius: 64.77, z: -8.89, count: 5, angle: 9, tilt: 0 },
        { radius: 64.77, z: 8.89, count: 5, angle: 45, tilt: 0 }
    ],
    hub: [
        { radius: 74.3, top: 12.065, volume: 36262 },
        { radius: 73.2, top: 25.4, volume: 53416 }
    ]
};

const LAYOUTS: Record<string, RollerLayout> = {
    "am/am-3951": DUALIE,
    "am/am-3952": DUALIE,
    "am/am-3902": DUALIE,
    "am/am-4044": DUALIE,
    "am/am-4967": THREE_IN_ALUMINUM,
    "am/am-4967a": THREE_IN_PLASTIC,
    "am/am-3047": DURAOMNI_4,
    "am/am-3154": DURAOMNI_6
};

export const OMNI: WheelKind = {
    id: "omni",
    models: ["rev/REV-21-2472", "rev/REV-21-2473", "rev/REV-21-2474", "rev/REV-21-2475", "rev/REV-21-2476", ...Object.keys(LAYOUTS)],
    fields: (measured, wheel) => rollerWheelFields(measured, wheel, { layout: LAYOUTS[wheel.model] }),
    // The hand-read layouts are 2–5% under: their hubs build lighter than their windows are solved for
    tolerance: 0.05
};
