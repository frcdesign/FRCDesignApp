/**
 * FTC's 3D printed belts, generated for FRCDesignApp's ConfigLib: goBILDA's and REV's belt types. Run
 * `npm run fs -- gen` after editing printedBeltTables.ts, which holds them.
 *
 * They're FRC's feature and tables (printedBelt.fs, printedBeltTables.gen.fs), configured to offer FTC's belt types
 * alone, as a part set of their own (`[parts.ftcPrintedBelts]`): this sets its studio and writes its manifest for
 * FRCDesign, ftcPrintedBelts.gen.json, as printedBeltTables.ts does FRC's.
 */

import { readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { basename } from "../../fs/src/util/path.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { FTC } from "./printedBeltTables.ts";

export { FTC };

export const STUDIOS = FTC.studios;
export const RECORDS = FTC.records;

// Where the studio was last released: `fs release ftcPrintedBelts` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

export const EXPORTS = {
    "ftcPrintedBelts.gen.json": jsonDumps(FTC.manifest(LOCATIONS, basename(modulePath(import.meta.url))), 2) + "\n"
};
