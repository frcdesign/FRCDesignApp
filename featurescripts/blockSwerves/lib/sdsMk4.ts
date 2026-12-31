/** SDS's MK4, configured. */

import { ConfiguredStudio } from "../../../fs/src/cli/configured-studios.ts";
import { motorInputs } from "./sdsAccessories.ts";
import { WHEEL_ANGLE_INPUT } from "./wheelAngle.ts";

export const sdsMk4 = new ConfiguredStudio({
    name: "sdsMk4",
    feature: "sdsMk4Block",
    inputs: [
        ...motorInputs("drive", { default: "KRAKEN_X60", powerpoleBoard: false }),
        ...motorInputs("steer", { default: "KRAKEN_X60", powerpoleBoard: false }),
        WHEEL_ANGLE_INPUT
    ],
    tab: "Block MK4",
    mateConnector: "mateConnector"
});
