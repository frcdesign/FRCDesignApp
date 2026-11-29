/**
 * FTC's library fasteners, generated for FRCDesignApp's ConfigLib: metric screws, washers, and nuts. Run `npm run fs --
 * gen` after editing fastenerTables.ts, which holds them.
 *
 * They're FRC's features and tables (fasteners.fs, fastenerTables.gen.fs), configured to offer FTC's metric sizes alone,
 * as a part set of their own (`[parts.ftcFasteners]`) released into ConfigLib's document: this sets its studios and
 * writes its manifest for FRCDesign, ftcFasteners.gen.json, as fastenerTables.ts does FRC's. See
 * docs/featurescripts/ftc-fasteners.md for where its parts come from.
 */

import { readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { basename } from "../../fs/src/util/path.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { FASTENER_KINDS, FTC, manifest } from "./fastenerTables.ts";

export { FTC };

export const STUDIOS = Object.fromEntries(FASTENER_KINDS.map((kind) => [kind, FTC.studios[kind]!]));
export const RECORDS = FTC.records;

// Where each studio was last released: `fs release ftcFasteners` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

export const EXPORTS = {
    "ftcFasteners.gen.json": jsonDumps(manifest(FTC, LOCATIONS, basename(modulePath(import.meta.url))), 2) + "\n"
};
