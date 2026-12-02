// REV-21-2634 MAXLift Face-mount Bearing Block, from REV's STEP (REV-21-2634.STEP).
// Kit frame: the 2x1 tube's 2" face it bolts to is XY, centred under the block, +Z out of that tube into the block,
// travel along X. The block's plate fills the 0.25" gap to the tube it rides on, whose face is at z = 0.25; both tubes
// span y = ±1.0, and the 698ZZs ride on the riding tube's narrow sides. From the STEP's (x, y, z): (y, -z, 0.2 - x).
import type { Block } from "../block.ts";
import type { P2, P3, Step } from "../blockGeometry.ts";
import { circle, cut, hole, mirrored, polygon, prism, rect, revolved, tube } from "../blockGeometry.ts";
import type { Kit } from "../blockGeometry.ts";

const BLACK_ANODIZE: [number, number, number] = [55, 55, 55];
const STEEL: [number, number, number] = [179, 179, 179];

// The 698ZZs' axles, and the roller pin's axis
const AXLE_Y = 1.374;
const PIN_X = 0.6299;
const PIN_Z = 0.1516;
const M3_Y = 1.313;

// One head, at +Y, mirrored to -Y
const head: Step[] = [
    // Its outline across Z: rounded round the 698ZZ's axle at -X, bevelled at the far end
    prism("z", [-0.25, 0.2], [
        {
            start: [-0.256, 1.004],
            segments: [
                { to: [0.994, 1.004] },
                { to: [0.994, 1.391] },
                { to: [0.394, 1.534] },
                { to: [0.066, 1.621] },
                { to: [-0.256, AXLE_Y], through: [-0.1558, 1.5771] },
                { to: [-0.256, 1.004] }
            ]
        }
    ]),
    // Rounded edge over the tab, and the 30° flat on the end
    cut(
        prism("x", [-0.4, 1.1], [
            {
                start: [1.1375, -0.3],
                segments: [{ to: [1.1375, -0.25] }, { to: [1.3737, -0.0138], through: [1.3045, -0.1808] }, { to: [1.8, -0.0138] }, { to: [1.8, -0.3] }, { to: [1.1375, -0.3] }]
            }
        ])
    ),
    cut(
        prism("x", [-0.4, 1.1], [
            polygon([
                [1.2008, -0.25],
                [1.8, 0.0958],
                [1.8, -0.3],
                [1.1142, -0.3]
            ])
        ])
    ),
    // The 698ZZ's boss, axle and tapped #10-32 hole
    prism("z", [0.2, 0.25], [circle([0, AXLE_Y], 0.5118)]),
    prism("z", [0.25, 0.484], [circle([0, AXLE_Y], 0.315)]),
    hole("z", [0, AXLE_Y], 0.159, [-0.196, 0.484]),
    // The 624ZZ's pocket, room for the M3 screw's head, and its tapped hole
    cut(prism("z", [-0.104, 0.21], [rect([0.374, 1.004], [0.886, 1.24])])),
    cut(prism("z", [-0.039, 0.21], [rect([0.453, 1.24], [0.826, 1.472])])),
    hole("z", [PIN_X, M3_Y], 0.0984, [-0.214, -0.039])
];

/** A #10 82° countersunk hole from the plate's outer face. */
const countersunk = (y: number): Step[] => [
    hole("z", [0, y], 0.201, [0, 0.2]),
    cut(
        revolved([0, y, 0.21], [0, 0, -1], [
            [0, 0],
            [0.2, 0],
            [0.1005, 0.1145],
            [0, 0.1165]
        ])
    )
];

const block: Step[] = [
    prism("z", [0, 0.2], [rect([-0.256, -1.004], [0.994, 1.004])]),
    ...head,
    ...mirrored(head, "y"),
    // The roller pin's slot between the main bar and the rail
    cut(prism("z", [-0.01, 0.21], [rect([0.512, -1.004], [0.748, 1.004])])),
    ...countersunk(-0.5),
    ...countersunk(0),
    ...countersunk(0.5)
];

// The Midmount Pin along Y: 4 mm journals in the 624ZZs, D0.197 lands rolling on the tube, relieved between
const pin = revolved([PIN_X, -1.2254, PIN_Z], [0, 1, 0], [
    [0, 0],
    [0.07874, 0],
    [0.07874, 0.187],
    [0.0984, 0.187],
    [0.0984, 0.4099],
    [0.0886, 0.4099],
    [0.0886, 2.0409],
    [0.0984, 2.0409],
    [0.0984, 2.2638],
    [0.07874, 2.2638],
    [0.07874, 2.4508],
    [0, 2.4508]
]);

// The bearings' catalog has no 4 mm x 13 mm x 5 mm bearing
const bearing624 = (y: number, direction: number) => ({
    name: "4mm ID Bearing (13mm OD, 5mm WD, Shielded)",
    vendor: "REV",
    partNumber: "624ZZ",
    material: "STEEL" as const,
    color: STEEL,
    steps: [tube([PIN_X, y, PIN_Z], [0, direction, 0], 0.15748, 0.5118, 0.1969)]
});

const up = (origin: P2 | P3, z = 0.4862): P3 => (origin.length === 3 ? (origin as P3) : [origin[0], origin[1], z]);

const kit = (mountingHardware: boolean): Kit => ({
    bodies: [
        { name: "MAXLift Face Mount Block", vendor: "REV", partNumber: "REV-21-2634-P01", material: "ALUMINUM", color: BLACK_ANODIZE, steps: block },
        { name: "Mid Tube Block Roller Pin", vendor: "REV", partNumber: "REV-21-2634-P02", material: "STEEL", color: STEEL, steps: [pin] },
        bearing624(1.0433, 1),
        bearing624(-1.0433, -1)
    ],
    bearings: [
        {
            choices: { vendor: "GENERIC", bearingType: "RADIAL", bore: "ROUND", size: "MM_8", dimensions: "MM_19_X_6", seal: "SHIELDED", catalog: "FRC_SPECIALTY" },
            placements: [AXLE_Y, -AXLE_Y].map((y) => ({ origin: up([0, y]), z: [0, 0, 1] as P3, x: [1, 0, 0] as P3 }))
        }
    ],
    screws: [
        {
            choices: { vendor: "REV", size: "NO_10_32", head: "BUTTON", finish: "BLACK", length: "IN_0_5" },
            placements: [AXLE_Y, -AXLE_Y].map((y) => ({ origin: up([0, y]), z: [0, 0, 1] as P3, x: [1, 0, 0] as P3 }))
        },
        {
            // Each holds a pin journal's 624ZZ in; the fasteners' catalog has black M3 x 12 mm only from McMaster
            choices: { vendor: "MCMASTER", size: "M3", head: "BUTTON", finish: "BLACK", length: "MM_12" },
            placements: [M3_Y, -M3_Y].map((y) => ({ origin: up([PIN_X, y], 0.4074), z: [0, 0, 1] as P3, x: [1, 0, 0] as P3 }))
        },
        ...(mountingHardware
            ? [
                  {
                      choices: { vendor: "GENERIC", size: "NO_10_32", head: "FLAT", finish: "BLACK", length: "IN_1_5" },
                      placements: [-0.5, 0, 0.5].map((y) => ({ origin: up([0, y], 0.2), z: [0, 0, 1] as P3, x: [1, 0, 0] as P3 }))
                  }
              ]
            : [])
    ],
    nuts: mountingHardware
        ? [
              {
                  // On the mounted tube's far face
                  choices: { vendor: "MCMASTER", size: "NO_10_32", nutType: "THIN_NYLOCK", finish: "ZINC_PLATED" },
                  placements: [-0.5, 0, 0.5].map((y) => ({ origin: up([0, y], -1.0), z: [0, 0, -1] as P3, x: [1, 0, 0] as P3 }))
              }
          ]
        : []
});

// REV sells one kit, REV-21-2634: the mounting screws are bought apart
const base = {
    vendor: "REV" as const,
    blockType: { id: "MAXLIFT_FACE", name: "MAXLift face mount" },
    partNumber: "REV-21-2634"
};

export const BLOCKS: Block[] = [
    {
        ...base,
        choices: [{ input: "mountingHardware", inputName: "Mounting hardware", id: "NO", name: "No" }],
        name: "Elevator Bearing Block - MAXLift Face-Mount (REV)",
        kit: kit(false)
    },
    {
        ...base,
        choices: [{ input: "mountingHardware", inputName: "Mounting hardware", id: "YES", name: "Yes" }],
        name: "Elevator Bearing Block - MAXLift Face-Mount with Mounting Hardware (REV)",
        kit: kit(true)
    }
];
