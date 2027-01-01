/** Where a rope goes from one end to the other around its wheels. A leaf: the viewer draws it as the checks do. */
import {
    add,
    cross,
    dot,
    type Frame,
    frame,
    norm,
    scale,
    sub,
    unit,
    type Vec3
} from "./frames.ts";

/** What a rope goes around, in millimeters. */
export interface RopeWheel {
    /** To the rope's middle: 0 for a point it goes through. */
    radius: number;
    /** 1 where it goes counterclockwise about the wheel's Z, as it goes from its first end to its last. */
    side: 1 | -1;
    /** How many straight pieces its bend there is drawn as. */
    pieces: number;
}

export interface RopePath {
    wheels: RopeWheel[];
    /** A belt's thickness. */
    diameter: number;
}

/** A bend around a wheel, from one angle about its frame's Z to another. */
export interface RopeBend {
    at: Frame;
    radius: number;
    from: number;
    /** How far it goes on from there, in radians: less than 0 for clockwise. */
    turn: number;
}

export interface RopeLay {
    bends: RopeBend[];
    /** The straight parts between one bend and the next. */
    strands: [Vec3, Vec3][];
    length: number;
}

const WHOLE = 2 * Math.PI;
/** A bend this near a whole turn, in radians, is a rope that only passes a wheel, by a hair on the wrong side. */
const PASSING = 0.5;
/** Each end of a strand moves the other a little, so they're found this many times over. */
const TIMES = 12;
/** How much of a turn each piece of a bend is at most. */
const PIECE = Math.PI / 12;
/** How far inside a bend its pieces cut, in millimeters. It's what makes a wide one have more. */
const CUT = 0.5;

/** How many pieces to draw a bend as, which has to do for however far it goes around as it moves. */
function piecesFor(radius: number, turn: number): number {
    if (!radius) return 0;
    const each = Math.min(PIECE, 2 * Math.acos(Math.max(0, 1 - CUT / radius)));
    return Math.max(4, Math.ceil(Math.abs(turn) / each));
}

function onWheel({ at, radius }: RopeBend, angle: number): Vec3 {
    return add(
        at.origin,
        add(
            scale(at.x, radius * Math.cos(angle)),
            scale(at.y, radius * Math.sin(angle))
        )
    );
}

/** How long a rope is between each of the wheels, by index, that it's clamped to and the next. */
export function lengthsBetween(
    { bends, strands }: RopeLay,
    clamps: readonly number[]
): number[] {
    const lengths = [0];
    bends.forEach(({ radius, turn }, i) => {
        if (clamps.includes(i)) lengths.push(0);
        const strand = strands[i];
        lengths[lengths.length - 1] +=
            radius * Math.abs(turn) +
            (strand ? norm(sub(strand[1], strand[0])) : 0);
    });
    return lengths;
}

/** The angle a rope from a point meets a wheel at, going on counterclockwise for a `side` of 1. */
function tangent(at: Frame, radius: number, side: number, point: Vec3): number {
    const away = sub(point, at.origin);
    const [x, y] = [dot(away, at.x), dot(away, at.y)];
    const lean = Math.acos(
        Math.min(1, radius / Math.max(Math.hypot(x, y), 1e-9))
    );
    return Math.atan2(y, x) + side * lean;
}

/** A rope pulled tight around its wheels, which it winds once around the first and last of. */
export function layRope(
    frames: readonly Frame[],
    wheels: readonly Pick<RopeWheel, "radius" | "side">[],
    passing = PASSING
): RopeLay {
    const last = wheels.length - 1;
    const bends = wheels.map(
        ({ radius }, i): RopeBend => ({
            at: frames[i],
            radius,
            from: 0,
            turn: 0
        })
    );
    const comes = frames.map(({ origin }) => origin);
    const goes = frames.map(({ origin }) => origin);
    for (let time = 0; time < TIMES; time++) {
        bends.forEach((bend, i) => {
            const { radius, at } = bend;
            if (!radius) return;
            const { side } = wheels[i];
            const start = i > 0 && tangent(at, radius, side, goes[i - 1]);
            const end = i < last && tangent(at, radius, -side, comes[i + 1]);
            if (start === false || end === false) {
                bend.from =
                    start === false ? Number(end) - side * WHOLE : start;
                bend.turn = side * WHOLE;
            } else {
                const turn = ((((end - start) * side) % WHOLE) + WHOLE) % WHOLE;
                bend.from = start;
                bend.turn = turn > WHOLE - passing ? 0 : side * turn;
            }
            comes[i] = onWheel(bend, bend.from);
            goes[i] = onWheel(bend, bend.from + bend.turn);
        });
    }
    const strands = goes
        .slice(0, -1)
        .map((from, i): [Vec3, Vec3] => [from, comes[i + 1]]);
    const length =
        bends.reduce(
            (sum, { radius, turn }) => sum + radius * Math.abs(turn),
            0
        ) + strands.reduce((sum, [from, to]) => sum + norm(sub(to, from)), 0);
    return { bends, strands, length };
}

/** How far a rope goes past each of its wheels toward its last end, as its wheels move a little, in millimeters. */
export function ropePassed(
    before: readonly Frame[],
    after: readonly Frame[],
    wheels: readonly Pick<RopeWheel, "radius" | "side">[]
): number[] {
    const [was, is] = [before, after].map((frames) => {
        const lay = layRope(frames, wheels);
        let length = 0;
        return lay.bends.map(({ from, turn, radius }, i) => {
            const reached = length;
            const strand = lay.strands[i];
            length +=
                radius * Math.abs(turn) +
                (strand ? norm(sub(strand[1], strand[0])) : 0);
            return { from, reached };
        });
    });
    return wheels.map(({ radius, side }, i) => {
        const angle = is[i].from - was[i].from;
        const around = angle - WHOLE * Math.round(angle / WHOLE);
        return was[i].reached - is[i].reached + side * radius * around;
    });
}

/** The sides of its wheels that make a rope shortest, but for those `asked` for, and how to draw it so. */
export function ropePath(
    frames: readonly Frame[],
    radii: readonly number[],
    diameter: number,
    asked: readonly (1 | -1 | undefined)[] = []
): RopePath {
    let best: { sides: (1 | -1)[]; lay: RopeLay } | undefined;
    const round = radii.flatMap((radius, i) =>
        radius && !asked[i] ? [i] : []
    );
    for (let ways = 0; ways < 2 ** round.length; ways++) {
        const sides = radii.map((_, i): 1 | -1 => {
            const way = round.indexOf(i);
            return asked[i] ?? (way >= 0 && (ways >> way) & 1 ? -1 : 1);
        });
        const lay = layRope(
            frames,
            radii.map((radius, i) => ({ radius, side: sides[i] })),
            // On the wrong side of a wheel it's nearly a whole turn longer, but only a hair from no turn at all
            1e-6
        );
        if (!best || lay.length < best.lay.length - 1e-6) best = { sides, lay };
    }
    const { sides, lay } = best!;
    return {
        diameter,
        wheels: radii.map((radius, i) => ({
            radius,
            side: sides[i],
            pieces: piecesFor(radius, lay.bends[i].turn)
        }))
    };
}

export function piecesOf({ wheels }: RopePath): number {
    return wheels.reduce((sum, { pieces }) => sum + pieces, wheels.length - 1);
}

/** Which way a belt lies as it goes `along`: its Z along the axis of the wheel it's coming off, as near as it can be. */
export function across(along: Vec3, axis: Vec3): { y: Vec3; z: Vec3 } {
    const z = sub(axis, scale(along, dot(axis, along)));
    if (norm(z) < 1e-3) {
        const { x, y } = frame([0, 0, 0], along);
        return { y: x, z: y };
    }
    return { y: unit(cross(z, along)), z: unit(z) };
}

/** Where each straight piece of a rope starts. X is along it, and as long as the piece is, for a shape 1 mm long. */
export function ropeAlong(frames: readonly Frame[], path: RopePath): Frame[] {
    const { wheels, diameter } = path;
    const { bends, strands } = layRope(frames, wheels);
    const between = (
        { at: { z: axis } }: RopeBend,
        [from, to]: [Vec3, Vec3],
        past = 0
    ): Frame => {
        const away = sub(to, from);
        const size = norm(away);
        if (size < 1e-6) return { ...frame(from, [1, 0, 0]), x: [0, 0, 0] };
        const along = unit(away);
        const { y, z } = across(along, axis);
        return {
            origin: sub(from, scale(along, past)),
            x: scale(along, size + 2 * past),
            y,
            z
        };
    };
    return bends.flatMap((bend, i) => {
        const { pieces } = wheels[i];
        const each = bend.turn / Math.max(pieces, 1);
        // So that they meet on the outside of the bend
        const past = (diameter / 2) * Math.tan(Math.abs(each) / 2);
        const angles = Array.from(
            { length: pieces },
            (_, n) => bend.from + n * each
        );
        const bent = angles.map((angle) =>
            between(
                bend,
                [onWheel(bend, angle), onWheel(bend, angle + each)],
                past
            )
        );
        return strands[i] ? [...bent, between(bend, strands[i])] : bent;
    });
}

/** A frame at a bend's start, facing the way the rope goes, and the axis it goes on around. */
export function startOf(bend: RopeBend): {
    from: Vec3;
    along: Vec3;
    axis: Vec3;
} {
    const from = onWheel(bend, bend.from);
    const { z } = bend.at;
    const axis = bend.turn < 0 ? scale(z, -1) : z;
    return { from, along: unit(cross(axis, sub(from, bend.at.origin))), axis };
}
