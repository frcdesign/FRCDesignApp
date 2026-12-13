/**
 * Each bevel gear's body round its teeth, measured off its STEP file (`vendor/bevel-gears.json`'s outlines and layers):
 * in inches and degrees, standing on its back, its apex up the Z axis.
 *
 * A gear is its teeth's body (lib/teeth.ts) less its recesses, with its hubs added, then cut through by its bore, its
 * counterbores and its holes.
 */

/** A cylinder about its axis, added to its teeth's body from `bottom` to `top`. */
export interface Hub {
    radius: number;
    bottom: number;
    top: number;
}

/**
 * A cylinder about its axis cut from its teeth's body, from `bottom` up through its top, before its hubs are added, its
 * edge at its top chamfered.
 */
export interface Recess {
    radius: number;
    bottom: number;
    chamfer?: number;
}

/**
 * A bore, through it: a hex `across` its flats, a circle of `diameter`, or the two, as what either encloses or, if
 * `rounded`, what both do. `angle` turns a hex's first corner, or a key, from X.
 */
export interface Bore {
    across?: number;
    diameter?: number;
    rounded?: boolean;
    angle: number;
    // A square key from its axis out to `reach`
    key?: { width: number; reach: number };
    // A slot from its axis out to `reach` (its round end's furthest), from `bottom` up through its top: WCP's mark
    notch?: { width: number; reach: number; bottom: number };
}

/** A round counterbore, from `bottom` up through its top. */
export interface Counterbore {
    diameter: number;
    bottom: number;
}

/** `count` holes of `diameter` round a circle of `radius`, the first `angle` from X. */
export interface HoleCircle {
    radius: number;
    count: number;
    angle: number;
    diameter: number;
}

/** Its holes, from `bottom` up through its top: circles of them, which may overlap. */
export interface Holes {
    bottom: number;
    circles: HoleCircle[];
}

export interface Body {
    hubs: Hub[];
    recesses?: Recess[];
    bore: Bore;
    counterbores?: Counterbore[];
    holes?: Holes;
}

const hub = (radius: number, bottom: number, top: number): Hub => ({ radius, bottom, top });
// WCP's 1/2 in. hex, a corner up Y, and the notch it marks a tooth with
const wcpHex = (notch?: Bore["notch"]): Bore => ({ across: 0.502, angle: 90, ...(notch === undefined ? {} : { notch }) });
const WCP_NOTCH = { width: 0.0625, reach: 0.38358 };

// WCP's 12 DP gears' hole circles: 6 #10 holes, and the 45T's 12 bolt holes beside 6 smaller, and its 2 in. by 1 in. rectangle
const holes = (radius: number, count: number, angle: number, diameter: number): HoleCircle => ({ radius, count, angle, diameter });
const WCP_45T_HOLES: Holes = {
    bottom: 0.0625,
    circles: [
        holes(1, 12, 0, 0.196),
        holes(0.9375, 6, 0, 0.17),
        holes(Math.hypot(1, 0.5), 2, (Math.atan2(0.5, 1) * 180) / Math.PI, 0.196),
        holes(Math.hypot(1, 0.5), 2, 180 - (Math.atan2(0.5, 1) * 180) / Math.PI, 0.196)
    ]
};

/** Each gear's body, by part number. */
export const BODIES: Record<string, Body> = {
    // Hub pinions and miters
    "WCP-0751": { hubs: [hub(0.3125, 0, 0.0625), hub(0.375, 0.0625, 0.375)], bore: { across: 0.376, angle: 90 }, counterbores: [{ diameter: 0.625, bottom: 0.72002 }] },
    "WCP-2140": { hubs: [hub(0.375, 0, 0.01969)], bore: wcpHex(), counterbores: [{ diameter: 0.66122, bottom: 0.25 }] },
    "WCP-2141": { hubs: [hub(0.375, 0, 0.01969)], bore: wcpHex(), counterbores: [{ diameter: 0.66122, bottom: 0.25 }] },
    "WCP-2437": {
        hubs: [],
        bore: wcpHex({ width: 0.0625, reach: 0.35233, bottom: 0.34375 }),
        counterbores: [{ diameter: 0.85104, bottom: 0.375 }]
    },
    "WCP-2440": {
        hubs: [hub(0.375, 0, 0.04167)],
        bore: wcpHex({ width: 0.0625, reach: 0.35233, bottom: 0.34375 }),
        counterbores: [{ diameter: 0.94286, bottom: 0.375 }]
    },
    "WCP-0276": { hubs: [hub(0.27559, 0, 0.087), hub(0.29089, 0.087, 0.48085)], bore: { across: 0.37799, angle: 0 } },
    "am-4869": {
        hubs: [hub(0.295, 0, 0.2815), hub(0.375, 0.2815, 0.31275), hub(0.30261, 0.31275, 0.56693)],
        bore: { across: 0.38, angle: 0 },
        counterbores: [{ diameter: 0.51182, bottom: 0.5 }]
    },
    "am-2621": { hubs: [hub(0.43307, 0, 0.40354), hub(0.26022, 0, 0.66929)], bore: { diameter: 0.315, angle: 90, key: { width: 0.081, reach: 0.198 } } },
    "am-3772": { hubs: [hub(0.43307, 0, 0.35433)], bore: { across: 0.5, angle: 0 } },
    "am-3776": {
        hubs: [hub(0.43307, 0, 0.35433), hub(0.25648, 0, 0.51181)],
        bore: { diameter: 0.315, angle: -90, key: { width: 0.0788, reach: 0.19685 } }
    },
    "TTB-S-015": { hubs: [hub(0.29528, 0, 0.28543), hub(0.21464, 0, 0.59055)], bore: { across: 0.377, diameter: 0.40354, rounded: true, angle: 0 } },
    "TTB-S-08": { hubs: [hub(0.29528, 0, 0.28543), hub(0.21464, 0, 0.59055)], bore: { across: 0.377, diameter: 0.40354, rounded: true, angle: 30.795 } },

    // Flat ring gears, a hole circle in their web
    "WCP-2438": {
        hubs: [hub(0.375, 0, 0.0625)],
        recesses: [{ radius: 0.88112, bottom: 0.3125, chamfer: 0.00985 }],
        bore: wcpHex({ ...WCP_NOTCH, bottom: 0.28125 }),
        holes: { bottom: 0.0625, circles: [holes(0.5, 6, 0, 0.159)] }
    },
    "WCP-2439": {
        hubs: [hub(0.375, 0, 0.0625)],
        recesses: [{ radius: 0.88112, bottom: 0.3125, chamfer: 0.00985 }],
        bore: wcpHex({ ...WCP_NOTCH, bottom: 0.28125 }),
        holes: { bottom: 0.0625, circles: [holes(0.5, 6, 0, 0.159)] }
    },
    "WCP-2441": { hubs: [hub(0.375, 0, 0.0625)], recesses: [{ radius: 1.49089, bottom: 0.25, chamfer: 0.00984 }], bore: wcpHex({ ...WCP_NOTCH, bottom: 0.21875 }), holes: WCP_45T_HOLES },
    "WCP-2442": { hubs: [hub(0.375, 0, 0.0625)], recesses: [{ radius: 1.49089, bottom: 0.25, chamfer: 0.00984 }], bore: wcpHex({ ...WCP_NOTCH, bottom: 0.21875 }), holes: WCP_45T_HOLES },
    "WCP-0233": {
        hubs: [hub(0.5625, 0, 0.3125), hub(0.91, 0.25, 0.44685), hub(0.6125, 0.3125, 0.5625)],
        recesses: [{ radius: 0.91701, bottom: 0.44685 }],
        bore: { diameter: 1, angle: 0 },
        counterbores: [{ diameter: 1.125, bottom: 0.3125 }],
        holes: { bottom: 0.25, circles: [holes(0.8125, 6, 30, 0.159)] }
    },
    "WCP-0453": {
        hubs: [hub(0.5625, 0, 0.3125), hub(0.91, 0.25, 0.44685), hub(0.6125, 0.3125, 0.56285)],
        recesses: [{ radius: 0.91701, bottom: 0.44685 }],
        bore: { diameter: 1, angle: 0 },
        counterbores: [{ diameter: 1.125, bottom: 0.3125 }],
        holes: { bottom: 0.25, circles: [holes(0.8125, 6, 30, 0.159)] }
    },
    "am-2620": { hubs: [hub(0.28, 0, 0.26), hub(0.66166, 0.26, 0.49622)], bore: { across: 0.376, diameter: 0.3937, angle: 90 } },
    "TTB-S-016": { hubs: [hub(0.78687, 0, 0.15444)], bore: { diameter: 1, angle: 0 }, holes: { bottom: 0, circles: [holes(0.625, 6, 30, 0.144)] } },
    "TTB-S-07": { hubs: [hub(0.78687, 0, 0.15444)], bore: { diameter: 1, angle: 0 }, holes: { bottom: 0, circles: [holes(0.625, 6, 22.3525, 0.136)] } }
};
