/** Hand-measured solids of the models below (see `lib/mecanumHand.ts`). */

import type { SectionEntity } from "../../../core/lib/sections.ts";
import type { MecanumSolid, PlacedShape, Prism } from "../mecanum.ts";

type Face = SectionEntity[][];
type Point = [number, number];

const polygon = (points: Point[]): Face => [points.map(([x, y], i) => ({ line: [x, y, ...points[(i + 1) % points.length]!] as [number, number, number, number] }))];
const circle = (x: number, y: number, r: number): Face => [[{ circle: [x, y, r] }]];
const prism = (bottom: number, top: number, face: Face): Prism => ({ bottom, top, faces: [face] });
const hexagon = (x: number, y: number, corner: number): Point[] =>
    Array.from({ length: 6 }, (_, k) => [x + corner * Math.cos((k * Math.PI) / 3), y + corner * Math.sin((k * Math.PI) / 3)]);

// The Thrifty Bot's 2 in vectored intake wheel: one molded hub, 6 rollers on pins, and 2 #6-32 screws, all one solid.
const SCREW_Y = 10.716;

/** The hub turned about the wheel's axis. */
const HUB: Face = [
    [
        { line: [0, -11.113, 17.475, -11.113] },
        { arc: [17.475, -11.113, 20.843, -9.718, 22.238, -6.35] },
        { line: [22.238, -6.35, 22.238, 6.35] },
        { arc: [22.238, 6.35, 20.843, 9.718, 17.475, 11.113] },
        { line: [17.475, 11.113, 0, 11.113] },
        { line: [0, 11.113, 0, -11.113] }
    ]
];

/** A screw's socket and the hollow its shank sits in, its head at `side` (-1 the bottom face, 1 the top). */
const screwCuts = (y: number, side: number): Prism[] => {
    const span = (a: number, b: number): [number, number] => (side < 0 ? [a, b] : [-b, -a]);
    return [
        prism(...span(-11.2, -9.722), polygon(hexagon(0, y, 1.146))),
        prism(...span(-9.079, 0), circle(0, y, 1.829)),
        prism(...span(0, 0.889), circle(0, y, 3.365)),
        prism(...span(0.889, 9.525), circle(0, y, 2.381))
    ];
};

/** A screw's shank, from where it's fused into the hub to its chamfered tip, at its pitch radius: its thread is a helix. */
const SHANK: Face = polygon([[0, -9.2], [1.495, -9.2], [1.495, 7.601], [1.158, 7.938], [0, 7.938]]);

/** The pocket a roller turns in, its 0.4 mm fillets left out. */
const POCKET: Face = polygon([[0, -11.573], [5.16, -11.573], [6.747, -9.986], [6.747, 9.986], [5.16, 11.573], [0, 11.573]]);

const ROLLER: Face = polygon([[0, -11.113], [4.763, -11.113], [6.35, -9.525], [6.35, 9.525], [4.763, 11.113], [0, 11.113]]);
// To the pockets' ends, where the hub holds it
const PIN: Face = polygon([[0, -11.573], [1.524, -11.573], [1.524, 11.573], [0, 11.573]]);

/** A hand's solids: `lean` is how its rollers lean, -1 for the left hand's, and which face its screw at +Y has its head on. */
function vectoredIntake(lean: number): MecanumSolid[] {
    const axis: [number, number, number] = [0, lean * Math.SQRT1_2, Math.SQRT1_2];
    const roller = { origin: [19.05, 0, 0] as [number, number, number], x: [1, 0, 0] as [number, number, number], z: axis, copies: 6 };
    return [
        {
            index: 0,
            name: "Hub",
            volume: 32356.33,
            shape: { revolve: [HUB] },
            origin: [0, 0, 0],
            x: [1, 0, 0],
            z: [0, 0, 1],
            copies: 1,
            cuts: [
                prism(-11.2, 11.2, polygon(hexagon(0, 0, 7.376))),
                { shape: { revolve: [POCKET] }, ...roller } satisfies PlacedShape,
                ...screwCuts(SCREW_Y, lean),
                ...screwCuts(-SCREW_Y, -lean)
            ]
        },
        ...[1, -1].map((side): MecanumSolid => ({ index: 0, name: "Screw", volume: 0, shape: { revolve: [SHANK] }, origin: [0, side * SCREW_Y, 0], x: [1, 0, 0], z: [0, 0, -side * lean], copies: 1, roller: false })),
        { index: 0, name: "Roller", volume: 0, shape: { revolve: [ROLLER] }, ...roller, roller: true },
        { index: 0, name: "Pin", volume: 0, shape: { revolve: [PIN] }, ...roller, roller: false }
    ];
}

export const SOLIDS: Record<string, MecanumSolid[]> = {
    "ttb/TTB-0010-LH": vectoredIntake(-1),
    "ttb/TTB-0010-RH": vectoredIntake(1)
};
