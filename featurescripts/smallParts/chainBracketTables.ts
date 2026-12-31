/**
 * WCP's #25 chain attachment brackets and LAI's chain idler, generated for FRCDesignApp. Run `npm run fs -- gen` after editing smallPartTables.ts, which holds them.
 *
 * They're the small parts' feature and table (smallParts.fs, smallPartTables.gen.fs), as a part set of their own
 * (`[parts.chainBrackets]`) released into FRCDesignLib's sprockets document: this sets their studios and writes their manifest for
 * FRCDesign, chainBrackets.gen.json.
 */

import { readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { basename } from "../../fs/src/util/path.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { manifest, studiosOf } from "./smallPartTables.ts";

export const { studios: STUDIOS, records: RECORDS } = studiosOf(
    ["chainBracket", "Chain bracket", ["CHAIN_BRACKET_LEFT", "CHAIN_BRACKET_RIGHT"]],
    ["chainIdler", "Chain idler", ["CHAIN_IDLER"]]
);

// Where each studio was last released: `fs release chainBrackets` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

export const EXPORTS = {
    "chainBrackets.gen.json":
        jsonDumps(manifest({ studios: STUDIOS, records: RECORDS }, LOCATIONS, basename(modulePath(import.meta.url))), 2) + "\n"
};
