/**
 * AndyMark's air tank, compressor and air cylinders, generated for FRCDesignApp. Run `npm run fs -- gen` after editing smallPartTables.ts, which holds them.
 *
 * They're the small parts' feature and table (smallParts.fs, smallPartTables.gen.fs), as a part set of their own
 * (`[parts.pneumatics]`) released into FRCDesignLib's pneumatics document: this sets their studios and writes their manifest for
 * FRCDesign, pneumatics.gen.json.
 */

import { readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { basename } from "../../fs/src/util/path.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { manifest, studiosOf } from "./smallPartTables.ts";

export const { studios: STUDIOS, records: RECORDS } = studiosOf(
    ["airCylinder", "Air cylinder", ["AIR_CYLINDER_05", "AIR_CYLINDER_2", "AIR_CYLINDER_4", "AIR_CYLINDER_6", "AIR_CYLINDER_7"]],
    ["airTank", "Air tank", ["AIR_TANK"]],
    ["compressor", "Air compressor", ["COMPRESSOR"]]
);

// Where each studio was last released: `fs release pneumatics` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

export const EXPORTS = {
    "pneumatics.gen.json":
        jsonDumps(manifest({ studios: STUDIOS, records: RECORDS }, LOCATIONS, basename(modulePath(import.meta.url))), 2) + "\n"
};
