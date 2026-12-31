/**
 * WCP's linear servo actuators, generated for FRCDesignApp. Run `npm run fs -- gen` after editing smallPartTables.ts, which holds them.
 *
 * They're the small parts' feature and table (smallParts.fs, smallPartTables.gen.fs), as a part set of their own
 * (`[parts.actuators]`) released into FRCDesignLib's linear mechanism components document: this sets their studios and writes their manifest for
 * FRCDesign, actuators.gen.json.
 */

import { readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { basename } from "../../fs/src/util/path.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { manifest, studiosOf } from "./smallPartTables.ts";

export const { studios: STUDIOS, records: RECORDS } = studiosOf(
    [
        "linearActuator",
        "Linear servo actuator",
        [
            "ACTUATOR_50_FAST",
            "ACTUATOR_100_FAST",
            "ACTUATOR_140_FAST",
            "ACTUATOR_50_MEDIUM",
            "ACTUATOR_100_MEDIUM",
            "ACTUATOR_140_MEDIUM",
            "ACTUATOR_50_STRONG",
            "ACTUATOR_100_STRONG",
            "ACTUATOR_140_STRONG"
        ]
    ]
);

// Where each studio was last released: `fs release actuators` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

export const EXPORTS = {
    "actuators.gen.json":
        jsonDumps(manifest({ studios: STUDIOS, records: RECORDS }, LOCATIONS, basename(modulePath(import.meta.url))), 2) + "\n"
};
