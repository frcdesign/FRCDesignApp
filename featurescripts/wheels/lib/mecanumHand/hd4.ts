/**
 * Hand-measured solids of AndyMark's 4 in HD mecanum wheels (see `lib/mecanumHand.ts`), each from its own STEP file, in
 * `vendor/mecanum/hand/`: the two molded hub halves, the two steel side plates, and each roller's axle screw and nut.
 *
 * - each hub half: its drafted drum revolved, less its pockets; its flange a prism of its outline, less its pockets, bolt
 *   holes and each roller's clearance, a cylinder about the roller's axis; and its boss and pins, prisms;
 * - each side plate: its flat star a prism of its outline, and each of its 9 tabs, measured on its own: the bend an
 *   extrude of its 45° section along the bend's axis, the tab a prism of its outline in its own plane;
 * - the roller screw: its turned profile, less its hex socket;
 * - the roller nut: its turned, chamfered profile, less what lies outside its hex.
 * The pockets' 1° draft is left out: each pocket is a prism of its section midway down.
 * Vendor clearances are closed so the wheel is one part: each plate's rivet holes sit 0.05 mm inside their rivets;
 * each nut's bore is the screw's thread root, as a threaded nut's is; and a 2 mm collar on each screw reaches into its
 * roller's bore, as 3918R's model has only one roller sleeve.
 * Flush faces make the union slow, so where they're hidden each solid reaches 0.15 mm into the one against it: a
 * flange into its plate (a ring clear of the plate's edges), a boss and pins into their flange and drum, each screw
 * head and nut into its tab, and one hub half into the other (a ring clear of its pockets: their flush rims fill a
 * pocket on 4763L). A hole through a boss and its flange is cut from both by one loop.
 */

import { definitionFiles, modulePath } from "../../../../fs/src/cli/definitions.ts";
import { dirname, join } from "../../../../fs/src/util/path.ts";
import type { MecanumSolid } from "../mecanum.ts";

const FOLDER = join(dirname(dirname(dirname(modulePath(import.meta.url)))), "vendor", "mecanum", "hand");

const hand = (model: string): MecanumSolid[] => JSON.parse(definitionFiles().readText(join(FOLDER, `${model.replace("/", "-")}.json`))) as MecanumSolid[];

export const SOLIDS: Record<string, MecanumSolid[]> = Object.fromEntries(
    ["am/am-3918L", "am/am-3918R", "am/am-4763L", "am/am-4763R"].map((model) => [model, hand(model)])
);
