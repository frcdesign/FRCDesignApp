/** What the MK5i's and MK5n's configurations share: their drive motors, and their L plates. */

import { Input, Option } from "../../../fs/src/cli/configured-studios.ts";
import { Enum } from "../../../fs/src/cli/tables.ts";
import { BlockMotorType } from "../../blockMotors/blockMotorTables.ts";
import { lPlateInputs } from "./sdsAccessories.ts";

/** By `BlockMotorType`: those SDS supplies pinions for, then the rest its bolt circle fits. */
const NAMES = { ...BlockMotorType.names, NONE: "None" };
export const SdsMk5DriveMotor = new Enum("SdsMk5DriveMotor", ["KRAKEN_X60", "NEO_VORTEX", "NEO", "NEO_2_0", "FALCON_500_V3", "FALCON_500_V1_V2", "NONE"], NAMES);

/** A List of all an enum's values, the first its default. */
export function enumInput(id: string, name: string, enumeration: Enum): Input {
    const options = enumeration.values.map((value) => new Option({ id: value, name: enumeration.names![value]!, value }));
    return new Input({ id, name, parameter: id, enumName: enumeration.name, options });
}

/** Whether a Kraken has its powerpole board, asked only when it's chosen. */
export function powerpoleInput(id: string, name: string, motor: string, kraken: string, fallback: boolean): Input {
    return new Input({ id, name, parameter: id, kind: "boolean", default: String(fallback), shownWhen: [{ [motor]: kraken }] });
}

export const DRIVE_MOTOR_INPUT = enumInput("driveMotor", "Drive motor", SdsMk5DriveMotor);
export const L_PLATE_INPUTS = lPlateInputs(["BELOW_FRAME", "CORNER_BLOCK", "CUSTOM", "ABOVE_FRAME", "NONE"]);
