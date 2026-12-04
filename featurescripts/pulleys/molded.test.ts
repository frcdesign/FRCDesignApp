/**
 * WCP's molded HXL pulleys and AndyMark's 39T plastic kit, built offline as `fs render` builds them, against their
 * vendors' STEP files (lib/kindTests.ts).
 */

import { itBuildsKinds } from "./lib/kindTests.ts";
import { KIT } from "./lib/kit.ts";
import { MOLDED } from "./lib/molded.ts";

itBuildsKinds(MOLDED, KIT);
