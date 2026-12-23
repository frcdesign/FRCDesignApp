/**
 * FRCDesign's library block swerves, generated for FRCDesignApp: low-detail models of vendors' swerve modules, for block
 * CAD. Each module's studio and enums are in `lib/`, and its builder in the `.fs` file of its name.
 */

import { readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { RevMaxSwerveDirection, RevMaxSwerveDriveMotor, revMaxSwerve } from "./lib/revMaxSwerve.ts";
import { ThriftySwerveMotor, thriftySwerve } from "./lib/thriftySwerve.ts";
import { ThriftySwerveNarrowSide, thriftySwerveNarrow } from "./lib/thriftySwerveNarrow.ts";

export const STUDIOS = { revMaxSwerve, thriftySwerve, thriftySwerveNarrow };

export const CONTENTS = [RevMaxSwerveDriveMotor, RevMaxSwerveDirection, ThriftySwerveMotor, ThriftySwerveNarrowSide];

// Where each studio was last released: `fs release blockSwerves` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

/** What reads the set outside Onshape: its studios. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/blockSwerves/blockSwerveTables.ts",
        studios: Object.fromEntries(
            Object.entries(STUDIOS).map(([name, studio]) => [name, { ...studio.manifest(), location: LOCATIONS[name] ?? null }])
        )
    };
}

export const EXPORTS = { "blockSwerves.gen.json": jsonDumps(manifest(), 2) + "\n" };
