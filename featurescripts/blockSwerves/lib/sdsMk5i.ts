/** SDS's MK5i, as FRCDesignLib's `Block Swerve - SDS MK5i` configures it. */

import { ConfiguredStudio } from "../../../fs/src/cli/configured-studios.ts";
import { Enum } from "../../../fs/src/cli/tables.ts";
import { DRIVE_MOTOR_INPUT, enumInput, L_PLATE_INPUTS } from "./sdsMk5.ts";

export const SdsMk5iSteerMotor = new Enum("SdsMk5iSteerMotor", ["KRAKEN_X60", "KRAKEN_X44", "NEO_VORTEX", "NEO", "NONE"], {
    KRAKEN_X60: "Kraken X60",
    KRAKEN_X44: "Kraken X44",
    NEO_VORTEX: "NEO Vortex",
    NEO: "NEO V1.1",
    NONE: "None"
});

export const sdsMk5i = new ConfiguredStudio({
    name: "sdsMk5i",
    feature: "sdsMk5iBlock",
    inputs: [DRIVE_MOTOR_INPUT, enumInput("steerMotor", "Steer motor", SdsMk5iSteerMotor), ...L_PLATE_INPUTS],
    tab: "Block MK5i",
    mateConnector: "mateConnector"
});
