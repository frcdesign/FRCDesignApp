import {
    cross,
    dot,
    type Frame,
    pointFrom,
    scale,
    sub,
    type Vec3
} from "../../../../skill/src/assembly/frames.ts";
import type {
    AssemblyScene,
    ScenePart
} from "../../../../skill/src/assembly/scene.ts";

/** How far past each picked part its mechanism goes, as a share of its size. */
const REACH = 0.15;
/** At least that far, in meters, for a part that's small. */
const LEAST_REACH = 0.05;
/** How far apart two boxes may be and still touch, in meters. */
const TOUCHING = 0.0005;
/** Across a screw, standoff or shaft at most, in meters. */
const THIN = 0.0225;
/** As long as a bearing, spacer or collar gets, in meters. */
const SMALL = 0.045;
/** How far a round part's two sides may differ, as a share of them. */
const ALIKE = 0.2;
/** From a gear to its pinion, then to the motor and to what fastens that. */
const MOST_STEPS = 3;
/** How much of what's picked may be behind something else. */
const MOST_COVERED = 0.25;
/** How many points to look at along each side of a part's box. */
const SAMPLES = 4;
const MAX_POINTS = 600;

/** How far apart two parts that touched at the start may be and still touch, in meters. */
const MOVED_APART = 0.002;
/** As long as what holds two parts together gets, such as a screw or a tube's plug, in meters. */
const JOINT = 0.055;
/** Across a shaft or tube that parts sit on, at most, in meters. */
const ROD = 0.055;
/** What's solid and further than this from what's picked has to be joined to it, in meters. */
const LOOSE = 0.025;
/** How far a belt's other pulleys may be from what's picked for the belt to come along with one of them, in meters. */
const WHOLE_LOOP = 0.1016;

const MOTOR = /kraken|falcon|\bneo\b|vortex|minion|motor|planetary|gearbox/i;
const LOOP = /(belt|chain)( \d+)?$|htd belt\b/i;
const TURNING = /gear|pinion|sprocket|pulley|spool|coupler/i;
const STRUCTURAL = /nut ?strip|tube|block|mount|limelight|camera|sensor/i;
const NOT_TURNING = /plate|guard|mount|cover/i;
const PULLEY = /pulley|sprocket/i;
const ON_LOOP = /pulley|sprocket|hub|\d+t\b/i;
const JOINT_NAME =
    /screw|bolt|rivet|\bnut\b|locknut|washer|bearing|spacer|standoff|shim|clip|retaining|collar|bushing|\bpin\b/i;
const NOT_JOINT = /tube|plate|block|housing/i;
/** At the end of a part's own name, which says what it is whatever it's for, such as "Side Plate Screw 2". */
const JOINT_END =
    /(plug|insert|screw|bolt|rivet|nut|washer|bearing|spacer|sleeve|standoff|shim|clip|ring|collar|bushing|pin)s?( \d+)?(#\d+)?$/i;

/** What a part does, as far as its shape and name say. */
type Role = "motor" | "turning" | "hardware" | "structure" | "other";

interface Placed {
    id: string;
    /** Its id, then its model's name. */
    name: string;
    role: Role;
    frame: Frame;
    low: Vec3;
    high: Vec3;
    /** How much of its outline is open to see through. */
    open: number;
    /** Whether it's a belt, chain or cord, whose box is mostly empty. */
    isLoop: boolean;
    /** What it goes around, where that's known. */
    around: string[];
}

/**
 * The rest of the mechanism some parts are in, to draw as it is: what turns with
 * them, its motors, and the shafts, bearings and screws that touch them. What
 * would cover too much of them is left out, seen from a direction.
 */
export function nearbyParts(
    scene: AssemblyScene,
    picked: ReadonlySet<string>,
    shown: ReadonlySet<string>,
    pose: string,
    from: Vec3
): Set<string> {
    const boxes = scene.parts.flatMap((part) => placedIn(scene, part, pose));
    const subject = boxes.filter(({ id }) => picked.has(id));
    const regions = subject.map((box) => {
        const size = Math.hypot(...box.high.map((to, i) => to - box.low[i]));
        return grown(box, Math.max(size * REACH, LEAST_REACH));
    });
    const isInReach = (box: Placed) => {
        const points = pointsIn(box);
        const inside = points.filter((point) =>
            regions.some((region) => isIn(point, region))
        );
        return inside.length * 2 >= points.length;
    };
    const isThrough = (box: Placed) =>
        box.role === "hardware" &&
        subject.some((part) => !part.isLoop && goesThrough(box, part));
    const members = boxes.filter(
        (box) =>
            !picked.has(box.id) &&
            box.role !== "other" &&
            !box.isLoop &&
            (box.role === "motor" || isInReach(box) || isThrough(box))
    );
    const homes = new Set([...picked].map(homeOf));
    const found = new Set<string>();
    let edge = subject;
    for (let step = 0; step < MOST_STEPS && edge.length; step++) {
        const next = members.filter(
            (box) =>
                !found.has(box.id) &&
                edge.some(
                    (part) =>
                        (homes.has(homeOf(box.id)) ||
                            (step === 0 && isOnBoth(part, box))) &&
                        isJoined(part, box, step)
                )
        );
        for (const { id } of next) found.add(id);
        edge = next;
    }
    const points = subject.flatMap(pointsIn);
    const every = Math.ceil(points.length / MAX_POINTS);
    const seen = points.filter((_, i) => i % every === 0);
    const candidates = members
        .filter(({ id }) => found.has(id) && !shown.has(id))
        .map((box) => {
            const covered =
                box.role === "hardware"
                    ? []
                    : seen.flatMap((point, i) =>
                          isBehind(point, from, box) ? [i] : []
                      );
            return { box, covered, weight: covered.length * (1 - box.open) };
        })
        .sort((a, b) => a.weight - b.weight);
    const covered = new Map<number, number>();
    let total = 0;
    const near = new Set<string>();
    for (const { box, covered: by } of candidates) {
        const more = by.map((i): [number, number] => {
            const already = covered.get(i) ?? 0;
            return [i, already + (1 - already) * (1 - box.open)];
        });
        const added = more.reduce(
            (sum, [i, now]) => sum + now - (covered.get(i) ?? 0),
            0
        );
        if (total + added > MOST_COVERED * seen.length) continue;
        total += added;
        for (const [i, now] of more) covered.set(i, now);
        near.add(box.id);
    }
    return near;
}

/**
 * What's drawn as it is once what really touches what has settled it: a belt comes with its pulleys and their motor, a joint
 * with its hardware, and nothing loose stays. `near` is what `nearbyParts` found, and only that and what's added can go.
 */
export function settledParts(
    scene: AssemblyScene,
    picked: ReadonlySet<string>,
    shown: ReadonlySet<string>,
    near: ReadonlySet<string>,
    pose: string
): Set<string> {
    const boxes = new Map(
        scene.parts.flatMap((part) =>
            placedIn(scene, part, pose).map((box) => [
                part.id,
                { ...box, solid: solidOf(box, false) }
            ])
        )
    );
    const contacts = contactsOf(scene, boxes);
    if (!contacts) return new Set([...shown, ...near]);
    const boxOf = (id: string) => boxes.get(id)!;
    const touchedBy = (id: string) => [...(contacts.get(id) ?? [])];
    const solid = new Set([...shown, ...near].filter((id) => boxes.has(id)));
    const subject = [...picked].filter((id) => boxes.has(id));
    const isWithin = (id: string, distance: number) =>
        subject.some(
            (each) => gapBetween(boxOf(each).solid, boxOf(id).solid) <= distance
        );

    const wheelsOf = (loop: string) =>
        touchedBy(loop).filter((id) => ON_LOOP.test(nameOf(id)));
    const loops = [...boxes.values()]
        .filter(({ isLoop }) => isLoop)
        .map(({ id }) => ({ id, wheels: wheelsOf(id) }));
    const isPicked = ({ id, wheels }: (typeof loops)[number]) =>
        picked.has(id) || wheels.some((each) => picked.has(each));
    const own = loops.filter(isPicked);
    const beside = loops.filter(
        ({ wheels }) =>
            wheels.length > 1 &&
            wheels.some((id) => solid.has(id)) &&
            wheels.every((id) => isWithin(id, WHOLE_LOOP))
    );
    for (const loop of own.length ? own : beside) {
        for (const id of [loop.id, ...loop.wheels]) solid.add(id);
    }
    for (const { id, role, isLoop } of boxes.values()) {
        const isDriving = touchedBy(id).some(
            (each) => solid.has(each) && ON_LOOP.test(nameOf(each))
        );
        if (role === "motor" && !isLoop && isDriving) solid.add(id);
    }

    for (const box of boxes.values()) {
        const joined = touchedBy(box.id).filter((id) => solid.has(id));
        if (joined.length > 1 && isJoint(box)) solid.add(box.id);
    }

    const isLinked = (one: string, other: string) =>
        contacts.get(one)?.has(other) ||
        isOnRod(boxOf(one), boxOf(other)) ||
        isOnRod(boxOf(other), boxOf(one));
    const held = new Set(subject);
    for (let edge = subject; edge.length; ) {
        edge = [...solid].filter(
            (id) => !held.has(id) && edge.some((each) => isLinked(each, id))
        );
        for (const id of edge) held.add(id);
    }
    return new Set(
        [...solid].filter(
            (id) => shown.has(id) || held.has(id) || isWithin(id, LOOSE)
        )
    );
}

/** What touches each part in a pose, or undefined for a robot built before that was measured. */
function contactsOf(
    { parts, touching }: AssemblyScene,
    boxes: ReadonlyMap<string, Placed & { solid: Solid }>
): Map<string, Set<string>> | undefined {
    if (!touching) return undefined;
    const contacts = new Map<string, Set<string>>();
    const join = (one: string, other: string) => {
        contacts.set(one, (contacts.get(one) ?? new Set()).add(other));
        contacts.set(other, (contacts.get(other) ?? new Set()).add(one));
    };
    for (const pair of touching) {
        const [one, other] = pair.map((i) => boxes.get(parts[i].id));
        if (!one || !other) continue;
        // They were measured at the start, and may have moved apart since
        if (gapBetween(one.solid, other.solid) > MOVED_APART) continue;
        join(one.id, other.id);
    }
    const pulleys = [...boxes.values()].filter(
        ({ id, isLoop }) =>
            !isLoop && PULLEY.test(nameOf(id)) && !NOT_TURNING.test(nameOf(id))
    );
    for (const { id, isLoop, around, solid } of boxes.values()) {
        for (const each of around) if (boxes.has(each)) join(id, each);
        if (!isLoop || around.length) continue;
        // An imported belt may stand off its pulleys' teeth
        for (const pulley of pulleys) {
            if (gapBetween(solid, pulley.solid) <= TOUCHING) {
                join(id, pulley.id);
            }
        }
    }
    return contacts;
}

/**
 * What's further than a distance, in meters, from all of some parts. It goes by the boxes around them, so what's far is at
 * least that far. Copies in one sub-assembly, such as a roller's wheels, are far only together.
 */
export function farParts(
    scene: AssemblyScene,
    from: ReadonlySet<string>,
    pose: string,
    distance: number
): Set<string> {
    const placed = scene.parts.flatMap((part) =>
        placedIn(scene, part, pose).map((box) => {
            const solid = solidOf(box, false);
            return {
                id: part.id,
                copies: homeOf(part.id) + part.entry,
                solid,
                reach: Math.hypot(...solid.half)
            };
        })
    );
    const solids = placed.filter(({ id }) => from.has(id));
    const near = new Set(
        placed
            .filter(({ solid, reach }) =>
                solids.some(
                    (each) =>
                        Math.hypot(...sub(each.solid.middle, solid.middle)) <=
                            distance + reach + each.reach &&
                        gapBetween(each.solid, solid) <= distance
                )
            )
            .map(({ copies }) => copies)
    );
    return new Set(
        placed.flatMap(({ id, copies }) => (near.has(copies) ? [] : [id]))
    );
}

/** The sub-assembly a part is in, which its id starts with. */
function homeOf(id: string): string {
    return id.slice(0, id.lastIndexOf("/") + 1);
}

/** A part's own name, which its id ends with. */
function nameOf(id: string): string {
    return id.slice(homeOf(id).length);
}

function sidesOf({ low, high }: Placed): number[] {
    return high.map((to, i) => to - low[i]);
}

/** Whether a part only holds others together, such as a screw, spacer or plug. */
function isJoint(box: Placed): boolean {
    if (Math.max(...sidesOf(box)) > JOINT) return false;
    return (
        JOINT_END.test(box.id) ||
        (JOINT_NAME.test(box.name) && !NOT_JOINT.test(box.name))
    );
}

/** Whether a part sits on a shaft, which it may not touch where its bore is bigger. */
function isOnRod(rod: Placed, part: Placed): boolean {
    const [thin, across, along] = sidesOf(rod).sort((a, b) => a - b);
    const isRod =
        across <= ROD && across - thin <= ALIKE * across && along > across;
    return isRod && !part.isLoop && goesThrough(rod, part);
}

/** Whether two parts may be one mechanism in separate sub-assemblies, such as two gears. */
function isOnBoth(from: Placed, to: Placed): boolean {
    return from.role === "turning" || to.role === "hardware";
}

/** Whether the mechanism goes on from one part to another. */
function isJoined(from: Placed, to: Placed, step: number): boolean {
    if (from.isLoop) {
        return from.around.length
            ? from.around.includes(to.id)
            : to.role === "turning" && isTouching(from, to);
    }
    // Else it goes on along the frame, to all that's fastened there
    if (to.role === "structure" && from.role !== "hardware") return false;
    if (from.role === "structure" && step > 0) return false;
    if (from.role === "turning") return isTouching(from, to);
    if (to.role === "turning" && from.role === "hardware") {
        return goesThrough(from, to);
    }
    const isDriven = to.role === "turning" || to.role === "motor";
    const isBolted = to.role === "motor" && from.role === "structure";
    if (isDriven && !isBolted && (from.role !== "motor" || step > 0)) {
        return false;
    }
    return isTouching(from, to);
}

function roleOf({ category }: ScenePart, name: string, sides: number[]): Role {
    const [thin, across, along] = [...sides].sort((a, b) => a - b);
    if (category === "game-piece" || category === "mockup") return "other";
    if (category === "cots" && MOTOR.test(name) && across > THIN) {
        return "motor";
    }
    if (TURNING.test(name) && !NOT_TURNING.test(name)) return "turning";
    const isRound = along - across <= ALIKE * along;
    const isRod = across <= THIN && across - thin <= ALIKE * across;
    if (!STRUCTURAL.test(name) && (isRod || (isRound && along <= SMALL))) {
        return "hardware";
    }
    return category === "plate" ? "structure" : "other";
}

function placedIn(
    { models }: AssemblyScene,
    part: ScenePart,
    pose: string
): Placed[] {
    const { id, model, placed, run } = part;
    const at = placed[pose];
    if (!at) return [];
    const { name, bounds, plate } = models[model];
    const sides = bounds[1].map((to, i) => to - bounds[0][i]);
    const axis = (i: number) => at.slice(i, i + 3) as Vec3;
    return [
        {
            id,
            name: `${id} ${name}`,
            role: roleOf(part, `${id} ${name}`, sides),
            frame: { x: axis(0), y: axis(3), z: axis(6), origin: axis(9) },
            low: [...bounds[0]] as Vec3,
            high: [...bounds[1]] as Vec3,
            open: plate?.cutAway ?? 0,
            isLoop: !!run || LOOP.test(id) || LOOP.test(name),
            around: run?.around ?? []
        }
    ];
}

function grown(box: Placed, by: number): Placed {
    return {
        ...box,
        low: box.low.map((at) => at - by) as Vec3,
        high: box.high.map((at) => at + by) as Vec3
    };
}

/** Where a point is along a box's own sides. */
function seenFrom({ x, y, z, origin }: Frame, point: Vec3): Vec3 {
    const way = sub(point, origin);
    return [dot(x, way), dot(y, way), dot(z, way)];
}

function isIn(point: Vec3, { frame, low, high }: Placed): boolean {
    return seenFrom(frame, point).every(
        (at, i) => at >= low[i] && at <= high[i]
    );
}

/** Whether a long part's middle line is inside another for half its thickness. */
function goesThrough({ frame, low, high }: Placed, part: Placed): boolean {
    const sides = high.map((to, i) => to - low[i]);
    const long = sides.indexOf(Math.max(...sides));
    const middle = low.map((at, i) => (at + high[i]) / 2) as Vec3;
    const steps = Math.ceil(sides[long] / 0.001);
    let inside = 0;
    for (let step = 0; step <= steps; step++) {
        const at = [...middle] as Vec3;
        at[long] = low[long] + (sides[long] * step) / steps;
        if (isIn(pointFrom(frame, at), part)) inside++;
    }
    const thickness = Math.min(...part.high.map((to, i) => to - part.low[i]));
    return inside * 0.001 * 2 >= thickness;
}

/** Which of its sides a round part's axis is along, if it's round. */
function axisOf(sides: number[]): number | undefined {
    const isLike = (a: number, b: number) =>
        Math.abs(a - b) <= ALIKE * Math.max(a, b);
    return [0, 1, 2].find((i) => {
        const [one, other] = sides.filter((_, side) => side !== i);
        return isLike(one, other) && !isLike(one, sides[i]);
    });
}

/** Whether two parts touch, as boxes, or as cylinders where they're round: no line separates them. */
function isTouching(a: Placed, b: Placed): boolean {
    return gapBetween(solidOf(a, true), solidOf(b, true)) <= TOUCHING;
}

/** A part as a box, or as a cylinder. */
interface Solid {
    axes: Vec3[];
    half: number[];
    middle: Vec3;
    /** What a cylinder is along. */
    round?: Vec3;
    length: number;
    radius: number;
}

function solidOf({ frame, low, high }: Placed, isRounded: boolean): Solid {
    const axes = [frame.x, frame.y, frame.z];
    const half = high.map((to, i) => (to - low[i]) / 2);
    const middle = low.map((at, i) => (at + high[i]) / 2) as Vec3;
    const long = isRounded ? axisOf(half) : undefined;
    return {
        axes,
        half,
        middle: pointFrom(frame, middle),
        round: long === undefined ? undefined : axes[long],
        length: long === undefined ? 0 : half[long],
        radius: Math.max(...half.filter((_, i) => i !== long))
    };
}

/** How far apart two are along the line that separates them most, which is never more than they are. */
function gapBetween(one: Solid, other: Solid): number {
    const between = sub(other.middle, one.middle);
    const reachOf = (
        { axes, half, round, length, radius }: Solid,
        way: Vec3
    ) => {
        if (!round) {
            return axes.reduce(
                (sum, axis, i) => sum + half[i] * Math.abs(dot(axis, way)),
                0
            );
        }
        const along = Math.abs(dot(round, way));
        const across = Math.sqrt(Math.max(dot(way, way) - along * along, 0));
        return length * along + radius * across;
    };
    const ways = [
        ...one.axes,
        ...other.axes,
        ...one.axes.flatMap((first) =>
            other.axes.map((second) => cross(first, second))
        ),
        ...[one.round, other.round].flatMap((axis) =>
            axis ? [sub(between, scale(axis, dot(axis, between)))] : []
        )
    ];
    return ways.reduce((most, way) => {
        const length = Math.hypot(...way);
        if (length < 1e-6) return most;
        const gap =
            Math.abs(dot(between, way)) -
            reachOf(one, way) -
            reachOf(other, way);
        return Math.max(most, gap / length);
    }, -Infinity);
}

function pointsIn({ frame, low, high }: Placed): Vec3[] {
    const steps = Array.from(
        { length: SAMPLES },
        (_, i) => (i + 0.5) / SAMPLES
    );
    const at = (i: number, step: number) => low[i] + (high[i] - low[i]) * step;
    return steps.flatMap((x) =>
        steps.flatMap((y) =>
            steps.map((z) => pointFrom(frame, [at(0, x), at(1, y), at(2, z)]))
        )
    );
}

/** Whether a line from a point toward the viewer goes into a box, which it isn't in already. */
function isBehind(point: Vec3, toward: Vec3, box: Placed): boolean {
    const { x, y, z, origin } = box.frame;
    const axes = [x, y, z];
    const start = axes.map((axis) => dot(axis, sub(point, origin)));
    const way = axes.map((axis) => dot(axis, toward));
    let near = -Infinity;
    let far = Infinity;
    for (let i = 0; i < 3; i++) {
        if (Math.abs(way[i]) < 1e-9) {
            if (start[i] < box.low[i] || start[i] > box.high[i]) return false;
            continue;
        }
        const ends = [box.low[i], box.high[i]].map(
            (side) => (side - start[i]) / way[i]
        );
        near = Math.max(near, Math.min(...ends));
        far = Math.min(far, Math.max(...ends));
    }
    return near > 0 && near < far;
}
