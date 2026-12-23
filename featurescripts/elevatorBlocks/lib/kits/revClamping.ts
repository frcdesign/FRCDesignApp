// REV-21-2636 Clamping Elevator Bearing Block (one block of the 2-pack), from REV's STEP (REV-21-2636.STEP).
// Kit frame: the tube's 1" face it clamps is XY, centred under the block, +Z out of the tube into the block, travel
// along X. Its key lips hook over the tube's side at y = 0.5; the tube it rides on is beyond, its side face at y = 1.0
// and its face coplanar. From the STEP's (x, y, z): (y, -x, z).
import type { Block } from "../block.ts";
import type { P2, P3, Step } from "../blockGeometry.ts";
import { circle, cut, hole, mirrored, polygon, prism, rect, rounded, tube } from "../blockGeometry.ts";

const BLACK_ANODIZE: [number, number, number] = [55, 55, 55];
const STEEL: [number, number, number] = [179, 179, 179];

const TOP = 0.571;
// The small bearings' post, and the 698ZZ's axle height
const POST: P2 = [0, 0.7638];
const AXLE_Z = 0.374;

const outline = polygon([
    [-0.49, -0.5],
    [0.49, -0.5],
    [0.49, 0.667],
    [0.197, 0.961],
    [-0.197, 0.961],
    [-0.49, 0.667]
]);

/** A #10 nut's hex pocket on a mounting hole, its corners along Y, rounded R0.0512. */
const nutPocket = (x: number): Step => {
    const r = 0.2182;
    const corners: P2[] = [0, 60, 120, 180, 240, 300].map((deg) => [x + r * Math.sin((deg * Math.PI) / 180), r * Math.cos((deg * Math.PI) / 180)]);
    return cut(prism("z", [0.1875, 0.7], [rounded(corners, 0.0512)]));
};

// The roof's 45° flats: over each side (x ± z = 0.6524) and over the end away from the riding tube (z - y = 0.6624)
const sideRoof = cut(
    prism("y", [-0.6, 1.0], [
        polygon([
            [0.162, 0.4904],
            [0.162, 0.7],
            [0.7, 0.7],
            [0.7, -0.0476]
        ])
    ])
);

const block: Step[] = [
    prism("z", [0.0197, TOP], [outline]),
    // The face on the tube, and the key lips over its side, clear of the small bearings
    prism("z", [0, 0.0197], [rect([-0.49, -0.5], [0.49, 0.5])]),
    ...mirrored([prism("z", [-0.0625, 0.0197], [rect([0.17, 0.5], [0.49, 0.625])])], "x"),
    prism("z", [-0.0625, 0.0197], [rect([0.17, 0.5], [0.49, 0.625])]),
    cut(prism("z", [-0.07, 0.0197], [circle(POST, 0.56)])),
    // Washer face and the stepped post the 126ZZ and 604ZZ sit on, tapped M3
    prism("z", [0, 0.0197], [circle(POST, 0.315)]),
    prism("z", [-0.1526, 0], [circle(POST, 0.2348)]),
    prism("z", [-0.31, -0.1526], [circle(POST, 0.157)]),
    hole("z", POST, 0.0984, [-0.31, 0.2215]),
    // The 698ZZ's shoulder and axle, tapped #10-32
    prism("y", [0.961, 1.0], [circle([AXLE_Z, 0], 0.394)]),
    prism("y", [1.0, 1.2362], [circle([AXLE_Z, 0], 0.315)]),
    hole("y", [AXLE_Z, 0], 0.159, [0.643, 1.2362]),
    // Roof
    sideRoof,
    ...mirrored([sideRoof], "x"),
    cut(
        prism("x", [-0.6, 0.6], [
            polygon([
                [-0.5004, 0.162],
                [0.0376, 0.7],
                [-0.7, 0.7],
                [-0.7, 0.162]
            ])
        ])
    ),
    // Mounting holes, #10 clearance and tapped #10-32, each under a nut pocket
    hole("z", [0.25, 0], 0.1968, [0, 0.1875]),
    hole("z", [-0.25, 0], 0.159, [0, 0.1875], { size: "NO_10_32" }),
    nutPocket(0.25),
    nutPocket(-0.25)
];

const SPECIALTY = { vendor: "GENERIC", bearingType: "RADIAL", bore: "ROUND", seal: "SHIELDED", catalog: "FRC_SPECIALTY" as const };

export const BLOCKS: Block[] = [
    {
        vendor: "REV",
        blockType: { id: "CLAMPING", name: "Clamping" },
        choices: [],
        name: "Elevator Bearing Block - Clamping (REV)",
        partNumber: "REV-21-2636",
        kit: {
            bodies: [
                { name: "REV-21-2636-P01", vendor: "REV", partNumber: "REV-21-2636-P01", material: "ALUMINUM", color: BLACK_ANODIZE, steps: block },
                // The bearings' catalog has no 4 mm x 12 mm x 4 mm bearing: under the 126ZZ, on the post's 4 mm step
                {
                    name: "4mm ID Bearing (12mm OD, 4mm WD, Shielded)",
                    vendor: "REV",
                    partNumber: "604ZZ",
                    material: "STEEL",
                    color: STEEL,
                    steps: [tube([POST[0], POST[1], -0.1575], [0, 0, -1], 0.1575, 0.4724, 0.1575)]
                }
            ],
            bearings: [
                {
                    choices: { ...SPECIALTY, size: "MM_8", dimensions: "MM_19_X_6" },
                    placements: [{ origin: [0, 1.2362, AXLE_Z] as P3, z: [0, 1, 0] as P3, x: [1, 0, 0] as P3 }]
                },
                {
                    choices: { ...SPECIALTY, size: "MM_6", dimensions: "MM_12_X_4" },
                    placements: [{ origin: [POST[0], POST[1], 0] as P3, z: [0, 0, 1] as P3, x: [1, 0, 0] as P3 }]
                }
            ],
            screws: [
                {
                    choices: { vendor: "REV", size: "NO_10_32", head: "BUTTON", finish: "BLACK", length: "IN_0_375" },
                    placements: [{ origin: [0, 1.2362, AXLE_Z] as P3, z: [0, 1, 0] as P3, x: [1, 0, 0] as P3 }]
                },
                {
                    // The fasteners' catalog has no black M3 x 10 mm button head
                    choices: { vendor: "MCMASTER", size: "M3", head: "BUTTON", finish: "ZINC_PLATED", length: "MM_10" },
                    placements: [{ origin: [POST[0], POST[1], -0.31] as P3, z: [0, 0, -1] as P3, x: [1, 0, 0] as P3 }]
                }
            ]
        }
    }
];
