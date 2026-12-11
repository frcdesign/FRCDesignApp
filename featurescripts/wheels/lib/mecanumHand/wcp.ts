/**
 * Hand-measured solids of WCP's 2 in vectored intake wheels (WCP-0353 and 0354), in `vendor/mecanum/hand/<model>.json`,
 * each measured off its own STEP file, which holds the whole wheel as one molded body:
 *
 * - each roller, its chamfered tube revolved;
 * - each axle, its round ends revolved, less the flats that leave its middle a web, and the web as a prism of its
 *   section, out through the roller's wall towards the hub;
 * - the hub's core, a prism of its outline and hex bore;
 * - each side plate, a prism of its outline, pockets and hex bore from the core to its face, less each roller's
 *   cradle, a cylinder 1 mm clear of the roller turned about its axis;
 * - through both, each screw hole turned: the clearance and the counterbore on its head's side, the tapped hole on
 *   the other;
 * - each screw's head, turned, less its socket.
 * The molded walls are drafted 1°, which no prism makes: the core's is its section 1 mm off its middle, each plate's its
 * section midway through its flat (9.806 to 12.7 mm). The plate's lofted rim and the arms under it are left to its prism.
 */

import { definitionFiles, modulePath } from "../../../../fs/src/cli/definitions.ts";
import { dirname, join } from "../../../../fs/src/util/path.ts";
import type { MecanumSolid } from "../mecanum.ts";

const FOLDER = join(dirname(dirname(dirname(modulePath(import.meta.url)))), "vendor", "mecanum", "hand");

const measured = (model: string): MecanumSolid[] =>
    JSON.parse(definitionFiles().readText(join(FOLDER, `${model.replace("/", "-")}.json`))) as MecanumSolid[];

export const SOLIDS: Record<string, MecanumSolid[]> = Object.fromEntries(["wcp/WCP-0353", "wcp/WCP-0354"].map((model) => [model, measured(model)]));
