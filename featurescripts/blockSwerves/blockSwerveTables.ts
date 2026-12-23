/**
 * FRCDesign's library block swerve modules, generated for FRCDesignApp: low-detail models, for block CAD. Each module's
 * Part Studio and enums are in its own file in `lib/`. Run `npm run fs -- gen` after editing.
 */

import { readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { WcpX2Configuration, WcpX2EncoderOrientation, WcpX2Mount, wcpX2 } from "./lib/wcpX2.ts";
import { WcpX2sMounting, WcpX2sStyle, wcpX2s } from "./lib/wcpX2s.ts";

export const STUDIOS = { wcpX2, wcpX2s };

export const CONTENTS = [WcpX2Configuration, WcpX2Mount, WcpX2EncoderOrientation, WcpX2sStyle, WcpX2sMounting];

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
