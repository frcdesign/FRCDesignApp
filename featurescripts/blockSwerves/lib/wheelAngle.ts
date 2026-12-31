/** How far a swerve's wheel is steered, which every module's configuration takes. */

import { Input } from "../../../fs/src/cli/configured-studios.ts";
import { Code } from "../../../fs/src/cli/gen.ts";

// With a module at each corner, 45 degrees points every wheel round the robot's center, so it could turn in place
const ANGLE = { min: -180, max: 180, default: 45 };

export const WHEEL_ANGLE_INPUT = new Input({
    id: "wheelAngle",
    name: "Wheel angle",
    parameter: "wheelAngle",
    kind: "quantity",
    unit: "deg",
    min: ANGLE.min,
    max: ANGLE.max,
    default: `${ANGLE.default} deg`
});

export const WHEEL_ANGLE_BOUNDS = new Code(
    "/** From the module's X to the way its wheel rolls. At each of a robot's corners, the default is round its center. */\n" +
        `export const WHEEL_ANGLE_BOUNDS = { (degree) : [${ANGLE.min}, ${ANGLE.default}, ${ANGLE.max}] } as AngleBoundSpec;`
);
