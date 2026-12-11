/**
 * Hand-measured solids of AndyMark's 2.25 in HD vectored intake wheels (am-4418L and R), each from its own STEP file:
 * - spring pins: their turned profile, less their slot;
 * - button head screws at the rollers' ends: their head turned, less the hex socket, on a plain shank holding the
 *   thread's volume, as a thread is helical;
 * - hub halves: their turned profile, less the hex bore and pin holes, with the bosses that locate the side plate;
 * - side plates: their flat, and each tab, bent by a partial revolve and extruded along its own normal.
 * The hub's pockets for the plate's bends are left out: the bends fill them. A bend's sides are square to it, at the
 * mean of where the flat and the tab end it, as the vendor's taper across the bend isn't a revolve.
 * A sleeve closes the gap between each roller's core and its tire, so the wheel is one part.
 * The solids are in the order `uniteBodies` needs: each eight it unites at once come out one body.
 */

import { definitionFiles, modulePath } from "../../../../fs/src/cli/definitions.ts";
import { dirname, join } from "../../../../fs/src/util/path.ts";
import type { MecanumSolid } from "../mecanum.ts";

const FOLDER = join(dirname(dirname(dirname(modulePath(import.meta.url)))), "vendor", "mecanum", "hand");

const measured = (model: string): MecanumSolid[] =>
    JSON.parse(definitionFiles().readText(join(FOLDER, `${model.replace("/", "-")}.json`))) as MecanumSolid[];

export const SOLIDS: Record<string, MecanumSolid[]> = Object.fromEntries(["am/am-4418L", "am/am-4418R"].map((model) => [model, measured(model)]));
