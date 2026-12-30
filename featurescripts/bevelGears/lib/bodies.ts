/**
 * What's cut through each bevel gear beside its outline and its teeth (`vendor/bevel-gears.json`), off its STEP file: its bore
 * and its holes, in inches and degrees.
 */

/**
 * A hex `across` its flats, a circle of `diameter`, or the two, as what either encloses or, if `rounded`, what both do.
 * `angle` turns a hex's first corner, or a key, from X.
 */
export interface Bore {
    across?: number;
    diameter?: number;
    rounded?: boolean;
    angle: number;
    /** A square key from its axis out to `reach` */
    key?: { width: number; reach: number };
    /** A slot from its axis out to `reach` (its round end's furthest), from `bottom` up: WCP's mark */
    notch?: { width: number; reach: number; bottom: number };
}

/** `count` holes of `diameter` round a circle of `radius`, the first `angle` from X. */
export interface HoleCircle {
    radius: number;
    count: number;
    angle: number;
    diameter: number;
}

/** Holes from `bottom` up through its top: circles of them, which may overlap. */
export interface Holes {
    bottom: number;
    /** Where its web's top is, if they're tapped #10-32 */
    tappedTo?: number;
    circles: HoleCircle[];
}

export interface Body {
    bore: Bore;
    holes?: Holes;
}

// WCP's 1/2 in. hex, a corner up Y, and the notch it marks a tooth with
const wcpHex = (notch?: Bore["notch"]): Bore => ({ across: 0.502, angle: 90, ...(notch === undefined ? {} : { notch }) });
const pinionHex = wcpHex({ width: 0.0625, reach: 0.35233, bottom: 0.34375 });
const ringHex = (bottom: number): Bore => wcpHex({ width: 0.0625, reach: 0.38358, bottom });
const keyed = (angle: number, width: number, reach: number): Bore => ({ diameter: 0.315, angle, key: { width, reach } });
const thriftyHex = (angle: number): Bore => ({ across: 0.377, diameter: 0.40354, rounded: true, angle });

const holes = (radius: number, count: number, angle: number, diameter: number): HoleCircle => ({ radius, count, angle, diameter });
const tapped = (bottom: number, tappedTo: number, radius: number, angle: number): Holes => ({ bottom, tappedTo, circles: [holes(radius, 6, angle, 0.159)] });

const WCP_30T: Body = { bore: ringHex(0.28125), holes: tapped(0.0625, 0.3125, 0.5, 0) };
// Its rectangle of holes is 2 in. by 1 in.
const CORNER = (Math.atan2(0.5, 1) * 180) / Math.PI;
const WCP_45T: Body = {
    bore: ringHex(0.21875),
    holes: {
        bottom: 0.0625,
        circles: [holes(1, 12, 0, 0.196), holes(0.9375, 6, 0, 0.17), holes(Math.hypot(1, 0.5), 2, CORNER, 0.196), holes(Math.hypot(1, 0.5), 2, 180 - CORNER, 0.196)]
    }
};
const WCP_METRIC_45T: Body = { bore: { diameter: 1, angle: 0 }, holes: tapped(0.25, 0.44685, 0.8125, 30) };

/** Each gear's, by part number. */
export const BODIES: Record<string, Body> = {
    "WCP-0751": { bore: { across: 0.376, angle: 90 } },
    "WCP-2140": { bore: wcpHex() },
    "WCP-2141": { bore: wcpHex() },
    "WCP-2437": { bore: pinionHex },
    "WCP-2440": { bore: pinionHex },
    "WCP-0276": { bore: { across: 0.37799, angle: 0 } },
    "WCP-2438": WCP_30T,
    "WCP-2439": WCP_30T,
    "WCP-2441": WCP_45T,
    "WCP-2442": WCP_45T,
    "WCP-0233": WCP_METRIC_45T,
    "WCP-0453": WCP_METRIC_45T,
    "WCP-1114": { bore: { diameter: 0.75, angle: 0 }, holes: tapped(0.1875, 0.42372, 0.6875, 30) },
    "am-4869": { bore: { across: 0.38, angle: 0 } },
    "am-2620": { bore: { across: 0.376, diameter: 0.3937, angle: 90 } },
    "am-2621": { bore: keyed(90, 0.081, 0.198) },
    "am-3772": { bore: { across: 0.5, angle: 0 } },
    "am-3776": { bore: keyed(-90, 0.0788, 0.19685) },
    "TTB-S-015": { bore: thriftyHex(0) },
    "TTB-S-08": { bore: thriftyHex(30.795) },
    "TTB-S-016": { bore: { diameter: 1, angle: 0 }, holes: { bottom: 0, circles: [holes(0.625, 6, 30, 0.144)] } },
    "TTB-S-07": { bore: { diameter: 1, angle: 0 }, holes: { bottom: 0, circles: [holes(0.625, 6, 22.3525, 0.136)] } }
};
