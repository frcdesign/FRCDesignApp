// WCP-0323 Elevator External Clamping Bearing Block (one block of the 2-pack), from WCP's STEP (WCP-0323.step).
// Kit frame: the face it clamps (the tube's 1" side, against the block's web) is XY at the middle of the tube's 1",
// +Z out of the tube into the block, travel along X. The tube it clamps lies at z < 0 between y = ±0.5025; the tube it
// rides on is beyond it in -Y, its face at y = -1.0025. From the STEP's (x, y, z): (y, -(z + 0.5025), -x).
import type { Block } from "../block.ts";
import type { Loop, P2, P3, Segment, Step } from "../blockGeometry.ts";
import { circle, cut, hole, prism, rect, revolved } from "../blockGeometry.ts";

const ALUMINUM: [number, number, number] = [230, 230, 230];
const BLACK_OXIDE: [number, number, number] = [25, 25, 25];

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

/** A closed loop of lines and (shorter) arcs in plane coordinates, each point mapped by `map`. */
function path(map: (p: P2) => P2, start: P2, items: Item[]): Loop {
    const segments: Segment[] = [];
    let at = start;
    for (const item of items) {
        if ("center" in item) {
            segments.push({ to: map(item.to), through: map(midArc(item.center, at, item.to)) });
            at = item.to;
        } else {
            segments.push({ to: map(item) });
            at = item;
        }
    }
    return { start: map(start), segments };
}

// The STEP's (x, y) on a plane across this frame's Y, whose coordinates are (z, x)
const acrossY = (p: P2): P2 => [-p[0], p[1]];
const same = (p: P2): P2 => p;
// This frame's y for a STEP z
const yOf = (z: number) => -(z + 0.5025);

// The body's profile, the STEP's (x, y): the web at x -0.1875..0, the lobe behind it round the shoulder bolt
const profile = path(acrossY, [0, -0.5], [
    [0, 0.5],
    [-0.1875, 0.5],
    { to: [-0.4288, 0.2441], center: [-0.4961, 0.5493] },
    { to: [-0.625, 0], center: [-0.375, 0] },
    { to: [-0.4288, -0.2441], center: [-0.375, 0] },
    { to: [-0.1875, -0.5], center: [-0.4961, -0.5493] },
    [0, -0.5]
]);

/** Rounds the edge at a top or bottom corner: `center` is the round's (x, y), `sx` and `sy` point to the corner. */
function roundCorner(center: P2, sx: number, sy: number): Step {
    const r = 0.0937;
    const [cx, cy] = center;
    const out = r + 0.05;
    const loop = path(same, [cx + sx * r, cy], [
        [cx + sx * out, cy],
        [cx + sx * out, cy + sy * out],
        [cx, cy + sy * out],
        [cx, cy + sy * r],
        { to: [cx + sx * r, cy], center }
    ]);
    return cut(prism("z", [-0.25, 0.7], [loop]));
}

const TOP = yOf(0.4388);
const BOTTOM = yOf(-1.125);
const AXLE: P2 = [0, yOf(0.2638)];
const BOLT = 0.375;

const block: Step[] = [
    prism("y", [TOP, BOTTOM], [profile]),
    // Lip hooking under the tube, and the shelf over it
    prism("y", [yOf(-1.005), BOTTOM], [rect([-0.1775, -0.5], [0, 0.5])]),
    prism("y", [yOf(0.1875), yOf(0)], [rect([-0.1775, -0.5], [0.0394, 0.5])]),
    // Web face recessed above the shelf
    cut(prism("y", [TOP - 0.05, yOf(0.1875)], [rect([0, -0.6], [0.0394, 0.6])])),
    // Bearing pocket, its washer face and 6 mm stub axle, tapped #8-32 on the axis
    hole("z", AXLE, 0.5512, [-0.1775, 0.0394]),
    prism("z", [-0.01, 0.0394], [circle(AXLE, 0.3)]),
    // 6 mm, the bearing's bore, so it unites with the block
    prism("z", [-0.1775, -0.01], [circle(AXLE, 6 / 25.4)]),
    hole("z", AXLE, 0.136, [-0.1775, 0.2225]),
    // Shoulder bolt boss, counterbore and tapped #10-32 hole
    prism("y", [yOf(0.4688), TOP], [circle([BOLT, 0], 0.375)]),
    hole("y", [BOLT, 0], 0.251, [yOf(0.4688), yOf(0.3798)]),
    hole("y", [BOLT, 0], 0.159, [yOf(0.3798), yOf(-0.0653)]),
    // Mounting holes through the web, counterbored from the back
    hole("z", [0.25, 0], 0.196, [0, 0.1875]),
    hole("z", [-0.25, 0], 0.159, [0, 0.1875]),
    hole("z", [0.25, 0], 0.4, [0.1875, 0.7]),
    hole("z", [-0.25, 0], 0.4, [0.1875, 0.7]),
    // Rounded top and bottom edges across the width
    roundCorner([0.4063, yOf(0.345)], 1, -1),
    roundCorner([-0.4063, yOf(0.345)], -1, -1),
    roundCorner([0.4063, yOf(-1.0312)], 1, 1),
    roundCorner([-0.4063, yOf(-1.0312)], -1, 1)
];

// WCP-0574: a 6 mm shoulder, #8-32 screw into the stub, its thread end at z 0.0823, head out along -Z
const screw0574 = revolved([AXLE[0], AXLE[1], 0.0823], [0, 0, -1], [
    [0, 0],
    [0.082, 0],
    [0.082, 0.2696],
    // Its shoulder is 6 mm, the bearing's bore
    [3 / 25.4, 0.2696],
    [3 / 25.4, 0.4173],
    [0.1563, 0.4173],
    [0.1563, 0.4798],
    [0.05, 0.4798],
    [0.05, 0.43],
    [0, 0.43]
]);

// WCP-0473 (1/4 x 3/8, #10-32), its thread end at the STEP's z -0.0043, head out along -Y
const bolt0473 = revolved([0, yOf(-0.0043), BOLT], [0, -1, 0], [
    [0, 0],
    [0.095, 0],
    [0.095, 0.3793],
    [0.125, 0.3793],
    [0.125, 0.7543],
    [0.1875, 0.7543],
    [0.1875, 0.8216],
    [0.0625, 0.8216],
    [0.0625, 0.76],
    [0, 0.76]
]);


export const BLOCKS: Block[] = [
    {
        vendor: "WCP",
        blockType: { id: "CLAMPING", name: "Clamping" },
        choices: [],
        name: "Elevator Bearing Block - Clamping (WCP)",
        partNumber: "WCP-0323",
        kit: {
            bodies: [
                { name: "WCP-0323-001", vendor: "West Coast Products", partNumber: "WCP-0323-001", material: "ALUMINUM", color: ALUMINUM, steps: block },
                { name: "WCP-0574", vendor: "West Coast Products", partNumber: "WCP-0574", material: "STEEL", color: BLACK_OXIDE, steps: [screw0574] },
                { name: "WCP-0473", vendor: "West Coast Products", partNumber: "WCP-0473", material: "STEEL", color: BLACK_OXIDE, steps: [bolt0473] }
            ],
            bearings: [
                // One on the stub, one on WCP-0574's shoulder, each with its top face toward the block
                {
                    choices: { vendor: "GENERIC", bearingType: "RADIAL", bore: "ROUND", size: "MM_6", dimensions: "MM_12_X_4", seal: "SHIELDED", catalog: "FRC_SPECIALTY" },
                    placements: [-0.01, -0.1675].map((z) => ({ origin: [AXLE[0], AXLE[1], z] as P3, z: [0, 0, 1] as P3, x: [1, 0, 0] as P3 }))
                },
                {
                    choices: { vendor: "GENERIC", bearingType: "RADIAL", bore: "ROUND", size: "IN_1_4", dimensions: "OD_0_75_X_0_281", seal: "SHIELDED" },
                    placements: [{ origin: [0, yOf(0.75), BOLT] as P3, z: [0, -1, 0] as P3, x: [1, 0, 0] as P3 }]
                }
            ],
            screws: []
        }
    }
];
