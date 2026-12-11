/**
 * The other vendors' sprockets, and WCP's Falcon pinion, each built turned (lib/turned.ts) from its layers: hub
 * sprockets, doubles (two rows of teeth and a spacer), plates with holes and windows, and billets, pocketed from both
 * faces to a web.
 */

import type { SprocketKind } from "./kind.ts";
import { turnedFields } from "./turned.ts";

function turned(id: string, parts: readonly string[], tolerance: number): SprocketKind {
    return {
        id,
        parts,
        fields: (sprocket, measured) => {
            if (!measured.layered) throw new Error(`${sprocket.sku} isn't measured: run layers (see sprocketTables.ts)`);
            return turnedFields(measured.layered);
        },
        tolerance
    };
}

const range = (prefix: string, from: number, to: number): string[] => Array.from({ length: to - from + 1 }, (_, i) => `${prefix}${from + i}`);

export const HUB = turned(
    "hub",
    [
        ...range("am-", 4773, 4780),
        "am-3630",
        "am-4772",
        "am-0505",
        ...range("am-", 4789, 4791),
        ...["2014", "2015", "2016", "2017", "2018", "2019"].map((n) => `REV-21-${n}`),
        ...range("REV-21-", 3706, 3717),
        ...["0250", "0251", "0252", "0253", "0255", "0256", "0257"].map((n) => `TTB-${n}`),
        "WCP-0582"
    ],
    // REV's smallest teeth flare into their hubs past their rows, which isn't measured
    0.11
);

export const DOUBLE = turned("double", ["am-3999", "REV-21-2012", "TTB-0254", "TTB-0258"], 0.03);

export const PLATE = turned(
    "plate",
    [...range("am-", 4781, 4788), ...range("am-", 4792, 4799), "REV-21-1964", "REV-21-1972", ...range("TTB-0", 274, 284)],
    0.03
);

export const BILLET = turned(
    "billet",
    [...["3370", "3374", "3378", "3382", "3386"].map((n) => `REV-21-${n}`), ...range("REV-21-", 3718, 3731), ...["0245", "0246", "0247", "0248", "0249", "0285"].map((n) => `TTB-${n}`)],
    0.07
);
