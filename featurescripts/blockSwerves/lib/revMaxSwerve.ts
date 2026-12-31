import { ConfiguredStudio, Input, Option } from "../../../fs/src/cli/configured-studios.ts";
import { Enum } from "../../../fs/src/cli/tables.ts";
import { WHEEL_ANGLE_INPUT } from "./wheelAngle.ts";

export const RevMaxSwerveDriveMotor = new Enum("RevMaxSwerveDriveMotor", ["NEO_VORTEX", "NEO", "KRAKEN_X60", "FALCON_500_V1_V2"], {
    NEO_VORTEX: "NEO Vortex",
    NEO: "NEO",
    KRAKEN_X60: "Kraken X60",
    FALCON_500_V1_V2: "Falcon 500 V1/V2"
});
export const RevMaxSwerveDirection = new Enum("RevMaxSwerveDirection", ["LEFT", "RIGHT"], { LEFT: "Left", RIGHT: "Right" });

/** REV's 3 in MAXSwerve module. */
export const revMaxSwerve = new ConfiguredStudio({
    name: "revMaxSwerve",
    feature: "revMaxSwerveBlock",
    inputs: [
        new Input({
            id: "driveMotor",
            name: "Drive motor",
            parameter: "driveMotor",
            enumName: RevMaxSwerveDriveMotor.name,
            options: RevMaxSwerveDriveMotor.values.map((id) => new Option({ id, name: RevMaxSwerveDriveMotor.names![id]!, value: id })),
            default: "NEO_VORTEX"
        }),
        new Input({
            id: "assemblyDirection",
            name: "Assembly direction",
            parameter: "assemblyDirection",
            enumName: RevMaxSwerveDirection.name,
            options: RevMaxSwerveDirection.values.map((id) => new Option({ id, name: RevMaxSwerveDirection.names![id]!, value: id })),
            default: "LEFT"
        }),
        new Input({
            id: "motorControllerBracket",
            name: "Motor controller bracket",
            parameter: "motorControllerBracket",
            kind: "boolean",
            default: "false"
        }),
        WHEEL_ANGLE_INPUT
    ],
    tab: "REV MAXSwerve",
    mateConnector: "mateConnector"
});
