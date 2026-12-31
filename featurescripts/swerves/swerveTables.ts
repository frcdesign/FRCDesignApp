/**
 * FRCDesign's library swerve modules, generated for FRCDesignApp: vendors' modules in full detail, each built by its own
 * function in FeatureScript (`mk4i.fs`, `mk5n.fs`), with its logo as a decal, drawn here from its outlines (`lib/`).
 *
 * Each configures as its block swerve does, but for its motors, which are the shared choice (`motors/lib/motorInputs.ts`).
 */

import { ConfiguredStudio, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { Decal } from "../../fs/src/cli/decal-art.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

import { lPlateInputs } from "../blockSwerves/lib/sdsAccessories.ts";
import { enumInput, L_PLATE_INPUTS } from "../blockSwerves/lib/sdsMk5.ts";
import { SdsMk5nType } from "../blockSwerves/lib/sdsMk5n.ts";
import { WHEEL_ANGLE_INPUT } from "../blockSwerves/lib/wheelAngle.ts";
import { motorInputs, motorsOnCircle } from "../motors/lib/motorInputs.ts";
import { LOGO } from "./lib/mk5nArt.ts";

// The motors that bolt on: SDS's pinions for the MK4i fit a Falcon 500, Kraken X60 and NEO. For the MK5n, SDS supplies pinions for the Kraken X60, NEO Vortex and NEO on its drive, and the X44 on its steer
// NEO V1.0s are no longer sold, and no module takes a CIM
const DRIVE_MOTORS = motorsOnCircle(2).filter((id) => id !== "NEO_1_0" && id !== "CIM");
const STEER_MOTORS = motorsOnCircle(1.375);

export const STUDIOS = {
    mk4i: new ConfiguredStudio({
        name: "mk4i",
        feature: "mk4iSwerve",
        inputs: [
            ...motorInputs({ motor: ["driveMotor", "Drive motor"], wiring: ["driveWiring", "Drive wiring"], options: [...DRIVE_MOTORS, "NONE"] }),
            ...motorInputs({ motor: ["steerMotor", "Steer motor"], wiring: ["steerWiring", "Steer wiring"], options: [...DRIVE_MOTORS, "NONE"] }),
            ...lPlateInputs(),
            WHEEL_ANGLE_INPUT
        ],
        tab: "MK4i",
        mateConnector: "mateConnector"
    }),
    mk5n: new ConfiguredStudio({
        name: "mk5n",
        feature: "mk5nSwerve",
        inputs: [
            enumInput("moduleType", "Module type", SdsMk5nType),
            ...motorInputs({ motor: ["driveMotor", "Drive motor"], wiring: ["driveWiring", "Drive wiring"], options: [...DRIVE_MOTORS, "NONE"] }),
            ...motorInputs({ motor: ["steerMotor", "Steer motor"], wiring: ["steerWiring", "Steer wiring"], options: [...STEER_MOTORS, "NONE"] }),
            ...L_PLATE_INPUTS,
            WHEEL_ANGLE_INPUT
        ],
        tab: "MK5n",
        mateConnector: "mateConnector"
    })
};

const logo = new Decal(LOGO);

export const CONTENTS = [new Code(`/** The logo's size, and its middle, from the middle of the cap. */\nexport const MK5N_LOGO = ${logo.placement()};`)];

// Where each studio was last released: `fs release swerves` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

/** What reads the set outside Onshape: its studios. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/swerves/swerveTables.ts",
        studios: Object.fromEntries(Object.entries(STUDIOS).map(([name, studio]) => [name, { ...studio.manifest(), location: LOCATIONS[name] ?? null }]))
    };
}

export const EXPORTS = { "swerves.gen.json": jsonDumps(manifest(), 2) + "\n", "mk5nLogo.png": logo.png };
