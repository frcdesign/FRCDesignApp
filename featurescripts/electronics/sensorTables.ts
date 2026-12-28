/**
 * FRCDesign's library sensors, generated for FRCDesignApp. Run `npm run fs -- gen` after editing electronicTables.ts,
 * which holds them.
 *
 * They're the electronics' feature and tables (electronics.fs, electronicTables.gen.fs), as a part set of their own
 * (`[parts.sensors]`) released into FRCDesignLib's sensors document: this sets its studios and writes its manifest for
 * FRCDesign, sensors.gen.json.
 */

import { readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { basename } from "../../fs/src/util/path.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { SENSORS, manifest, recordsOf, studiosOf } from "./electronicTables.ts";

export const STUDIOS = studiosOf(SENSORS);
export const RECORDS = recordsOf(SENSORS);

// Where the studios were last released: `fs release sensors` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

export const EXPORTS = {
    "sensors.gen.json": jsonDumps(manifest(SENSORS, LOCATIONS, basename(modulePath(import.meta.url))), 2) + "\n"
};
