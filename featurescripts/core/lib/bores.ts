/**
 * The bores the library's gears, pulleys, sprockets and bevel gears come with: one id and label each, in one order
 * (shafts, most used first, then motors' shafts), so every part set's Bore reads alike.
 */

import { Enum } from "../../../fs/src/cli/tables.ts";

export const BORES: Record<string, string> = {
    SPLINE_XS: "SplineXS",
    HEX_1_2: "1/2 in hex",
    ROUNDED_HEX_1_2: "1/2 in rounded hex",
    HXL: "HXL",
    HEX_3_8: "3/8 in hex",
    ROUNDED_HEX_3_8: "3/8 in rounded hex",
    SPLINE_XL: "SplineXL",
    MAX_SPLINE: "MAXSpline",
    ROUND_1: "1 in round",
    ROUND_3_4: "3/4 in round",
    BEARING: "1.125 in bearing",
    HUB: "Hub",
    FALCON: "Falcon spline",
    KEY_8MM: "8 mm keyed",
    ROUND_8MM: "8 mm round",
    RS550: "550 motor",
    RS550_775: "550/775 motor",
    RS775: "775 motor",
    BAG: "BAG motor"
};

/** A part set's Bore enum: `ids` (each one of `BORES`), in `BORES`' order, with its labels. */
export function boreEnum(name: string, ids: readonly string[]): Enum {
    const unknown = ids.filter((id) => !(id in BORES));
    if (unknown.length) throw new Error(`${name}: ${unknown.join(", ")} isn't in BORES`);
    const values = Object.keys(BORES).filter((id) => ids.includes(id));
    return new Enum(name, values, Object.fromEntries(values.map((id) => [id, BORES[id]!])));
}
