/**
 * AndyMark's snap latch, generated for FRCDesignApp. Run `npm run fs -- gen` after editing smallPartTables.ts, which holds them.
 *
 * They're the small parts' feature and table (smallParts.fs, smallPartTables.gen.fs), as a part set of their own
 * (`[parts.latches]`) released into FRCDesignLib's bumper mounting document: this sets their studios and writes their manifest for
 * FRCDesign, latches.gen.json.
 */

import { readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { basename } from "../../fs/src/util/path.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { manifest, studiosOf } from "./smallPartTables.ts";

export const { studios: STUDIOS, records: RECORDS } = studiosOf(
    ["snapLatch", "Snap latch", ["SNAP_LATCH"]]
);

// Where each studio was last released: `fs release latches` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

export const EXPORTS = {
    "latches.gen.json":
        jsonDumps(manifest({ studios: STUDIOS, records: RECORDS }, LOCATIONS, basename(modulePath(import.meta.url))), 2) + "\n"
};
