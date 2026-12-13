/**
 * Hand-measured solids of AndyMark's 6 in SR mecanum wheels (see `lib/mecanumHand.ts`), in
 * `vendor/mecanum/hand/<model>.json`, each measured off its own STEP file:
 *
 * - each dish, its turned profile revolved, less its bolt holes, its flange 0.175 mm into its plate: flush, the
 *   evaluator's union takes minutes;
 * - each side plate, its flat star as a prism of its outline, and one of its 15 bent tabs: the bend a 45° revolve of
 *   its section about the bend's axis, the tab a prism of its outline in its own plane;
 * - the roller screw, its turned profile with its hex socket cut;
 * - the roller nut, its turned profile, bored to the screw's diameter, common its hex.
 */

import { definitionFiles, modulePath } from "../../../../fs/src/cli/definitions.ts";
import { dirname, join } from "../../../../fs/src/util/path.ts";
import type { MecanumSolid } from "../mecanum.ts";

const FOLDER = join(dirname(dirname(dirname(modulePath(import.meta.url)))), "vendor", "mecanum", "hand");

const MODELS = ["am/am-3479L", "am/am-3479R"];

export const SOLIDS: Record<string, MecanumSolid[]> = Object.fromEntries(
    MODELS.map((model) => [model, JSON.parse(definitionFiles().readText(join(FOLDER, `${model.replace("/", "-")}.json`))) as MecanumSolid[]])
);
