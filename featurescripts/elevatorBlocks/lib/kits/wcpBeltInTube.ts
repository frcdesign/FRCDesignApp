// WCP-2113 Elevator Belt in Tube Block, FRCDesignLib's "Elevator Belt-in-Tube Block (WCP)", from WCP's STEPs
// (WCP-2113 - Smooth/Toothed Pulley.STEP, WCP-2169.STEP).
// Kit frame: the block plugs into a 2x1 tube's end, so the tube end is XY at the origin, +Z up out of the tube into the
// block, X across the tube's 2 in width, Y across its 1 in (the belt's open face is -Y). From the STEP's (x, y, z):
// (x, -z, y + 0.75).
import type { Block } from "../block.ts";
import type { Body, Kit, Loop, P2, P3, Segment, Step } from "../blockGeometry.ts";
import { cut, hole, mirrored, polygon, prism, rect, revolved, rounded, roundedRect, tube } from "../blockGeometry.ts";

const ALUMINUM: [number, number, number] = [230, 230, 230];
const BLACK_ANODIZE: [number, number, number] = [55, 55, 55];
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

/** A closed loop of lines and (shorter, unless `through` says) arcs, each point mapped by `map`. */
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

// The pulley's axis, along X: its (y, z)
const AXLE: P2 = [-0.184, 0.5512];
const axleAt = (x: number): P3 => [x, AXLE[0], AXLE[1]];
// The axle tube is 0.001 in over its 0.3135 in slots (WCP's is 0.3115), so it unites with the block, the spacers and
// the bearings round it
const AXLE_OD = 0.3145;

function body(): Body {
    const steps: Step[] = [
        // The head, a 2x1 tube's outline over the tube end, and the plug inside the tube
        prism("z", [0, 1.5], [roundedRect([-1, -0.5], [1, 0.5], 0.031)]),
        prism("z", [-1.25, 0], [roundedRect([-0.9325, -0.4325], [0.9325, 0.4325], 0.098)]),
        // The pulley's cavity, open through -Y; through +Y above the lip
        cut(prism("y", [-0.5, 0.375], [rounded([[0, -0.7088], [1.25, -0.7088], [1.25, 0.7088], [0, 0.7088]], [0, 0.1, 0.1, 0])])),
        cut(prism("y", [0.375, 0.5], [roundedRect([0.25, -0.7088], [1.25, 0.7088], 0.1)])),
        // Windows in the sides
        cut(prism("x", [-1, 1], [roundedRect([-0.375, 0.832], [0.219, 1.25], 0.1)])),
        // The axle's slots in the sides' inner faces, open to -Y, and the bolt through them
        ...mirrored([cut(prism("x", [0.7088, 0.8775], [rect([-0.5, 0.3944], [-0.0272, 0.7079])]))], "x"),
        cut(prism("x", [0.7088, 0.8775], [rect([-0.5, 0.3944], [-0.0272, 0.7079])])),
        hole("x", AXLE, 0.196, [-1, 1]),
        // Seven #10-32 holes in the top into the cavity, counterbored for the alignment pins
        ...([[0, 0], [0.5, 0], [-0.5, 0], [0.25, 0.25], [0.25, -0.25], [-0.25, 0.25], [-0.25, -0.25]] as P2[]).flatMap((p) => [
            hole("z", p, 0.159, [1.4375, 1.25], { size: "NO_10_32" }),
            hole("z", p, 0.196, [1.4375, 1.5])
        ]),
        // The plug: hollow, windowed front and back, four #10-32 holes through each side
        cut(prism("z", [-1.25, 0], [roundedRect([-0.7088, -0.375], [0.7088, 0.375], 0.125)])),
        cut(prism("y", [-0.4325, 0.4325], [roundedRect([-1.0, -0.6825], [-0.1562, 0.6825], 0.1)])),
        ...[-0.25, -0.5, -0.75, -1].map((z) => hole("x", [0, z], 0.159, [-0.9325, 0.9325], { size: "NO_10_32" }))
    ];
    return { name: "Elevator Belt in Tube Block", vendor: WCP, partNumber: "WCP-2113-001", material: "ALUMINUM", color: ALUMINUM, steps };
}

// The hardstop's profile in its STEP's (y, z), moved here: (-z, y - 0.5) across X
const hardstopMap = (p: P2): P2 => [-p[1], p[0] - 0.5];

function hardstop(side: 1 | -1): Body {
    const outline = path(hardstopMap, [-0.5, -0.1875], [
        [0.25, -0.1875],
        { to: [0.278, -0.185], center: [0.25, 0] },
        [1.088, -0.063],
        { to: [1.136, 0.419], center: [1.0512, 0.184] },
        [0.271, 0.733],
        { to: [0.228, 0.74], center: [0.2281, 0.615] },
        [-0.25, 0.74],
        [-0.25, 0.4375],
        { to: [-0.5, 0.1875], center: [-0.5, 0.4375] },
        { to: [-0.5, -0.1875], through: [-0.6875, 0] }
    ]);
    const pocketA = path(hardstopMap, [-0.125, 0.438], [
        [-0.125, 0.52],
        { to: [-0.03, 0.615], center: [-0.03, 0.52] },
        [0.092, 0.615],
        { to: [0.187, 0.52], center: [0.092, 0.52] },
        [0.187, 0.267],
        { to: [0.061, 0.177], center: [0.092, 0.267] },
        { to: [-0.039, 0.183], center: [0, 0] },
        { to: [-0.148, 0.309], center: [-0.058, 0.276] },
        { to: [-0.125, 0.438], center: [-0.5, 0.438] }
    ]);
    const pocketB = path(hardstopMap, [0.313, 0.235], [
        [0.313, 0.449],
        { to: [0.44, 0.538], center: [0.408, 0.449] },
        [0.771, 0.419],
        { to: [0.824, 0.289], center: [0.738, 0.329] },
        { to: [0.808, 0.125], center: [1.0512, 0.184] },
        { to: [0.73, 0.009], center: [0.716, 0.103] },
        [0.537, -0.02],
        { to: [0.431, 0.049], center: [0.523, 0.074] },
        { to: [0.355, 0.156], center: [0.25, 0] },
        { to: [0.313, 0.235], center: [0.408, 0.235] }
    ]);
    const span: [number, number] = side === 1 ? [1, 1.25] : [-1.25, -1];
    return {
        name: "Elevator Belt in Tube Block Hardstop",
        vendor: WCP,
        partNumber: "WCP-2169",
        material: "ALUMINUM",
        color: BLACK_ANODIZE,
        steps: [
            prism("x", span, [outline]),
            cut(prism("x", span, [pocketA, pocketB])),
            ...([[-0.5, 0], [-0.25, 0], [0, 0], [0.25, 0], [1.0512, 0.184]] as P2[]).map((p) => hole("x", hardstopMap(p), 0.196, span))
        ]
    };
}

const axleTube = (): Body => ({
    name: "WCP-2113-002",
    vendor: WCP,
    partNumber: "WCP-2113-002",
    material: "ALUMINUM",
    color: ALUMINUM,
    steps: [tube(axleAt(-0.875), [1, 0, 0], 0.19, AXLE_OD, 1.75)]
});

const spacer = (side: 1 | -1): Body => ({
    name: "WCP-2113-003",
    vendor: WCP,
    partNumber: "WCP-2113-003",
    material: "ALUMINUM",
    color: BLACK_ANODIZE,
    steps: [tube(axleAt(side * 0.4425), [side, 0, 0], AXLE_OD, 0.5625, 0.2663)]
});

// WCP-2114: no catalog bearing is 5/16 in x 1/2 in x 7/16 in, so a plain ring
const needleBearing = (side: 1 | -1): Body => ({
    name: "0.3125 in ID x 0.500 in OD x 0.4375 in WD (Needle Bearing)",
    vendor: WCP,
    partNumber: "WCP-2114",
    material: "STEEL",
    color: STEEL,
    // Just over a 1/2 in hex's flats, the pulleys set's too (0.05 mm over), to unite with either pulley
    steps: [tube(axleAt(0), [side, 0, 0], AXLE_OD, 0.503, 0.4375)]
});

// A hexagon of `across` flats about the axle, in (y, z) across X
const hexagon = (across: number): Loop =>
    polygon(Array.from({ length: 6 }, (_, i): P2 => {
        const r = across / Math.sqrt(3);
        const a = (i * Math.PI) / 3;
        return [AXLE[0] + r * Math.cos(a), AXLE[1] + r * Math.sin(a)];
    }));

// WCP-1472: a 0.732 in crown between 1/16 in flanges, on a 1/2 in hex bore
const idler = (): Body => ({
    name: "Belt Idler Pulley (0.732\" OD, 0.875\" WD, 1/2\" Hex Bore)",
    vendor: WCP,
    partNumber: "WCP-1472",
    material: "ALUMINUM",
    color: BLACK_ANODIZE,
    steps: [
        revolved(axleAt(-0.4375), [1, 0, 0], [
            [0, 0],
            [0.53125, 0],
            [0.53125, 0.0625],
            [0.366, 0.0625],
            [0.366, 0.8125],
            [0.53125, 0.8125],
            [0.53125, 0.875],
            [0, 0.875]
        ]),
        cut(prism("x", [-0.4375, 0.4375], [hexagon(0.5)]))
    ]
});

type Pulley = "SMOOTH" | "TOOTHED" | "NONE_PULLEY";
type Hardstop = "WCP" | "CUSTOM" | "NO_HARDSTOP";

function kit(pulley: Pulley, stop: Hardstop): Kit {
    const rolling = pulley !== "NONE_PULLEY";
    // The bolt and nut clamp the hardstops, or without them the tube's walls
    const clamp = stop === "WCP" ? 1.25 : 1;
    return {
        bodies: [
            body(),
            axleTube(),
            ...(rolling ? [spacer(1), spacer(-1), needleBearing(1), needleBearing(-1)] : []),
            ...(pulley === "SMOOTH" ? [idler()] : []),
            ...(stop === "WCP" ? [hardstop(1), hardstop(-1)] : [])
        ],
        bearings: [],
        screws:
            stop === "NO_HARDSTOP"
                ? []
                : [
                      {
                          choices: { vendor: "WCP", size: "NO_10_32", head: "BUTTON", finish: "BLACK", length: "IN_2_75" },
                          placements: [{ origin: axleAt(clamp), z: [1, 0, 0], x: [0, 1, 0] }]
                      }
                  ],
        nuts:
            stop === "NO_HARDSTOP"
                ? []
                : [
                      {
                          choices: { vendor: "MCMASTER", size: "NO_10_32", nutType: "THIN_NYLOCK", finish: "ZINC_PLATED" },
                          placements: [{ origin: axleAt(-clamp), z: [-1, 0, 0], x: [0, 1, 0] }]
                      }
                  ],
        pulleys:
            pulley === "TOOTHED"
                ? [{ choices: { vendor: "WCP", belt: "HTD_5MM", bore: "HEX_1_2", teeth: "T15_ALUMINUM", width: "MM_15" }, placements: [{ origin: axleAt(0), z: [1, 0, 0], x: [0, 1, 0] }], color: BLACK_ANODIZE }]
                : []
    };
}

const PULLEYS: { id: Pulley; name: string; label: string }[] = [
    { id: "SMOOTH", name: "Smooth", label: "Smooth" },
    { id: "TOOTHED", name: "Toothed", label: "Toothed" },
    { id: "NONE_PULLEY", name: "None", label: "No" }
];
const HARDSTOPS: { id: Hardstop; name: string; label: string }[] = [
    { id: "WCP", name: "WCP", label: "WCP Hardstops" },
    { id: "CUSTOM", name: "Custom", label: "Custom Hardstops" },
    { id: "NO_HARDSTOP", name: "None", label: "No Hardstops or Fasteners" }
];

export const BLOCKS: Block[] = PULLEYS.flatMap((pulley) =>
    HARDSTOPS.map(
        (stop): Block => ({
            vendor: "WCP",
            blockType: { id: "BELT_IN_TUBE", name: "Belt in tube" },
            choices: [
                { input: "pulleyType", inputName: "Pulley type", id: pulley.id, name: pulley.name },
                { input: "hardstop", inputName: "Hardstop", id: stop.id, name: stop.name }
            ],
            name: `Elevator Belt-in-Tube Block (${pulley.label} Pulley, ${stop.label})`,
            partNumber: "WCP-2113",
            kit: kit(pulley.id, stop.id)
        })
    )
);
