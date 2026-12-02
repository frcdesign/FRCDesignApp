// The Thrifty Bot's Sliding Elevator Bearing Block (FRCDesignLib's "Elevator Bearing Block (TTB)"), from its 2024 STEP
import type { Block } from "../block.ts";
import type { Body, Kit, Step } from "../blockGeometry.ts";
import { circle, cut, hole, prism, rect, revolved, rounded, slot, tube } from "../blockGeometry.ts";

const VENDOR = "ThriftyBot";
const BLACK = [55, 55, 55] as const;
const STEEL = [179, 179, 179] as const;
const CLEAR = [230, 230, 230] as const;

// The bearing axles' centres; the plate sits Z 0.255 to 0.505, its ribs to 0.630
const AXLE_Y = 1.375;
const FRONT = 0.255;
const BACK = 0.505;
const sides = [1, -1] as const;

function plate(axleDrill: number): Body {
    const through = [FRONT, BACK] as const;
    const outline = rounded(
        [
            [0.5, -1],
            [0.5, 1],
            [0.25, 1.6],
            [-0.25, 1.6],
            [-0.5, 1],
            [-0.5, -1],
            [-0.25, -1.6],
            [0.25, -1.6]
        ],
        [0.125, 0.125, 0.25, 0.25, 0.125, 0.125, 0.25, 0.25]
    );
    const steps: Step[] = [
        prism("z", through, [outline]),
        ...sides.map((s) => hole("z", [0, s * AXLE_Y], axleDrill, through)),
        // 10-32 clearance slots for the screws into the stage's tube
        cut(
            prism("z", through, [
                slot([-0.325, 0.4], [-0.325, 0.502], 0.196),
                slot([-0.325, -0.4], [-0.325, -0.502], 0.196),
                slot([0.325, 0.273], [0.325, 0.4], 0.196),
                slot([0.325, -0.273], [0.325, -0.4], 0.196)
            ])
        ),
        // Pockets for the face bearings, with corner reliefs
        ...sides.map((s) =>
            cut(
                prism("z", through, [
                    rect([-0.26, s * 0.685], [0.26, s * 0.885]),
                    ...[0.2275, -0.2275].flatMap((x) => [circle([x, s * 0.7175], 0.065), circle([x, s * 0.8525], 0.065)])
                ])
            )
        ),
        // The dowel's groove in the front face: plane coordinates across Y are (z, x)
        hole("y", [0.25, 0], 0.25, [-0.685, 0.685]),
        // Zip-tie holes and the channel joining them across the back
        hole("z", [-0.313, 0], 0.24, [FRONT, 0.45]),
        cut(prism("z", through, [circle([-0.313, 0], 0.115), circle([0.313, 0], 0.115)])),
        cut(prism("z", [0.425, BACK], [rect([-0.313, -0.0575], [0.313, 0.0575])])),
        // The ribs locating it on the stage's tube go last: the evaluator loses the body after a union, so no cut can follow
        prism("z", [BACK, 0.63], [rect([-0.463, 1.003], [0.463, 1.09]), rect([-0.463, -1.09], [0.463, -1.003])])
    ];
    return { name: "Sliding Bearing Block Plate - SLIDE-001", vendor: VENDOR, partNumber: "ELEV-SLIDE-001", material: "ALUMINUM", color: BLACK, steps };
}

const common: Body[] = [
    {
        name: '0.25" OD Steel Dowel (1.75" L)',
        vendor: VENDOR,
        partNumber: "ELEV-SLIDE-002",
        material: "STEEL",
        color: STEEL,
        steps: [tube([0, -0.875, 0.25], [0, 1, 0], 0, 0.25, 1.75)]
    },
    ...sides.map(
        (s): Body => ({
            name: "Bearing Block Shoulder Bolt Spacer - SLIDE-003",
            vendor: VENDOR,
            partNumber: "ELEV-SLIDE-003",
            material: "ALUMINUM",
            color: CLEAR,
            steps: [tube([0, s * AXLE_Y, 0.036], [0, 0, 1], 0.262, 0.422, 0.219)]
        })
    )
];

const shoulderBolt = (s: number): Body => ({
    name: "Bearing Block Shoulder Bolt",
    vendor: VENDOR,
    partNumber: "ELEV-SLIDE-004",
    material: "STEEL",
    color: BLACK,
    // Head under the bearing, a 1/4 in. shoulder to the plate, then 10-32 thread into it
    steps: [
        revolved([0, s * AXLE_Y, -0.343], [0, 0, 1], [
            [0, 0],
            [0.1875, 0],
            [0.1875, 0.098],
            [0.125, 0.098],
            [0.125, 0.598],
            [0.095, 0.598],
            [0.095, 0.848],
            [0, 0.848]
        ])
    ]
});

const bearings: Kit["bearings"] = [
    {
        // On the riding tube's 1 in. sides, under the plate
        choices: { vendor: "THRIFTYBOT", bearingType: "RADIAL", bore: "ROUND", size: "IN_1_4", dimensions: "OD_0_75_X_0_281", seal: "SHIELDED" },
        placements: sides.map((s) => ({ origin: [0, s * AXLE_Y, 0.036] as const, z: [0, 0, 1] as const, x: [1, 0, 0] as const }))
    },
    {
        // On the dowel, in the plate's pockets, riding the tube's face
        choices: { vendor: "THRIFTYBOT", bearingType: "RADIAL", bore: "ROUND", size: "IN_1_4", dimensions: "OD_0_5_X_0_188", seal: "SHIELDED" },
        placements: sides.map((s) => ({ origin: [0, s * 0.879, 0.25] as const, z: [0, s, 0] as const, x: [1, 0, 0] as const }))
    }
];

export const BLOCKS: Block[] = [
    {
        vendor: "THRIFTYBOT",
        blockType: { id: "BEARING", name: "Bearing block" },
        choices: [{ input: "version", inputName: "Version", id: "V2", name: "V2" }],
        name: "Sliding Elevator Bearing Block V2",
        partNumber: "TTB-ELEV-SLIDE",
        kit: {
            bodies: [plate(0.201), ...common],
            bearings,
            screws: [
                {
                    // Up through the bearing, spacer and plate, from under the bearing
                    choices: { vendor: "GENERIC", size: "QUARTER_20", head: "BUTTON", finish: "BLACK", length: "IN_1" },
                    placements: sides.map((s) => ({ origin: [0, s * AXLE_Y, -0.245] as const, z: [0, 0, -1] as const, x: [1, 0, 0] as const }))
                }
            ],
            nuts: [
                {
                    choices: { vendor: "MCMASTER", size: "QUARTER_20", nutType: "THIN_NYLOCK", finish: "ZINC_PLATED" },
                    placements: sides.map((s) => ({ origin: [0, s * AXLE_Y, BACK] as const, z: [0, 0, 1] as const, x: [1, 0, 0] as const }))
                }
            ]
        }
    },
    {
        vendor: "THRIFTYBOT",
        blockType: { id: "BEARING", name: "Bearing block" },
        choices: [{ input: "version", inputName: "Version", id: "V1", name: "V1" }],
        name: "Sliding Elevator Bearing Block V1",
        partNumber: "TTB-ELEV-SLIDE",
        kit: {
            // V1 plates are tapped 10-32 for the shoulder bolts
            bodies: [plate(0.159), ...common, ...sides.map(shoulderBolt)],
            bearings,
            screws: []
        }
    }
];
