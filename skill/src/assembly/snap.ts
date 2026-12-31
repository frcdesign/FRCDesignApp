/** Settles where a roughly drawn part goes by the holes and shafts both models of it have. */
import {
    add,
    cross,
    dot,
    type Frame,
    norm,
    pointFrom,
    scale,
    sub,
    unit,
    type Vec3,
    within
} from "./frames.ts";
import type { Geometry, Round } from "./geometry.ts";

/** How different the radius of one hole can be, in millimeters, since models draw threads differently. */
const SAME_RADIUS = 0.6;
const SAME_PLACE = 0.08;
const SAME_WAY = Math.cos((3 * Math.PI) / 180);
/** Holes nearer than this say too little about how it's turned. */
const APART = 5;
/** Fewer than this can agree by chance. */
const FEWEST = 3;
/** More than this is a grille or a perforated plate, and slow to try. */
const MOST = 60;

interface Hole {
    isShank: boolean;
    radius: number;
    /** Where it is across its axis, and where it starts and ends along it. */
    x: number;
    y: number;
    ends: [number, number];
}

interface Move {
    cos: number;
    sin: number;
    x: number;
    y: number;
}

/** Where a model goes for its holes to be on the target's, near where it already is. */
export function snapped(
    model: Geometry,
    target: Geometry,
    at: Frame,
    /** How far that can be from where it is. */
    far: number
): Frame | undefined {
    const z = wayOf(model);
    if (!z) return undefined;
    const way = turnedBy(at, z);
    const theirs = roundsOf(target).filter(
        ([round]) => Math.abs(dot(unit(alongOf(round)), way)) > SAME_WAY
    );
    if (theirs.length < FEWEST || theirs.length > MOST) return undefined;
    const lengthwise = theirs.reduce((a, b) =>
        norm(alongOf(a[0])) > norm(alongOf(b[0])) ? a : b
    );
    const exact = unit(alongOf(lengthwise[0]));
    const up = dot(exact, way) < 0 ? scale(exact, -1) : exact;
    const x = unit(cross(Math.abs(up[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], up));
    const flat: Frame = {
        origin: pointFrom(at, middleOf(model)),
        x,
        y: cross(up, x),
        z: up
    };
    // The model's own way has to end up exactly along the holes
    const level = within(straightened(way, up, flat.origin), at);
    const own = roundsOf(model)
        .filter(([round]) => Math.abs(dot(unit(alongOf(round)), z)) > SAME_WAY)
        .map((each) => holeIn(each, flat, level));
    if (own.length > MOST) return undefined;
    const there = theirs.map((each) => holeIn(each, flat));

    let best: { move: Move; pairs: [Hole, Hole][]; turn: number } | undefined;
    for (const move of movesOf(own, there, far)) {
        const pairs = paired(own, there, move);
        const turn = Math.abs(Math.atan2(move.sin, move.cos));
        const more = pairs.length - (best?.pairs.length ?? FEWEST - 1);
        if (more > 0 || (more === 0 && best && turn < best.turn - 1e-3)) {
            best = { move, pairs, turn };
        }
    }
    if (!best) return undefined;
    const { cos, sin } = best.move;
    const moved: Frame = {
        origin: pointFrom(flat, [
            best.move.x,
            best.move.y,
            slideOf(best.pairs, far)
        ]),
        x: add(scale(flat.x, cos), scale(flat.y, sin)),
        y: add(scale(flat.x, -sin), scale(flat.y, cos)),
        z: up
    };
    return within(moved, {
        origin: inFrame(flat, level.origin),
        x: turnedInto(flat, level.x),
        y: turnedInto(flat, level.y),
        z: turnedInto(flat, level.z)
    });
}

const alongOf = ({ start, end }: Round) => sub(end, start);
const turnedBy = ({ x, y, z }: Frame, way: Vec3): Vec3 =>
    add(add(scale(x, way[0]), scale(y, way[1])), scale(z, way[2]));
const turnedInto = ({ x, y, z }: Frame, way: Vec3): Vec3 => [
    dot(way, x),
    dot(way, y),
    dot(way, z)
];
const inFrame = (frame: Frame, point: Vec3) =>
    turnedInto(frame, sub(point, frame.origin));
const middleOf = ({ bounds: [low, high] }: Geometry) =>
    scale(add(low, high), 0.5);

function roundsOf({ holes, shanks }: Geometry): [Round, boolean][] {
    return [
        ...holes.map((round): [Round, boolean] => [round, false]),
        ...shanks.map((round): [Round, boolean] => [round, true])
    ].filter(([round]) => norm(alongOf(round)) > 0.2);
}

/** The way most of its holes run. */
function wayOf(model: Geometry): Vec3 | undefined {
    const ways = roundsOf(model).map(([round]) => unit(alongOf(round)));
    let best: { way: Vec3; count: number } | undefined;
    for (const way of ways) {
        const count = ways.filter(
            (each) => Math.abs(dot(each, way)) > SAME_WAY
        ).length;
        if (count > (best?.count ?? FEWEST - 1)) best = { way, count };
    }
    return best?.way;
}

/** Turns one direction onto another about a point. */
function straightened(from: Vec3, to: Vec3, about: Vec3): Frame {
    const axis = cross(from, to);
    const cos = dot(from, to);
    const turn = (way: Vec3): Vec3 =>
        add(
            add(scale(way, cos), cross(axis, way)),
            scale(axis, dot(axis, way) / (1 + cos))
        );
    return {
        origin: sub(about, turn(about)),
        x: turn([1, 0, 0]),
        y: turn([0, 1, 0]),
        z: turn([0, 0, 1])
    };
}

function holeIn(
    [{ start, end, radius }, isShank]: [Round, boolean],
    flat: Frame,
    at?: Frame
): Hole {
    const [a, b] = [start, end].map((point) =>
        inFrame(flat, at ? pointFrom(at, point) : point)
    );
    return {
        isShank,
        radius,
        x: (a[0] + b[0]) / 2,
        y: (a[1] + b[1]) / 2,
        ends: a[2] < b[2] ? [a[2], b[2]] : [b[2], a[2]]
    };
}

const isAlike = (a: Hole, b: Hole) =>
    a.isShank === b.isShank && Math.abs(a.radius - b.radius) < SAME_RADIUS;

/** Each way that puts two of a model's holes on two of the target's. */
function* movesOf(
    own: readonly Hole[],
    there: readonly Hole[],
    far: number
): Generator<Move> {
    for (const [i, a] of own.entries()) {
        for (const b of own.slice(i + 1)) {
            const [ux, uy] = [b.x - a.x, b.y - a.y];
            const apart = Math.hypot(ux, uy);
            if (apart < APART) continue;
            for (const p of there) {
                if (!isAlike(a, p)) continue;
                for (const q of there) {
                    const [vx, vy] = [q.x - p.x, q.y - p.y];
                    if (
                        !isAlike(b, q) ||
                        Math.abs(Math.hypot(vx, vy) - apart) > SAME_PLACE
                    ) {
                        continue;
                    }
                    const turn = Math.atan2(vy, vx) - Math.atan2(uy, ux);
                    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
                    const [mx, my] = [(a.x + b.x) / 2, (a.y + b.y) / 2];
                    const x = (p.x + q.x) / 2 - (cos * mx - sin * my);
                    const y = (p.y + q.y) / 2 - (sin * mx + cos * my);
                    if (Math.hypot(x, y) < far) yield { cos, sin, x, y };
                }
            }
        }
    }
}

function paired(
    own: readonly Hole[],
    there: readonly Hole[],
    { cos, sin, x, y }: Move
): [Hole, Hole][] {
    return own.flatMap((hole): [Hole, Hole][] => {
        const [px, py] = [
            cos * hole.x - sin * hole.y + x,
            sin * hole.x + cos * hole.y + y
        ];
        const on = there.find(
            (each) =>
                isAlike(hole, each) &&
                Math.hypot(each.x - px, each.y - py) < SAME_PLACE
        );
        return on ? [[hole, on]] : [];
    });
}

/** How far along its axis it goes for the most holes to start or end where the target's do. */
function slideOf(pairs: readonly [Hole, Hole][], far: number): number {
    const slides = pairs
        .flatMap(([own, there]) =>
            [0, 1].map((side) => there.ends[side] - own.ends[side])
        )
        .filter((each) => Math.abs(each) < far)
        .sort((a, b) => Math.abs(a) - Math.abs(b));
    let best = { slide: 0, count: 0 };
    for (const slide of slides) {
        const count = slides.filter(
            (each) => Math.abs(each - slide) < SAME_PLACE / 2
        ).length;
        if (count > best.count) best = { slide, count };
    }
    return best.slide;
}
