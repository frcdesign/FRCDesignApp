import { PartsError } from "../library.ts";
import type { Units } from "./file.ts";
import type { Operations } from "./operations.ts";
import { MM_IN } from "./shapes.ts";
import { length } from "./world.ts";

const FITS = [
    {
        fit: "Free",
        name: "FREE",
        goodFor:
            "What only has to go on, and holes in two parts that all have to line up",
        costs: "It shifts and rattles until something clamps it"
    },
    {
        fit: "Close",
        name: "CLOSE",
        goodFor:
            "Spacers, hubs and prints on a shaft, and screws that put a part in its place",
        costs: "Holes made by hand won't all line up"
    },
    {
        fit: "None",
        name: "NONE",
        goodFor: "Bearings and pins that push in, after a test piece",
        costs: "A few thousandths decide if it's loose, right or won't go in"
    }
] as const;

const ABOUT =
    "Places to start, not answers: these are the clearance holes for a screw that size, as Free and Close are in FRCDesign's features. Cut or print one hole on the machine you'll use, measure it, and change the size by what it's off. A print's holes come out smaller than drawn. What has to turn or slide with no wobble needs less than Close, about 0.002 to 0.005 in, and parts made that well.";

/** The hole for a shaft or screw, for each standard fit. */
export function holeFits(
    operations: Operations,
    size: string | undefined,
    units: Units
) {
    if (!size) {
        throw new PartsError(
            "Say what goes in the hole: a width such as 1/2 or 0.5, or a screw such as #10-32 or M5"
        );
    }
    const screw = screwNamed(size);
    const acrossMm = screw ? undefined : widthOf(size, units);
    const holeOf = (name: (typeof FITS)[number]["name"]) =>
        screw
            ? operations.screwHole(screw, name)
            : acrossMm! + operations.fitClearance(name, acrossMm!);
    const itself = holeOf("NONE");
    return {
        across: length(itself, units),
        ...(screw && { screw }),
        fits: FITS.map(({ fit, name, goodFor, costs }) => {
            const hole = holeOf(name);
            return {
                fit,
                hole: length(hole, units),
                bigger: length(hole - itself, units),
                goodFor,
                costs
            };
        }),
        about: ABOUT,
        article: "fits#room"
    };
}

/** As Onshape's hole tables name it: `#10` for `#10-32` or `10-32`, `1/4` for `1/4-20`, and `M3` for `M3x0.5`. */
function screwNamed(size: string): string | undefined {
    const [, metric] = /^M(\d+(?:\.\d+)?)(?:x[\d.]+)?$/i.exec(size) ?? [];
    if (metric) return `M${metric}`;
    const [, number] = /^#(\d+)(?:-\d+)?$/.exec(size) ?? [];
    if (number) return `#${number}`;
    const [, threaded] = /^(\d+|\d+\/\d+)-\d+$/.exec(size) ?? [];
    if (!threaded) return undefined;
    return threaded.includes("/") || threaded === "1"
        ? threaded
        : `#${threaded}`;
}

function widthOf(size: string, units: Units): number {
    const [, whole, over, under, plain, unit] =
        /^(?:(?:(\d+)[ -])?(\d+)\/(\d+)|(\d*\.?\d+)) ?(in|mm|")?$/.exec(size) ??
        [];
    const value = plain
        ? Number(plain)
        : Number(whole ?? 0) + Number(over) / Number(under);
    if (!(value > 0 && Number.isFinite(value))) {
        throw new PartsError(
            `${size} isn't a size: say a width such as 1/2 or 0.5, or a screw such as #10-32 or M5`
        );
    }
    return value * MM_IN[unit === '"' ? "in" : ((unit as Units) ?? units)];
}
