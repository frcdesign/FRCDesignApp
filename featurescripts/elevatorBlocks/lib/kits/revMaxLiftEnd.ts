// REV-21-2618 MAXLift End-mount Bearing Block, from REV's STEP (REV-21-2618.STEP).
// Kit frame: it mounts on the end of a 2x1 tube (through a MAXTube endcap), so its mounting face, the tube end, is XY,
// centred, with +Z out of it into the block: travel is along Z. X runs along the tube's 2" side, and the tube it rides
// on is beside it in +Y, 0.25" away (its face at y = 0.75, spanning x = ±1.0). From the STEP's (x, y, z):
// (z, x, y + 0.5).
import type { Block } from "../block.ts";
import type { P3, Step } from "../blockGeometry.ts";
import { cut, hole, mirrored, polygon, prism, rect, revolved } from "../blockGeometry.ts";

const BLACK_ANODIZE: [number, number, number] = [55, 55, 55];
const STEEL: [number, number, number] = [179, 179, 179];

// The 698ZZs' spacers, and the pin under the 625ZZs, are at the block's mid-height
const MID = 0.5;
const AXLE_X = 1.374;
const PIN_Y = 0.4348;

// Its outline across Y, (z, x): 1" square in the middle, each end tapering to a round about the 698ZZ's spacer
const outline = {
    start: [0, -0.968] as const,
    segments: [
        { to: [0, 0.968] as const },
        { to: [0.016, 1.028] as const, through: [0.0039, 0.9991] as const },
        { to: [0.276, 1.498] as const },
        { to: [0.724, 1.498] as const, through: [0.5, 1.63] as const },
        { to: [0.984, 1.028] as const },
        { to: [1.0, 0.968] as const, through: [0.9961, 0.9991] as const },
        { to: [1.0, -0.968] as const },
        { to: [0.984, -1.028] as const, through: [0.9961, -0.9991] as const },
        { to: [0.724, -1.498] as const },
        { to: [0.276, -1.498] as const, through: [0.5, -1.63] as const },
        { to: [0.016, -1.028] as const },
        { to: [0, -0.968] as const, through: [0.0039, -0.9991] as const }
    ]
};

// One end's features, at +X, mirrored to -X
const end: Step[] = [
    // The end's underside tapers up toward the tip
    cut(
        prism("z", [-0.1, 1.1], [
            polygon([
                [1.14, -0.5],
                [1.63, -0.062],
                [1.7, -0.062],
                [1.7, -0.6],
                [1.14, -0.6]
            ])
        ])
    ),
    // Pocket under the end, open to -Y
    cut(prism("x", [0.752, 1.506], [rect([-0.6, 0.22], [-0.105, 0.78])])),
    // The 625ZZ's slot, open toward the riding tube, a cross hole through it, and the pin end's slot
    cut(prism("x", [0.7992, 1.0039], [rect([0.125, 0.146], [0.6, 0.854])])),
    hole("z", [0.9016, 0.1722], 0.315, [0.246, 1.01]),
    cut(prism("x", [0.688, 1.25], [rect([0.337, 0.402], [0.6, 0.598])])),
    // The spacer's bore and tapped #10-32 hole
    hole("y", [MID, AXLE_X], 0.317, [0.264, 0.5]),
    hole("y", [MID, AXLE_X], 0.159, [-0.105, 0.264])
];

const block: Step[] = [
    prism("y", [-0.5, 0.5], [outline]),
    // The middle is a channel open toward the riding tube
    cut(prism("x", [-0.688, 0.688], [rect([-0.375, 0.125], [0.6, 0.875])])),
    ...end,
    ...mirrored(end, "x"),
    // #10 holes through the wall on the mounted tube's end (the endcap's screws) and the back wall, and access holes
    // through the far wall
    ...[-0.5, 0, 0.5].flatMap((x) => [
        hole("z", [x, 0], 0.1968, [-0.01, 0.125]),
        hole("y", [MID, x], 0.1968, [-0.51, -0.375]),
        hole("z", [x, 0], 0.375, [0.875, 1.01])
    ])
];

/** REV-21-2622: a spigot in the block, a collar across the gap, the 698ZZ's journal, bored for its #10 screw. */
const spacer = (x: number) =>
    revolved([x, 0.2657, MID], [0, 1, 0], [
        [0.0984, 0],
        [0.1585, 0],
        [0.1585, 0.2343],
        [0.2559, 0.2343],
        [0.2559, 0.4843],
        [0.15748, 0.4843],
        [0.15748, 0.7186],
        [0.0984, 0.7186]
    ]);

// REV-21-2623 along X: the 625ZZs' 5 mm shaft, stepped down at its ends into the block's slots
const pin = revolved([-1.17, PIN_Y, MID], [1, 0, 0], [
    [0, 0],
    [0.065, 0],
    [0.065, 0.0617],
    [0.09843, 0.0617],
    [0.09843, 2.2783],
    [0.065, 2.2783],
    [0.065, 2.34],
    [0, 2.34]
]);

export const BLOCKS: Block[] = [
    {
        vendor: "REV",
        blockType: { id: "MAXLIFT_END", name: "MAXLift end mount" },
        choices: [],
        name: "Elevator Bearing Block - MAXLift End-Mount (REV)",
        partNumber: "REV-21-2618",
        kit: {
            bodies: [
                { name: "REV-21-2618-P01-revB", vendor: "REV Robotics", partNumber: "REV-21-2618-P01", material: "ALUMINUM", color: BLACK_ANODIZE, steps: block },
                { name: "REV-21-2622", vendor: "REV Robotics", partNumber: "REV-21-2622", material: "STEEL", color: STEEL, steps: [spacer(AXLE_X)] },
                { name: "REV-21-2622", vendor: "REV Robotics", partNumber: "REV-21-2622", material: "STEEL", color: STEEL, steps: [spacer(-AXLE_X)] },
                { name: "REV-21-2623", vendor: "REV Robotics", partNumber: "REV-21-2623", material: "STEEL", color: STEEL, steps: [pin] }
            ],
            bearings: [
                {
                    choices: { vendor: "GENERIC", bearingType: "RADIAL", bore: "ROUND", size: "MM_8", dimensions: "MM_19_X_6", seal: "SHIELDED", catalog: "FRC_SPECIALTY" },
                    placements: [AXLE_X, -AXLE_X].map((x) => ({ origin: [x, 0.9862, MID] as P3, z: [0, 1, 0] as P3, x: [1, 0, 0] as P3 }))
                },
                {
                    choices: { vendor: "GENERIC", bearingType: "RADIAL", bore: "ROUND", size: "MM_5", dimensions: "MM_16_X_5", seal: "SHIELDED", catalog: "FRC_SPECIALTY" },
                    placements: [1, -1].map((s) => ({ origin: [s * 0.9961, PIN_Y, MID] as P3, z: [s, 0, 0] as P3, x: [0, 1, 0] as P3 }))
                }
            ],
            screws: [
                {
                    choices: { vendor: "REV", size: "NO_10_32", head: "BUTTON", finish: "BLACK", length: "IN_1" },
                    placements: [AXLE_X, -AXLE_X].map((x) => ({ origin: [x, 0.9843, MID] as P3, z: [0, 1, 0] as P3, x: [1, 0, 0] as P3 }))
                }
            ]
        }
    }
];
