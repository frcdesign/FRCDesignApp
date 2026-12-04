/**
 * WCP's molded HXL pulley slices, built offline as `fs render` builds them, against their vendors' STEP files
 * (lib/kindTests.ts). molded.test.ts has the rest: one process building every molded pulley runs out of memory
 * when the machine is busy.
 */

import { itBuildsKinds } from "./lib/kindTests.ts";
import { MOLDED } from "./lib/molded.ts";
import { PULLEYS } from "./pulleyTables.ts";

const slices = new Set(PULLEYS.values().filter((pulley) => pulley.width === "IN_5_16").map((pulley) => pulley.partNumber));

itBuildsKinds({ ...MOLDED, models: MOLDED.models.filter((model) => slices.has(model)) });
