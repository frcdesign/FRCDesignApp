// WCP-1458 Plate Bearing Block, FRCDesignLib's "Plate Bearing Block (WCP)", from WCP's STEP (WCP-1458.step).
// Kit frame: it rides on a 1/4 in plate's edge, so that edge is XY at the inner bearing's contact point, +Z out of the
// edge into the block, travel along X, Y across the plate (the plate is |y| <= 0.125, z <= 0). Its two identical halves
// clamp the inner bearing between them; the outer bearings straddle the plate. From the STEP's (x, y, z):
// (z, y, 0.3125 - x).
import type { Block } from "../block.ts";
import type { Body, Kit, Loop, P2, P3, Segment, ThreadSize } from "../blockGeometry.ts";
import { circle, cut, hole, prism, revolved } from "../blockGeometry.ts";

const ALUMINUM: [number, number, number] = [230, 230, 230];
const STEEL: [number, number, number] = [179, 179, 179];
const WCP = "WCP";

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

type Item = P2 | { to: P2; center: P2 } | { to: P2; through: P2 };

function path(map: (p: P2) => P2, start: P2, items: Item[]): Loop {
    const segments: Segment[] = [];
    let at = start;
    for (const item of items) {
        if ("center" in item) segments.push({ to: map(item.to), through: map(midArc(item.center, at, item.to)) });
        else if ("through" in item) segments.push({ to: map(item.to), through: map(item.through) });
        else segments.push({ to: map(item) });
        at = "to" in item ? item.to : item;
    }
    return { start: map(start), segments };
}

const EDGE = 0.3125;
const OUTER_Y = 0.375;

/**
 * One half, the STEP's upper one (`side` 1) or the lower, the same part turned 180° about Z. Its outline is drawn in the
 * STEP's (x, z), extruded along Y from its inner face (0.125) to its outer (0.6563).
 */
function half(side: 1 | -1): Body {
    // The STEP's (x, z) on a plane across Y here, whose coordinates are (z, x)
    const m = (p: P2): P2 => [EDGE - p[0], side * p[1]];
    const span = (a: number, b: number): [number, number] => (side === 1 ? [a, b] : [-b, -a]);
    const outline = path(m, [-0.4375, -0.625], [
        [-0.4375, 0.625],
        { to: [-0.375, 0.6875], center: [-0.375, 0.625] },
        [-0.25, 0.6875],
        { to: [-0.125, 0.640], center: [-0.25, 0.5] },
        [0.271, 0.287],
        { to: [0.3125, 0.194], center: [0.1875, 0.194] },
        [0.3125, -0.194],
        { to: [0.271, -0.287], center: [0.1875, -0.194] },
        [-0.125, -0.640],
        { to: [-0.25, -0.6875], center: [-0.25, -0.5] },
        [-0.375, -0.6875],
        { to: [-0.4375, -0.625], center: [-0.375, -0.625] }
    ]);
    // Its outer level cut down round the clamping screw's head
    const notch = path(m, [-0.5, 0.283], [
        [-0.4375, 0.283],
        { to: [-0.344, 0.338], through: [-0.375, 0.346] },
        { to: [-0.066, 0.462], through: [-0.156, 0.338] },
        { to: [0.036, 0.496], through: [-0.005, 0.512] },
        [0.2, 0.65],
        [0.2, 0.8],
        [-0.5, 0.8],
        [-0.5, 0.283]
    ]);
    const alongY = (p: P2, d: number, a: number, b: number, thread?: { size: ThreadSize }) => hole("y", m(p), d, span(a, b), thread);
    return {
        name: "Plate Bearing Block",
        vendor: WCP,
        partNumber: "WCP-1458-001",
        material: "ALUMINUM",
        color: ALUMINUM,
        steps: [
            prism("y", span(0.125, 0.6563), [outline]),
            cut(prism("y", span(0.5, 0.6563), [notch])),
            // The inner bearing's standoff and its pin's socket
            prism("y", span(0.107, 0.125), [circle(m([0, 0]), 0.3)]),
            alongY([0, 0], 0.25, 0.107, 0.2008),
            // The clamping screws: clearance here, tapped for the other half's; the mounting holes, tapped
            alongY([-0.25, 0.5], 0.196, 0.125, 0.5),
            alongY([-0.25, -0.5], 0.159, 0.125, 0.6563),
            alongY([0, 0.25], 0.159, 0.125, 0.6563, { size: "NO_10_32" }),
            alongY([0, -0.25], 0.159, 0.125, 0.6563, { size: "NO_10_32" }),
            // The outer bearing's shoulder bolt: its shoulder's bore, then tapped #10-32
            hole("z", [0, side * OUTER_Y], 0.25, [0, EDGE - 0.1613]),
            hole("z", [0, side * OUTER_Y], 0.159, [EDGE - 0.1613, EDGE + 0.4375])
        ]
    };
}

const innerPin = (): Body => ({
    name: "WCP-0418-008",
    vendor: WCP,
    partNumber: "WCP-0418-008",
    material: "STEEL",
    color: STEEL,
    steps: [
        revolved([0, -0.1875, EDGE], [0, 1, 0], [
            [0, 0],
            [0.125, 0],
            [0.125, 0.375],
            [0, 0.375]
        ])
    ]
});

// Each outer bearing on a shim against the half's edge, held by a 1/4 in x 3/8 in shoulder bolt
const SHIM = 0.0315;
const OUTER_WIDTH = 0.188;
const UNDER_HEAD = -(SHIM + OUTER_WIDTH);

const shim = (side: 1 | -1): Body => ({
    name: "WCP-0198",
    vendor: WCP,
    partNumber: "WCP-0198",
    material: "STEEL",
    color: STEEL,
    steps: [revolved([0, side * OUTER_Y, 0], [0, 0, -1], [
        [0.125, 0],
        [0.1875, 0],
        [0.1875, SHIM],
        [0.125, SHIM]
    ])]
});

function shoulderBolt(side: 1 | -1): Body {
    // Heights along -Z from the bolt's threaded end, at z = 0.5353
    const tip = 0.5353;
    const at = (z: number) => tip - z;
    return {
        name: "1/4\" Round x 3/8\" L Shoulder Bolt (#10-32 x 0.75\" L, Steel, Ultra Low Profile)",
        vendor: WCP,
        partNumber: "WCP-0473",
        material: "STEEL",
        color: STEEL,
        steps: [
            revolved([0, side * OUTER_Y, tip], [0, 0, -1], [
                [0, 0],
                [0.095, 0],
                [0.095, at(EDGE - 0.1613)],
                [0.125, at(EDGE - 0.1613)],
                [0.125, at(UNDER_HEAD)],
                [0.1875, at(UNDER_HEAD)],
                [0.1875, at(UNDER_HEAD - 0.067)],
                [0, at(UNDER_HEAD - 0.067)]
            ]),
            cut(
                prism("z", [UNDER_HEAD - 0.067, UNDER_HEAD - 0.067 + 0.04], [
                    {
                        start: [0.0722, side * OUTER_Y],
                        segments: Array.from({ length: 6 }, (_, i): Segment => {
                            const a = ((i + 1) * Math.PI) / 3;
                            return { to: [0.0722 * Math.cos(a), side * OUTER_Y + 0.0722 * Math.sin(a)] };
                        })
                    }
                ])
            )
        ]
    };
}

const kit: Kit = {
    bodies: [half(1), half(-1), innerPin(), shim(1), shim(-1), shoulderBolt(1), shoulderBolt(-1)],
    bearings: [
        {
            choices: { vendor: "WCP", bearingType: "RADIAL", bore: "ROUND", size: "IN_1_4", dimensions: "OD_0_625_X_0_196", seal: "SHIELDED" },
            placements: [{ origin: [0, 0.098, EDGE], z: [0, 1, 0], x: [1, 0, 0] }]
        },
        {
            choices: { vendor: "WCP", bearingType: "RADIAL", bore: "ROUND", size: "IN_1_4", dimensions: "OD_0_5_X_0_188", seal: "SHIELDED" },
            placements: ([1, -1] as const).map((s) => ({ origin: [0, s * OUTER_Y, UNDER_HEAD] as P3, z: [0, 0, -1] as P3, x: [1, 0, 0] as P3 }))
        }
    ],
    screws: [
        {
            choices: { vendor: "WCP", size: "NO_10_32", head: "BUTTON", finish: "BLACK", length: "IN_1" },
            placements: [
                { origin: [0.5, 0.5, EDGE + 0.25], z: [0, 1, 0], x: [1, 0, 0] },
                { origin: [-0.5, -0.5, EDGE + 0.25], z: [0, -1, 0], x: [1, 0, 0] }
            ]
        }
    ]
};

export const BLOCKS: Block[] = [
    {
        vendor: "WCP",
        blockType: { id: "PLATE", name: "Plate" },
        choices: [],
        name: "Plate Bearing Block",
        partNumber: "WCP-1458",
        kit
    }
];
