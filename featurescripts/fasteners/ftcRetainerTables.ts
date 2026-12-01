/**
 * FTC's library retainers, generated for FRCDesignApp's ConfigLib: the e-clips goBILDA's REX shafts take. Run `npm run
 * fs -- gen` after editing fastenerTables.ts, which holds them.
 *
 * They're the fasteners' Retainer feature and tables (fasteners.fs, fastenerTables.gen.fs), configured to offer FTC's
 * alone, as a part set of their own (`[parts.ftcRetainers]`) released into ConfigLib's shafts document: this sets its
 * studio and writes its manifest for FRCDesign, ftcRetainers.gen.json. See docs/featurescripts/ftc-fasteners.md for
 * where they come from.
 */

import { readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { basename } from "../../fs/src/util/path.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { FTC, RETAINER_KINDS, retainerManifest } from "./fastenerTables.ts";

export { FTC };

export const STUDIOS = Object.fromEntries(RETAINER_KINDS.map((kind) => [kind, FTC.studios[kind]!]));

// Where each studio was last released: `fs release ftcRetainers` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

export const EXPORTS = {
    "ftcRetainers.gen.json": jsonDumps(retainerManifest(FTC, LOCATIONS, basename(modulePath(import.meta.url))), 2) + "\n"
};
