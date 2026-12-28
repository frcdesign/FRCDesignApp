/**
 * An elevator's plates and gussets, generated for FRCDesignApp. Run `npm run fs -- gen` after editing
 * elevatorHardwareTables.ts, which holds them.
 *
 * They're the elevator hardware's feature and table (elevatorHardware.fs, elevatorHardwareTables.gen.fs), as a part set
 * of their own (`[parts.elevatorPlates]`) released into FRCDesignLib's structure document: this sets their studio and writes
 * their manifest for FRCDesign, elevatorPlates.gen.json.
 */

import { readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { basename } from "../../fs/src/util/path.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { PLATE_TYPES, manifest, studioOf } from "./elevatorHardwareTables.ts";

export const { studios: STUDIOS, records: RECORDS } = studioOf("elevatorPlate", "Elevator plate", PLATE_TYPES);

// Where the studio was last released: `fs release elevatorPlates` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

export const EXPORTS = {
    "elevatorPlates.gen.json":
        jsonDumps(manifest({ studios: STUDIOS, records: RECORDS }, LOCATIONS, basename(modulePath(import.meta.url))), 2) + "\n"
};
