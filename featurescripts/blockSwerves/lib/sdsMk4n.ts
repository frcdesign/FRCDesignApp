/** SDS's MK4n, configured. */

import { ConfiguredStudio, Input, Option } from "../../../fs/src/cli/configured-studios.ts";
import { Enum } from "../../../fs/src/cli/tables.ts";
import { BELOW_FRAME_L_PLATES, lPlateInputs, motorInputs } from "./sdsAccessories.ts";
import { WHEEL_ANGLE_INPUT } from "./wheelAngle.ts";

/** Which side of the module its motors are on: B is A's mirror image. */
export const SdsMk4nType = new Enum("SdsMk4nType", ["A", "B"], { A: "A", B: "B" });

export const sdsMk4n = new ConfiguredStudio({
    name: "sdsMk4n",
    feature: "sdsMk4nBlock",
    inputs: [
        new Input({
            id: "moduleType",
            name: "Module type",
            parameter: "moduleType",
            enumName: SdsMk4nType.name,
            options: SdsMk4nType.values.map((id) => new Option({ id, name: id, value: id })),
            default: "A"
        }),
        ...motorInputs("drive", { default: "KRAKEN_X60", powerpoleBoard: true }),
        ...motorInputs("steer", { default: "KRAKEN_X60", powerpoleBoard: true }),
        ...lPlateInputs(BELOW_FRAME_L_PLATES),
        WHEEL_ANGLE_INPUT
    ],
    tab: "Block MK4n",
    mateConnector: "mateConnector"
});
