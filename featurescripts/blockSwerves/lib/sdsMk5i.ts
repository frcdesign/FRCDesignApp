/** SDS's MK5i, as FRCDesignLib's `Block Swerve - SDS MK5i` configures it. */

import { ConfiguredStudio } from "../../../fs/src/cli/configured-studios.ts";
import { Enum } from "../../../fs/src/cli/tables.ts";
import { DRIVE_MOTOR_INPUT, enumInput, L_PLATE_INPUTS } from "./sdsMk5.ts";
import { WHEEL_ANGLE_INPUT } from "./wheelAngle.ts";

export const SdsMk5iSteerMotor = new Enum("SdsMk5iSteerMotor", ["KRAKEN_X60", "KRAKEN_X44", "NEO_VORTEX", "NEO", "NEO_2_0", "FALCON_500_V3", "FALCON_500_V1_V2", "THRIFTY_PULSAR", "NONE"], {
    KRAKEN_X60: "Kraken X60",
    KRAKEN_X44: "Kraken X44",
    NEO_VORTEX: "NEO Vortex",
    NEO: "NEO V1.1",
    NEO_2_0: "NEO V2.0",
    FALCON_500_V3: "Falcon 500 V3",
    FALCON_500_V1_V2: "Falcon 500 V1/2",
    THRIFTY_PULSAR: "Thrifty Pulsar",
    NONE: "None"
});

export const sdsMk5i = new ConfiguredStudio({
    name: "sdsMk5i",
    feature: "sdsMk5iBlock",
    inputs: [DRIVE_MOTOR_INPUT, enumInput("steerMotor", "Steer motor", SdsMk5iSteerMotor), ...L_PLATE_INPUTS, WHEEL_ANGLE_INPUT],
    tab: "Block MK5i",
    mateConnector: "mateConnector"
});
