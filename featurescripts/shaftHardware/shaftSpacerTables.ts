/**
 * FRC's shaft spacers, generated for FRCDesignApp. Run `npm run fs -- gen` after editing shaftHardwareTables.ts,
 * which holds them.
 *
 * They're the shaft hardware's features and tables (shaftHardware.fs, shaftHardwareTables.gen.fs), as a part set of
 * their own (`[parts.shaftSpacers]`) released into FRCDesignLib's spacers document: this sets their studios and writes
 * their manifest for FRCDesign, shaftSpacers.gen.json.
 */

import { readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { basename } from "../../fs/src/util/path.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { manifest, studiosNamed } from "./shaftHardwareTables.ts";

export const { studios: STUDIOS, records: RECORDS } = studiosNamed(["spacer"]);

// Where each studio was last released: `fs release shaftSpacers` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

export const EXPORTS = {
    "shaftSpacers.gen.json":
        jsonDumps(manifest({ studios: STUDIOS, records: RECORDS }, LOCATIONS, basename(modulePath(import.meta.url))), 2) + "\n"
};
