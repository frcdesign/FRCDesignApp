/**
 * FTC's custom timing pulleys, generated for FRCDesignApp's ConfigLib: goBILDA's and REV's belt types, in millimeters.
 * Run `npm run fs -- gen` after editing customPulleyTables.ts, which holds them.
 *
 * They're FRC's feature and tables (customPulley.fs, customPulleyTables.gen.fs), as a part set of their own
 * (`[parts.ftcCustomPulleys]`): this sets its studio and writes its manifest for FRCDesign, ftcCustomPulleys.gen.json,
 * as customPulleyTables.ts does FRC's.
 */

import { readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { basename } from "../../fs/src/util/path.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { FTC } from "./customPulleyTables.ts";

export { FTC };

export const STUDIOS = FTC.studios;
export const RECORDS = FTC.records;

// Where the studio was last released: `fs release ftcCustomPulleys` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

export const EXPORTS = {
    "ftcCustomPulleys.gen.json": jsonDumps(FTC.manifest(LOCATIONS, basename(modulePath(import.meta.url))), 2) + "\n"
};
