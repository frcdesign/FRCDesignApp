/** Finds the way for each wire from zip tie to zip tie, over the places one fits. */
import {
    type Heading,
    LIFT,
    LOOP_PIECES,
    MOST_RELAXED,
    PLANNED,
    relaxed
} from "./cables.ts";
import {
    add,
    dot,
    type Frame,
    frame,
    norm,
    pointFrom,
    directionFrom,
    scale,
    sub,
    unit,
    type Vec3
} from "./frames.ts";
import { lengthOfLine, loopLine, loopRun } from "./motion.ts";
import { apart, FAR, type Group, type Room } from "./room.ts";
import { perpendicular, type TiePlace } from "./tie-places.ts";

/** A wire's start or end, or somewhere it has to go through. */
export interface End extends Heading {
    /** The same for every wire there. */
    id: string;
    group: Group;
    /** A device's own terminals, which a wire goes right up to. */
    isPort: boolean;
    /** How far it is from anything there, in millimeters. */
    room: number;
}

export interface Leg {
    wire: string;
    /** Which of its wire's legs it is. */
    index: number;
    from: End;
    to: End;
    /** How tight it bends and how wide it is, in millimeters. */
    bend: number;
    width: number;
    /** Its file can only name places in this folder. */
    folder: string;
    /** Everywhere its wire was told to go through. */
    stops: ReadonlySet<string>;
}

/** One stretch of a leg, from one tie to the next. */
export interface Run {
    from: string;
    to: string;
    /** What each end is on, where that's two things that move apart. */
    between?: [Group, Group];
    /** Where it runs at the start, or as it hangs there between two groups. */
    line: Vec3[];
    key: string;
}

export interface Way {
    /** The places it's tied at, in order, by index, with the way it runs through each. */
    ties: { place: number; sign: 1 | -1 }[];
    runs: Run[];
    cost: number;
}

/** How far apart ties can be, and how far a device's leads go to their first, in millimeters. */
const SPAN = 75;
const LEAD = 115;
const LEAST_SPAN = 14;
/** The same to ties and holes that were put there for wires. */
const GIVEN_SPAN = 300;
/** What a run costs beyond its length: each tie, each radian it turns, and each millimeter away from anything. */
const TIE = 30;
const TURN = 15;
const AIR = 2;
/** How much of its cost a run or tie keeps where another wire is already on it. */
const SHARED_RUN = 0.45;
const SHARED_TIE = 0.85;
/** The least a wire pays for each millimeter it's still to go. */
const AHEAD = 1;
/** A loop costs more than its length, since it's loose. */
const LOOSE = 1.6;
/** And what it has to spare where its ends are nearest hangs out of place. */
const SLACK = 4;
/** Nothing holds a wire that goes from a device straight to something that moves, so it pulls on the device. */
const PULLS = 400;
const LONGEST_LOOP = 300;
/** How near a hinge's axis wires cross it, and how many crossings are kept for each part they reach. */
const BY_AXIS = 110;
const CROSSINGS = 40;
const MOST_TRIES = 1500;
const MOST_HANGS = 400;
/** Half as wide as bundles are planned for, in millimeters. */
const RADII = [1, 1.75, 2.5, 3.25, 4, 5, 6, 7, 8.2, 10, 12];
/** How loosely round wires pack. */
const PACKED = 0.62;
/** What a run can be short of its room by, since distances are read off a grid. */
const GIVE = 0.2;
/** The same for a loop that's only as long as it has to be there. */
const MUCH = 1.5;
/** Near a terminal there's always its own device. */
const AT_PORT = 25;

interface Load {
    squares: number;
    count: number;
}

interface Cost {
    cost: number;
    line: Vec3[];
}

interface Crossing {
    to: number;
    cost: number;
}

const sizeFor = (squares: number, count: number): number => {
    const radius =
        count < 2
            ? Math.sqrt(squares) * 0.31
            : PACKED * Math.sqrt(squares) + GIVE;
    const found = RADII.findIndex((each) => each >= radius - 0.15);
    return found < 0 ? RADII.length - 1 : found;
};

function sizeWith(
    load: Load | undefined,
    width: number
): { size: number; isShared: boolean } {
    return {
        size: sizeFor(
            (load?.squares ?? 0) + width ** 2,
            (load?.count ?? 0) + 1
        ),
        isShared: Boolean(load)
    };
}

export class WireSearch {
    private heads: Heading[][];
    private cells = new Map<string, number[]>();
    private nexts = new Map<number, number[]>();
    private costs = new Map<string, Cost | undefined>();
    private crossings = new Map<string, Map<number, Crossing[]>>();
    private hung = new Map<string, Map<number, number>>();
    /** What's on each run, by both its ends, and on each place. */
    private loads = new Map<string, Load>();
    private uses = new Map<number | string, Load>();
    /** Which of two groups' places ruled out the last crossing. */
    private worst = 0;
    /** How much room there is at each place wires have to go through. */
    private given = new Map<string, number>();
    private banned = new Set<string>();
    private allowed = new Set<string>();

    constructor(
        private room: Room,
        readonly places: readonly TiePlace[]
    ) {
        this.heads = RADII.map((radius) =>
            places.flatMap(({ at, up, run, isHole }) =>
                [1, -1].map((sign) => ({
                    at: isHole ? at : add(at, scale(up, radius + LIFT)),
                    along: scale(run, sign)
                }))
            )
        );
        this.heads[2].forEach(({ at }, node) => {
            const key = cellOf(at).join();
            const held = this.cells.get(key);
            if (held) held.push(node);
            else this.cells.set(key, [node]);
        });
    }

    private groupOf(node: number): Group {
        return this.places[node >> 1].group;
    }

    private near(point: Vec3, reach: number): number[] {
        const [a, b, c] = cellOf(point);
        const count = Math.ceil(reach / CELL);
        const found: number[] = [];
        for (let i = a - count; i <= a + count; i++)
            for (let j = b - count; j <= b + count; j++)
                for (let k = c - count; k <= c + count; k++)
                    for (const node of this.cells.get([i, j, k].join()) ?? [])
                        if (apart(this.heads[2][node].at, point) <= reach)
                            found.push(node);
        return found;
    }

    /** The places a tie's or device's wires can reach, further where both were put there for them. */
    private within(point: Vec3, span: number, from?: number): number[] {
        const isGiven = from === undefined || this.isGiven(from);
        return this.near(point, isGiven ? GIVEN_SPAN : span).filter(
            (node) =>
                (isGiven && this.isGiven(node)) ||
                apart(this.heads[2][node].at, point) <= span
        );
    }

    private isGiven(node: number): boolean {
        return this.places[node >> 1].given !== undefined;
    }

    /** The places a wire can go on to from one. */
    private next(node: number): number[] {
        const known = this.nexts.get(node);
        if (known) return known;
        const from = this.heads[2][node];
        const found = this.within(from.at, SPAN, node).filter((other) => {
            if (this.groupOf(other) !== this.groupOf(node)) return false;
            if (other >> 1 === node >> 1) return false;
            const to = this.heads[2][other];
            const way = sub(to.at, from.at);
            return dot(way, from.along) > 0 && dot(way, to.along) > 0;
        });
        this.nexts.set(node, found);
        return found;
    }

    /** What a run costs, or nothing where it has no room. */
    private costOf(
        from: Heading,
        to: Heading,
        bend: number,
        size: number,
        group: Group,
        isPort: [boolean, boolean],
        sizes: [number, number],
        // Where it has to go there, it goes through what room there is
        most = Infinity
    ): Cost | undefined {
        if (apart(from.at, to.at) < LEAST_SPAN) return undefined;
        const line = relaxed(from, to, bend * 1.1, PLANNED);
        if (!line) return undefined;
        // It spreads out to its own side of the bundle at each end
        const [spreadA, spreadB] = sizes.map((each) =>
            Math.min(RADII[each], most)
        );
        const radius = Math.min(RADII[size], most);
        const around = this.room.around(group);
        const roomAt = (point: Vec3): number =>
            (isPort[0] && apart(point, from.at) < AT_PORT) ||
            (isPort[1] && apart(point, to.at) < AT_PORT)
                ? FAR
                : around.at(point);
        const isClear = (i: number): boolean => {
            const along = i / (line.length - 1);
            const spread = spreadA * (1 - along) + spreadB * along;
            rooms[i] = roomAt(line[i]);
            return rooms[i] >= Math.max(radius, spread) - GIVE;
        };
        const rooms: number[] = [];
        if (!isClear(line.length >> 1)) return undefined;
        const off = Math.min(radius + 7, FAR - 0.5);
        let [length, air] = [0, 0];
        for (let i = 1; i < line.length; i++) {
            const step = apart(line[i], line[i - 1]);
            length += step;
            if (i % 2 && i < line.length - 1) continue;
            if (!isClear(i)) return undefined;
            if (rooms[i] > off) air += 2 * step;
        }
        const middle = unit(sub(to.at, from.at));
        const turn =
            Math.acos(Math.min(1, Math.max(-1, dot(from.along, middle)))) +
            Math.acos(Math.min(1, Math.max(-1, dot(to.along, middle))));
        return { cost: length + AIR * air + TURN * turn + TIE, line };
    }

    /** How a wire goes through a tie that holds so many. */
    private headAt(node: number, width: number): Heading {
        return this.heads[this.sizeAt(node >> 1, width)][node];
    }

    private sizeOf({ id, isPort }: End, width: number): number {
        return isPort ? 0 : this.sizeAt(id, width);
    }

    private sizeAt(place: number | string, width: number): number {
        return sizeWith(this.uses.get(place), width).size;
    }

    private edge(
        from: number,
        to: number,
        { bend, width }: Leg,
        size: number
    ): Cost | undefined {
        // The same run the other way
        const isBack = (to ^ 1) < from;
        const [a, b] = isBack ? [to ^ 1, from ^ 1] : [from, to];
        const [sizeA, sizeB] = [a, b].map((node) =>
            this.sizeAt(node >> 1, width)
        );
        const key = `${a}>${b}:${bend}:${size}:${sizeA}:${sizeB}`;
        if (!this.costs.has(key)) {
            this.costs.set(
                key,
                this.costOf(
                    this.heads[sizeA][a],
                    this.heads[sizeB][b],
                    bend,
                    size,
                    this.groupOf(a),
                    [false, false],
                    [sizeA, sizeB]
                )
            );
        }
        return this.costs.get(key);
    }

    private sizeWith(key: string, width: number) {
        return sizeWith(this.loads.get(key), width);
    }

    /** How a wire hangs between two groups, or nothing where it hits something as they move. */
    private loop(
        from: Heading,
        to: Heading,
        frames: readonly Frame[],
        groups: [Group, Group],
        bend: number,
        radius: number
    ): { cost: number; line: Vec3[] } | undefined {
        const shape = { pieces: LOOP_PIECES, bend: MOST_RELAXED * bend };
        const end = frame(to.at, to.along, perpendicular(to.along));
        const own = this.room.nearTo(groups[0]);
        const other = this.room.nearTo(groups[1]);
        const isClear = (
            line: Vec3[],
            { origin, x, y, z }: Frame,
            room: number
        ) => {
            for (let i = 2; i < line.length - 2; i++) {
                if (other.at(line[i]) < room) return false;
                const way = sub(line[i], origin);
                if (own.at([dot(way, x), dot(way, y), dot(way, z)]) < room) {
                    return false;
                }
            }
            return true;
        };
        const hang = (each: Frame) => {
            const at = pointFrom(each, from.at);
            const along = directionFrom(each, from.along);
            const start = frame(at, along, perpendicular(along));
            const reach = Math.max(apart(at, to.at) * 0.3, 1.5 * bend);
            const line = loopLine(start, end, reach, shape);
            return { start, back: each, line, length: lengthOfLine(line) };
        };
        // Where the last one didn't fit, this one likely won't either
        const worst = hang(frames[this.worst] ?? frames[0]);
        if (!isClear(worst.line, worst.back, radius - MUCH)) return undefined;
        const placed = frames.map(hang);
        const length = Math.max(...placed.map((each) => each.length));
        if (length > LONGEST_LOOP) return undefined;
        let first: Vec3[] | undefined;
        for (const [i, { start, back }] of placed.entries()) {
            const line = loopRun(start, end, { ...shape, length });
            if (!isClear(line, back, radius - GIVE)) {
                this.worst = i;
                return undefined;
            }
            first ??= line;
        }
        const shortest = Math.min(...placed.map((each) => each.length));
        const cost = LOOSE * length + SLACK * (length - shortest);
        return { cost, line: first! };
    }

    /** Where wires can cross from one group to another, for each place they leave. */
    private crossingsFrom(
        from: Group,
        to: Group,
        bend: number,
        size: number,
        alone: number
    ): Map<number, Crossing[]> {
        const name = [from, to, bend, size].join();
        const known = this.crossings.get(name);
        if (known) return known;
        if (size > alone) {
            const found = this.wider(from, to, bend, size, alone);
            this.crossings.set(name, found);
            return found;
        }
        const radius = RADII[size];
        const heads = this.heads[size];
        const frames = this.room.between(from, to);
        const { joints, movers } = this.room.assembly.motion;
        const joint =
            joints[
                from !== undefined && this.room.parentOf(from) === to
                    ? from
                    : to!
            ];
        const isTurn = movers[joint.mover].type === "turn";
        const isBeside = ({ at }: Heading) => {
            if (!isTurn) return true;
            const way = sub(at, joint.origin);
            return (
                norm(sub(way, scale(joint.axis, dot(way, joint.axis)))) <
                BY_AXIS
            );
        };
        const leaving = (group: Group, sign: number) => {
            const around = this.room.around(group);
            return heads.flatMap((head, node) =>
                this.groupOf(node) === group &&
                isBeside(head) &&
                [0, 6, 12].every(
                    (out) =>
                        around.at(
                            add(head.at, scale(head.along, sign * out))
                        ) >=
                        radius - GIVE
                )
                    ? [node]
                    : []
            );
        };
        const [starts, ends] = [leaving(from, 1), leaving(to, -1)];
        const pairs: { from: number; to: number; far: number }[] = [];
        for (const a of starts) {
            const moved = frames.map((each) => ({
                at: pointFrom(each, heads[a].at),
                along: directionFrom(each, heads[a].along)
            }));
            for (const b of ends) {
                let far = 0;
                for (const { at, along } of moved) {
                    const way = sub(heads[b].at, at);
                    const size = norm(way) || 1;
                    far = Math.max(
                        far,
                        size +
                            14 *
                                (3 -
                                    dot(along, heads[b].along) -
                                    (dot(along, way) +
                                        dot(heads[b].along, way)) /
                                        size)
                    );
                    if (far > LONGEST_LOOP * 0.8) break;
                }
                if (far <= LONGEST_LOOP * 0.8)
                    pairs.push({ from: a, to: b, far });
            }
        }
        pairs.sort((a, b) => a.far - b.far);
        const found = new Map<number, Crossing[]>();
        const sides = Map.groupBy(
            pairs,
            (pair) =>
                `${this.places[pair.from >> 1].part} ${this.places[pair.to >> 1].part}`
        );
        for (const side of sides.values()) {
            let count = 0;
            for (const pair of side.slice(0, MOST_TRIES)) {
                if (count >= CROSSINGS) break;
                const loop = this.loop(
                    heads[pair.from],
                    heads[pair.to],
                    frames,
                    [from, to],
                    bend,
                    radius
                );
                if (!loop) continue;
                count++;
                const own = found.get(pair.from) ?? [];
                own.push({ to: pair.to, cost: loop.cost });
                found.set(pair.from, own);
            }
        }
        this.crossings.set(name, found);
        return found;
    }

    /** Those of a lone wire's crossings that a bundle has room for. */
    private wider(
        from: Group,
        to: Group,
        bend: number,
        size: number,
        alone: number
    ): Map<number, Crossing[]> {
        const frames = this.room.between(from, to);
        const heads = this.heads[size];
        const found = new Map<number, Crossing[]>();
        for (const [node, own] of this.crossingsFrom(
            from,
            to,
            bend,
            alone,
            alone
        )) {
            const fits = own.flatMap(({ to: other }) => {
                const loop = this.loop(
                    heads[node],
                    heads[other],
                    frames,
                    [from, to],
                    bend,
                    RADII[size]
                );
                return loop ? [{ to: other, cost: loop.cost }] : [];
            });
            if (fits.length) found.set(node, fits);
        }
        return found;
    }

    /** Where a device's own leads can hang across to, on the group beside it, and what each costs. */
    private hangs(
        end: End,
        group: Group,
        { bend, width }: Leg,
        isStart: boolean
    ): Map<number, number> {
        const size = sizeFor(width ** 2, 1);
        const name = [end.id, group, size, isStart].join();
        const known = this.hung.get(name);
        if (known) return known;
        const sign = isStart ? 1 : -1;
        const frames = isStart
            ? this.room.between(end.group, group)
            : this.room.between(group, end.group);
        const found = new Map<number, number>();
        const near = this.near(end.at, LONGEST_LOOP / 2)
            .filter((node) => this.groupOf(node) === group)
            .map((node) => {
                const { at, along } = this.heads[size][node];
                const way = scale(sub(at, end.at), sign);
                const far = norm(way) || 1;
                const turn = 2 - (dot(along, way) + dot(end.along, way)) / far;
                return { node, far: far + 14 * turn };
            })
            .sort((a, b) => a.far - b.far)
            .slice(0, MOST_HANGS);
        for (const { node } of near) {
            const head = this.heads[size][node];
            const loop = this.loop(
                isStart ? end : head,
                isStart ? head : end,
                frames,
                isStart ? [end.group, group] : [group, end.group],
                bend,
                RADII[size]
            );
            if (loop) found.set(node, loop.cost + PULLS);
        }
        this.hung.set(name, found);
        return found;
    }

    /** The cheapest way for a leg, beside the wires already laid. */
    find(leg: Leg): Way | undefined {
        const lone = RADII[sizeFor(leg.width ** 2, 1)];
        const squeezed = ({ room, ...end }: End): End => ({
            ...end,
            room: Math.min(room, end.isPort ? room : lone)
        });
        const { from, to } = leg;
        return (
            this.search(leg) ??
            // Where more wires have to go through than there's room for
            this.search({ ...leg, from: squeezed(from), to: squeezed(to) })
        );
    }

    private search(leg: Leg): Way | undefined {
        const { from, to, bend, width } = leg;
        const alone = sizeFor(width ** 2, 1);
        const groups = this.room.groupsBetween(from.group, to.group);
        const costs = new Map<number, number>();
        const before = new Map<number, number>();
        const done = new Set<number>();
        const queue = new Queue();
        let best = Infinity;
        let last: number | undefined;
        const offer = (node: number, cost: number, previous?: number) => {
            if (cost >= (costs.get(node) ?? Infinity)) return;
            const { part, given } = this.places[node >> 1];
            if (!part.startsWith(leg.folder)) return;
            if (given && leg.stops.has(`${part}.${given}`)) return;
            // Through each place once
            for (let at = previous; at !== undefined; at = before.get(at)) {
                if (at >> 1 === node >> 1) return;
            }
            costs.set(node, cost);
            if (previous === undefined) before.delete(node);
            else before.set(node, previous);
            const left = apart(this.heads[2][node].at, to.at);
            queue.push(cost + AHEAD * left, node);
        };
        const direct = runKey(from.id, to.id);
        if (from.group === to.group) {
            const { size } = this.sizeWith(direct, width);
            if (!this.isBanned(direct, size)) {
                const found = this.costOf(
                    from,
                    to,
                    bend,
                    size,
                    from.group,
                    [from.isPort, to.isPort],
                    [this.sizeOf(from, width), this.sizeOf(to, width)],
                    Math.min(from.room, to.room)
                );
                if (found && lengthOfLine(found.line) < SPAN) best = found.cost;
            }
        }
        for (const node of this.within(from.at, from.isPort ? LEAD : SPAN)) {
            if (this.groupOf(node) !== from.group) continue;
            const run = runKey(from.id, String(node >> 1));
            const { size, isShared } = this.sizeWith(run, width);
            if (this.isBanned(run, size)) continue;
            const found = this.costOf(
                from,
                this.headAt(node, width),
                bend,
                size,
                from.group,
                [from.isPort, false],
                [this.sizeOf(from, width), this.sizeAt(node >> 1, width)],
                from.room
            );
            if (found) offer(node, found.cost * this.share(isShared, node));
        }
        if (from.isPort && groups.length > 1) {
            for (const [node, cost] of this.hangs(from, groups[1], leg, true)) {
                const run = runKey(from.id, String(node >> 1));
                if (!this.isBanned(run, alone)) offer(node, cost + TIE);
            }
        }
        const across =
            to.isPort && groups.length > 1
                ? this.hangs(to, groups.at(-2), leg, false)
                : undefined;
        const finish = (node: number): number | undefined => {
            if (this.groupOf(node) !== to.group) {
                const run = runKey(String(node >> 1), to.id);
                return this.isBanned(run, alone)
                    ? undefined
                    : across?.get(node);
            }
            const reach = this.isGiven(node)
                ? GIVEN_SPAN
                : to.isPort
                  ? LEAD
                  : SPAN;
            if (apart(this.heads[2][node].at, to.at) > reach) return undefined;
            const run = runKey(String(node >> 1), to.id);
            const { size, isShared } = this.sizeWith(run, width);
            if (this.isBanned(run, size)) return undefined;
            const found = this.costOf(
                this.headAt(node, width),
                to,
                bend,
                size,
                to.group,
                [false, to.isPort],
                [this.sizeAt(node >> 1, width), this.sizeOf(to, width)],
                to.room
            );
            return found && found.cost * (isShared ? SHARED_RUN : 1);
        };
        for (let top = queue.pop(); top; top = queue.pop()) {
            const node = top[1];
            const cost = costs.get(node)!;
            if (top[0] >= best) break;
            if (done.has(node)) continue;
            done.add(node);
            // Which way it's drawn through a tie is by where it comes from and goes on to
            const previous = before.get(node);
            const origin =
                previous === undefined ? from.at : this.heads[2][previous].at;
            const isOnward = (point: Vec3) =>
                dot(this.heads[2][node].along, sub(point, origin)) > 0;
            const end = finish(node);
            if (isOnward(to.at) && end !== undefined && cost + end < best) {
                best = cost + end;
                last = node;
            }
            const group = this.groupOf(node);
            const on = groups.indexOf(group);
            if (on < groups.length - 1) {
                for (let size = alone; size < RADII.length; size++) {
                    if (size > alone && !this.uses.has(node >> 1)) break;
                    const crossings = this.crossingsFrom(
                        group,
                        groups[on + 1],
                        bend,
                        size,
                        alone
                    );
                    for (const crossing of crossings.get(node) ?? []) {
                        if (!isOnward(this.heads[2][crossing.to].at)) continue;
                        const run = runKey(
                            String(node >> 1),
                            String(crossing.to >> 1)
                        );
                        const own = this.sizeWith(run, width);
                        if (own.size !== size || this.isBanned(run, size))
                            continue;
                        offer(
                            crossing.to,
                            cost + crossing.cost * (own.isShared ? 0.5 : 1),
                            node
                        );
                    }
                }
            }
            for (const other of this.next(node)) {
                if (done.has(other)) continue;
                if (!isOnward(this.heads[2][other].at)) continue;
                const run = runKey(String(node >> 1), String(other >> 1));
                const { size, isShared } = this.sizeWith(run, width);
                if (this.isBanned(run, size)) continue;
                const share = this.share(isShared, other);
                const least =
                    cost +
                    share *
                        (apart(
                            this.heads[2][node].at,
                            this.heads[2][other].at
                        ) +
                            TIE);
                if (least >= (costs.get(other) ?? Infinity)) continue;
                const found = this.edge(node, other, leg, size);
                if (!found) continue;
                offer(other, cost + found.cost * share, node);
            }
        }
        if (best === Infinity) return undefined;
        const nodes: number[] = [];
        for (let node = last; node !== undefined; node = before.get(node)) {
            nodes.unshift(node);
        }
        return { ...this.runsOf(leg, nodes), cost: best };
    }

    private share(isShared: boolean, node: number): number {
        if (isShared) return SHARED_RUN;
        return this.uses.has(node >> 1) ? SHARED_TIE : 1;
    }

    private isBanned(run: string, size: number): boolean {
        return this.banned.has(`${run}:${size}`);
    }

    /** Leaves a run out from now on, for as many wires as it has. Not where no other would fit any better. */
    ban(run: string): boolean {
        const load = this.loads.get(run);
        if (!load || this.allowed.has(run) || this.isFull(run)) return false;
        const size = sizeFor(load.squares, load.count);
        for (let each = size; each < RADII.length; each++) {
            this.banned.add(`${run}:${each}`);
        }
        return true;
    }

    /** Takes a run back, where there's no way without it. */
    allow(run: string): void {
        this.allowed.add(run);
        for (let size = 0; size < RADII.length; size++) {
            this.banned.delete(`${run}:${size}`);
        }
    }

    /** The places more wires have to go through than fit, and how wide each and its wires are. */
    fullPlaces(): { id: string; room: number; needed: number }[] {
        return [...this.given].flatMap(([id, room]) => {
            const load = this.uses.get(id);
            const needed = load && RADII[sizeFor(load.squares, load.count)];
            return needed && needed > room
                ? [{ id, room: 2 * room, needed: 2 * needed }]
                : [];
        });
    }

    private isFull(run: string): boolean {
        const ends = run.split("|");
        return this.fullPlaces().some(({ id }) => ends.includes(id));
    }

    private runsOf(
        { from, to, bend, width }: Leg,
        nodes: number[]
    ): Omit<Way, "cost"> {
        const ids = [from.id, ...nodes.map((node) => String(node >> 1)), to.id];
        const runs = ids.slice(1).map((id, i): Run => {
            const key = runKey(ids[i], id);
            const head = (k: number): End =>
                k === 0
                    ? from
                    : k > nodes.length
                      ? to
                      : {
                            ...this.headAt(nodes[k - 1], width),
                            id: ids[k],
                            group: this.groupOf(nodes[k - 1]),
                            isPort: false,
                            room: Infinity
                        };
            const [a, b] = [head(i), head(i + 1)];
            const line =
                a.group === b.group
                    ? relaxed(a, b, bend, PLANNED)
                    : this.loop(
                          a,
                          b,
                          this.room.between(a.group, b.group),
                          [a.group, b.group],
                          bend,
                          0
                      )?.line;
            return {
                from: ids[i],
                to: id,
                key,
                line: line ?? [a.at, b.at],
                ...(a.group !== b.group && { between: [a.group, b.group] })
            };
        });
        return {
            ties: nodes.map((node) => ({
                place: node >> 1,
                sign: node & 1 ? -1 : 1
            })),
            runs
        };
    }

    /** Puts a wire where it goes, or with -1, takes it off again. */
    lay({ width, from, to }: Leg, { ties, runs }: Way, by: 1 | -1): void {
        for (const { id, isPort, room } of [from, to]) {
            if (isPort) continue;
            put(this.uses, id, width, by);
            this.given.set(id, room);
        }
        for (const { place } of ties) put(this.uses, place, width, by);
        for (const { key } of runs) put(this.loads, key, width, by);
    }
}

function put<Key>(
    loads: Map<Key, Load>,
    key: Key,
    width: number,
    by: 1 | -1
): void {
    const { squares, count } = loads.get(key) ?? { squares: 0, count: 0 };
    if (count + by) {
        loads.set(key, {
            squares: squares + by * width ** 2,
            count: count + by
        });
    } else loads.delete(key);
}

const CELL = 40;
const cellOf = (point: Vec3) => point.map((value) => Math.floor(value / CELL));

/** The same either way along it. */
function runKey(from: string, to: string): string {
    return from < to ? `${from}|${to}` : `${to}|${from}`;
}

/** The cheapest first. */
class Queue {
    private heap: [number, number][] = [];

    push(cost: number, node: number): void {
        const { heap } = this;
        let i = heap.push([cost, node]) - 1;
        while (i) {
            const above = (i - 1) >> 1;
            if (heap[above][0] <= heap[i][0]) break;
            [heap[i], heap[above]] = [heap[above], heap[i]];
            i = above;
        }
    }

    pop(): [number, number] | undefined {
        const { heap } = this;
        const top = heap[0];
        const last = heap.pop();
        if (!last || !heap.length) return top;
        heap[0] = last;
        for (let i = 0; ; ) {
            let below = 2 * i + 1;
            if (below >= heap.length) break;
            if (below + 1 < heap.length && heap[below + 1][0] < heap[below][0])
                below++;
            if (heap[i][0] <= heap[below][0]) break;
            [heap[i], heap[below]] = [heap[below], heap[i]];
            i = below;
        }
        return top;
    }
}
