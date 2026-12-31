/** WCP's Swerve X2S and X2St, as FRCDesignLib's `Block Swerve - WCP Swerve X2S` configures them. */

import { ConfiguredStudio } from "../../../fs/src/cli/configured-studios.ts";
import { Enum } from "../../../fs/src/cli/tables.ts";
import { wcpListInput, wcpMotorInput } from "./wcpX2.ts";
import { WHEEL_ANGLE_INPUT } from "./wheelAngle.ts";

export const WcpX2sStyle = new Enum("WcpX2sStyle", ["X2S_LEFT", "X2S_RIGHT", "X2ST_LEFT", "X2ST_RIGHT"], {
    X2S_LEFT: "X2S (Left)",
    X2S_RIGHT: "X2S (Right)",
    X2ST_LEFT: "X2St (Left)",
    X2ST_RIGHT: "X2St (Right)"
});
export const WcpX2sMounting = new Enum("WcpX2sMounting", ["STANDARD", "LOWER_SUPPORT"], {
    STANDARD: "Standard",
    LOWER_SUPPORT: "Lower Support"
});

export const wcpX2s = new ConfiguredStudio({
    name: "wcpX2s",
    feature: "wcpX2sBlock",
    inputs: [
        wcpListInput("style", "Style", WcpX2sStyle),
        wcpMotorInput("driveMotor", "Drive Motor", [
            { name: "Kraken X60", motor: "KRAKEN_X60" },
            { name: "NEO Vortex", motor: "NEO_VORTEX" },
            { name: "Falcon 500 V1/V2", motor: "FALCON_500_V1_V2" },
            { name: "Falcon 500 V3", motor: "FALCON_500_V3" },
            { name: "NEO", motor: "NEO" }
        ]),
        wcpMotorInput("steerMotor", "Steer Motor", [{ name: "Kraken X44", motor: "KRAKEN_X44" }]),
        wcpListInput("mounting", "Mounting", WcpX2sMounting),
        WHEEL_ANGLE_INPUT
    ],
    tab: "Block Swerve X2S",
    mateConnector: "mateConnector"
});
