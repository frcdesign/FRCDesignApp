/**
 * FRC's library retainers, generated for FRCDesignApp's FRCDesignLib: e-clips and retaining rings. Run `npm run fs --
 * gen` after editing fastenerTables.ts, which holds them.
 *
 * They're the fasteners' Retainer feature and tables (fasteners.fs, fastenerTables.gen.fs), as a part set of their own
 * (`[parts.retainers]`) released into FRCDesignLib's shafts document, beside the shafts they go on: this sets its
 * studio and writes its manifest for FRCDesign, retainers.gen.json.
 */

import { readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { basename } from "../../fs/src/util/path.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { FRC, RETAINER_KINDS, retainerManifest } from "./fastenerTables.ts";

export { FRC };

export const STUDIOS = Object.fromEntries(RETAINER_KINDS.map((kind) => [kind, FRC.studios[kind]!]));

// Where each studio was last released: `fs release retainers` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

export const EXPORTS = {
    "retainers.gen.json": jsonDumps(retainerManifest(FRC, LOCATIONS, basename(modulePath(import.meta.url))), 2) + "\n"
};
