/**
 * FRCDesign's library cam followers, generated for FRCDesignApp. Run `npm run fs -- gen` after editing
 * hardwareTables.ts, which holds them.
 *
 * They're the hardware's Cam follower feature and tables (hardware.fs, hardwareTables.gen.fs), as a part set of their
 * own (`[parts.camFollowers]`) released into FRCDesignLib's bearings document: this sets its studio and writes its
 * manifest for FRCDesign, camFollowers.gen.json.
 */

import { readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { basename } from "../../fs/src/util/path.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { CAM_FOLLOWER, manifest } from "./hardwareTables.ts";

export const STUDIOS = { camFollower: CAM_FOLLOWER.studio };
export const RECORDS = { camFollower: CAM_FOLLOWER.records };

// Where the studio was last released: `fs release camFollowers` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

export const EXPORTS = {
    "camFollowers.gen.json":
        jsonDumps(manifest({ camFollower: CAM_FOLLOWER }, LOCATIONS, basename(modulePath(import.meta.url))), 2) + "\n"
};
