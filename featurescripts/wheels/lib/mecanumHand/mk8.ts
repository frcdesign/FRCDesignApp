/**
 * Hand-measured solids of AndyMark's 8 in MK mecanum wheels (see `lib/mecanumHand.ts`), in
 * `vendor/mecanum/hand/<model>.json`, each measured off its own STEP file:
 *
 * - each side plate, its flat star as a prism of its outline, and one of its 12 bent tabs: the bend a 45° revolve of
 *   its section about the bend's axis, the tab a prism of its outline in its own plane;
 * - each molded hub half, its outside revolved, less each pocket and hole as a prism of its section through the depth
 *   it runs, and plus its lobes beyond the revolve, a prism of their section;
 * - the roller screw, its turned profile less its hex socket;
 * - the roller nut, its turned profile less what's outside its hex;
 * - the hub bolts, a flanged hex head turned less what's outside its hex, on a plain shank at the thread's major
 *   diameter, as a thread is helical.
 *
 * A common of the nut's or head's hex loses its body when copied, so each cuts a square less the hex.
 * A hub's drafted pockets are prisms of their section midway through each depth between its flat faces.
 * Vendor clearances are closed so the wheel is one part: a sleeve through each roller's bushing reaches 0.05 mm into
 * the roller and its screw, and each plate's rivet holes sit 0.05 mm inside their rivets. Flush faces make the union
 * slow, so where they're hidden each plate, lobe, screw head and nut reaches 0.15 mm into what it sits on, and the
 * outboard hub half 0.15 mm into the inboard one. The hull's two small fillets are square corners: each pocket ending
 * on a plane a fillet is tangent to costs OpenCascade a minute.
 */

import { definitionFiles, modulePath } from "../../../../fs/src/cli/definitions.ts";
import { dirname, join } from "../../../../fs/src/util/path.ts";
import type { MecanumSolid } from "../mecanum.ts";

const FOLDER = join(dirname(dirname(dirname(modulePath(import.meta.url)))), "vendor", "mecanum", "hand");

const measured = (model: string): MecanumSolid[] =>
    JSON.parse(definitionFiles().readText(join(FOLDER, `${model.replace("/", "-")}.json`))) as MecanumSolid[];

export const SOLIDS: Record<string, MecanumSolid[]> = Object.fromEntries(["am/am-3340L", "am/am-3340R"].map((model) => [model, measured(model)]));
