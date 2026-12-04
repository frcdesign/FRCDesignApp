// WCP's Elevator Inline Bearing Block (WCP-0199), FRCDesignLib's "Elevator Bearing Block - Inline (WCP)"
import type { Block } from "../block.ts";
import type { Body, Kit, Loop, P2, P3, Segment, Step } from "../blockGeometry.ts";
import { cut, hole, polygon, prism, revolved, roundedRect, slot, tube } from "../blockGeometry.ts";

/*
 * The block plugs into a tube's end, so its frame is the tube end's: the mounting face on XY at the origin, travel along
 * +Z, +X toward the next stage's tube (the one its bearings roll on), Y across the tubes' 2 in width. The head's
 * features are drawn in (y, z) and cut along X, from X -0.5 (against its own tube's face) to 0.5.
 */

const ALUMINUM_CLEAR = [230, 230, 230] as const;
const STEEL_GRAY = [179, 179, 179] as const;
const PRINTED_BLACK = [55, 55, 55] as const;

// The dowel pin's axis, sunk 0.001 into the channel's floor so the kit unites, and the shoulder bolts'
const PIN: P2 = [0.374, 0.5];
const BOLT_Y = 1.375;
// Each dowel bearing's center along the pin: the middle of its slot
const DOWEL_BEARING_Y = 0.8495;
const SHOULDER_BEARING_WIDTH = 0.281;

// Sketch loops: edges joined by fillets, or where two circles touch

type Edge = { x: number } | { y: number } | { center: P2; radius: number };
type Corner = { radius: number; near: P2 } | "touch";

const sub = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]];
const add = (a: P2, b: P2): P2 => [a[0] + b[0], a[1] + b[1]];
const scale = (a: P2, s: number): P2 => [a[0] * s, a[1] * s];
const unit = (a: P2): P2 => scale(a, 1 / Math.hypot(a[0], a[1]));
const distance = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Where a circle of radius r touching edge `e` (outside it, if a circle) can have its center, nearest `near`
function filletCenter(a: Edge, b: Edge, r: number, near: P2): P2 {
    const offset = (e: Edge): Edge =>
        "x" in e ? { x: e.x + Math.sign(near[0] - e.x) * r } : "y" in e ? { y: e.y + Math.sign(near[1] - e.y) * r } : { center: e.center, radius: e.radius + r };
    const [p, q] = [offset(a), offset(b)];
    const candidates = intersect(p, q).concat(intersect(q, p));
    return candidates.reduce((best, c) => (distance(c, near) < distance(best, near) ? c : best));
}

function intersect(p: Edge, q: Edge): P2[] {
    if ("x" in p && "y" in q) return [[p.x, q.y]];
    if ("x" in p && "center" in q) {
        const h = Math.sqrt(q.radius ** 2 - (p.x - q.center[0]) ** 2);
        return [
            [p.x, q.center[1] + h],
            [p.x, q.center[1] - h]
        ];
    }
    if ("y" in p && "center" in q) {
        const h = Math.sqrt(q.radius ** 2 - (p.y - q.center[1]) ** 2);
        return [
            [q.center[0] + h, p.y],
            [q.center[0] - h, p.y]
        ];
    }
    if ("center" in p && "center" in q) {
        const d = distance(p.center, q.center);
        const along = (p.radius ** 2 - q.radius ** 2 + d ** 2) / (2 * d);
        const h = Math.sqrt(Math.max(0, p.radius ** 2 - along ** 2));
        const u = unit(sub(q.center, p.center));
        const m = add(p.center, scale(u, along));
        return [add(m, [-u[1] * h, u[0] * h]), add(m, [u[1] * h, -u[0] * h])];
    }
    return [];
}

const tangent = (e: Edge, c: P2): P2 => ("x" in e ? [e.x, c[1]] : "y" in e ? [c[0], e.y] : add(e.center, scale(unit(sub(c, e.center)), e.radius)));

/** A closed loop round `edges`, each joined to the next by `corners[i]`. Arcs along a circle edge take the shorter way. */
function chain(edges: Edge[], corners: Corner[]): Loop {
    const n = edges.length;
    const joins = corners.map((corner, i) => {
        const [a, b] = [edges[i]!, edges[(i + 1) % n]!];
        if (corner === "touch") {
            const at = tangent(a as Edge, (b as { center: P2 }).center);
            return { entry: at, exit: at, mid: undefined };
        }
        const c = filletCenter(a, b, corner.radius, corner.near);
        const [entry, exit] = [tangent(a, c), tangent(b, c)];
        return { entry, exit, mid: add(c, scale(unit(add(sub(entry, c), sub(exit, c))), corner.radius)) };
    });
    const start = joins[n - 1]!.exit;
    const segments: Segment[] = [];
    let at = start;
    edges.forEach((edge, i) => {
        const { entry, exit, mid } = joins[i]!;
        if ("center" in edge) segments.push({ to: entry, through: add(edge.center, scale(unit(add(sub(at, edge.center), sub(entry, edge.center))), edge.radius)) });
        else segments.push({ to: entry });
        if (mid !== undefined) segments.push({ to: exit, through: mid });
        at = exit;
    });
    return { start, segments };
}

// A quadrant's loop mirrored: across Y = 0 (`sx` -1), and across the head's middle, Z = 0.5 (`top`)
function quadrant(edges: Edge[], corners: Corner[], sx: 1 | -1, top: boolean): Loop {
    const p = (q: P2): P2 => [sx * q[0], top ? 1 - q[1] : q[1]];
    const e = (edge: Edge): Edge => ("x" in edge ? { x: sx * edge.x } : "y" in edge ? { y: top ? 1 - edge.y : edge.y } : { center: p(edge.center), radius: edge.radius });
    return chain(edges.map(e), corners.map((c) => (c === "touch" ? c : { radius: c.radius, near: p(c.near) })));
}

const QUADRANTS = [
    [1, false],
    [-1, false],
    [1, true],
    [-1, true]
] as const;
const inEveryQuadrant = (edges: Edge[], corners: Corner[]) => QUADRANTS.map(([sx, top]) => quadrant(edges, corners, sx, top));

// The head's outline: round lobes about the shoulder bolts, necked by scallops

const SCALLOP: P2 = [1.4961, -0.0493];
const LOBE: P2 = [BOLT_Y, 0.5];
const fillet = (radius: number, near: P2): Corner => ({ radius, near });

function outline(): Loop {
    const scallop = (sx: number, top: boolean): Edge => ({ center: [sx * SCALLOP[0], top ? 1 - SCALLOP[1] : SCALLOP[1]], radius: 0.3125 });
    const lobe = (sx: number): Edge => ({ center: [sx * LOBE[0], LOBE[1]], radius: 0.25 });
    const r = 0.0591;
    return chain(
        [{ y: 0 }, scallop(1, false), lobe(1), scallop(1, true), { y: 1 }, scallop(-1, true), lobe(-1), scallop(-1, false)],
        [fillet(r, [1.14, 0.06]), "touch", "touch", fillet(r, [1.14, 0.94]), fillet(r, [-1.14, 0.94]), "touch", "touch", fillet(r, [-1.14, 0.06])]
    );
}

// The bottom's pockets, 0.375 deep, leaving 0.05 ribs and a 0.2 radius boss round each hole
function pockets(): Loop[] {
    const island = (x: number): Edge => ({ center: [x, 0.5], radius: 0.2 });
    const r = 0.1;
    const inner = inEveryQuadrant(
        [{ y: 0.05 }, { x: 0.475 }, island(0.5), island(0), { x: 0.025 }],
        [fillet(r, [0.375, 0.15]), fillet(r, [0.375, 0.23]), fillet(r, [0.25, 0.33]), fillet(r, [0.125, 0.23]), fillet(r, [0.125, 0.15])]
    );
    const outer = inEveryQuadrant(
        [{ y: 0.05 }, { x: 0.95 }, { y: 0.475 }, island(0.5), { x: 0.525 }],
        [fillet(r, [0.85, 0.15]), fillet(r, [0.85, 0.375]), fillet(r, [0.77, 0.375]), fillet(r, [0.625, 0.23]), fillet(r, [0.625, 0.15])]
    );
    const end = inEveryQuadrant(
        [{ x: 1 }, { y: 0.475 }, island(BOLT_Y), { center: SCALLOP, radius: 0.3625 }],
        [fillet(r, [1.1, 0.375]), fillet(r, [1.1, 0.375]), fillet(r, [1.17, 0.28]), fillet(r, [1.1, 0.19])]
    );
    return [...inner, ...outer, ...end];
}

const mirrorY = (loop: (sx: 1 | -1) => Loop) => [loop(1), loop(-1)];

function block(): Body {
    const head: Step[] = [
        prism("x", [-0.5, 0.5], [outline()]),
        // The dowel pin's channel
        cut(prism("x", [0.25, 0.5], [slot([-BOLT_Y, 0.5], [BOLT_Y, 0.5], 0.251)])),
        // The dowel bearings' slots
        cut(prism("x", [-0.0625, 0.5], mirrorY((sx) => roundedRect([sx * 0.6933, 0.05], [sx * 1.0058, 0.95], 0.07)))),
        cut(
            prism("x", [-0.0625, 0.5], [
                slot([-0.5534, 0.1702], [0.5534, 0.1702], 0.2404),
                slot([-0.5534, 0.8298], [0.5534, 0.8298], 0.2404)
            ])
        ),
        cut(prism("x", [-0.5, -0.125], pockets())),
        // The mounting holes' counterbores: #10 clearance on 1/2 in pitch
        ...[-0.5, 0, 0.5].flatMap((y) => [hole("x", [y, 0.5], 0.38, [-0.0625, 0.5]), hole("x", [y, 0.5], 0.196, [-0.5, -0.0625])]),
        // The shoulder bolts' bores, tapped #10-32 below
        ...[-BOLT_Y, BOLT_Y].flatMap((y) => [hole("x", [y, 0.5], 0.251, [0.036, 0.5]), hole("x", [y, 0.5], 0.159, [-0.5, 0.036])]),
        ...[-1.1451, 1.1451].flatMap((y) => [0.2352, 0.7648].map((z) => hole("x", [y, z], 0.1574, [-0.0625, 0.5])))
    ];
    // The tongue, inside a 2x1x1/16 tube: hollow, with #10-32 holes through its sides
    const tongue: Step[] = [
        prism("z", [-1, 0], [roundedRect([-0.4325, -0.9325], [0.4325, 0.9325], 0.125)]),
        cut(prism("z", [-1, 0], [roundedRect([-0.3538, -0.775], [0.3538, 0.775], 0.125)])),
        ...[-0.25, -0.5, -0.75].map((z) => hole("y", [z, 0], 0.159, [-0.9325, 0.9325], { size: "NO_10_32" }))
    ];
    return {
        name: "Elevator Inline Bearing Block",
        vendor: "WCP",
        partNumber: "WCP-0199-001",
        material: "ALUMINUM",
        color: ALUMINUM_CLEAR,
        steps: [...head, ...tongue]
    };
}

const dowelPin = (): Body => ({
    name: "1/4 in x 2.5 in Dowel Pin",
    vendor: "WCP",
    partNumber: "WCP-0199-004",
    material: "STEEL",
    color: STEEL_GRAY,
    steps: [
        revolved([PIN[0], -1.25, PIN[1]], [0, 1, 0], [
            [0, 0],
            [0.125, 0],
            [0.125, 2.5],
            [0, 2.5]
        ])
    ]
});

// A 1/4 in x 7/8 in shoulder bolt, #10-32, its head's underside at `underHead` along X
function shoulderBolt(y: number, underHead: number): Body {
    const bottom = underHead - 0.875 - 0.384;
    const socket = polygon(Array.from({ length: 6 }, (_, i): P2 => [y + (0.125 / Math.sqrt(3)) * Math.cos((i * Math.PI) / 3), 0.5 + (0.125 / Math.sqrt(3)) * Math.sin((i * Math.PI) / 3)]));
    return {
        name: "1/4 in x 7/8 in Shoulder Bolt (#10-32)",
        vendor: "WCP",
        partNumber: "WCP-0474",
        material: "STEEL",
        color: STEEL_GRAY,
        steps: [
            revolved([bottom, y, 0.5], [1, 0, 0], [
                [0, 0],
                [0.095, 0],
                [0.095, 0.302],
                [0.071, 0.302],
                [0.071, 0.384],
                [0.124, 0.384],
                [0.124, 1.259],
                [0.1875, 1.259],
                [0.1875, 1.3215],
                [0, 1.3215]
            ]),
            cut(prism("x", [underHead + 0.0625 - 0.094, underHead + 0.0625], [socket]))
        ]
    };
}

const spacer = (name: string, partNumber: string, material: "ALUMINUM" | "PLASTIC", origin: P3, inner: number, outer: number, length: number): Body => ({
    name,
    vendor: "WCP",
    partNumber,
    material,
    color: material === "ALUMINUM" ? ALUMINUM_CLEAR : PRINTED_BLACK,
    steps: [tube(origin, [1, 0, 0], inner, outer, length)]
});

const WASHER_THICKNESS = 0.01;

// The .010 washers either side of each dowel bearing, filling its slot
function washers(bearingWidth: number, inboard: number, outboard: number): Body[] {
    const stack = (side: 1 | -1, from: number, count: number, direction: 1 | -1) =>
        Array.from({ length: count }, (_, i): Body => ({
            name: "1/4 in Washer (0.010 in)",
            vendor: "WCP",
            partNumber: "WCP-0039",
            material: "STEEL",
            color: STEEL_GRAY,
            steps: [tube([PIN[0], side * (from + direction * i * WASHER_THICKNESS), PIN[1]], [0, side * direction, 0], 0.25, 0.375, WASHER_THICKNESS)]
        }));
    return ([1, -1] as const).flatMap((side) => [
        ...stack(side, DOWEL_BEARING_Y - bearingWidth / 2, inboard, -1),
        ...stack(side, DOWEL_BEARING_Y + bearingWidth / 2, outboard, 1)
    ]);
}

interface Option {
    id: string;
    name: string;
    // The dowel bearings, WCP's
    dimensions: string;
    width: number;
    // The printed spacer under each shoulder bearing
    spacer: { partNumber: string; length: number };
    // The aluminum spacer under each shoulder bolt, in its bore
    backSpacer?: { partNumber: string; length: number; name: string };
    // Washers each side of each dowel bearing
    washers: [inboard: number, outboard: number];
}

// WCP's assembly table: a bigger dowel bearing sets the next tube further off, so the shoulder bearings sit higher
const OPTIONS: Option[] = [
    { id: "IN_1_2", name: "1/2 in", dimensions: "OD_0_5_X_0_188", width: 0.188, spacer: { partNumber: "WCP-0199-005", length: 0.125 }, washers: [5, 5] },
    {
        id: "IN_5_8",
        name: "5/8 in",
        dimensions: "OD_0_625_X_0_196",
        width: 0.196,
        spacer: { partNumber: "WCP-0199-006", length: 0.1875 },
        backSpacer: { partNumber: "WCP-0199-002", length: 0.0625, name: "0.196 in ID x 1/4 in OD x 1/16 in Spacer" },
        washers: [5, 4]
    },
    {
        id: "IN_3_4",
        name: "3/4 in",
        dimensions: "OD_0_75_X_0_281",
        width: 0.281,
        spacer: { partNumber: "WCP-0199-007", length: 0.25 },
        backSpacer: { partNumber: "WCP-0199-003", length: 0.125, name: "0.196 in ID x 1/4 in OD x 1/8 in Spacer" },
        washers: [1, 1]
    }
];

const bearing = (dimensions: string) => ({ vendor: "WCP", bearingType: "RADIAL", bore: "ROUND", size: "IN_1_4", dimensions, seal: "SHIELDED" });

function kit(option: Option): Kit {
    const spacerTop = 0.5 + option.spacer.length;
    const underHead = spacerTop + SHOULDER_BEARING_WIDTH;
    const sides = [BOLT_Y, -BOLT_Y];
    return {
        bodies: [
            block(),
            dowelPin(),
            ...sides.map((y) =>
                spacer(
                    `0.26 in ID x 1/2 in OD x ${option.spacer.length} in Spacer`,
                    option.spacer.partNumber,
                    "PLASTIC",
                    [0.5, y, 0.5],
                    0.26,
                    0.5,
                    option.spacer.length
                )
            ),
            ...(option.backSpacer === undefined
                ? []
                : sides.map((y) => spacer(option.backSpacer!.name, option.backSpacer!.partNumber, "ALUMINUM", [0.036, y, 0.5], 0.196, 0.248, option.backSpacer!.length))),
            ...sides.map((y) => shoulderBolt(y, underHead)),
            ...washers(option.width, ...option.washers)
        ],
        bearings: [
            {
                choices: bearing(option.dimensions),
                placements: ([1, -1] as const).map((side) => ({
                    origin: [PIN[0], side * (DOWEL_BEARING_Y + option.width / 2), PIN[1]] as P3,
                    z: [0, side, 0] as P3,
                    x: [1, 0, 0] as P3
                }))
            },
            {
                choices: bearing("OD_0_75_X_0_281"),
                placements: sides.map((y) => ({ origin: [underHead, y, 0.5] as P3, z: [1, 0, 0] as P3, x: [0, 1, 0] as P3 }))
            }
        ],
        screws: []
    };
}

export const BLOCKS: Block[] = OPTIONS.map((option) => ({
    vendor: "WCP",
    blockType: { id: "INLINE", name: "Inline" },
    choices: [{ input: "bearingSize", inputName: "Bearing size", id: option.id, name: option.name }],
    // WCP sells one kit, WCP-0199, with 3/4 in bearings: the others take its block with smaller ones
    name: `Elevator Bearing Block - Inline (${option.name} Bearings)`,
    partNumber: "WCP-0199",
    kit: kit(option)
}));
