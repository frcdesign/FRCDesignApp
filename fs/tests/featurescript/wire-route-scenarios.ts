// Wire routing cases, in inches, and checks of a route's geometry, shared by the router's tests and its preview page
import { toPython } from "../../src/eval/index.ts";
import { sharedEvaluator } from "../../src/eval/testing.ts";
export type Vec = [number, number, number];

export interface RouteScenario {
    name: string;
    /** The start port: where it is, the way its wire leaves, and how far the wire runs straight out of it. */
    start: { position: Vec; direction: Vec; lead: number };
    /** The end port, the same way: `direction` is the way a wire leaves it, so the route arrives going against it. */
    end: { position: Vec; direction: Vec; lead: number };
    /** Zip ties: where, which way the wire runs through (either way), and how wide. */
    mounts: { position: Vec; run: Vec; width: number }[];
    bendRadius: number;
    /** The legs the router should report as not fitting, and why. */
    problems?: { leg: number; reason: "OVERLAP" | "LOOPS" | "UNSOLVED" }[];
}

const TIE = 0.1;

export const ROUTE_SCENARIOS: RouteScenario[] = [
    {
        name: "Straight, no mounts",
        start: { position: [0, 0, 0], direction: [1, 0, 0], lead: 0.5 },
        end: { position: [10, 0, 0], direction: [-1, 0, 0], lead: 0.5 },
        mounts: [],
        bendRadius: 0.5
    },
    {
        name: "Quarter turn, no mounts",
        start: { position: [0, 0, 0], direction: [1, 0, 0], lead: 0 },
        end: { position: [6, 6, 0], direction: [0, -1, 0], lead: 0 },
        mounts: [],
        bendRadius: 1
    },
    {
        // Team 4201's first test wire: a PDP 2.0's angled port to a Kraken X60, 10 AWG, neither end with a lead
        name: "PDP to a Kraken through one tie",
        start: { position: [-6.925, 3.6245, 1.1014], direction: [0, -0.6666666666666669, 0.7453559924999298], lead: 0 },
        end: { position: [6.7356, -5.4508, 2.725], direction: [-1, 0, 0], lead: 0 },
        mounts: [{ position: [2.1943, -3.5523, 0.2096], run: [1, 0, 0], width: TIE }],
        bendRadius: 0.8465
    },
    {
        name: "Along a tube, three ties",
        start: { position: [0, 0, 0], direction: [0, 0, 1], lead: 0.5 },
        end: { position: [20, 0, 0], direction: [0, 0, 1], lead: 0.5 },
        mounts: [
            { position: [4, 0, 1], run: [1, 0, 0], width: TIE },
            { position: [10, 0, 1], run: [1, 0, 0], width: TIE },
            { position: [16, 0, 1], run: [1, 0, 0], width: TIE }
        ],
        bendRadius: 0.5
    },
    {
        name: "Ties facing back the other way",
        start: { position: [0, 0, 0], direction: [1, 0, 0], lead: 0.5 },
        end: { position: [20, 4, 0], direction: [-1, 0, 0], lead: 0.5 },
        mounts: [
            { position: [6, 0, 0], run: [-1, 0, 0], width: TIE },
            { position: [14, 4, 0], run: [-1, 0, 0], width: TIE }
        ],
        bendRadius: 0.75
    },
    {
        name: "Around a corner, ties on two faces",
        start: { position: [0, 0, 0], direction: [1, 0, 0], lead: 0.5 },
        end: { position: [12, 12, 4], direction: [0, 0, -1], lead: 0.5 },
        mounts: [
            { position: [5, 0, 0], run: [1, 0, 0], width: TIE },
            { position: [12, 4, 0], run: [0, 1, 0], width: TIE },
            { position: [12, 9, 0], run: [0, 1, 0], width: TIE }
        ],
        bendRadius: 1
    },
    {
        name: "Up a riser",
        start: { position: [0, 0, 0], direction: [0, 1, 0], lead: 0.5 },
        end: { position: [8, 0, 14], direction: [0, -1, 0], lead: 0.5 },
        mounts: [
            { position: [4, 0, 3], run: [0, 0, 1], width: TIE },
            { position: [4, 0, 9], run: [0, 0, 1], width: TIE }
        ],
        bendRadius: 1
    },
    {
        name: "Tie across the line of travel",
        start: { position: [0, 0, 0], direction: [1, 0, 0], lead: 0.5 },
        end: { position: [16, 0, 0], direction: [-1, 0, 0], lead: 0.5 },
        mounts: [{ position: [8, 0, 0], run: [0, 1, 0], width: TIE }],
        bendRadius: 1
    },
    {
        name: "S-bend between offset ties",
        start: { position: [0, 0, 0], direction: [1, 0, 0], lead: 0.5 },
        end: { position: [18, 3, 0], direction: [-1, 0, 0], lead: 0.5 },
        mounts: [
            { position: [6, 0, 0], run: [1, 0, 0], width: TIE },
            { position: [12, 3, 0], run: [1, 0, 0], width: TIE }
        ],
        bendRadius: 1
    },
    {
        name: "Closely spaced ties in a line",
        start: { position: [0, 0, 0], direction: [1, 0, 0], lead: 0.5 },
        end: { position: [8, 0, 0], direction: [-1, 0, 0], lead: 0.5 },
        mounts: [
            { position: [2, 0, 0], run: [1, 0, 0], width: TIE },
            { position: [3, 0, 0], run: [1, 0, 0], width: TIE },
            { position: [4, 0, 0], run: [1, 0, 0], width: TIE }
        ],
        bendRadius: 1
    },
    {
        name: "Port facing away from the first tie",
        start: { position: [0, 0, 0], direction: [-1, 0, 0], lead: 0.5 },
        end: { position: [14, 0, 0], direction: [-1, 0, 0], lead: 0.5 },
        mounts: [{ position: [7, 2, 0], run: [1, 0, 0], width: TIE }],
        bendRadius: 1
    },
    {
        name: "Two ties too close for their turn",
        start: { position: [0, 0, 0], direction: [1, 0, 0], lead: 0.5 },
        end: { position: [12, 0, 0], direction: [-1, 0, 0], lead: 0.5 },
        mounts: [
            { position: [5, 0, 0], run: [1, 0, 0], width: TIE },
            { position: [5.6, 0.3, 0], run: [0, 1, 0], width: TIE }
        ],
        bendRadius: 1,
        problems: [{ leg: 1, reason: "LOOPS" }]
    },
    {
        name: "Tie on top of the start port",
        start: { position: [0, 0, 0], direction: [1, 0, 0], lead: 0.5 },
        end: { position: [12, 0, 0], direction: [-1, 0, 0], lead: 0.5 },
        mounts: [
            { position: [0.2, 0, 0], run: [0, 1, 0], width: TIE },
            { position: [6, 0, 0], run: [1, 0, 0], width: TIE }
        ],
        bendRadius: 1,
        problems: [{ leg: 0, reason: "OVERLAP" }]
    },
    {
        name: "The same tie picked twice",
        start: { position: [0, 0, 0], direction: [1, 0, 0], lead: 0.5 },
        end: { position: [12, 0, 0], direction: [-1, 0, 0], lead: 0.5 },
        mounts: [
            { position: [6, 0, 0], run: [1, 0, 0], width: TIE },
            { position: [6, 0, 0], run: [1, 0, 0], width: TIE }
        ],
        bendRadius: 1,
        problems: [{ leg: 1, reason: "OVERLAP" }]
    },
    {
        name: "Two crowded spots in one route",
        start: { position: [0, 0, 0], direction: [1, 0, 0], lead: 0.5 },
        end: { position: [30, 0, 0], direction: [-1, 0, 0], lead: 0.5 },
        mounts: [
            { position: [5, 0, 0], run: [1, 0, 0], width: TIE },
            { position: [5.5, 0.5, 0], run: [0, 1, 0], width: TIE },
            { position: [15, 0, 0], run: [1, 0, 0], width: TIE },
            { position: [22, 0, 0], run: [1, 0, 0], width: TIE },
            { position: [22.4, 0, 0.4], run: [0, 0, 1], width: TIE }
        ],
        bendRadius: 1,
        problems: [
            { leg: 1, reason: "LOOPS" },
            { leg: 4, reason: "LOOPS" }
        ]
    },
    {
        name: "Ties zigzagging closer than the bend radius",
        start: { position: [0, 0, 0], direction: [1, 0, 0], lead: 0.5 },
        end: { position: [12, 0, 0], direction: [-1, 0, 0], lead: 0.5 },
        mounts: [
            { position: [4, 0, 0], run: [1, 0, 0], width: TIE },
            { position: [5, 1, 0], run: [1, 0, 0], width: TIE },
            { position: [6, 0, 0], run: [1, 0, 0], width: TIE },
            { position: [7, 1, 0], run: [1, 0, 0], width: TIE }
        ],
        bendRadius: 2,
        problems: [
            { leg: 1, reason: "LOOPS" },
            { leg: 2, reason: "LOOPS" },
            { leg: 3, reason: "LOOPS" }
        ]
    },
    {
        name: "End port right behind the last tie",
        start: { position: [0, 0, 0], direction: [1, 0, 0], lead: 0.5 },
        end: { position: [8.3, 0, 0], direction: [1, 0, 0], lead: 0.5 },
        mounts: [{ position: [8, 0, 0], run: [1, 0, 0], width: TIE }],
        bendRadius: 1,
        problems: [{ leg: 1, reason: "OVERLAP" }]
    },
    {
        name: "Sharp corners (no bend radius)",
        start: { position: [0, 0, 0], direction: [1, 0, 0], lead: 0.5 },
        end: { position: [10, 10, 0], direction: [0, -1, 0], lead: 0.5 },
        mounts: [{ position: [10, 0, 0], run: [0, 1, 0], width: TIE }],
        bendRadius: 0
    }
];

export const INCH = 0.0254;
const TOLERANCE = 1e-6;

export interface Piece {
    start: Vec;
    end: Vec;
    center?: Vec;
    axis?: Vec;
    angle?: number;
}

export interface Route {
    pieces: Piece[];
    length: number;
    runs: Vec[];
    legs: { pieces: Piece[]; length: number; turn: number; solved: boolean }[];
    problems: { leg: number; reason: string; room: number; neededRoom?: number; turn: number }[];
}

const vec = (v: Vec): string => `vector(${v.join(", ")})`;

/** The FeatureScript expression routing a scenario. */
function routeExpression(scenario: RouteScenario): string {
    const mounts = scenario.mounts.map((m) => `routeMount(${vec(m.position)} * inch, ${vec(m.run)}, ${m.width / 2} * inch)`);
    const { start, end } = scenario;
    return `wireRoute(wirePose(${vec(start.position)} * inch, ${vec(start.direction)}), ${start.lead} * inch,
        [${mounts.join(", ")}], wirePose(${vec(end.position)} * inch, -${vec(end.direction)}), ${end.lead} * inch,
        ${scenario.bendRadius} * inch)`;
}

/** The route for a scenario, from the evaluator, in meters. */
export function routeScenario(scenario: RouteScenario): Route {
    const expression = routeExpression(scenario);
    const route = toPython(sharedEvaluator().eval(expression, "wiring/wireRoute.fs")) as Route;
    // Enum values come back as the evaluator's own, so name them
    route.problems = route.problems.map((problem) => ({ ...problem, reason: (problem.reason as unknown as { name: string }).name }));
    return route;
}

export const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a: Vec, s: number): Vec => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a: Vec): number => Math.sqrt(dot(a, a));
export const unit = (a: Vec): Vec => scale(a, 1 / norm(a));

/** `v` turned right-handed about unit `axis` by `angle` (Rodrigues). */
export function rotate(v: Vec, axis: Vec, angle: number): Vec {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return add(add(scale(v, c), scale(cross(axis, v), s)), scale(axis, dot(axis, v) * (1 - c)));
}

/** A piece's direction at its start and its end. */
export function directions(piece: Piece): [Vec, Vec] {
    if (piece.center === undefined) {
        const along = unit(sub(piece.end, piece.start));
        return [along, along];
    }
    const startDirection = unit(cross(piece.axis!, sub(piece.start, piece.center)));
    return [startDirection, rotate(startDirection, piece.axis!, piece.angle!)];
}

/** Points along a route, a bend every 5°: what the preview draws. */
export function routePolyline(route: Route): Vec[] {
    const points: Vec[] = [];
    for (const piece of route.pieces) {
        points.push(piece.start);
        if (piece.center !== undefined) {
            const steps = Math.max(1, Math.ceil(piece.angle! / (Math.PI / 36)));
            for (let k = 1; k < steps; k++) {
                points.push(add(piece.center, rotate(sub(piece.start, piece.center), piece.axis!, (piece.angle! * k) / steps)));
            }
        }
        points.push(piece.end);
    }
    return points;
}

const close = (a: Vec, b: Vec, tolerance = TOLERANCE): boolean => norm(sub(a, b)) < tolerance;

/** What's wrong with a route's geometry, as messages: none for a good route. */
export function routeProblems(scenario: RouteScenario, route: Route): string[] {
    const problems: string[] = [];
    const radius = scenario.bendRadius * INCH;
    const { pieces } = route;
    if (pieces.length === 0) return ["no pieces"];
    const startPosition = scale(scenario.start.position, INCH);
    const endPosition = scale(scenario.end.position, INCH);
    if (!close(pieces[0]!.start, startPosition)) problems.push("doesn't start at the start port");
    if (!close(pieces.at(-1)!.end, endPosition)) problems.push("doesn't end at the end port");
    if (!close(directions(pieces[0]!)[0], unit(scenario.start.direction))) problems.push("doesn't leave the start port along it");
    if (!close(directions(pieces.at(-1)!)[1], scale(unit(scenario.end.direction), -1))) problems.push("doesn't enter the end port along it");
    // Each end runs straight for its lead, then starts bending (unless the route goes on straight)
    const straightRun = (ordered: Piece[]): number => {
        const first = ordered[0]!;
        if (first.center !== undefined) return 0;
        const next = ordered[1];
        const turns = next === undefined || next.center !== undefined;
        return turns ? norm(sub(first.end, first.start)) : Infinity;
    };
    for (const [end, ordered] of [
        [scenario.start, pieces],
        [scenario.end, [...pieces].reverse()]
    ] as const) {
        const run = straightRun(ordered);
        if (run !== Infinity && Math.abs(run - end.lead * INCH) > TOLERANCE)
            problems.push(`runs straight ${(run / INCH).toFixed(3)} in out of a port with a ${end.lead} in lead`);
    }
    let length = 0;
    pieces.forEach((piece, i) => {
        if (piece.center !== undefined) {
            const r0 = norm(sub(piece.start, piece.center));
            const r1 = norm(sub(piece.end, piece.center));
            if (Math.abs(r0 - radius) > TOLERANCE || Math.abs(r1 - radius) > TOLERANCE) problems.push(`bend ${i} isn't at the bend radius`);
            const end = add(piece.center, rotate(sub(piece.start, piece.center), piece.axis!, piece.angle!));
            if (!close(end, piece.end)) problems.push(`bend ${i} doesn't reach its end`);
            length += r0 * piece.angle!;
        } else {
            length += norm(sub(piece.end, piece.start));
        }
        if (i === 0) return;
        const before = pieces[i - 1]!;
        if (!close(before.end, piece.start)) problems.push(`gap before piece ${i}`);
        if (!close(directions(before)[1], directions(piece)[0], 1e-5)) problems.push(`kink before piece ${i}`);
    });
    if (Math.abs(length - route.length) > TOLERANCE) problems.push("length isn't its pieces' length");
    scenario.mounts.forEach((mount, i) => {
        const position = scale(mount.position, INCH);
        const run = unit(mount.run);
        const through = pieces.some((piece) => {
            if (piece.center !== undefined) return false;
            const along = unit(sub(piece.end, piece.start));
            if (Math.abs(Math.abs(dot(along, run)) - 1) > 1e-6) return false;
            const t = dot(sub(position, piece.start), along);
            const length = norm(sub(piece.end, piece.start));
            return t > -TOLERANCE && t < length + TOLERANCE && close(add(piece.start, scale(along, t)), position);
        });
        if (!through) problems.push(`doesn't run straight through mount ${i} along its run`);
    });
    return problems;
}
