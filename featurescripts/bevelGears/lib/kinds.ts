/**
 * The kinds of bevel gear, each a body (lib/bodies.ts) round teeth (lib/teeth.ts): the gears each lists, and how far a
 * built gear's volume may stray from its STEP file's.
 */

export interface BevelGearKind {
    id: string;
    /** Its gears' part numbers. */
    models: readonly string[];
    /** As a fraction. */
    tolerance: number;
}

/** Pinions and miter gears on a hub, some with a counterbore in their front. */
export const HUB: BevelGearKind = {
    id: "hub",
    models: ["WCP-0751", "WCP-2140", "WCP-2141", "WCP-2437", "WCP-2440", "WCP-0276", "am-4869", "am-2621", "am-3772", "am-3776", "TTB-S-015", "TTB-S-08"],
    // WCP-0276 is 1.6% over
    tolerance: 0.02
};

/** Flat ring gears on a web, a hole circle through it. */
export const RING: BevelGearKind = {
    id: "ring",
    models: ["WCP-2438", "WCP-2439", "WCP-2441", "WCP-2442", "WCP-0233", "WCP-0453", "am-2620", "TTB-S-016", "TTB-S-07"],
    tolerance: 0.01
};

export const KINDS: readonly BevelGearKind[] = [HUB, RING];
