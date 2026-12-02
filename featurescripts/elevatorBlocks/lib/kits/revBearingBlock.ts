// REV-20-2051 Elevator Bearing Block (one block of the 2-pack), from REV's STEP (REV-20-2051.STEP).
// Kit frame: the tube's 1" face it bolts to is XY, centred on the block, +Z out of the tube into the block, travel along
// X. The tube it rides on is beside it in +Y, its face coplanar, from y = 1.25. From the STEP's (x, y, z):
// (-y, z - 0.5625, 0.25 - x).
import type { Block } from "../block.ts";
import type { P3, Step } from "../blockGeometry.ts";
import { circle, cut, hole, prism, rect, revolved } from "../blockGeometry.ts";

const BLACK_ANODIZE: [number, number, number] = [55, 55, 55];
const BLACK_OXIDE: [number, number, number] = [25, 25, 25];

// The round bar's axis (kit Y), at x 0, z 0.25
const AXIS_Z = 0.25;
const BOLT_Y = 1.0;

const block: Step[] = [
    // A D0.675 bar along Y with a cone up to the face bearing's D0.249 stud
    revolved([0, -0.5625, AXIS_Z], [0, 1, 0], [
        [0, 0],
        [0.3375, 0],
        [0.3375, 1.74],
        [0.16, 1.842],
        [0.1245, 1.842],
        [0.1245, 2.032],
        [0, 2.032]
    ]),
    // Outer flat, the tube flat between the lips, and the flat beyond the tube
    cut(prism("y", [-0.6, 1.2795], [rect([0.375, -0.4], [0.7, 0.4])])),
    cut(prism("y", [-0.5025, 0.5025], [rect([-0.2, -0.4], [0, 0.4])])),
    cut(prism("y", [0.5625, 1.2795], [rect([-0.2, -0.4], [0.0325, 0.4])])),
    // Standoff ring under the side bearing, and its tapped #10-24 hole
    prism("z", [-0.025, 0.0325], [circle([0, BOLT_Y], 0.375)]),
    hole("z", [0, BOLT_Y], 0.26, [-0.025, 0.0325]),
    hole("z", [0, BOLT_Y], 0.145, [0.0325, 0.375]),
    // Mounting holes
    hole("z", [0, -0.25], 0.196, [0, 0.375]),
    hole("z", [0, 0], 0.196, [0, 0.375]),
    hole("z", [0, 0.25], 0.196, [0, 0.375]),
    // Tapped #8-32 hole down the stud
    hole("y", [AXIS_Z, 0], 0.13, [1.032, 1.4695])
];

// McMaster 91259A533: 1/4 in x 1/4 in shoulder, #10-24, from its thread tip at z 0.4286 out along -Z
const shoulderBolt = revolved([0, BOLT_Y, 0.4286], [0, 0, -1], [
    [0, 0],
    [0.095, 0],
    [0.095, 0.285],
    [0.0665, 0.285],
    [0.0665, 0.408],
    [0.125, 0.408],
    [0.125, 0.646],
    [0.1875, 0.646],
    [0.1875, 0.834],
    [0.0625, 0.834],
    [0.0625, 0.76],
    [0, 0.76]
]);

const R188 = { vendor: "GENERIC", bearingType: "RADIAL", bore: "ROUND", size: "IN_1_4", dimensions: "OD_0_5_X_0_188", seal: "SHIELDED" };

export const BLOCKS: Block[] = [
    {
        vendor: "REV",
        blockType: { id: "BEARING", name: "Bearing block" },
        choices: [],
        name: "Elevator Bearing Block (REV)",
        partNumber: "REV-20-2051",
        kit: {
            bodies: [
                { name: "Elevator Bearing Block", vendor: "REV Robotics", partNumber: "REV-20-2051", material: "ALUMINUM", color: BLACK_ANODIZE, steps: block },
                {
                    name: '#10-24 Shoulder Bolt (1/4" OD x 1/4" L Shoulder, 0.625" L)',
                    vendor: "McMaster-Carr",
                    partNumber: "91259A533",
                    material: "STEEL",
                    color: BLACK_OXIDE,
                    steps: [shoulderBolt]
                }
            ],
            bearings: [
                {
                    choices: R188,
                    placements: [
                        // On the stud, rolling on the riding tube's face
                        { origin: [0, 1.4675, AXIS_Z] as P3, z: [0, 1, 0] as P3, x: [1, 0, 0] as P3 },
                        // On the shoulder bolt, rolling on the riding tube's side
                        { origin: [0, BOLT_Y, -0.025] as P3, z: [0, 0, 1] as P3, x: [1, 0, 0] as P3 }
                    ]
                }
            ],
            screws: [
                {
                    choices: { vendor: "GENERIC", size: "NO_8_32", head: "BUTTON", finish: "BLACK", length: "IN_0_375" },
                    placements: [{ origin: [0, 1.4695, AXIS_Z] as P3, z: [0, 1, 0] as P3, x: [1, 0, 0] as P3 }]
                }
            ]
        }
    }
];
