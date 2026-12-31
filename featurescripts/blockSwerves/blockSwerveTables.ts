/**
 * FRCDesign's library block swerves, generated for FRCDesignApp: low-detail models of vendors' swerve modules, for block
 * CAD. Each module's studio and enums are in `lib/`, and its builder in the `.fs` file of its name.
 */

import { readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { RevMaxSwerveDirection, RevMaxSwerveDriveMotor, revMaxSwerve } from "./lib/revMaxSwerve.ts";
import { SDS_CONTENTS } from "./lib/sdsAccessories.ts";
import { sdsMk4 } from "./lib/sdsMk4.ts";
import { sdsMk4c } from "./lib/sdsMk4c.ts";
import { sdsMk4i } from "./lib/sdsMk4i.ts";
import { SdsMk4nType, sdsMk4n } from "./lib/sdsMk4n.ts";
import { SdsMk5DriveMotor } from "./lib/sdsMk5.ts";
import { SdsMk5iSteerMotor, sdsMk5i } from "./lib/sdsMk5i.ts";
import { SdsMk5nSteerMotor, SdsMk5nType, sdsMk5n } from "./lib/sdsMk5n.ts";
import { ThriftySwerveMotor, thriftySwerve } from "./lib/thriftySwerve.ts";
import { ThriftySwerveNarrowSide, thriftySwerveNarrow } from "./lib/thriftySwerveNarrow.ts";
import { WcpX2Configuration, WcpX2EncoderOrientation, WcpX2Mount, wcpX2 } from "./lib/wcpX2.ts";
import { WcpX2sMounting, WcpX2sStyle, wcpX2s } from "./lib/wcpX2s.ts";
import { WHEEL_ANGLE_BOUNDS } from "./lib/wheelAngle.ts";

export const STUDIOS = {
    sdsMk4i,
    sdsMk4n,
    sdsMk4c,
    sdsMk4,
    sdsMk5i,
    sdsMk5n,
    revMaxSwerve,
    thriftySwerve,
    thriftySwerveNarrow,
    wcpX2,
    wcpX2s
};

export const CONTENTS = [
    ...SDS_CONTENTS,
    WHEEL_ANGLE_BOUNDS,
    SdsMk4nType,
    SdsMk5DriveMotor,
    SdsMk5iSteerMotor,
    SdsMk5nType,
    SdsMk5nSteerMotor,
    RevMaxSwerveDriveMotor,
    RevMaxSwerveDirection,
    ThriftySwerveMotor,
    ThriftySwerveNarrowSide,
    WcpX2Configuration,
    WcpX2Mount,
    WcpX2EncoderOrientation,
    WcpX2sStyle,
    WcpX2sMounting
];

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
