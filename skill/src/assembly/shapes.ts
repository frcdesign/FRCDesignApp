import type { Piece, RegionLoop } from "../../../fs/src/eval/regions.ts";
import type { Frame as Plane, Solids } from "../../../fs/src/eval/solids.ts";
import { PartsError } from "../library.ts";
import type { PartEntry, Units } from "./file.ts";
import {
    add,
    cross,
    type Frame,
    frame,
    scale,
    sub,
    unit,
    type Vec3,
    WORLD
} from "./frames.ts";
import {
    rounded,
    areaOf,
    dogEarsOf,
    edgeOf,
    isInside,
    outlineOf,
    ribbedOf,
    squarePockets,
    trussPockets
} from "./outline.ts";
import type {
    Gear,
    HubLayer,
    Made,
    Operations,
    Point,
    Stock
} from "./operations.ts";

type Shape = Extract<PartEntry, { shape: string }>;
type Shaped<Name> = Extract<Shape, { shape: Name }>;

/** Those that only an operation makes. */
type OperationShape = "gear" | "pulley" | "hub" | "printAdapter";
export type OperationEntry = Shaped<OperationShape>;

export function isOperation(entry: Shape): entry is OperationEntry {
    return ["gear", "pulley", "hub", "printAdapter"].includes(entry.shape);
}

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
    /** How thick a tube's walls are, in millimeters. */
    wall?: number;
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
    if (!radius) return curved(points);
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

/** How far a curve drawn as points can turn at one, in radians: 6 degrees. */
const CURVE_TURN = 0.105;

/** A loop through points, with one arc for each run of them that's evenly around a circle. */
function curved(points: readonly Point[]): RegionLoop {
    const count = points.length;
    const at = (i: number) => points[(i + count) % count];
    const side = (i: number): Point => [
        at(i + 1)[0] - at(i)[0],
        at(i + 1)[1] - at(i)[1]
    ];
    const turnAt = (i: number) => {
        const [a, b] = [side(i - 1), side(i)];
        return Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]);
    };
    /** Whether a point carries on the curve the side before it is on. */
    const isSame = (i: number, turn: number) =>
        Math.abs(turnAt(i) - turn) < 1e-4 &&
        Math.abs(Math.hypot(...side(i)) - Math.hypot(...side(i - 1))) < 1e-8;
    const isCurve = (i: number) => {
        const turn = turnAt(i);
        return (
            Math.abs(turn) > 1e-4 &&
            Math.abs(turn) < CURVE_TURN &&
            isSame(i, turn)
        );
    };
    // Somewhere no curve runs through
    const first = Math.max(
        points.findIndex((_, i) => !isCurve(i)),
        0
    );
    const pieces: Piece[] = [];
    for (let i = first; i < first + count; ) {
        const turn = turnAt(i + 1);
        let end = i + 1;
        if (isCurve(i + 1)) {
            while (end < first + count && isSame(end, turn)) end++;
        }
        const [start, stop] = [at(i), at(end)];
        if (end - i < 3) {
            pieces.push({ kind: "line", start, end: at(i + 1) });
            i++;
            continue;
        }
        const [dx, dy] = side(i);
        const size = Math.hypot(dx, dy);
        const radius = size / 2 / Math.sin(Math.abs(turn) / 2);
        const away = (radius * Math.cos(turn / 2) * Math.sign(turn)) / size;
        pieces.push({
            kind: "arc",
            start,
            end: stop,
            center: [
                start[0] + dx / 2 - dy * away,
                start[1] + dy / 2 + dx * away
            ],
            radius,
            sweep: turn * (end - i)
        });
        i = end;
    }
    return pieces;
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

/** What a tube, shaft or nut strip is cut from, already cut to length. */
export interface Blank extends Made {
    stock: Stock;
}

/** The stock a tube, shaft or nut strip names, cut to length. */
export function blankOf(
    entry: Shaped<"tube"> | Shaped<"shaft"> | Shaped<"nutStrip">,
    operations: Operations,
    units: Units
): Blank | undefined {
    const { shape, stock: number, length } = entry;
    if (!number) return undefined;
    const sold = operations.stock().filter(({ kind }) => kind === shape);
    const found = sold.find(
        ({ partNumber }) => partNumber.toLowerCase() === number.toLowerCase()
    );
    if (!found) {
        throw new PartsError(
            `no ${shape === "nutStrip" ? "nut strip" : shape} is sold as ${number}. The stock command lists them`
        );
    }
    if (length * MM_IN[units] > found.lengthMm + 0.03) {
        const most = Number((found.lengthMm / MM_IN[units]).toFixed(2));
        throw new PartsError(`${number} is only sold ${most} ${units} long`);
    }
    const { tube } = found;
    const first = entry.shape === "tube" ? entry.firstHole : undefined;
    const firstMm = first && first * MM_IN[units];
    const shift = tube && firstMm ? firstMm - tube.firstHole : 0;
    const rows = tube?.rows.map((row) => ({
        ...row,
        start: row.start + shift
    }));
    return {
        stock: { ...found, tube: tube && { ...tube, rows: rows! } },
        ...operations.cut(found, length * MM_IN[units], firstMm)
    };
}

export function makeShape(
    solids: Solids,
    id: string,
    shape: Exclude<Shape, { shape: OperationShape | "plate" }> | WholePlate,
    units: Units,
    blank?: Blank
): MadeShape {
    switch (shape.shape) {
        case "plate":
            return makePlate(solids, id, shape, units);
        case "tube":
            return makeTube(solids, id, shape, units, blank);
        case "nutStrip":
            return makeNutStrip(solids, id, shape, units, blank!);
        case "shaft": {
            const { profile, bore, boreDepth, tap, grooves = [] } = shape;
            const mm = MM_IN[units];
            const length = shape.length * mm;
            // Wider than any shaft sold, without its own
            const across = (shape.across ?? 2) * (shape.across ? mm : MM_IN.in);
            const whole =
                blank?.handles[0] ??
                extruded(
                    solids,
                    WORLD,
                    profile === "round"
                        ? circle([0, 0], across)
                        : polygon(id, hexagon(across)),
                    [],
                    length
                );
            const depth = Math.min((boreDepth ?? Infinity) * mm, length);
            const drills = bore
                ? (depth < length / 2 ? [-1, length - depth] : [-1]).map(
                      (from) =>
                          extruded(
                              solids,
                              { ...WORLD, origin: [0, 0, from] },
                              circle([0, 0], bore * mm),
                              [],
                              depth < length / 2 ? depth + 1 : length + 2
                          )
                  )
                : [];
            const cuts = [
                ...drills,
                ...grooves.map(({ at, width, diameter }) =>
                    ring(solids, at * mm, width * mm, diameter * mm, across)
                )
            ];
            const solid = cuts.length
                ? solids.cutAll(whole, cuts).solid
                : whole;
            const connectors = ends(length);
            const taps = tap
                ? [...connectors.values()]
                      .flat()
                      .map((at) => ({ at, thread: tap }))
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

/** A gear, pulley or print adapter, which the caller disposes of. */
export function operationShape(
    operations: Operations,
    entry: OperationEntry,
    units: Units
): Made {
    const mm = MM_IN[units];
    switch (entry.shape) {
        case "gear":
            return operations.gear(gearIn(entry, units));
        case "pulley":
            return operations.pulley({
                ...entry,
                beltWidthMm: entry.beltWidth && entry.beltWidth * mm,
                bore: boreIn(entry.bore, mm)
            });
        case "hub":
            return operations.hub({
                layers: layersIn(entry, mm),
                bore: boreIn(entry.bore, mm),
                seats: entry.seats && {
                    acrossMm: entry.seats.across * mm,
                    depthMm: entry.seats.depth * mm
                }
            });
        case "printAdapter":
            return operations.printAdapter(entry.adapter);
    }
}

/** Where things mount on one, from its bottom and top along Z, in millimeters. */
export function operationConnectors(
    operations: Operations,
    entry: OperationEntry,
    [bottom, top]: [number, number],
    units: Units
): MadeShape["connectors"] {
    const mm = MM_IN[units];
    const connectors: MadeShape["connectors"] = new Map([
        ["start", facing(WORLD, [[0, 0]], bottom, true)],
        ["end", facing(WORLD, [[0, 0]], top)]
    ]);
    if (entry.shape === "printAdapter") return connectors;
    if (entry.shape === "hub") {
        let height = bottom;
        operations.hubLengths(layersIn(entry, mm)).forEach((length, i) => {
            const { name } = entry.layers[i];
            if (name) {
                const middle = height + length / 2;
                connectors.set(name, facing(WORLD, [[0, 0]], middle));
            }
            height += length;
        });
        return connectors;
    }
    if (entry.adapter) {
        const { pocket } = operations.adapterSold(entry.adapter);
        connectors.set("adapter", facing(WORLD, [[0, 0]], top - pocket));
    }
    const holes = entry.shape === "gear" ? entry.holes : undefined;
    for (const [name, { at }] of Object.entries(holes ?? {})) {
        const points = centers(at, mm);
        connectors.set(name, facing(WORLD, points, top));
        connectors.set(`${name}.back`, facing(WORLD, points, bottom, true));
    }
    return connectors;
}

function layersIn({ layers }: Shaped<"hub">, mm: number): HubLayer[] {
    return layers.map((layer) => {
        if ("belt" in layer) {
            const { beltWidth } = layer;
            return { ...layer, beltWidthMm: beltWidth && beltWidth * mm };
        }
        if ("pitch" in layer) {
            return {
                teeth: layer.teeth,
                pressureAngle: layer.pressureAngle,
                helix: layer.helix,
                moduleMm: MM_IN.in / layer.pitch,
                thicknessMm: layer.thickness * mm
            };
        }
        return { acrossMm: layer.across * mm, lengthMm: layer.length * mm };
    });
}

function boreIn(bore: Shaped<"gear">["bore"], mm: number): Gear["bore"] {
    return (
        bore && { isHex: bore.profile === "hex", acrossMm: bore.across * mm }
    );
}

/** What the gear operation takes, in millimeters. */
function gearIn(
    {
        teeth,
        pitch,
        pressureAngle,
        helix,
        thickness,
        bore,
        adapter,
        holes = {}
    }: Shaped<"gear">,
    units: Units
): Gear {
    const mm = MM_IN[units];
    return {
        moduleMm: MM_IN.in / pitch,
        teeth,
        pressureAngle,
        helix,
        thicknessMm: thickness * mm,
        bore: boreIn(bore, mm),
        adapter,
        holes: Object.values(holes).flatMap(({ at, diameter }) =>
            centers(at, mm).map((center) => ({
                center,
                diameterMm: diameter * mm
            }))
        )
    };
}

/** A plate whose outline is drawn. */
type WholePlate = Omit<Shaped<"plate">, "outline"> & { outline: Point[] };

/** A plate with its outline drawn, and the pockets that lighten it as cutouts. */
export function wholePlate(
    operations: Operations,
    plate: Shaped<"plate">,
    units: Units
): WholePlate {
    const { lighten } = plate;
    const { windows } = outlineOf(plate);
    const { outline, isRound, cutouts: inner } = edgeOf(plate);
    const cutouts = [
        ...windows.map((window) => ({ outline: window, corner: undefined })),
        ...inner
    ];
    // Its corners are already round
    const corners = isRound ? undefined : plate.corner;
    const whole = { ...plate, outline, corner: corners, cutouts };
    if (!lighten) return whole;
    const { corner = ROUTER_CORNER / MM_IN[units] } = lighten;
    const { pattern, spacing = 0 } = lighten;
    const grid = ribbedOf(plate, { ...lighten, corner }, cutouts);
    const isRounded = pattern !== "triangles";
    const pockets =
        pattern === "truss"
            ? trussPockets(grid)
            : pattern === "squares"
              ? squarePockets({ ...grid, spacing })
              : operations.pockets({ ...grid, spacing });
    if (!pockets.length) {
        throw new PartsError(
            "its walls and ribs leave no room for pockets to lighten it"
        );
    }
    return {
        ...whole,
        cutouts: [
            ...cutouts,
            // The rest have theirs round already
            ...pockets.map((pocket) => ({
                outline: pocket,
                corner: isRounded ? undefined : corner
            }))
        ]
    };
}

function makePlate(
    solids: Solids,
    id: string,
    {
        outline,
        corner,
        thickness,
        holes = {},
        cutouts = [],
        bosses = {},
        drilled = {}
    }: WholePlate,
    units: Units
): MadeShape {
    const mm = MM_IN[units];
    const height = thickness * mm;
    const scaled = (points: readonly Point[]) =>
        points.map(([x, y]): Point => [x * mm, y * mm]);
    const loopOf = (
        what: string,
        points: readonly Point[],
        corner: number | number[] = 0
    ) => {
        if (!Array.isArray(corner)) {
            return polygon(what, scaled(points), corner * mm);
        }
        const round = rounded(points, corner);
        if (round) return polygon(what, scaled(round));
        throw new PartsError(`${what}: its corners are too round to fit`);
    };
    const connectors: MadeShape["connectors"] = new Map();
    const taps: MadeShape["taps"] = [];
    const sinks: number[] = [];
    const loops: RegionLoop[] = [];
    /** Those that go past its outline or have dog ears, which are cut from its solid. */
    const notches: RegionLoop[] = [];
    cutouts.forEach((cutout, i) => {
        const loop = loopOf(
            `${id}'s cutout ${i + 1}`,
            cutout.outline,
            cutout.corner
        );
        const ears = dogEarsOf(cutout, outline).map((at) =>
            circle([at[0] * mm, at[1] * mm], cutout.dogEars! * mm)
        );
        const isWithin =
            !ears.length &&
            cutout.outline.every((point) => isInside(outline, point));
        (isWithin ? loops : notches).push(loop, ...ears);
    });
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
    const outer = loopOf(id, outline, corner);
    const inside = loops.map(clockwise);
    const below: Frame = { ...WORLD, origin: [0, 0, -1] };
    const posts: number[] = [];
    const bores: number[] = [];
    for (const [name, boss] of Object.entries(bosses)) {
        const points = centers(boss.at, mm);
        const tall = height + boss.height * mm;
        connectors.set(name, facing(WORLD, points, tall));
        connectors.set(`${name}.back`, facing(WORLD, points, 0, true));
        for (const point of points) {
            const post = circle(point, boss.across * mm);
            posts.push(extruded(solids, WORLD, post, [], tall));
            const bore = circle(point, boss.diameter * mm);
            bores.push(extruded(solids, below, bore, [], tall + 2));
        }
    }
    let solid: number;
    if (posts.length) {
        // The kernel can't join posts to a plate that has many holes already
        const whole = extruded(solids, WORLD, outer, [], height);
        const joined = solids.uniteAll([whole, ...posts]).solid;
        const cuts = loops.map((loop) =>
            extruded(solids, below, loop, [], height + 1.1)
        );
        solid = solids.cutAll(joined, [...cuts, ...bores]).solid;
    } else {
        solid = extruded(solids, WORLD, outer, inside, height);
    }
    if (notches.length) {
        const cuts = notches.map((loop) =>
            extruded(solids, below, loop, [], height + 1.1)
        );
        solid = solids.cutAll(solid, cuts).solid;
    }
    if (sinks.length) solid = solids.cutAll(solid, sinks).solid;
    const drills: number[] = [];
    for (const [name, hole] of Object.entries(drilled)) {
        if (connectors.has(name)) {
            throw new PartsError(`${id}: it has two holes named ${name}`);
        }
        const points = (
            typeof hole.at[0] === "number" ? [hole.at] : hole.at
        ) as Vec3[];
        const mouths = points.map((point) =>
            frame(
                point.map((value) => value * mm) as Vec3,
                hole.zAxis,
                [0, 0, 1]
            )
        );
        const depth = hole.depth * mm;
        connectors.set(name, mouths);
        connectors.set(
            `${name}.back`,
            mouths.flatMap((mouth) => facing(mouth, [[0, 0]], -depth, true))
        );
        for (const mouth of mouths) {
            const face = solids.regionFace(
                {
                    outer: circle([0, 0], hole.diameter * mm),
                    holes: [],
                    nested: false
                },
                plane(mouth)
            );
            // Past its end by enough that the kernel sees it reach a face there
            drills.push(
                ...solids.extrude(
                    [face],
                    mouth.z,
                    (depth + 0.1) * METERS,
                    METERS
                )
            );
            if (hole.tap) taps.push({ at: mouth, thread: hole.tap });
        }
    }
    if (drills.length) solid = solids.cutAll(solid, drills).solid;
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
    {
        size = [0, 0],
        wall = 0,
        length,
        holes = {},
        windows = [],
        ties = {}
    }: Shaped<"tube">,
    units: Units,
    blank?: Blank
): MadeShape {
    const mm = MM_IN[units];
    const sold = blank?.stock.tube;
    const [width, height] = sold?.size ?? size.map((side) => side * mm);
    const thick = sold?.wall ?? wall * mm;
    const run = length * mm;
    if (thick * 2 >= Math.min(width, height)) {
        throw new PartsError(`${id}: its walls leave no room inside`);
    }
    const start = frame([0, 0, 0], [1, 0, 0], [0, 1, 0]);
    const whole =
        blank?.handles[0] ??
        extruded(
            solids,
            start,
            polygon(id, rectangle(width, height)),
            [
                clockwise(
                    polygon(
                        id,
                        rectangle(width - 2 * thick, height - 2 * thick)
                    )
                )
            ],
            run
        );
    const connectors: MadeShape["connectors"] = new Map([
        ["start", facing(start, [[0, 0]], 0, true)],
        ["end", facing(start, [[0, 0]], run)]
    ]);
    if (sold) punched(connectors, sold, run - sold.holeDiameter / 2);
    const taps: MadeShape["taps"] = [];
    const drills: number[] = [];
    /** Where each of a hole's or window's middles is, its X along the tube, and how deep the tube is there. */
    const onFace = ({
        face,
        at
    }: Pick<NonNullable<Shaped<"tube">["windows"]>[number], "face" | "at">) => {
        const isUp = face.endsWith("z");
        const sign = face.startsWith("+") ? 1 : -1;
        const out: Vec3 = isUp ? [0, 0, sign] : [0, sign, 0];
        const deep = isUp ? height : width;
        // `across` is along +Y or +Z, whichever face it's on
        const frames = centers(at, mm).map(([x, across]): Frame => {
            const origin: Vec3 = isUp
                ? [x, across, (sign * deep) / 2]
                : [x, (sign * deep) / 2, across];
            return frame(origin, out, [1, 0, 0]);
        });
        return { at: frames, deep };
    };
    const drill = (at: Frame, outer: RegionLoop, depth: number) => {
        const face = solids.regionFace(
            { outer, holes: [], nested: false },
            plane(at)
        );
        drills.push(...solids.extrude([face], at.z, depth * METERS, METERS));
    };
    for (const [name, hole] of Object.entries(holes)) {
        if (connectors.has(name)) {
            throw new PartsError(
                `${id}: ${name} is already one of its stock's rows of holes`
            );
        }
        const { at, deep } = onFace(hole);
        const depth = hole.through ? deep : thick;
        connectors.set(name, at);
        connectors.set(
            `${name}.back`,
            at.flatMap((each) => facing(each, [[0, 0]], -depth, true))
        );
        for (const each of at) {
            const past = hole.through ? 1 : thick / 2;
            drill(each, circle([0, 0], hole.diameter * mm), depth + past);
            if (hole.tap) taps.push({ at: each, thread: hole.tap });
        }
    }
    for (const window of windows) {
        const { at, deep } = onFace(window);
        const [along, across] = window.size.map((side) => side * mm);
        const corner = (window.corner ?? 0) * mm;
        const outer = polygon(id, rectangle(along, across), corner);
        const depth = window.through ? deep + 1 : thick * 1.5;
        for (const each of at) drill(each, outer, depth);
    }
    // Each zip tie between its pair of holes, its X along its wire
    for (const name of Object.keys(ties)) {
        const pairs = connectors.get(`${name}Holes`) ?? [];
        const between = pairs.flatMap((one, i) => {
            if (i % 2) return [];
            const other = pairs[i + 1];
            const middle = scale(add(one.origin, other.origin), 0.5);
            return [
                frame(
                    middle,
                    one.z,
                    unit(cross(sub(other.origin, one.origin), one.z))
                )
            ];
        });
        connectors.set(name, between);
    }
    const solid = drills.length ? solids.cutAll(whole, drills).solid : whole;
    return { solid, connectors, taps, wall: thick };
}

/** A solid bar of tapped holes: two rows, which cross it both ways. */
function makeNutStrip(
    solids: Solids,
    id: string,
    { length, drilled }: Shaped<"nutStrip">,
    units: Units,
    { handles, stock }: Blank
): MadeShape {
    const run = length * MM_IN[units];
    const start = frame([0, 0, 0], [1, 0, 0], [0, 1, 0]);
    const connectors: MadeShape["connectors"] = new Map([
        ["start", facing(start, [[0, 0]], 0, true)],
        ["end", facing(start, [[0, 0]], run)]
    ]);
    // It ends as far past its last hole as it starts before its first
    punched(connectors, stock.tube!, run - stock.tube!.firstHole);
    const holes = ["top1", "left1"].flatMap((name) =>
        connectors.get(name)!.map((at, i) => ({ name: `${name}#${i + 1}`, at }))
    );
    const isDrilled = (name: string) => !!drilled?.holes.includes(name);
    const missing = drilled?.holes.find(
        (each) => !holes.some(({ name }) => name === each)
    );
    if (missing) throw new PartsError(`${id} has no hole ${missing} to drill`);
    const taps = holes
        .filter(({ name }) => !isDrilled(name))
        .map(({ at }) => ({ at, thread: stock.thread! }));
    const drills = holes
        .filter(({ name }) => isDrilled(name))
        .map(({ at }) =>
            extruded(
                solids,
                { ...at, origin: add(at.origin, scale(at.z, -run)) },
                circle([0, 0], drilled!.diameter * MM_IN[units]),
                [],
                2 * run
            )
        );
    const solid = drills.length
        ? solids.cutAll(handles[0], drills).solid
        : handles[0];
    return { solid, connectors, taps };
}

/** Each row of prepunched tube's holes, counted across its face from 1: `top1` along +Z, `bottom1`, `left1` along +Y and `right1`. */
function punched(
    connectors: MadeShape["connectors"],
    { size: [width, height], rows }: NonNullable<Stock["tube"]>,
    /** How far along it a hole's middle can be. */
    last: number
): void {
    for (const { face, across, start, pitch } of rows) {
        const count = Math.floor((last - start) / pitch + 1 + 1e-6);
        const along = Array.from(
            { length: Math.max(count, 0) },
            (_, i) => start + i * pitch
        );
        const order =
            1 +
            rows
                .filter((each) => each.face === face)
                .findIndex((each) => each.across === across);
        for (const sign of [1, -1]) {
            const name =
                face === "z"
                    ? sign > 0
                        ? "top"
                        : "bottom"
                    : sign > 0
                      ? "left"
                      : "right";
            connectors.set(
                `${name}${order}`,
                along.map((x) =>
                    face === "z"
                        ? frame(
                              [x, across, (sign * height) / 2],
                              [0, 0, sign],
                              [1, 0, 0]
                          )
                        : frame(
                              [x, (sign * width) / 2, across],
                              [0, sign, 0],
                              [1, 0, 0]
                          )
                )
            );
        }
    }
}

/** An energy chain's link, in millimeters. */
export interface LinkSize {
    pitch: number;
    /** Across it, then its height, from outside. */
    size: [number, number];
    inside: [number, number];
}

/** How far a link stays off the next one. */
const LINK_GAP = 0.3;
/** How much of its pitch each bar across a link takes up, so that none meet where it bends. */
const LINK_BAR = 0.45;
/** The slit that wires are pushed in through. */
const LINK_SLIT = 0.8;

/**
 * A link along X from 0, Y across it and Z out of its bend, as solids that touch. Each side is two layers, so that its
 * round front goes over the back of the next link, and turns about a pin through both.
 */
export function chainLink(
    solids: Solids,
    { pitch, size: [across, height], inside }: LinkSize
): number[] {
    const radius = height / 2;
    const [back, front] = [radius, radius + pitch];
    const wall = (across - inside[0]) / 2;
    const layer = wall / 2;
    /** Round one way at its `convex` end, and cut away around the next link's at the other. */
    const side = (convex: number, concave: number): RegionLoop => {
        const way = Math.sign(convex - concave);
        const room = radius + LINK_GAP;
        // Level with where the next link's round end starts
        const corner = concave + way * Math.sqrt(room ** 2 - radius ** 2);
        const at = (x: number, z: number): Point => [x * METERS, z * METERS];
        const half = Math.atan2(radius, corner - concave);
        const [a, b, c, d] = [
            at(corner, -way * radius),
            at(convex, -way * radius),
            at(convex, way * radius),
            at(corner, way * radius)
        ];
        return [
            { kind: "line", start: a, end: b },
            {
                kind: "arc",
                start: b,
                end: c,
                center: at(convex, 0),
                radius: radius * METERS,
                sweep: Math.PI
            },
            { kind: "line", start: c, end: d },
            {
                kind: "arc",
                start: d,
                end: a,
                center: at(concave, 0),
                radius: room * METERS,
                sweep: way > 0 ? -2 * half : -2 * (Math.PI - half)
            }
        ];
    };
    const upright = (y: number): Frame => ({
        origin: [0, y, 0],
        x: [1, 0, 0],
        y: [0, 0, 1],
        z: [0, -1, 0]
    });
    const pin = (x: number, diameter: number): RegionLoop =>
        circle([x, 0], diameter);
    const pinned = radius * 0.62;
    const sides = [1, -1].flatMap((way) => {
        /** Where a layer starts, whichever side it's on, `from` how far in from outside. */
        const layerAt = (from: number, thick: number) =>
            upright(way > 0 ? across / 2 - from : -across / 2 + from + thick);
        return [
            extruded(
                solids,
                layerAt(0, layer),
                side(front, back),
                [pin(front, pinned + 2 * LINK_GAP)],
                layer
            ),
            extruded(
                solids,
                layerAt(layer, layer),
                side(back, front),
                [],
                layer
            ),
            extruded(
                solids,
                layerAt(LINK_GAP, layer),
                pin(back, pinned),
                [],
                layer
            )
        ];
    });
    const bar = pitch * LINK_BAR;
    const thick = (height - inside[1]) / 2;
    const middle = radius + pitch / 2;
    const box = (y: [number, number], z: number) =>
        extruded(
            solids,
            { ...WORLD, origin: [middle, 0, z] },
            polygon("link", [
                [-bar / 2, y[0]],
                [bar / 2, y[0]],
                [bar / 2, y[1]],
                [-bar / 2, y[1]]
            ]),
            [],
            thick
        );
    const [low, high] = [-inside[0] / 2, inside[0] / 2];
    const slit = inside[0] / 6;
    return [
        ...sides,
        box([low, high], -radius),
        box([low, slit - LINK_SLIT / 2], radius - thick),
        box([slit + LINK_SLIT / 2, high], radius - thick)
    ];
}
