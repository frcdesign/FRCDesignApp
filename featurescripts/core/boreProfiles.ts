/**
 * SplineXS bores at each standard fit, sketched with their fit, so a bore needn't offset its faces (see core/bore.fs).
 *
 * Run `npm run fs -- gen` after editing.
 *
 * A fit's clearance across is how much bigger std's clearance hole is than the inch fastener nearest the spline's size
 * (8 mm, nearest 5/16 in.: see `standardFitClearance` in core/fit.fs, and `ANSI_V2ClearanceHoleTable` in std's
 * holetables.gen.fs). fs/tests/featurescript/fit_test.fs checks these are what `standardFitClearance` gives.
 */

import { Constant, Import } from "../../fs/src/cli/gen.ts";
import { Profile, SketchMap } from "../../fs/src/cli/sketches.ts";
import { number } from "../../fs/src/cli/tables.ts";
import { pyRound } from "../../fs/src/util/pyformat.ts";
import { splineXsShaft } from "../released/splineProfile/splineProfiles.ts";

export const INCH = 25.4;

// The clearance across, in inches: 5/16 in.'s close (0.323 in.) and free (0.332 in.) clearance holes, less 5/16 in.
export const SPLINE_XS_CLEARANCES: [string, number][] = [
    ["Fit.FREE", 0.332 - 5 / 16],
    ["Fit.CLOSE", 0.323 - 5 / 16],
    ["Fit.NONE", 0]
];

export const CONTENTS = [
    new Import("core/sketchData.fs"),
    new Import("core/fit.fs"),
    // A SplineXS shaft's profile, its sides moved out half its fit's clearance
    new SketchMap(
        "SPLINE_XS_BORES",
        SPLINE_XS_CLEARANCES.map(([fit, clearance]): [string, Profile] => [
            fit,
            new Profile(splineXsShaft((clearance * INCH) / 2))
        ])
    ),
    // Their clearances, for checking against `standardFitClearance`
    new Constant(
        "SPLINE_XS_BORE_CLEARANCES",
        "{ " +
            SPLINE_XS_CLEARANCES.map(([fit, clearance]) => `${fit} : ${number(pyRound(clearance, 12))} * inch`).join(", ") +
            " }"
    )
];
