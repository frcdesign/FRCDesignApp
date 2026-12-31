/** SDS's MK4i, configured. */

import { ConfiguredStudio } from "../../../fs/src/cli/configured-studios.ts";
import { lPlateInputs, motorInputs } from "./sdsAccessories.ts";
import { WHEEL_ANGLE_INPUT } from "./wheelAngle.ts";

export const sdsMk4i = new ConfiguredStudio({
    name: "sdsMk4i",
    feature: "sdsMk4iBlock",
    inputs: [
        ...motorInputs("drive", { default: "NEO_VORTEX", powerpoleBoard: true }),
        ...motorInputs("steer", { default: "KRAKEN_X60", powerpoleBoard: true }),
        ...lPlateInputs(),
        WHEEL_ANGLE_INPUT
    ],
    tab: "Block MK4i",
    mateConnector: "mateConnector"
});
