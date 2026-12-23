/**
 * FRCDesign's library block swerve modules, generated for FRCDesignApp: low-detail models, for block CAD. Each module's
 * Part Studio and enums are in its own file in `lib/`. Run `npm run fs -- gen` after editing.
 */

import { readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { SDS_CONTENTS } from "./lib/sdsAccessories.ts";
import { SdsMk5DriveMotor } from "./lib/sdsMk5.ts";
import { SdsMk5iSteerMotor, sdsMk5i } from "./lib/sdsMk5i.ts";
import { SdsMk5nSteerMotor, SdsMk5nType, sdsMk5n } from "./lib/sdsMk5n.ts";

export const STUDIOS = {
    sdsMk5i,
    sdsMk5n
};

// Where each studio was last released: `fs release blockSwerves` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

export const CONTENTS = [
    ...SDS_CONTENTS,
    SdsMk5DriveMotor,
    SdsMk5iSteerMotor,
    SdsMk5nType,
    SdsMk5nSteerMotor
];

/** What reads the set outside Onshape: its studios. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/blockSwerves/blockSwerveTables.ts",
        studios: Object.fromEntries(
            Object.entries(STUDIOS).map(([name, studio]) => [name, { ...studio.manifest(), location: LOCATIONS[name] ?? null, records: [] }])
        )
    };
}

export const EXPORTS = { "blockSwerves.gen.json": jsonDumps(manifest(), 2) + "\n" };
