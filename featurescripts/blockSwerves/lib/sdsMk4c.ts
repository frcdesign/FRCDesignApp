/** SDS's MK4c, configured. */

import { ConfiguredStudio } from "../../../fs/src/cli/configured-studios.ts";
import { BELOW_FRAME_L_PLATES, lPlateInputs, motorInputs } from "./sdsAccessories.ts";
import { WHEEL_ANGLE_INPUT } from "./wheelAngle.ts";

export const sdsMk4c = new ConfiguredStudio({
    name: "sdsMk4c",
    feature: "sdsMk4cBlock",
    inputs: [
        ...motorInputs("drive", { default: "KRAKEN_X60", powerpoleBoard: false }),
        ...motorInputs("steer", { default: "KRAKEN_X60", powerpoleBoard: false }),
        ...lPlateInputs(BELOW_FRAME_L_PLATES),
        WHEEL_ANGLE_INPUT
    ],
    tab: "Block MK4c",
    mateConnector: "mateConnector"
});
