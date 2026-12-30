/**
 * The choice of motor that every part with one shares: which it is, then how a Kraken's wires leave it. A part offers the
 * motors that fit it, and builds what's chosen with `buildLibraryMotor` (`libraryMotor.fs`).
 */

import { Input, Option } from "../../../fs/src/cli/configured-studios.ts";
import { Enum } from "../../../fs/src/cli/tables.ts";
import { MOTORS } from "../../blockMotors/blockMotorTables.ts";

const IDS = Object.keys(MOTORS);

/** By `BlockMotorType`, and none. */
export const LibraryMotor = new Enum("LibraryMotor", [...IDS, "NONE"], { ...Object.fromEntries(IDS.map((id) => [id, MOTORS[id]!.label])), NONE: "None" });

export const MotorWiring = new Enum("MotorWiring", ["POWERPOLE_BOARD", "RING_TERMINALS"], {
    POWERPOLE_BOARD: "Powerpole board",
    RING_TERMINALS: "Ring terminals"
});

/** Those a Powerpole board fits. */
const KRAKENS = IDS.filter((id) => MOTORS[id]!.boardMass !== undefined);

/** Every motor mounted by #10-32 screws on a circle `diameter` across, in inches. */
export function motorsOnCircle(diameter: number): string[] {
    return IDS.filter((id) => MOTORS[id]!.shape.mountingHoles.some((holes) => holes.thread === "10_32" && Math.abs(holes.circleDiameter - diameter * 25.4) < 0.01));
}

/** The motors each option of an input takes. */
export type Fits = Record<string, readonly string[]>;

export interface MotorInputsFields {
    /** Each input's id, which is its parameter's, then its name. */
    motor: [id: string, name: string];
    wiring: [id: string, name: string];
    /** `LibraryMotor`s, the first its default. */
    options: readonly string[];
    /** What the motor is bolted to, where an input chooses it. */
    on?: { input: string; fits: Fits };
}

export function motorInputs({ motor: [motor, motorName], wiring: [wiring, wiringName], options, on }: MotorInputsFields): Input[] {
    const listOf = (enumeration: Enum, values: readonly string[]) => values.map((value) => new Option({ id: value, name: enumeration.names![value]!, value }));
    const krakens = options.filter((id) => KRAKENS.includes(id));
    const mounts = (id: string) => (on ? Object.keys(on.fits).filter((mount) => id === "NONE" || on.fits[mount]!.includes(id)).map((mount) => ({ [on.input]: mount })) : [{}]);
    const motors = listOf(LibraryMotor, options).map((option) => (on && option.id !== "NONE" ? option.replace({ shownWhen: mounts(option.id) }) : option));
    return [
        new Input({ id: motor, name: motorName, parameter: motor, enumName: LibraryMotor.name, options: motors, shownWhen: on && mounts("NONE") }),
        ...(krakens.length === 0
            ? []
            : [
                  new Input({
                      id: wiring,
                      name: wiringName,
                      parameter: wiring,
                      enumName: MotorWiring.name,
                      options: listOf(MotorWiring, MotorWiring.values),
                      shownWhen: krakens.length === options.length ? undefined : krakens.flatMap((id) => mounts(id).map((mount) => ({ ...mount, [motor]: id })))
                  })
              ])
    ];
}
