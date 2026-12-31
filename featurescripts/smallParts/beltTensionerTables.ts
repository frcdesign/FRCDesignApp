/**
 * LAI's belt tensioners and idlers, and WCP's rope pulleys, generated for FRCDesignApp. Run `npm run fs -- gen` after editing smallPartTables.ts, which holds them.
 *
 * They're the small parts' feature and table (smallParts.fs, smallPartTables.gen.fs), as a part set of their own
 * (`[parts.beltTensioners]`) released into FRCDesignLib's pulleys document: this sets their studios and writes their manifest for
 * FRCDesign, beltTensioners.gen.json.
 */

import { readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { basename } from "../../fs/src/util/path.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { manifest, studiosOf } from "./smallPartTables.ts";

export const { studios: STUDIOS, records: RECORDS } = studiosOf(
    ["beltTensioner", "Belt tensioner", ["BELT_TENSIONER", "OPEN_LOOP_TENSIONER_9", "OPEN_LOOP_TENSIONER_18", "BELT_CLAMP_9", "BELT_CLAMP_18"]],
    ["beltIdler", "Belt idler", ["BELT_IDLER_SMOOTH", "BELT_IDLER_14T"]],
    ["ropePulley", "Rope pulley", ["ROPE_PULLEY_1625", "ROPE_PULLEY_2"]]
);

// Where each studio was last released: `fs release beltTensioners` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

export const EXPORTS = {
    "beltTensioners.gen.json":
        jsonDumps(manifest({ studios: STUDIOS, records: RECORDS }, LOCATIONS, basename(modulePath(import.meta.url))), 2) + "\n"
};
