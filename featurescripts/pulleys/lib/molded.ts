/**
 * WCP's molded (HXL) pulleys, built by `buildTurnedPulley` (turnedPulley.fs) as turned ones are: a 9 mm one two halves
 * screwed together, each with its flange, and a 5/16 in. slice none. Their cores, inside their teeth, are WCP's: their
 * counterbores and HXL bores, their screws' holes and bosses, and the pockets between their ribs.
 */

import type { PulleyKind } from "./kind.ts";
import { turnedFields } from "./turned.ts";

export const MOLDED: PulleyKind = {
    id: "molded",
    models: ["WCP-2036", "WCP-2037", "WCP-2038", "WCP-2039", "WCP-2040", "WCP-2041", "WCP-2042", "WCP-2043", "WCP-2044", "WCP-2045", "WCP-2046", "WCP-2047"],
    fields: (model) => turnedFields(model, true, model.flange),
    // Robot pulley's grooves are shallower than WCP's: up to 3.5% over
    tolerance: 0.04
};
