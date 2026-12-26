import type { Piece, RegionLoop } from "../../../fs/src/eval/regions.ts";
import type { Frame as Plane, Solids } from "../../../fs/src/eval/solids.ts";
import { PartsError } from "../library.ts";
import type { PartEntry, Units } from "./file.ts";
import { type Frame, frame, type Vec3, WORLD } from "./frames.ts";
import type { Gear, Operations, Point } from "./operations.ts";

type Shape = Extract<PartEntry, { shape: string }>;
type Shaped<Name> = Extract<Shape, { shape: Name }>;

/** What the kernel works in, from millimeters. */
const METERS = 1e-3;
export const MM_IN: Record<Units, number> = { in: 25.4, mm: 1 };
/** A flat head screw's, in degrees, by which units its size is in. */
const COUNTERSINK: Record<Units, number> = { in: 82, mm: 90 };

/** What a 1/4 in router bit leaves in a pocket's corners, in millimeters. */
const ROUTER_CORNER = 3.175;

/** A part made from an assembly file, its connectors in millimeters. */
export interface MadeShape {
    solid: number;
    /** Each connector's frames: one for each hole of a pattern. */
    connectors: Map<string, Frame[]>;
    /** Each threaded hole's axis, and its thread. */
    taps: { at: Frame; thread: string }[];
}

function plane({ origin, x, y, z }: Frame): Plane {
    return {
        origin: origin.map((value) => value * METERS) as Vec3,
        x,
        y,
        normal: z
    };
}

/** A hole's centers, in millimeters. */
function centers(at: Point | Point[], mm: number): Point[] {
    const points = (typeof at[0] === "number" ? [at] : at) as Point[];
    return points.map(([x, y]) => [x * mm, y * mm]);
}

function circle([x, y]: Point, diameter: number): RegionLoop {
    const radius = (diameter / 2) * METERS;
    const center: Point = [x * METERS, y * METERS];
    const start: Point = [center[0] + radius, center[1]];
    return [
        {
            kind: "arc",
            start,
            end: start,
            center,
            radius,
            sweep: 2 * Math.PI
        }
    ];
}

/** A polygon as a loop counterclockwise, its corners rounded to `corner`. */
function polygon(
    what: string,
    corners: readonly Point[],
    corner = 0
): RegionLoop {
    const points = (areaOf(corners) < 0 ? [...corners].reverse() : corners).map(
        ([x, y]): Point => [x * METERS, y * METERS]
    );
    const radius = corner * METERS;
    const rounds = points.map((point, i) => {
        const before = points[(i + points.length - 1) % points.length];
        const after = points[(i + 1) % points.length];
        const a = direction(point, before);
        const b = direction(point, after);
        const turn = a[0] * b[1] - a[1] * b[0];
        const half = Math.acos(clamp(a[0] * b[0] + a[1] * b[1])) / 2;
        if (radius === 0 || Math.abs(turn) < 1e-9) return { point };
        const back = radius / Math.tan(half);
        const middle = direction([0, 0], [a[0] + b[0], a[1] + b[1]]);
        return {
            point,
            back,
            start: along(point, a, back),
            end: along(point, b, back),
            center: along(point, middle, radius / Math.sin(half)),
            sweep: -Math.sign(turn) * (Math.PI - 2 * half)
        };
    });
    return rounds.flatMap((round, i): Piece[] => {
        const next = rounds[(i + 1) % rounds.length];
        const length = Math.hypot(
            next.point[0] - round.point[0],
            next.point[1] - round.point[1]
        );
        const left = length - (round.back ?? 0) - (next.back ?? 0);
        if (left < -1e-9) {
            throw new PartsError(`${what}: its corners are too round to fit`);
        }
        const start = round.end ?? round.point;
        const end = next.start ?? next.point;
        const line: Piece[] = left > 1e-9 ? [{ kind: "line", start, end }] : [];
        if (round.center === undefined) return line;
        const { center, sweep } = round;
        return [
            {
                kind: "arc",
                start: round.start,
                end: round.end,
                center,
                radius,
                sweep
            },
            ...line
        ];
    });
}

function direction([x, y]: Point, [toX, toY]: Point): Point {
    const length = Math.hypot(toX - x, toY - y);
    return [(toX - x) / length, (toY - y) / length];
}

function along([x, y]: Point, [dx, dy]: Point, distance: number): Point {
    return [x + dx * distance, y + dy * distance];
}

function clamp(cosine: number): number {
    return Math.max(-1, Math.min(1, cosine));
}

/** A solid from its outline and holes, `height` along its frame's Z. */
function extruded(
    solids: Solids,
    at: Frame,
    outer: RegionLoop,
    holes: RegionLoop[],
    height: number
): number {
    const face = solids.regionFace({ outer, holes, nested: false }, plane(at));
    return solids.extrude([face], at.z, 0, height * METERS)[0];
}

/** A connector for each point, `height` up a frame's Z, facing up or `down`. */
function facing(
    at: Frame,
    points: Point[],
    height: number,
    isDown = false
): Frame[] {
    return points.map(([x, y]) => {
        const origin: Vec3 = [0, 1, 2].map(
            (i) => at.origin[i] + at.x[i] * x + at.y[i] * y + at.z[i] * height
        ) as Vec3;
        return isDown
            ? frame(origin, at.z.map((value) => -value) as Vec3, at.x)
            : { ...at, origin };
    });
}

export function makeShape(
    solids: Solids,
    id: string,
    shape: Exclude<Shape, { shape: "gear" }>,
    units: Units
): MadeShape {
    switch (shape.shape) {
        case "plate":
            return makePlate(solids, id, shape, units);
        case "tube":
            return makeTube(solids, id, shape, units);
        case "shaft": {
            const { profile, bore, tap, grooves = [] } = shape;
            const mm = MM_IN[units];
            const across = shape.across * mm;
            const length = shape.length * mm;
            const outer =
                profile === "round"
                    ? circle([0, 0], across)
                    : polygon(id, hexagon(across));
            const holes = bore ? [circle([0, 0], bore * mm)] : [];
            const blank = extruded(solids, WORLD, outer, holes, length);
            const cuts = grooves.map(({ at, width, diameter }) =>
                ring(solids, at * mm, width * mm, diameter * mm, across)
            );
            const solid = cuts.length
                ? solids.cutAll(blank, cuts).solid
                : blank;
            const connectors = ends(length);
            const taps = tap
                ? connectors.get("end")!.map((at) => ({ at, thread: tap }))
                : [];
            return { solid, connectors, taps };
        }
        case "box": {
            const [x, y, z] = shape.size.map((side) => side * MM_IN[units]);
            const outer = polygon(id, rectangle(x, y));
            return {
                solid: extruded(solids, WORLD, outer, [], z),
                connectors: ends(z),
                taps: []
            };
        }
        case "cylinder": {
            const mm = MM_IN[units];
            const length = shape.length * mm;
            const outer = circle([0, 0], shape.diameter * mm);
            return {
                solid: extruded(solids, WORLD, outer, [], length),
                connectors: ends(length),
                taps: []
            };
        }
    }
}

/** What a groove takes from a shaft: a ring around Z, from the groove's bottom to outside the shaft. */
function ring(
    solids: Solids,
    from: number,
    width: number,
    diameter: number,
    across: number
): number {
    const [inner, outer] = [(diameter / 2) * METERS, across * METERS];
    const [low, high] = [from * METERS, (from + width) * METERS];
    const corners: Point[] = [
        [inner, low],
        [outer, low],
        [outer, high],
        [inner, high]
    ];
    const face = solids.regionFace(
        {
            outer: corners.map((start, i) => ({
                kind: "line",
                start,
                end: corners[(i + 1) % 4]
            })),
            holes: [],
            nested: false
        },
        { origin: [0, 0, 0], x: [1, 0, 0], y: [0, 0, 1], normal: [0, -1, 0] }
    );
    return solids.revolve(
        [face],
        [
            [0, 0, 0],
            [0, 0, 1]
        ],
        0,
        2 * Math.PI
    )[0];
}

/** The connectors at the ends of what's `length` along Z, each facing out. */
function ends(length: number): MadeShape["connectors"] {
    return new Map([
        ["start", facing(WORLD, [[0, 0]], 0, true)],
        ["end", facing(WORLD, [[0, 0]], length)]
    ]);
}

function rectangle(width: number, height: number): Point[] {
    const [x, y] = [width / 2, height / 2];
    return [
        [-x, -y],
        [x, -y],
        [x, y],
        [-x, y]
    ];
}

/** Flat to flat across Y. */
function hexagon(across: number): Point[] {
    const radius = across / Math.sqrt(3);
    return [0, 1, 2, 3, 4, 5].map((i): Point => {
        const angle = (i * Math.PI) / 3;
        return [radius * Math.cos(angle), radius * Math.sin(angle)];
    });
}

/** What the gear operation takes, in millimeters. */
export function gearIn(
    {
        teeth,
        pitch,
        pressureAngle,
        thickness,
        bore,
        holes = {}
    }: Shaped<"gear">,
    units: Units
): Gear {
    const mm = MM_IN[units];
    return {
        moduleMm: MM_IN.in / pitch,
        teeth,
        pressureAngle,
        thicknessMm: thickness * mm,
        bore: bore && {
            isHex: bore.profile === "hex",
            acrossMm: bore.across * mm
        },
        holes: Object.values(holes).flatMap(({ at, diameter }) =>
            centers(at, mm).map((center) => ({
                center,
                diameterMm: diameter * mm
            }))
        )
    };
}

export function gearConnectors(
    { thickness, holes = {} }: Shaped<"gear">,
    units: Units
): MadeShape["connectors"] {
    const mm = MM_IN[units];
    const connectors = ends(thickness * mm);
    for (const [name, { at }] of Object.entries(holes)) {
        const points = centers(at, mm);
        connectors.set(name, facing(WORLD, points, thickness * mm));
        connectors.set(`${name}.back`, facing(WORLD, points, 0, true));
    }
    return connectors;
}

/** A plate with the pockets that lighten it as cutouts. */
export function lightened(
    operations: Operations,
    plate: Shaped<"plate">,
    units: Units
): Shaped<"plate"> {
    const { lighten, outline, cutouts = [], holes = {} } = plate;
    if (!lighten) return plate;
    const { corner = ROUTER_CORNER / MM_IN[units] } = lighten;
    const turned = (loop: Point[], isLeft: boolean) =>
        areaOf(loop) > 0 === isLeft ? loop : [...loop].reverse();
    const pockets = operations.pockets({
        ...lighten,
        corner,
        loops: [
            turned(outline, true),
            ...cutouts.map((cutout) => turned(cutout.outline, false))
        ],
        holes: Object.values(holes).flatMap((hole) =>
            centers(hole.at, 1).map((center) => ({
                center,
                radius: Math.max(hole.diameter, hole.countersink ?? 0) / 2
            }))
        )
    });
    if (!pockets.length) {
        throw new PartsError(
            "its walls and ribs leave no room for pockets to lighten it"
        );
    }
    return {
        ...plate,
        cutouts: [
            ...cutouts,
            ...pockets.map((pocket) => ({ outline: pocket, corner }))
        ]
    };
}

function areaOf(loop: readonly Point[]): number {
    return loop.reduce((sum, [x, y], i) => {
        const [nextX, nextY] = loop[(i + 1) % loop.length];
        return sum + x * nextY - nextX * y;
    }, 0);
}

function makePlate(
    solids: Solids,
    id: string,
    { outline, corner, thickness, holes = {}, cutouts = [] }: Shaped<"plate">,
    units: Units
): MadeShape {
    const mm = MM_IN[units];
    const height = thickness * mm;
    const scaled = (points: readonly Point[]) =>
        points.map(([x, y]): Point => [x * mm, y * mm]);
    const round = corner && corner * mm;
    const connectors: MadeShape["connectors"] = new Map();
    const taps: MadeShape["taps"] = [];
    const sinks: number[] = [];
    const loops = cutouts.map((cutout, i) =>
        polygon(
            `${id}'s cutout ${i + 1}`,
            scaled(cutout.outline),
            cutout.corner && cutout.corner * mm
        )
    );
    for (const [name, hole] of Object.entries(holes)) {
        const points = centers(hole.at, mm);
        const top = facing(WORLD, points, height);
        connectors.set(name, top);
        connectors.set(`${name}.back`, facing(WORLD, points, 0, true));
        for (const at of top) {
            loops.push(
                circle([at.origin[0], at.origin[1]], hole.diameter * mm)
            );
            if (hole.tap) taps.push({ at, thread: hole.tap });
            if (hole.countersink) {
                sinks.push(
                    countersink(
                        solids,
                        at,
                        hole.countersink * mm,
                        COUNTERSINK[units]
                    )
                );
            }
        }
    }
    const outer = polygon(id, scaled(outline), round);
    const blank = extruded(solids, WORLD, outer, loops.map(clockwise), height);
    const solid = sinks.length ? solids.cutAll(blank, sinks).solid : blank;
    return { solid, connectors, taps };
}

/** As a region's holes go. */
function clockwise(loop: RegionLoop): RegionLoop {
    return [...loop].reverse().map((piece) =>
        piece.kind === "arc"
            ? {
                  ...piece,
                  start: piece.end,
                  end: piece.start,
                  sweep: -piece.sweep
              }
            : { ...piece, start: piece.end, end: piece.start }
    );
}

/** A cone down into a face, `diameter` across at it. */
function countersink(
    solids: Solids,
    { origin }: Frame,
    diameter: number,
    degrees: number
): number {
    const radius = (diameter / 2) * METERS;
    const depth = radius / Math.tan((degrees * Math.PI) / 360);
    const top = origin.map((value) => value * METERS) as Vec3;
    const face = solids.regionFace(
        {
            outer: [
                { kind: "line", start: [0, 0], end: [0, -depth] },
                { kind: "line", start: [0, -depth], end: [radius, 0] },
                { kind: "line", start: [radius, 0], end: [0, 0] }
            ],
            holes: [],
            nested: false
        },
        { origin: top, x: [1, 0, 0], y: [0, 0, 1], normal: [0, -1, 0] }
    );
    return solids.revolve([face], [top, [0, 0, 1]], 0, 2 * Math.PI)[0];
}

function makeTube(
    solids: Solids,
    id: string,
    { size, wall, length, holes = {} }: Shaped<"tube">,
    units: Units
): MadeShape {
    const mm = MM_IN[units];
    const [width, height] = size.map((side) => side * mm);
    const thick = wall * mm;
    const run = length * mm;
    if (thick * 2 >= Math.min(width, height)) {
        throw new PartsError(`${id}: its walls leave no room inside`);
    }
    const start = frame([0, 0, 0], [1, 0, 0], [0, 1, 0]);
    const blank = extruded(
        solids,
        start,
        polygon(id, rectangle(width, height)),
        [
            clockwise(
                polygon(id, rectangle(width - 2 * thick, height - 2 * thick))
            )
        ],
        run
    );
    const connectors: MadeShape["connectors"] = new Map([
        ["start", facing(start, [[0, 0]], 0, true)],
        ["end", facing(start, [[0, 0]], run)]
    ]);
    const taps: MadeShape["taps"] = [];
    const drills: number[] = [];
    for (const [name, hole] of Object.entries(holes)) {
        const isUp = hole.face.endsWith("z");
        const sign = hole.face.startsWith("+") ? 1 : -1;
        const out: Vec3 = isUp ? [0, 0, sign] : [0, sign, 0];
        const deep = isUp ? height : width;
        const points = centers(hole.at, mm);
        // `across` is along +Y or +Z, whichever face it's on
        const at = points.map(([x, across]): Frame => {
            const origin: Vec3 = isUp
                ? [x, across, (sign * deep) / 2]
                : [x, (sign * deep) / 2, across];
            return frame(origin, out, [1, 0, 0]);
        });
        const depth = hole.through ? deep : thick;
        connectors.set(name, at);
        connectors.set(
            `${name}.back`,
            at.flatMap((each) => facing(each, [[0, 0]], -depth, true))
        );
        for (const each of at) {
            const face = solids.regionFace(
                {
                    outer: circle([0, 0], hole.diameter * mm),
                    holes: [],
                    nested: false
                },
                plane(each)
            );
            drills.push(
                ...solids.extrude(
                    [face],
                    each.z,
                    (depth + (hole.through ? 1 : thick / 2)) * METERS,
                    METERS
                )
            );
            if (hole.tap) taps.push({ at: each, thread: hole.tap });
        }
    }
    const solid = drills.length ? solids.cutAll(blank, drills).solid : blank;
    return { solid, connectors, taps };
}
