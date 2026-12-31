/** SDS's MK5n, as FRCDesignLib's `Block Swerve - SDS MK5n` configures it. */

import { ConfiguredStudio } from "../../../fs/src/cli/configured-studios.ts";
import { Enum } from "../../../fs/src/cli/tables.ts";
import { DRIVE_MOTOR_INPUT, enumInput, L_PLATE_INPUTS, powerpoleInput } from "./sdsMk5.ts";
import { WHEEL_ANGLE_INPUT } from "./wheelAngle.ts";

/** Which side of the module its motors are on: B is A's mirror image. */
export const SdsMk5nType = new Enum("SdsMk5nType", ["A", "B"], { A: "A", B: "B" });
export const SdsMk5nSteerMotor = new Enum("SdsMk5nSteerMotor", ["KRAKEN_X44", "THRIFTY_PULSAR", "NONE"], {
    KRAKEN_X44: "Kraken X44",
    THRIFTY_PULSAR: "Thrifty Pulsar",
    NONE: "None"
});

export const sdsMk5n = new ConfiguredStudio({
    name: "sdsMk5n",
    feature: "sdsMk5nBlock",
    inputs: [
        enumInput("moduleType", "Module type", SdsMk5nType),
        DRIVE_MOTOR_INPUT,
        powerpoleInput("drivePowerpoleBoard", "Drive powerpole board", "driveMotor", "KRAKEN_X60", true),
        enumInput("steerMotor", "Steer motor", SdsMk5nSteerMotor),
        powerpoleInput("steerPowerpoleBoard", "Steer powerpole board", "steerMotor", "KRAKEN_X44", true),
        ...L_PLATE_INPUTS,
        WHEEL_ANGLE_INPUT
    ],
    tab: "Block MK5n",
    mateConnector: "mateConnector"
});
