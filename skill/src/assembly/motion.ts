/** How an assembly moves. A leaf: the viewer moves it as the checks do. */
import {
    add,
    cross,
    dot,
    type Frame,
    frame,
    inverse,
    norm,
    pointFrom,
    scale,
    sub,
    unit,
    type Vec3,
    within,
    WORLD
} from "./frames.ts";
import { piecesOf, ropeAlong, type RopePath } from "./rope-path.ts";
import { rotated } from "../../../fs/src/eval/vectors.ts";

/** An entry that moves. How far it has gone is its amount: in its file's units for a slide, and degrees for a turn. */
export interface Mover {
    id: string;
    type: "slide" | "turn";
    units: "in" | "mm";
    /** How far it can go. Any distance without. */
    range?: [number, number];
    /** How far it can go while another mover, by index, is in a range of its own. */
    limits?: {
        while: { mover: number; range: [number, number] };
        range: [number, number];
    }[];
    /** The mover it goes along with, by index, and how far it goes for each of that one's. `also` are more, which each add to it. */
    follows?: { mover: number; ratio: number; also?: number[] };
}

/** One place a mover is at, since an entry can be on several connectors. In millimeters, as everything is at the start. */
export interface MotionJoint {
    mover: number;
    /** What it's on, which comes before it. */
    parent?: number;
    origin: Vec3;
    axis: Vec3;
}

/** A place at the start, and the joint it goes along with. */
export interface Held {
    joint?: number;
    at: Frame;
}

/** Two connectors that stay on one axis, by two movers being wherever that takes. */
export interface Linkage {
    id: string;
    joins: [Held, Held];
    solves: [number, number];
}

export interface Motion {
    movers: Mover[];
    joints: MotionJoint[];
    linkages: Linkage[];
}

/** One stage of a lift, by index. */
export interface LiftStage {
    mover: number;
    joint: number;
    id: string;
    /** Millimeters for each of its amount. */
    size: number;
}

/** A continuous elevator's stages, the innermost first, which is the order they go up in. */
export type Lift = readonly LiftStage[];

/** How an energy chain is laid out, in millimeters. */
export interface ChainPath {
    links: number;
    pitch: number;
    /** From the middle of its bend to the middle of its links. */
    bend: number;
    /** How long a link is, with its pins as far from its middle as each other. */
    link: number;
}

/** How a wire hangs between two things that move apart, in millimeters. */
export interface LoopPath {
    pieces: number;
    /** What its corners are rounded to, or as much as there's room for. */
    bend: number;
    /** What it always is, however near its ends come. */
    length: number;
}

/** How a constant force spring's strip comes off its coil, in millimeters. */
export interface StripPath {
    /** From the coil's middle to the strip's. */
    radius: number;
    /** How long its shape is drawn, which stretches to how far out it is. */
    drawn: number;
    /** How far it goes past what its end is on. */
    past: number;
}

/**
 * Where a part goes: along with a joint, as a run around its first two pulleys, as a spring's strip from its coil to its
 * end, as each link of an energy chain, as each piece of a rope around its wheels, or as each of a wire's loop.
 */
export type Place =
    | Held
    | { run: [Held, Held] }
    | { strip: [Held, Held]; path: StripPath }
    /** Its two ends, then any rounds it goes back over. */
    | { chain: readonly Held[]; path: ChainPath }
    | { rope: Held[]; path: RopePath }
    /** Its two ends, each with Z the way the wire goes there and X across it. */
    | { loop: [Held, Held]; path: LoopPath }
    /** A game piece, in its own place until one of the sequences it's taken along is played. */
    | { own: Held; paths: PiecePath[] };

/** Where a sequence takes its game piece. */
export interface PiecePath {
    /** What says how far along it is: 1 at the first stop, 2 at the next. At 0 it isn't played. */
    mover: number;
    stops: PieceStop[];
}

export interface PieceStop {
    at: Held;
    /** What it goes around on its way here, by Z. Straight without. */
    around?: Held;
}

/** Where an assembly has been moved to. */
export interface Position {
    /** Every mover's. */
    amounts: readonly number[];
    /** What has moved each joint's parts from where they start. */
    joints: readonly Frame[];
}

/** What moves a part when someone does, by index. */
export interface Driver {
    mover: number;
    joint: number;
}

/** How far a mover goes between solving its linkages again, in millimeters or radians. */
const STEP = { slide: 2, turn: Math.PI / 90 };
/** Further than this in one step isn't the same way of being put together. */
const JUMP = { slide: 40, turn: 0.5 };
/** To see which way a linkage's ends go. */
const NUDGE = 1e-4;
const CLOSED = 1e-5;
/** The cosine of less than a degree. */
const ALIKE = 0.9999;
const MOST_TRIES = 25;
/** How far a linkage's ends can be from one axis at the start, in millimeters: what rounding a file's numbers makes. */
export const LINKAGE_GAP = 0.25;

const MM = { in: 25.4, mm: 1 };

/** Every mover that one goes along with. */
export function leadersOf({
    mover,
    also = []
}: NonNullable<Mover["follows"]>): number[] {
    return [mover, ...also];
}

/** Millimeters or radians for each of a mover's amount. */
export function sizeOfAmount({
    type,
    units
}: Pick<Mover, "type" | "units">): number {
    return type === "slide" ? MM[units] : Math.PI / 180;
}

/** Every limit a mover is under, by where the others are. */
export function limitsNow(
    movers: readonly Mover[],
    { limits = [] }: Mover,
    amounts: readonly number[]
): NonNullable<Mover["limits"]> {
    return limits.filter(({ while: { mover, range } }) => {
        const amount = amounts[mover];
        const [least, most] = movers[mover].range ?? [];
        // One stops where the next starts, but for the ends of how far it goes
        const isPast =
            amount > range[0] || (amount === least && amount === range[0]);
        const isShort =
            amount < range[1] || (amount === most && amount === range[1]);
        return isPast && isShort;
    });
}

/** The stages that one cord goes through, each on the next, where nothing ties how far one goes to another. */
export function liftsOf(
    { movers, joints, linkages }: Motion,
    places: readonly (Place | undefined)[]
): Lift[] {
    const solved = new Set(linkages.flatMap(({ solves }) => solves));
    const slideOf = ({ joint }: Held): number | undefined => {
        let at = joint;
        while (at !== undefined && movers[joints[at].mover].type !== "slide") {
            at = joints[at].parent;
        }
        return at;
    };
    const isOn = (joint: number, other: number): boolean => {
        const { parent } = joints[joint];
        return (
            parent !== undefined && (parent === other || isOn(parent, other))
        );
    };
    const lifts = new Map<string, Lift>();
    for (const place of places) {
        if (!place || !("rope" in place)) continue;
        const stages = [...new Set(place.rope.map(slideOf))]
            .filter((joint) => joint !== undefined)
            .filter((joint) => {
                const { mover } = joints[joint];
                const { range, follows } = movers[mover];
                // One that carries all of a cord, such as the robot, isn't pulled by it
                const isPulled = place.rope.some(
                    ({ joint: other }) =>
                        other === undefined ||
                        (other !== joint && !isOn(other, joint))
                );
                return range && !follows && !solved.has(mover) && isPulled;
            })
            .sort((a, b) => Number(isOn(b, a)) - Number(isOn(a, b)));
        const isStacked = stages
            .slice(1)
            .every(
                (joint, i) =>
                    isOn(stages[i], joint) &&
                    dot(joints[joint].axis, joints[stages[i]].axis) > ALIKE
            );
        if (stages.length < 2 || !isStacked) continue;
        const lift = stages.map((joint): LiftStage => {
            const { mover } = joints[joint];
            const { id } = movers[mover];
            return { mover, joint, id, size: sizeOfAmount(movers[mover]) };
        });
        lifts.set(lift.map(({ mover }) => mover).join(), lift);
    }
    return [...lifts.values()];
}

/** How far a lift's innermost stage is from the bottom of all of them, in that one's own units. */
export function heightOf(lift: Lift, amounts: readonly number[]): number {
    const height = lift.reduce(
        (sum, { mover, size }) => sum + amounts[mover] * size,
        0
    );
    return height / lift[0].size;
}

/** Moves an assembly, and says where that puts its parts. */
export class Mechanism {
    readonly start: Position;
    /** Every mover, after the one it follows. */
    private readonly inOrder: number[] = [];
    private readonly solved: ReadonlySet<number>;
    /** How far apart each linkage's ends are at the start, which they stay. */
    private readonly gaps: [number, number][];

    constructor(private readonly motion: Motion) {
        const { movers, linkages } = motion;
        this.solved = new Set(linkages.flatMap(({ solves }) => solves));
        const add = (index: number) => {
            if (this.inOrder.includes(index)) return;
            const { follows } = movers[index];
            if (follows) leadersOf(follows).forEach(add);
            this.inOrder.push(index);
        };
        movers.forEach((_, index) => add(index));
        this.start = this.positionAt(movers.map(() => 0));
        this.gaps = linkages.map((linkage) =>
            gapOf(linkage, this.start.joints)
        );
    }

    /** How far a mover can go from where everything is, or undefined for any distance. */
    rangeIn(
        index: number,
        { amounts }: Position
    ): [number, number] | undefined {
        const { movers } = this.motion;
        const now = amounts[index];
        let [from, to] = movers[index].range ?? [-Infinity, Infinity];
        for (const { range } of limitsNow(movers, movers[index], amounts)) {
            from = Math.max(from, range[0]);
            to = Math.min(to, range[1]);
        }
        // Where another's limit doesn't let that one be, this can't go
        for (const [i, { limits = [] }] of movers.entries()) {
            for (const { while: zone, range } of limits) {
                const isWithin =
                    amounts[i] >= range[0] && amounts[i] <= range[1];
                if (zone.mover !== index || isWithin) continue;
                if (now >= zone.range[1]) from = Math.max(from, zone.range[1]);
                else if (now <= zone.range[0]) to = Math.min(to, zone.range[0]);
            }
        }
        if (from === -Infinity && to === Infinity) return undefined;
        // Somewhere it can't be already, it can still go back
        return [Math.min(from, now), Math.max(to, now)];
    }

    /** The least and most of a lift's `heightOf` from where everything is. */
    heightsIn(lift: Lift, position: Position): [number, number] {
        const ends = lift.map(({ mover }) => this.rangeIn(mover, position)!);
        const heightAt = (end: 0 | 1) => {
            const amounts = [...position.amounts];
            lift.forEach(({ mover }, i) => (amounts[mover] = ends[i][end]));
            return heightOf(lift, amounts);
        };
        return [heightAt(0), heightAt(1)];
    }

    /** How far each stage of a lift is once it's at a height: up from the innermost on, and down from the outermost. */
    raised(
        lift: Lift,
        height: number,
        position: Position
    ): Record<string, number> {
        const { amounts } = position;
        let left = (height - heightOf(lift, amounts)) * lift[0].size;
        const isUp = left > 0;
        return Object.fromEntries(
            (isUp ? lift : lift.toReversed()).map(({ id, mover, size }) => {
                const now = amounts[mover];
                const [low, high] = this.rangeIn(mover, position)!;
                const room = ((isUp ? high : low) - now) * size;
                const by = isUp ? Math.min(left, room) : Math.max(left, room);
                left -= by;
                return [id, now + by / size];
            })
        );
    }

    /** Whether someone says how far it goes, and nothing else does. */
    isDriver(mover: number): boolean {
        return !this.motion.movers[mover].follows && !this.solved.has(mover);
    }

    /** The linkages whose ends aren't together at the start, and how far apart they are. */
    apart(): { id: string; gap: number }[] {
        return this.motion.linkages.flatMap(({ id }, i) => {
            const gap = Math.hypot(...this.gaps[i]);
            return gap > LINKAGE_GAP ? [{ id, gap }] : [];
        });
    }

    /**
     * Moves drivers to these amounts by their ids, the rest to 0, on the way there from `from`. Where a linkage can't
     * follow, it stops there and `isThere` is false.
     */
    moveTo(
        drivers: Readonly<Record<string, number>>,
        from: Position = this.start
    ): { position: Position; isThere: boolean } {
        const { movers, linkages } = this.motion;
        const to = movers.map(({ id }, i) =>
            this.isDriver(i) ? (drivers[id] ?? 0) : from.amounts[i]
        );
        const steps = linkages.length
            ? Math.max(
                  1,
                  ...movers.map((mover, i) =>
                      Math.ceil(
                          (Math.abs(to[i] - from.amounts[i]) *
                              sizeOfAmount(mover)) /
                              STEP[mover.type]
                      )
                  )
              )
            : 1;
        let position = from;
        for (let step = 1; step <= steps; step++) {
            const amounts = position.amounts.map((amount, i) =>
                this.isDriver(i)
                    ? step === steps
                        ? to[i]
                        : from.amounts[i] +
                          ((to[i] - from.amounts[i]) * step) / steps
                    : amount
            );
            const next = this.closed(amounts);
            if (next === undefined) return { position, isThere: false };
            position = next;
        }
        return { position, isThere: true };
    }

    /** Where movers of these amounts put everything, with nothing following or solved. */
    positionAt(amounts: readonly number[]): Position {
        const { movers, joints } = this.motion;
        const moved: Frame[] = [];
        for (const { mover, parent, origin, axis } of joints) {
            const own = movedBy(movers[mover], origin, axis, amounts[mover]);
            const under = parent === undefined ? WORLD : moved[parent];
            moved.push(
                own === WORLD
                    ? under
                    : under === WORLD
                      ? own
                      : within(under, own)
            );
        }
        return { amounts, joints: moved };
    }

    /** The drivers that move a place, the nearest first, each with the joint it moves it by. */
    driversOf(place: Place): Driver[] {
        const { movers, joints, linkages } = this.motion;
        const found: Driver[] = [];
        const seen = new Set<number>();
        const addMover = (mover: number, joint: number) => {
            if (seen.has(mover)) return;
            seen.add(mover);
            const { follows } = movers[mover];
            if (follows) {
                leadersOf(follows).forEach((each) => addMover(each, joint));
            } else if (this.solved.has(mover)) {
                const { joins } = linkages.find(({ solves }) =>
                    solves.includes(mover)
                )!;
                joins.forEach((end) => addHeld(end, joint));
            } else found.push({ mover, joint });
        };
        const addHeld = ({ joint }: Held, by?: number) => {
            let at = joint;
            while (at !== undefined) {
                addMover(joints[at].mover, by ?? at);
                at = joints[at].parent;
            }
        };
        heldIn(place).forEach((held) => addHeld(held));
        return found;
    }

    /** How far each driver has gone, by its id. */
    drivenIn({ amounts }: Position): Record<string, number> {
        return Object.fromEntries(
            this.motion.movers.flatMap(({ id }, i) =>
                this.isDriver(i) ? [[id, amounts[i]]] : []
            )
        );
    }

    private withFollowers(amounts: readonly number[]): number[] {
        const all = [...amounts];
        for (const index of this.inOrder) {
            const { follows } = this.motion.movers[index];
            if (!follows) continue;
            const gone = leadersOf(follows).map((each) => all[each]);
            all[index] = gone.reduce((a, b) => a + b) * follows.ratio;
        }
        return all;
    }

    /** With each linkage's ends back together, or undefined where nothing near does that. */
    private closed(amounts: readonly number[]): Position | undefined {
        let position = this.positionAt(this.withFollowers(amounts));
        for (const [i, linkage] of this.motion.linkages.entries()) {
            const solved = this.solve(linkage, this.gaps[i], position);
            if (solved === undefined) return undefined;
            position = solved;
        }
        return position;
    }

    private solve(
        linkage: Linkage,
        gap: readonly [number, number],
        from: Position
    ): Position | undefined {
        const { movers } = this.motion;
        const [a, b] = linkage.solves;
        const sizes = linkage.solves.map((each) => sizeOfAmount(movers[each]));
        const moved = [0, 0];
        const at = (byA: number, byB: number) => {
            const amounts = [...from.amounts];
            amounts[a] += byA / sizes[0];
            amounts[b] += byB / sizes[1];
            const position = this.positionAt(this.withFollowers(amounts));
            const [x, y] = gapOf(linkage, position.joints);
            return { position, off: [x - gap[0], y - gap[1]] };
        };
        for (let tries = 0; tries < MOST_TRIES; tries++) {
            const { position, off } = at(moved[0], moved[1]);
            if (Math.hypot(...off) < CLOSED) return position;
            const byA = at(moved[0] + NUDGE, moved[1]).off;
            const byB = at(moved[0], moved[1] + NUDGE).off;
            const [ax, ay] = byA.map((value, i) => (value - off[i]) / NUDGE);
            const [bx, by] = byB.map((value, i) => (value - off[i]) / NUDGE);
            const turn = ax * by - bx * ay;
            // Lined up, where it could go either way
            if (
                Math.abs(turn) <
                1e-3 * Math.hypot(ax, ay) * Math.hypot(bx, by) + 1e-12
            ) {
                return undefined;
            }
            moved[0] -= (off[0] * by - bx * off[1]) / turn;
            moved[1] -= (ax * off[1] - off[0] * ay) / turn;
            const isFar = linkage.solves.some(
                (each, i) => Math.abs(moved[i]) > JUMP[movers[each].type]
            );
            if (isFar) return undefined;
        }
        return undefined;
    }
}

/** What a place goes along with, the end that moves most first. */
function heldIn(place: Place): Held[] {
    if ("chain" in place) return [place.chain[1], place.chain[0]];
    if ("strip" in place) return [place.strip[1], place.strip[0]];
    if ("rope" in place) return place.rope;
    if ("paths" in place) return [place.own];
    if ("loop" in place) return [place.loop[1], place.loop[0]];
    return "run" in place ? place.run : [place];
}

/** How many pieces are at a place that's drawn as many of one shape. */
export function piecesIn(place: Place): number | undefined {
    if ("chain" in place) return place.path.links;
    if ("loop" in place) return place.path.pieces;
    return "rope" in place ? piecesOf(place.path) : undefined;
}

/** Where something held is once an assembly has moved. */
export function heldAt({ joint, at }: Held, { joints }: Position): Frame {
    return joint === undefined || joints[joint] === WORLD
        ? at
        : within(joints[joint], at);
}

/** Where a place is once an assembly has moved: one frame, or an energy chain's links' or a rope's pieces'. */
export function framesOf(place: Place, position: Position): Frame[] {
    const whereIs = (held: Held) => heldAt(held, position);
    if ("chain" in place) {
        const [from, to, ...rounds] = place.chain.map(whereIs);
        return linksAlong(from, to, place.path, ...rounds);
    }
    if ("rope" in place) return ropeAlong(place.rope.map(whereIs), place.path);
    if ("loop" in place) {
        const [from, to] = place.loop.map(whereIs);
        return loopAlong(from, to, place.path);
    }
    if ("strip" in place) {
        const { radius, drawn, past } = place.path;
        const [coil, end] = place.strip.map(whereIs);
        const { at, length } = stripAlong(coil, end, radius);
        return [{ ...at, x: scale(at.x, (length + past) / drawn) }];
    }
    if ("run" in place) return [runFrame(place.run.map(whereIs))];
    if ("paths" in place) {
        const path = place.paths.find(
            ({ mover }) => position.amounts[mover] > 0
        );
        if (!path) return [whereIs(place.own)];
        return [pieceAt(path.stops, position.amounts[path.mover], position)];
    }
    return [whereIs(place)];
}

/** Where a game piece is on its path, as far along as its mover says. */
export function pieceAt(
    stops: readonly PieceStop[],
    along: number,
    position: Position
): Frame {
    const last = stops.length - 1;
    const i = Math.min(Math.max(Math.floor(along - 1), 0), last - 1);
    const share = Math.min(Math.max(along - 1 - i, 0), 1);
    const [from, to] = [stops[i], stops[i + 1]];
    const start = heldAt(from.at, position);
    if (share === 0 || from.at === to.at) return start;
    const end = heldAt(to.at, position);
    if (share === 1) return end;
    const turned = turnedToward(start, end, share);
    const around = to.around && heldAt(to.around, position);
    return {
        ...turned,
        origin: around
            ? roundTo(around, start.origin, end.origin, share)
            : add(start.origin, scale(sub(end.origin, start.origin), share))
    };
}

/** Some of the way from one point to another, around an axis the shorter way. */
function roundTo(axis: Frame, from: Vec3, to: Vec3, share: number): Vec3 {
    const back = inverse(axis);
    const [a, b] = [from, to].map((each) => {
        const [x, y, z] = pointFrom(back, each);
        return { angle: Math.atan2(y, x), radius: Math.hypot(x, y), z };
    });
    const turn = Math.atan2(
        Math.sin(b.angle - a.angle),
        Math.cos(b.angle - a.angle)
    );
    const angle = a.angle + turn * share;
    const radius = a.radius + (b.radius - a.radius) * share;
    return pointFrom(axis, [
        radius * Math.cos(angle),
        radius * Math.sin(angle),
        a.z + (b.z - a.z) * share
    ]);
}

/** A frame turned some of the way to another, about the one axis that takes it there. */
function turnedToward(from: Frame, to: Frame, share: number): Frame {
    const axes = ["x", "y", "z"] as const;
    const twice = axes.reduce(
        (sum, axis) => add(sum, cross(from[axis], to[axis])),
        [0, 0, 0] as Vec3
    );
    const same = axes.reduce(
        (sum, axis) => sum + dot(from[axis], to[axis]),
        -1
    );
    const angle = Math.atan2(norm(twice), same);
    if (angle < 1e-6) return from;
    // Half a turn has no cross products to say what it's about
    const about =
        norm(twice) > 1e-6
            ? unit(twice)
            : unit(
                  axes
                      .map((axis) => add(from[axis], to[axis]))
                      .reduce((a, b) => (norm(b) > norm(a) ? b : a))
              );
    const turned = (direction: Vec3) =>
        rotated(direction, [[0, 0, 0], about], angle * share);
    return {
        origin: from.origin,
        x: turned(from.x),
        y: turned(from.y),
        z: turned(from.z)
    };
}

/** How far each driver is some of the way from one place to another. All go at once, but for a lift's stages, which take turns. */
export function amountsBetween(
    from: Readonly<Record<string, number>>,
    to: Readonly<Record<string, number>>,
    share: number,
    lifts: readonly Lift[] = []
): Record<string, number> {
    const ids = new Set([...Object.keys(from), ...Object.keys(to)]);
    const between = Object.fromEntries(
        [...ids].map((id) => {
            const [a, b] = [from[id] ?? 0, to[id] ?? 0];
            return [id, a + (b - a) * share];
        })
    );
    for (const lift of lifts) {
        const way = wayOfLift(lift, from, to);
        if (!way) continue;
        const stages = (way > 0 ? lift : lift.toReversed()).map(
            ({ id, size }) => {
                const [a, b] = [from[id] ?? 0, to[id] ?? 0];
                return { id, size, a, b, far: Math.abs(b - a) * size };
            }
        );
        let left = share * stages.reduce((sum, { far }) => sum + far, 0);
        for (const { id, size, a, b, far } of stages) {
            between[id] = left >= far ? b : a + (way * left) / size;
            left = Math.max(0, left - far);
        }
    }
    return between;
}

/** 1 where all of a lift that moves goes up, and -1 where it goes down. 0 where stages pass each other, or none moves. */
export function wayOfLift(
    lift: Lift,
    from: Readonly<Record<string, number>>,
    to: Readonly<Record<string, number>>
): number {
    const ways = new Set(
        lift.map(({ id }) => Math.sign((to[id] ?? 0) - (from[id] ?? 0)))
    );
    ways.delete(0);
    return ways.size === 1 ? [...ways][0] : 0;
}

/** A run's own frame: in the middle of its first pulley, with X toward its second. */
export function runFrame([first, second]: readonly Frame[]): Frame {
    const { origin, z } = first;
    const away = sub(second.origin, origin);
    return frame(origin, z, sub(away, scale(z, dot(away, z))));
}

/** A spring's strip: along X, straight off its coil's +X side to its end. */
export function stripAlong(coil: Frame, end: Frame, radius: number) {
    const { origin, x, z } = coil;
    const away = sub(end.origin, origin);
    const flat = sub(away, scale(z, dot(away, z)));
    const distance = norm(flat);
    const length = Math.sqrt(Math.max(distance ** 2 - radius ** 2, 0));
    // The two ways a line from its end can touch the coil
    const [touch] = [1, -1]
        .map((side) =>
            add(
                scale(flat, (radius / distance) ** 2),
                scale(cross(z, flat), (side * radius * length) / distance ** 2)
            )
        )
        .sort((a, b) => dot(b, x) - dot(a, x));
    const at = frame(add(origin, touch), z, sub(flat, touch));
    return { at, length, distance };
}

/** How an energy chain lies between its ends. */
export function lanesOf(from: Frame, to: Frame) {
    const away = sub(to.origin, from.origin);
    /** How much further along the way the chain leaves its other end is. */
    const ahead = dot(away, from.z);
    const side = sub(away, scale(from.z, ahead));
    return { ahead, side, apart: norm(side) };
}

/**
 * How an energy chain lies when it goes back over a round, such as a stage's end, to get to its other end inside. It
 * leaves its first end, turns back, goes around the round the same way it turned, and comes to its other end from behind.
 * Two rounds are the corners of a guide, which it goes straight across between.
 */
export function lanesOver(
    from: Frame,
    to: Frame,
    over: Frame,
    /** The second of two. */
    last = over
) {
    const toEnd = lanesOf(from, to);
    const [toFirst, toLast] = [over, last].map((each) => lanesOf(from, each));
    const out = sub(toLast.side, toEnd.side);
    const lastRadius = norm(out);
    const across = lastRadius > 1e-6 ? unit(out) : from.x;
    // Both corners reach as far back
    const radius = lastRadius + toFirst.ahead - toLast.ahead;
    const apart = dot(toFirst.side, across) + radius;
    /** Straight, from one corner to the other. */
    const between = dot(sub(toFirst.side, toLast.side), across);
    return {
        ahead: toEnd.ahead,
        /** How far along each round's middle is. */
        round: toFirst.ahead,
        lastRound: toLast.ahead,
        across,
        radius,
        lastRadius,
        between,
        /** From the lane it starts in to the one it comes back in. */
        apart,
        /** From where it starts around the first to its other end. */
        beyond:
            (Math.PI / 2) * (radius + lastRadius) +
            between +
            toEnd.ahead -
            toLast.ahead
    };
}

/** What's left for a chain's straight parts once it's around its bend. */
export function straightOf(path: ChainPath): number {
    const { links, pitch, bend } = path;
    return links * pitch + 2 * pastPin(path) - Math.PI * bend;
}

/** How far a link goes on past its pin, which is all that's between a chain's end and its first. */
function pastPin({ link, pitch }: ChainPath): number {
    return (link - pitch) / 2;
}

/**
 * Where each link starts, X along the chain and Z out of its bend. It leaves both ends along the first one's Z, and turns
 * back halfway between how far each lets it reach.
 */
export function linksAlong(
    from: Frame,
    to: Frame,
    path: ChainPath,
    ...rounds: Frame[]
): Frame[] {
    const { links, link } = path;
    const past = pastPin(path);
    const lanes = lanesOf(from, to);
    const [over, second] = rounds;
    const last = over && lanesOver(from, to, over, second);
    const { apart } = last ?? lanes;
    const out = from.z;
    const across = last?.across ?? (apart > 1e-6 ? unit(lanes.side) : from.x);
    const radius = apart / 2;
    /** Where it's done with the lane it comes back in. */
    const ahead = last?.round ?? lanes.ahead;
    const beyond = last?.beyond ?? 0;
    const reach = Math.max((ahead + straightOf(path) - beyond) / 2, ahead, 0);
    const around = Math.PI * radius;
    const total = reach + around + (reach - ahead) + beyond;
    const middle: Vec3 = pointFrom(
        { origin: from.origin, x: across, y: out, z: cross(across, out) },
        [radius, reach, 0]
    );
    const side = cross(out, across);
    /** The pin that far along it. */
    const pinAt = (along: number): Vec3 => {
        const lane = { ...from, x: across, y: out };
        if (along <= reach) return pointFrom(lane, [0, along, 0]);
        const down = along - reach - around;
        const left = down - (reach - ahead);
        if (last && left > 0) {
            const quarter = Math.PI / 2;
            const first = left / last.radius;
            if (first < quarter) {
                return pointFrom(lane, [
                    apart - last.radius * (1 - Math.cos(first)),
                    ahead - last.radius * Math.sin(first),
                    0
                ]);
            }
            const down = left - quarter * last.radius;
            const { lastRadius, lastRound, between } = last;
            const corner = apart - last.radius - between;
            if (down < between) {
                return pointFrom(lane, [
                    apart - last.radius - down,
                    ahead - last.radius,
                    0
                ]);
            }
            const second = Math.min((down - between) / lastRadius, quarter);
            return pointFrom(lane, [
                corner - lastRadius * Math.sin(second),
                lastRound -
                    lastRadius * Math.cos(second) +
                    (down - between - second * lastRadius),
                0
            ]);
        }
        if (down >= 0) return pointFrom(lane, [apart, reach - down, 0]);
        const angle = (along - reach) / radius;
        return pointFrom({ ...lane, origin: middle }, [
            -radius * Math.cos(angle),
            radius * Math.sin(angle),
            0
        ]);
    };
    // Drawn from end to end, even where it's a little too long or short
    const pins = Array.from({ length: links + 1 }, (_, i) =>
        pinAt(past + (i / links) * (total - 2 * past))
    );
    return pins.slice(1).map((next, i) => {
        const x = unit(sub(next, pins[i]));
        const middle = scale(add(pins[i], next), 0.5);
        return {
            origin: add(middle, scale(x, -link / 2)),
            x,
            y: side,
            z: cross(x, side)
        };
    });
}

/** How much of a loop's pieces each of its three straights gets; its two bends share the rest. */
const STRAIGHT_SHARE = 1 / 8;

/** In millimeters. */
const LEAST_REACH = 0.01;

/** Points along a loop that goes `out` straight out of each end, with a straight between and its corners rounded. */
export function loopLine(
    from: Frame,
    to: Frame,
    out: number,
    { pieces, bend }: Pick<LoopPath, "pieces" | "bend">
): Vec3[] {
    const [a, d] = [from.origin, to.origin];
    const reach = Math.max(out, LEAST_REACH);
    const b = add(a, scale(from.z, reach));
    const c = sub(d, scale(to.z, reach));
    const between = norm(sub(c, b));
    const middle = between > 1e-6 ? scale(sub(c, b), 1 / between) : from.z;
    // Some of each straight is left, so that no piece has no length
    const room = Math.max(Math.min(reach, between / 2) * 0.98, LEAST_REACH / 2);
    const first = roundedCorner(b, from.z, middle, bend, room);
    const second = roundedCorner(c, middle, to.z, bend, room);
    const straight = Math.round(pieces * STRAIGHT_SHARE);
    const round = (pieces - 3 * straight) / 2;
    const alongTo = (p: Vec3, q: Vec3) =>
        spread(straight, (t) => add(scale(p, 1 - t), scale(q, t)));
    return [
        a,
        ...alongTo(a, first(0)),
        ...spread(Math.ceil(round), first),
        ...alongTo(first(1), second(0)),
        ...spread(Math.floor(round), second),
        ...alongTo(second(1), d)
    ];
}

/** Points at even steps after the start of something `at` goes along from 0 to 1. */
function spread(count: number, at: (t: number) => Vec3): Vec3[] {
    return Array.from({ length: count }, (_, i) => at((i + 1) / count));
}

/** The arc that takes a line going `into` a corner to going `out` of it, using no more than `room` of either. */
export function roundedCorner(
    corner: Vec3,
    into: Vec3,
    out: Vec3,
    bend: number,
    room: number
): (t: number) => Vec3 {
    const turn = Math.acos(Math.max(-1, Math.min(1, dot(into, out))));
    const inward = sub(out, scale(into, dot(into, out)));
    const size = norm(inward);
    // Straight on or straight back
    if (size < 1e-6) {
        return (t) =>
            add(corner, scale(t < 0.5 ? into : out, room * (2 * t - 1)));
    }
    const side = scale(inward, 1 / size);
    const half = Math.tan(turn / 2);
    const radius = Math.min(bend, room / half);
    const start = sub(corner, scale(into, radius * half));
    return (t) =>
        add(
            start,
            add(
                scale(into, radius * Math.sin(turn * t)),
                scale(side, radius * (1 - Math.cos(turn * t)))
            )
        );
}

export function lengthOfLine(line: readonly Vec3[]): number {
    return line.reduce(
        (sum, point, i) => (i ? sum + norm(sub(point, line[i - 1])) : 0),
        0
    );
}

/** Where a loop runs: as far out from both ends as leaves it as long as it is. */
export function loopRun(from: Frame, to: Frame, path: LoopPath): Vec3[] {
    let [least, most] = [0, path.length];
    for (let i = 0; i < 24; i++) {
        const reach = (least + most) / 2;
        const line = loopLine(from, to, reach, path);
        if (lengthOfLine(line) < path.length) least = reach;
        else most = reach;
    }
    return loopLine(from, to, least, path);
}

/** Where each piece of a loop starts, X along it and as long as the piece, and Y across it. */
function loopAlong(from: Frame, to: Frame, path: LoopPath): Frame[] {
    const line = loopRun(from, to, path);
    const last = dot(from.x, to.x) < 0 ? scale(to.x, -1) : to.x;
    return line.slice(1).map((next, i) => {
        const along = sub(next, line[i]);
        const t = (i + 0.5) / path.pieces;
        const across = add(scale(from.x, 1 - t), scale(last, t));
        const { z, x } = frame(line[i], along, across);
        return { origin: line[i], x: along, y: x, z: cross(z, x) };
    });
}

function movedBy(
    mover: Mover,
    origin: Vec3,
    axis: Vec3,
    amount: number
): Frame {
    if (amount === 0) return WORLD;
    const by = amount * sizeOfAmount(mover);
    if (mover.type === "slide") return { ...WORLD, origin: scale(axis, by) };
    const turned = (direction: Vec3) =>
        rotated(direction, [[0, 0, 0], axis], by);
    return {
        origin: rotated([0, 0, 0], [origin, axis], by),
        x: turned(WORLD.x),
        y: turned(WORLD.y),
        z: turned(WORLD.z)
    };
}

/** From a linkage's first end to its other, across the first's axis. */
function gapOf({ joins }: Linkage, joints: readonly Frame[]): [number, number] {
    const [a, b] = joins.map(({ joint, at }) =>
        joint === undefined ? at : within(joints[joint], at)
    );
    const away = sub(b.origin, a.origin);
    return [dot(away, a.x), dot(away, a.y)];
}
