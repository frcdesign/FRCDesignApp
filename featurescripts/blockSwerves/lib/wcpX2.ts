/** WCP's Swerve X2 family, as FRCDesignLib's `Block Swerve - WCP Swerve X2` configures it. */

import { type Combinations, ConfiguredStudio, Input, Option } from "../../../fs/src/cli/configured-studios.ts";
import { Enum } from "../../../fs/src/cli/tables.ts";
import { WHEEL_ANGLE_INPUT } from "./wheelAngle.ts";

export const WcpX2Configuration = new Enum(
    "WcpX2Configuration",
    ["X2", "X2_RIGHT", "X2_LEFT", "X2I", "X2T_RIGHT", "X2T_LEFT", "X2C_RIGHT", "X2C_LEFT"],
    {
        X2: "X2",
        X2_RIGHT: "X2 Right",
        X2_LEFT: "X2 Left",
        X2I: "X2i",
        X2T_RIGHT: "X2t Right",
        X2T_LEFT: "X2t Left",
        X2C_RIGHT: "X2c Right",
        X2C_LEFT: "X2c Left"
    }
);
export const WcpX2Mount = new Enum("WcpX2Mount", ["CORNER", "TUBE"], { CORNER: "Corner", TUBE: "Tube" });
export const WcpX2EncoderOrientation = new Enum("WcpX2EncoderOrientation", ["STRAIGHT", "DIAGONAL"], {
    STRAIGHT: "Straight",
    DIAGONAL: "Diagonal"
});

/** A motor an option builds: a `BlockMotorType`, and the option's id where another option builds the same. */
export interface WcpMotor {
    id?: string;
    name: string;
    motor: string;
    shownWhen?: Combinations;
}

/** A List of motors, in order, the first its default. */
export function wcpMotorInput(id: string, name: string, motors: readonly WcpMotor[]): Input {
    return new Input({
        id,
        name,
        parameter: id,
        enumName: "BlockMotorType",
        options: motors.map((entry) => new Option({ id: entry.id ?? entry.motor, name: entry.name, value: entry.motor, shownWhen: entry.shownWhen }))
    });
}

/** A List of an enum's values, the first its default. */
export function wcpListInput(id: string, name: string, enumeration: Enum, fields: { default?: string; shownWhen?: Combinations } = {}): Input {
    const options = enumeration.values.map((value) => new Option({ id: value, name: enumeration.names![value]!, value }));
    return new Input({ id, name, parameter: id, enumName: enumeration.name, options, ...fields });
}

const configurations = (matches: (id: string) => boolean): Combinations =>
    WcpX2Configuration.values.filter(matches).map((configuration) => ({ configuration }));

const isX2c = (id: string) => id.startsWith("X2C");
// An X2c's steer motor is beside its drive motor, so only narrow ones fit
const NOT_X2C = configurations((id) => !isX2c(id));

const NEO_VORTEX = { name: "NEO Vortex", motor: "NEO_VORTEX" };
const FALCON_500_V1_V2 = { name: "Falcon 500 V1/2", motor: "FALCON_500_V1_V2" };
const FALCON_500_V3 = { name: "Falcon 500 V3", motor: "FALCON_500_V3" };

export const wcpX2 = new ConfiguredStudio({
    name: "wcpX2",
    feature: "wcpX2Block",
    inputs: [
        wcpListInput("configuration", "Configuration", WcpX2Configuration),
        wcpListInput("mount", "Mount", WcpX2Mount),
        new Input({
            id: "bottomSupportPlate",
            name: "Bottom Support Plate",
            parameter: "bottomSupportPlate",
            kind: "boolean",
            default: "true",
            shownWhen: [{ mount: "CORNER" }]
        }),
        new Input({
            id: "plateOffset",
            name: "Plate Offset",
            parameter: "plateOffset",
            kind: "quantity",
            unit: "in",
            min: 0,
            max: 12,
            default: "2 in"
        }),
        wcpMotorInput("driveMotor", "Drive Motor", [
            { name: "Kraken X60", motor: "KRAKEN_X60" },
            { name: "NEO V2.0", motor: "NEO_2_0" },
            NEO_VORTEX,
            FALCON_500_V1_V2,
            FALCON_500_V3,
            { name: "NEO V1.1", motor: "NEO" },
            { name: "NEO V1.0", motor: "NEO_1_0" }
        ]),
        wcpMotorInput("steerMotor", "Steer Motor", [
            { name: "Kraken X60", motor: "KRAKEN_X60", shownWhen: NOT_X2C },
            { name: "Kraken X44", motor: "KRAKEN_X44" },
            { name: "NEO V2.0", motor: "NEO_2_0", shownWhen: NOT_X2C },
            { ...NEO_VORTEX, shownWhen: NOT_X2C },
            { ...FALCON_500_V1_V2, shownWhen: NOT_X2C },
            { ...FALCON_500_V3, shownWhen: NOT_X2C },
            { name: "NEO V1.1", motor: "NEO", shownWhen: NOT_X2C },
            { name: "NEO V1.0", motor: "NEO_1_0", shownWhen: NOT_X2C },
            { name: "Thrifty Pulsar", motor: "THRIFTY_PULSAR" },
            // The reference builds it as a Kraken X44
            { id: "CTRE_MINION", name: "CTRE Minion", motor: "KRAKEN_X44" }
        ]),
        wcpListInput("encoderOrientation", "Encoder Orientation", WcpX2EncoderOrientation, {
            default: "DIAGONAL",
            shownWhen: configurations((id) => id === "X2I" || id.startsWith("X2T") || isX2c(id))
        }),
        WHEEL_ANGLE_INPUT
    ],
    tab: "Block Swerve X2",
    mateConnector: "mateConnector"
});
