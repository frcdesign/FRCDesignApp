import { ConfiguredStudio, Input, Option } from "../../../fs/src/cli/configured-studios.ts";
import { Enum } from "../../../fs/src/cli/tables.ts";
import { WHEEL_ANGLE_INPUT } from "./wheelAngle.ts";

/** Every motor either Thrifty Swerve drives or steers with. */
export const ThriftySwerveMotor = new Enum(
    "ThriftySwerveMotor",
    ["KRAKEN_X60", "KRAKEN_X44", "NEO_VORTEX", "NEO_1_1", "NEO_1_0", "NEO_2_0", "THRIFTY_PULSAR"],
    {
        KRAKEN_X60: "Kraken X60",
        KRAKEN_X44: "Kraken X44",
        NEO_VORTEX: "NEO Vortex",
        NEO_1_1: "NEO 1.1",
        NEO_1_0: "NEO 1.0",
        NEO_2_0: "NEO 2.0",
        THRIFTY_PULSAR: "Thrifty Pulsar 775"
    }
);

/** An input offering `motors`, the first its default. */
export function motorInput(id: string, name: string, motors: readonly string[]): Input {
    return new Input({
        id,
        name,
        parameter: id,
        enumName: ThriftySwerveMotor.name,
        options: motors.map((motor) => new Option({ id: motor, name: ThriftySwerveMotor.names![motor]!, value: motor })),
        default: motors[0]!
    });
}

/** The Thrifty Bot's Thrifty Swerve module. */
export const thriftySwerve = new ConfiguredStudio({
    name: "thriftySwerve",
    feature: "thriftySwerveBlock",
    inputs: [
        motorInput("driveMotor", "Drive motor", ["KRAKEN_X60", "NEO_VORTEX", "NEO_1_1", "NEO_1_0", "NEO_2_0"]),
        motorInput("steerMotor", "Steer motor", ThriftySwerveMotor.values),
        new Input({ id: "cornerBlock", name: "Corner block", parameter: "cornerBlock", kind: "boolean", default: "true" }),
        new Input({ id: "bottomPlate", name: "Bottom plate", parameter: "bottomPlate", kind: "boolean", default: "true" }),
        WHEEL_ANGLE_INPUT
    ],
    tab: "Thrifty Swerve",
    mateConnector: "mateConnector"
});
