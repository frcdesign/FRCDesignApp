/**
 * WCP's 9 mm molded HXL pulleys and AndyMark's 39T plastic kit, built offline as `fs render` builds them, against their vendors' STEP files
 * (lib/kindTests.ts). The slices are their own file: one process building every molded pulley runs out of memory
 * when the machine is busy.
 */

import { itBuildsKinds } from "./lib/kindTests.ts";
import { KIT } from "./lib/kit.ts";
import { MOLDED } from "./lib/molded.ts";
import { PULLEYS } from "./pulleyTables.ts";

const slices = new Set(PULLEYS.values().filter((pulley) => pulley.width === "IN_5_16").map((pulley) => pulley.partNumber));

itBuildsKinds({ ...MOLDED, models: MOLDED.models.filter((model) => !slices.has(model)) }, KIT);
