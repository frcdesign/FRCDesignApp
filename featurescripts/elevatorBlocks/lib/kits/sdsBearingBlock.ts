// Swerve Drive Specialties' Billet Elevator Bearing Block (FRCDesignLib's "Elevator Bearing Block (SDS)"), from its x_t
import type { Block } from "../block.ts";
import type { Body, Kit, Loop, P2, P3, Step } from "../blockGeometry.ts";
import { circle, cut, hole, mirrored, polygon, prism, revolved, rounded, slot, tube } from "../blockGeometry.ts";

const VENDOR = "SDS";
const CLEAR = [230, 230, 230] as const;
const BLACK = [55, 55, 55] as const;

// The body sits Z 0.25 to 1.25 over the tube; its pin and bearings, and its cam followers, are off centre in X
const FRONT = 0.25;
const BACK = 1.25;
const FLOOR = 1.0;
const AXIS_X = 0.0938;
const PIN_Z = 0.375;
const CAM_Y = 1.315;
const sides = [1, -1] as const;

/** The outline round circles of one radius (counterclockwise), each corner on one. */
function hull(centers: readonly P2[], radius: number): Loop {
    const n = centers.length;
    const normal = (i: number): P2 => {
        const a = centers[i]!;
        const b = centers[(i + 1) % n]!;
        const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
        return [(b[1] - a[1]) / length, -(b[0] - a[0]) / length];
    };
    const corners = centers.map((c, i): P2 => {
        const a = normal((i + n - 1) % n);
        const b = normal(i);
        const k = radius / (1 + a[0] * b[0] + a[1] * b[1]);
        return [c[0] + k * (a[0] + b[0]), c[1] + k * (a[1] + b[1])];
    });
    return rounded(corners, radius);
}

function body(): Body {
    // Plan: round the 0.25 fillets at the corners of the 1 in. sides and the cam followers' axes
    const outline = hull(
        [
            [0.25, -1],
            [0.25, 1],
            [AXIS_X, CAM_Y],
            [-0.25, 1],
            [-0.25, -1],
            [AXIS_X, -CAM_Y]
        ],
        0.25
    );
    // Each end, seen along X: an R0.425 round off the back face into a slope 22.4 degrees off Z
    const endCut = cut(
        prism("x", [-0.6, 0.6], [
            {
                start: [1, BACK],
                segments: [
                    { to: [1.393, 0.987], through: [1.2365, 1.1782] },
                    { to: [1.7, 0.239] },
                    { to: [1.8, 0.239] },
                    { to: [1.8, 1.4] },
                    { to: [1, 1.4] },
                    { to: [1, BACK] }
                ]
            }
        ])
    );
    // The ends' +X faces are drafted 11.5 degrees: X 0.334 at Z 0.2 to 0.5 at Z 1.015 (plane coordinates across Y are (z, x))
    const draft = cut(prism("y", [0.835, 1.7], [polygon([[0.2, 0.3337], [1.015, 0.5], [1.015, 0.7], [0.2, 0.7]])]));
    // The main pocket, open to the front and +X, with its floor's fillets to the end walls left in
    const pocket = cut(
        prism("z", [FRONT, FLOOR], [
            rounded(
                [
                    [-0.3125, -1.035],
                    [0.6, -1.035],
                    [0.6, 1.035],
                    [-0.3125, 1.035]
                ],
                [0.1, 0, 0, 0.1]
            )
        ])
    );
    const floorFillet = prism("x", [-0.3125, 0.5], [
        { start: [1.035, 0.8], segments: [{ to: [1.035, FLOOR] }, { to: [0.835, FLOOR] }, { to: [1.035, 0.8], through: [0.9764, 0.9414] }] }
    ]);
    // The integral spacers the bearings' outer faces run against
    const pad = prism("y", [0.995, 1.035], [polygon([[FRONT, -0.173], [0.6, -0.173], [0.6, 0.36], [FRONT, 0.36]])]);
    // The pin drops into slots, its ends against the cam followers' studs
    const pinSlot = cut(prism("y", [0.99, 1.19], [slot([0.2, AXIS_X], [PIN_Z, AXIS_X], 0.25)]));
    const slotEnd = hole("z", [AXIS_X, 1.19], 0.25, [FRONT, 0.5]);
    // The cam followers' 1/4-20 holes, tapped where the stud's thread is
    const camClearance = hole("z", [AXIS_X, CAM_Y], 0.25, [FRONT, 0.5875]);
    const camTapped = hole("z", [AXIS_X, CAM_Y], 0.213, [0.5875, 0.8125], { size: "QUARTER_20" });
    // Each ear is a 0.094 wall round a pocket from the back
    const earPocket = cut(
        prism("z", [0.8125, 1.3], [
            rounded(
                [
                    [-0.4004, 1.075],
                    [0.3876, 1.075],
                    [0.1417, 1.5715]
                ],
                [0.1, 0.1, 0.156]
            )
        ])
    );
    const endSteps = [endCut, draft, floorFillet, pad, pinSlot, slotEnd, camClearance, camTapped, earPocket];
    const pitch = [-0.5, 0, 0.5];
    const steps: Step[] = [
        prism("z", [FRONT, BACK], [outline]),
        pocket,
        ...endSteps,
        ...mirrored(endSteps, "y"),
        // 10-32 clearance holes for the tube plugs' screws, counterbored from the pocket: through the floor to the back...
        cut(prism("z", [FLOOR, BACK], pitch.map((y) => circle([0, y], 0.191)))),
        cut(prism("z", [FLOOR, 1.125], pitch.map((y) => circle([0, y], 0.3225)))),
        // ...and through the -X wall (plane coordinates across X are (y, z))
        cut(prism("x", [-0.5, -0.3125], pitch.map((y) => circle([y, 0.75], 0.191)))),
        cut(prism("x", [-0.375, -0.3125], pitch.map((y) => circle([y, 0.75], 0.3225))))
    ];
    return { name: "Billet Bearing Block Body", vendor: VENDOR, material: "ALUMINUM", color: CLEAR, steps };
}

// Collars at 0.589 to 0.711 from its middle locate the bearings; the seats are nominal 1/4 in. so the bearings sit on them
const pinHalf: P2[] = [
    [0.125, 0],
    [0.125, 0.561],
    [0.1525, 0.589],
    [0.1525, 0.711],
    [0.125, 0.711],
    [0.125, 1.17],
    [0.1095, 1.185],
    [0, 1.185]
];
const pin: Body = {
    name: "Bearing Support Pin",
    vendor: VENDOR,
    material: "ALUMINUM",
    color: CLEAR,
    steps: [revolved([AXIS_X, 0, PIN_Z], [0, 1, 0], [...pinHalf.slice(1).reverse().map(([r, h]): P2 => [r, -h]), ...pinHalf])]
};

function spacer(length: number, side: number): Body {
    return {
        name: `Spacer (1/4 x 1/2 x ${length === 0.0625 ? "1/16" : "7/32"} in)`,
        vendor: VENDOR,
        material: "ALUMINUM",
        color: CLEAR,
        steps: [tube([AXIS_X, side * CAM_Y, FRONT], [0, 0, -1], 0.255, 0.5, length)]
    };
}

// A 5/8 in. cam follower: flange face at `flange`, its stud up into the body, roller below
function camFollower(flange: number, side: number): Body {
    const origin: P3 = [AXIS_X, side * CAM_Y, flange];
    return {
        name: '0.625" OD Cam Follower (1/4-20 x 3/4" L)',
        vendor: VENDOR,
        material: "STEEL",
        color: BLACK,
        steps: [
            revolved(origin, [0, 0, 1], [
                [0, -0.464],
                [0.3125, -0.464],
                [0.3125, -0.031],
                [0.246, -0.031],
                [0.246, 0],
                [0.125, 0],
                [0.125, 0.75],
                [0, 0.75]
            ]),
            hole("z", [AXIS_X, side * CAM_Y], 0.144, [flange - 0.464, flange - 0.36])
        ]
    };
}

const bearings: Kit["bearings"] = [
    {
        choices: { vendor: "GENERIC", bearingType: "RADIAL", bore: "ROUND", size: "IN_1_4", dimensions: "OD_0_75_X_0_281", seal: "SHIELDED" },
        placements: sides.map((s) => ({ origin: [AXIS_X, s * 0.995, PIN_Z] as P3, z: [0, s, 0] as P3, x: [1, 0, 0] as P3 }))
    }
];

// The six screws into the tube plugs, heads in the pocket's counterbores
const screws: Kit["screws"] = [
    {
        choices: { vendor: "GENERIC", size: "NO_10_32", head: "SOCKET", finish: "BLACK", length: "IN_0_375" },
        placements: [
            ...[-0.5, 0, 0.5].map((y) => ({ origin: [0, y, 1.125] as P3, z: [0, 0, -1] as P3, x: [1, 0, 0] as P3 })),
            ...[-0.5, 0, 0.5].map((y) => ({ origin: [-0.375, y, 0.75] as P3, z: [1, 0, 0] as P3, x: [0, 1, 0] as P3 }))
        ]
    }
];

function kit(spacerLength: number): Kit {
    const flange = FRONT - spacerLength;
    return {
        bodies: [body(), pin, ...sides.map((s) => spacer(spacerLength, s)), ...sides.map((s) => camFollower(flange, s))],
        bearings,
        screws
    };
}

const spacerChoice = (id: string, name: string) => ({ input: "spacerLength", inputName: "Spacer length", id, name });

export const BLOCKS: Block[] = [
    {
        vendor: "SDS",
        blockType: { id: "BEARING", name: "Bearing block" },
        choices: [spacerChoice("LONG", "Long")],
        name: "Elevator Bearing Block (Long Spacers)",
        kit: kit(0.21875)
    },
    {
        vendor: "SDS",
        blockType: { id: "BEARING", name: "Bearing block" },
        choices: [spacerChoice("SHORT", "Short")],
        name: "Elevator Bearing Block (Short Spacers)",
        kit: kit(0.0625)
    }
];
