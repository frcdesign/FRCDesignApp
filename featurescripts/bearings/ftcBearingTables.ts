/**
 * FTC's library bearings, generated for FRCDesignApp's ConfigLib: goBILDA's, REV's, and AndyMark's FTC bearings. Run
 * `npm run fs -- gen` after editing bearingTables.ts, which holds them.
 *
 * They're FRC's feature and tables (bearings.fs, bearingTables.gen.fs), configured to offer FTC's vendors' bearings
 * alone, as a part set of their own (`[parts.ftcBearings]`) released into ConfigLib's document: this sets its studio
 * and writes its manifest for FRCDesign, ftcBearings.gen.json, as bearingTables.ts does FRC's.
 */

import { readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { basename } from "../../fs/src/util/path.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { FTC, manifest } from "./bearingTables.ts";

export { FTC };

export const STUDIOS = FTC.studios;
export const RECORDS = FTC.records;

// Where the studio was last released: `fs release ftcBearings` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

export const EXPORTS = {
    "ftcBearings.gen.json": jsonDumps(manifest(FTC, LOCATIONS, basename(modulePath(import.meta.url))), 2) + "\n"
};
