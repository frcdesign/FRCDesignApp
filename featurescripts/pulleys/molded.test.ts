/** WCP's molded HXL pulleys, built offline as `fs render` builds them, against WCP's STEP files (lib/kindTests.ts). */

import { itBuildsKind } from "./lib/kindTests.ts";
import { MOLDED } from "./lib/molded.ts";

itBuildsKind(MOLDED);
