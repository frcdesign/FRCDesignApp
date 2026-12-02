// WCP-0897 Elevator Inline Clamping Bearing Block, from WCP's STEP (WCP-0897.step).
// Kit frame: the mounting face (the plate's bottom, on the tube it mounts to) is XY, +Z out of it, travel along X.
// The block is symmetric across its width, so the STEP's (x, y, z) are (y, x, z) here.
import type { Block } from "../block.ts";
import type { Loop, P2, P3, Segment, Step } from "../blockGeometry.ts";
import { circle, cut, hole, mirrored, prism, revolved, rounded, roundedRect } from "../blockGeometry.ts";

const ALUMINUM: [number, number, number] = [230, 230, 230];
const BLACK_OXIDE: [number, number, number] = [25, 25, 25];
const DOWEL: [number, number, number] = [166, 158, 150];

/** A point on the circle about `center` halfway round the shorter arc from `from` to `to`. */
function midArc(center: P2, from: P2, to: P2): P2 {
    const a = Math.atan2(from[1] - center[1], from[0] - center[0]);
    let b = Math.atan2(to[1] - center[1], to[0] - center[0]);
    if (b - a > Math.PI) b -= 2 * Math.PI;
    if (a - b > Math.PI) b += 2 * Math.PI;
    const r = Math.hypot(from[0] - center[0], from[1] - center[1]);
    const m = (a + b) / 2;
    return [center[0] + r * Math.cos(m), center[1] + r * Math.sin(m)];
}

type Item = P2 | { to: P2; center: P2 };

/** A loop of lines and (shorter) arcs, written in the STEP's (x, y), laid out as this frame's (y, x). */
function path(start: P2, items: Item[]): Loop {
    const swap = (p: P2): P2 => [p[1], p[0]];
    const segments: Segment[] = [];
    let at = start;
    for (const item of items) {
        if ("center" in item) {
            segments.push({ to: swap(item.to), through: swap(midArc(item.center, at, item.to)) });
            at = item.to;
        } else {
            segments.push({ to: swap(item) });
            at = item;
        }
    }
    return { start: swap(start), segments };
}

const TOP = 0.3819;

// Plate outline, STEP (x, y)
const outline = path(
    [-1.0025, -0.5],
    [
        [1.0025, -0.5],
        { to: [1.1418, -0.4576], center: [1.0025, -0.25] },
        [1.5143, -0.2076],
        { to: [1.625, 0], center: [1.375, 0] },
        { to: [1.5524, 0.1762], center: [1.375, 0] },
        [1.1799, 0.5512],
        { to: [1.0025, 0.625], center: [1.0025, 0.375] },
        [-1.0025, 0.625],
        { to: [-1.1799, 0.5512], center: [-1.0025, 0.375] },
        [-1.5524, 0.1762],
        { to: [-1.625, 0], center: [-1.375, 0] },
        { to: [-1.5143, -0.2076], center: [-1.375, 0] },
        [-1.1418, -0.4576],
        { to: [-1.0025, -0.5], center: [-1.0025, -0.25] }
    ]
);

// One side's lip, locating on the tube's 1" side
const lip = path(
    [1.0025, -0.5],
    [{ to: [1.1275, -0.4665], center: [1.0025, -0.25] }, [1.1275, 0.5915], { to: [1.0025, 0.625], center: [1.0025, 0.375] }, [1.0025, -0.5]]
);

// One side's top pocket, beside the bolt boss
const sidePocket = path(
    [1.2014, -0.0708],
    [
        { to: [1.2482, -0.1381], center: [1.375, 0] },
        { to: [1.2369, -0.2854], center: [1.1846, -0.2073] },
        [1.0917, -0.3829],
        { to: [1.0025, -0.41], center: [1.0025, -0.25] },
        [0.6481, -0.41],
        { to: [0.5541, -0.316], center: [0.6481, -0.316] },
        { to: [0.6082, -0.2309], center: [0.6481, -0.316] },
        { to: [0.7103, -0.1442], center: [0.5, 0] },
        { to: [0.7878, -0.1034], center: [0.7878, -0.1974] },
        [0.9085, -0.1034],
        { to: [1.0447, -0.0431], center: [0.9085, 0.0806] },
        { to: [1.2014, -0.0708], center: [1.1143, -0.1062] }
    ]
);

// Frame (x, y) for a STEP (x, y)
const at = (x: number, y: number): P2 => [y, x];

const oneSide: Step[] = [
    prism("z", [-0.125, 0], [lip]),
    cut(prism("z", [0.1, TOP], [sidePocket])),
    // Bolt boss, counterbore and tapped hole
    prism("z", [0.1, 0.471], [circle(at(1.375, 0), 0.375)]),
    hole("z", at(1.375, 0), 0.251, [0.382, 0.471]),
    hole("z", at(1.375, 0), 0.159, [0, 0.382]),
    // Bearing slot: wide above, narrow through the bottom
    cut(prism("z", [0.0625, TOP], [roundedRect(at(0.6545, -0.0134), at(1.0025, 0.5804), 0.094)])),
    cut(prism("z", [0, 0.0625], [roundedRect(at(0.6545, 0.0803), at(1.0025, 0.4867), 0.0938)])),
    // Mounting holes off the center line
    hole("z", at(0.5, 0), 0.196, [0, 0.1875]),
    hole("z", at(0.5, 0), 0.33, [0.1875, TOP]),
    hole("z", at(0.25, -0.25), 0.159, [0, TOP])
];

const block: Step[] = [
    prism("z", [0, TOP], [outline]),
    ...oneSide,
    ...mirrored(oneSide, "y"),
    hole("z", at(0, 0), 0.196, [0, 0.1875]),
    hole("z", at(0, 0), 0.33, [0.1875, TOP]),
    // Dowel channel, open at the top: its (z, x) section, along y
    cut(
        prism("y", [-1.1746, 1.1746], [
            rounded(
                [
                    [0.1457, 0.165],
                    [0.1457, 0.402],
                    [0.5, 0.402],
                    [0.5, 0.165]
                ],
                [0.0625, 0.0625, 0, 0]
            )
        ])
    ),
    // Slot under the plate, out through the +X edge
    cut(
        prism("z", [0, 0.087], [
            rounded(
                [
                    [-0.3295, -0.3295],
                    [0.7, -0.3295],
                    [0.7, 0.3295],
                    [-0.3295, 0.3295]
                ],
                [0.0795, 0, 0, 0.0795]
            )
        ])
    )
];

// A WCP-0473 shoulder bolt (1/4 x 3/8, #10-32), its thread end at `base`, up +Z
const shoulderBolt = (base: P3): Step =>
    revolved(base, [0, 0, 1], [
        [0, 0],
        [0.095, 0],
        [0.095, 0.379],
        [0.125, 0.379],
        [0.125, 0.754],
        [0.1875, 0.754],
        [0.1875, 0.8216],
        [0.0625, 0.8216],
        [0.0625, 0.76],
        [0, 0.76]
    ]);

const bearingQuarter = { vendor: "GENERIC", bearingType: "RADIAL", bore: "ROUND", size: "IN_1_4", dimensions: "OD_0_75_X_0_281", seal: "SHIELDED" };

// The dowel's axis height
const DOWEL_Z = 0.2628;

// The 6 mm bearings' centers across the width, each 4 mm wide
const innerBearings = [-0.9072, -0.7498, 0.7498, 0.9072];

export const BLOCKS: Block[] = [
    {
        vendor: "WCP",
        blockType: { id: "INLINE_CLAMPING", name: "Inline clamping" },
        choices: [],
        name: "Elevator Bearing Block - Inline Clamping (WCP)",
        partNumber: "WCP-0897",
        kit: {
            bodies: [
                { name: "WCP-0897-001", vendor: "West Coast Products", partNumber: "WCP-0897-001", material: "ALUMINUM", color: ALUMINUM, steps: block },
                {
                    name: "WCP-0897-002",
                    vendor: "West Coast Products",
                    partNumber: "WCP-0897-002",
                    material: "STEEL",
                    color: DOWEL,
                    steps: [
                        // 6 mm, the bearings' bore, sunk 0.001 into the channel floor so the kit unites into one part
                        revolved([0.2835, -1.125, DOWEL_Z], [0, 1, 0], [
                            [0, 0],
                            [3 / 25.4, 0],
                            [3 / 25.4, 2.25],
                            [0, 2.25]
                        ])
                    ]
                },
                ...[-1.375, 1.375].map((y) => ({
                    name: "WCP-0473",
                    vendor: "West Coast Products",
                    partNumber: "WCP-0473",
                    material: "STEEL" as const,
                    color: BLACK_OXIDE,
                    steps: [shoulderBolt([0, y, -0.002])]
                }))
            ],
            bearings: [
                {
                    choices: { vendor: "GENERIC", bearingType: "RADIAL", bore: "ROUND", size: "MM_6", dimensions: "MM_12_X_4", seal: "SHIELDED", catalog: "FRC_SPECIALTY" },
                    placements: innerBearings.map((y) => ({ origin: [0.2835, y + 0.0787, DOWEL_Z] as P3, z: [0, 1, 0] as P3, x: [1, 0, 0] as P3 }))
                },
                {
                    choices: bearingQuarter,
                    placements: [-1.375, 1.375].map((y) => ({ origin: [0, y, 0.7523] as P3, z: [0, 0, 1] as P3, x: [1, 0, 0] as P3 }))
                }
            ],
            screws: []
        }
    }
];
