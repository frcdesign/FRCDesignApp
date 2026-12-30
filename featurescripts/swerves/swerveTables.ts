/**
 * FRCDesign's library swerve modules, generated for FRCDesignApp: vendors' modules in full detail, each built by its own
 * function in FeatureScript (`mk5n.fs`), with its logo as a decal, drawn here from its outlines (`lib/`).
 *
 * Each configures as its block swerve does, so one can stand in for the other.
 */

import { readLocations } from "../../fs/src/cli/configured-studios.ts";
import { Decal } from "../../fs/src/cli/decal-art.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

import { sdsMk5n } from "../blockSwerves/lib/sdsMk5n.ts";
import { LOGO } from "./lib/mk5nArt.ts";

export const STUDIOS = { mk5n: sdsMk5n.replace({ name: "mk5n", feature: "mk5nSwerve", tab: "MK5n" }) };

const logo = new Decal(LOGO);

export const CONTENTS = [new Code(`/** The logo's size, and its middle, from the middle of the cap. */\nexport const MK5N_LOGO = ${logo.placement()};`)];

// Where each studio was last released: `fs release swerves` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

/** What reads the set outside Onshape: its studios. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/swerves/swerveTables.ts",
        studios: Object.fromEntries(Object.entries(STUDIOS).map(([name, studio]) => [name, { ...studio.manifest(), location: LOCATIONS[name] ?? null }]))
    };
}

export const EXPORTS = { "swerves.gen.json": jsonDumps(manifest(), 2) + "\n", "mk5nLogo.png": logo.png };
