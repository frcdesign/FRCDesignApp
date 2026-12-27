/** What SDS's block modules share: their motors, their L plate options, and the inputs both are chosen with. */

import { Input, Option } from "../../../fs/src/cli/configured-studios.ts";
import { Code, Import } from "../../../fs/src/cli/gen.ts";
import { Enum } from "../../../fs/src/cli/tables.ts";
import { BlockMotorType } from "../../blockMotors/blockMotorTables.ts";

/** What goes on the far side of the frame's tubes from the module, or, above the frame, on top of them. */
export const SdsLPlate = new Enum("SdsLPlate", ["BELOW_FRAME", "TTB_CORNER_BLOCK", "CORNER_BLOCK", "LOWERING_KIT", "ABOVE_FRAME", "CUSTOM", "NONE"], {
    BELOW_FRAME: "Below frame",
    TTB_CORNER_BLOCK: "Below frame + TTB corner block",
    CORNER_BLOCK: "Below frame + corner block",
    LOWERING_KIT: "Below frame + lowering kit",
    ABOVE_FRAME: "Above frame",
    CUSTOM: "Below frame custom",
    NONE: "None"
});

/** An MK4's L plate options, as SDS's own corner block only fits its MK5s, and one's whose L plate only goes below the frame. */
const MK4_L_PLATES = SdsLPlate.values.filter((value) => value !== "CORNER_BLOCK");
export const BELOW_FRAME_L_PLATES = MK4_L_PLATES.filter((value) => value !== "ABOVE_FRAME");

/** The motors every MK4 module takes, as `BlockMotorType`s, with the names the reference shows. */
const MOTORS: Record<string, string> = {
    KRAKEN_X60: "Kraken X60",
    NEO_VORTEX: "NEO Vortex",
    NEO: "NEO",
    NEO_2_0: "NEO 2.0",
    FALCON_500_V1_V2: "Falcon 500 V1/V2",
    FALCON_500_V3: "Falcon 500 V3"
};

const SPACING = { min: 0, max: 100, default: 2 };

/** A `<Drive or Steer> motor` input, and its powerpole board's where the module offers one. */
export function motorInputs(role: "drive" | "steer", options: { default: string; powerpoleBoard: boolean }): Input[] {
    const title = role === "drive" ? "Drive" : "Steer";
    const motor = new Input({
        id: `${role}Motor`,
        name: `${title} motor`,
        parameter: `${role}Motor`,
        enumName: BlockMotorType.name,
        options: Object.entries(MOTORS).map(([id, name]) => new Option({ id, name, value: id })),
        default: options.default
    });
    if (!options.powerpoleBoard) return [motor];
    const id = `${role}PowerpoleBoard`;
    return [
        motor,
        new Input({
            id,
            name: `${title} powerpole board`,
            parameter: id,
            kind: "boolean",
            default: "false",
            shownWhen: [{ [motor.id]: "KRAKEN_X60" }]
        })
    ];
}

/** The L plate input, offering `values` of `SdsLPlate`, and its custom spacing. */
export function lPlateInputs(values: readonly string[] = MK4_L_PLATES): Input[] {
    return [
        new Input({
            id: "lPlate",
            name: "L plate",
            parameter: "lPlate",
            enumName: SdsLPlate.name,
            options: values.map((id) => new Option({ id, name: SdsLPlate.names![id]!, value: id })),
            default: "BELOW_FRAME"
        }),
        new Input({
            id: "lPlateSpacing",
            name: "Custom L plate spacing",
            parameter: "lPlateSpacing",
            kind: "quantity",
            unit: "in",
            min: SPACING.min,
            max: SPACING.max,
            default: `${SPACING.default} in`
        })
    ];
}

export const SDS_CONTENTS = [
    new Import("blockMotors/blockMotorTables.gen.fs", true),
    SdsLPlate,
    new Code(
        "/** From an SDS module's plate to its L plate: a 2 in. tube, by default. */\n" +
            `export const SDS_L_PLATE_SPACING_BOUNDS = { (inch) : [${SPACING.min}, ${SPACING.default}, ${SPACING.max}], (millimeter) : 50 } as LengthBoundSpec;`
    )
];
