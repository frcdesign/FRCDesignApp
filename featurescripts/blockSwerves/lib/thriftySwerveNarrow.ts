import { ConfiguredStudio, Input, Option } from "../../../fs/src/cli/configured-studios.ts";
import { Enum } from "../../../fs/src/cli/tables.ts";
import { motorInput } from "./thriftySwerve.ts";
import { WHEEL_ANGLE_INPUT } from "./wheelAngle.ts";

export const ThriftySwerveNarrowSide = new Enum("ThriftySwerveNarrowSide", ["A", "B"], { A: "A", B: "B" });

/** The Thrifty Bot's Thrifty Swerve Narrow module, whose two sides mirror each other. */
export const thriftySwerveNarrow = new ConfiguredStudio({
    name: "thriftySwerveNarrow",
    feature: "thriftySwerveNarrowBlock",
    inputs: [
        new Input({
            id: "moduleSide",
            name: "Side",
            parameter: "moduleSide",
            enumName: ThriftySwerveNarrowSide.name,
            options: ThriftySwerveNarrowSide.values.map((id) => new Option({ id, name: ThriftySwerveNarrowSide.names![id]!, value: id })),
            default: "A"
        }),
        motorInput("driveMotor", "Drive motor", ["KRAKEN_X60", "NEO_VORTEX", "NEO_1_0", "NEO_1_1", "NEO_2_0"]),
        motorInput("steerMotor", "Steer motor", ["KRAKEN_X44", "THRIFTY_PULSAR"]),
        new Input({ id: "bottomPlate", name: "Bottom plate", parameter: "bottomPlate", kind: "boolean", default: "true" }),
        new Input({ id: "encoderCover", name: "Encoder cover", parameter: "encoderCover", kind: "boolean", default: "true" }),
        WHEEL_ANGLE_INPUT
    ],
    tab: "Thrifty Swerve Narrow",
    mateConnector: "mateConnector"
});
