/**
 * AndyMark's and SWYFT's servos, generated for FRCDesignApp. Run `npm run fs -- gen` after editing smallPartTables.ts, which holds them.
 *
 * They're the small parts' feature and table (smallParts.fs, smallPartTables.gen.fs), as a part set of their own
 * (`[parts.servos]`) released into FRCDesignLib's motors & servos document: this sets their studios and writes their manifest for
 * FRCDesign, servos.gen.json.
 */

import { readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { basename } from "../../fs/src/util/path.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { manifest, studiosOf } from "./smallPartTables.ts";

export const { studios: STUDIOS, records: RECORDS } = studiosOf(
    ["servo", "Servo", ["HIGH_TORQUE_1_TURN_FEEDBACK", "HIGH_TORQUE_5_TURN_FEEDBACK", "HIGH_TORQUE_5_TURN", "HIGH_SPEED_1_TURN_FEEDBACK", "HIGH_SPEED_5_TURN_FEEDBACK", "HIGH_SPEED_5_TURN", "NANO"]]
);

// Where each studio was last released: `fs release servos` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

export const EXPORTS = {
    "servos.gen.json":
        jsonDumps(manifest({ studios: STUDIOS, records: RECORDS }, LOCATIONS, basename(modulePath(import.meta.url))), 2) + "\n"
};
