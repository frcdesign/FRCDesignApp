/** Where a belt or chain goes around its wheels, and where each of its links is. A leaf: the viewer draws it as a scene is made. */

export interface LoopWheel {
    /** In the run's own plane, in millimeters. */
    center: readonly [number, number];
    /** To its pitch line. */
    radius: number;
    /** None on an idler. */
    teeth?: number;
    /** Whether it presses in on the loop from outside. */
    isOutside?: boolean;
}

/** Its way around one wheel, then straight to the next. */
interface Stretch {
    wheel: number;
    /** Which way is out of the loop where it meets the wheel, in radians, and how far that turns: less than 0 where it bends in. */
    from: number;
    sweep: number;
    /** How far along the loop that is, and how much of it is on the wheel and then straight, all in links. */
    start: number;
    onWheel: number;
    straight: number;
}

export interface LoopPath {
    /** How many links or teeth it has. */
    count: number;
    stretches: Stretch[];
}

const WHOLE = 2 * Math.PI;

const wrapped = (angle: number) => ((angle % WHOLE) + WHOLE) % WHOLE;

function away(from: LoopWheel, to: LoopWheel): [number, number] {
    return [to.center[0] - from.center[0], to.center[1] - from.center[1]];
}

/** How far out of the loop from a wheel's center it goes: less than 0 past one that presses in. */
const reachOf = ({ radius, isOutside }: LoopWheel) =>
    isOutside ? -radius : radius;

/** The way out from both wheels at the line a loop leaves one for the other by, or nothing where one is inside the other. */
function leaves(from: LoopWheel, to: LoopWheel): number | undefined {
    const [x, y] = away(from, to);
    const lean = (reachOf(from) - reachOf(to)) / Math.hypot(x, y);
    if (!(Math.abs(lean) < 1)) return undefined;
    return Math.atan2(y, x) - Math.acos(lean);
}

/**
 * A loop pulled tight around wheels, inside it but for those that press on it. Its links fit the teeth they're on, so what's left over or missing for a
 * whole number of them is spread over its straight parts.
 */
export function loopPath(
    wheels: readonly LoopWheel[],
    pitch: number,
    isChain: boolean,
    /** How many links it has, where that isn't as many as fit. */
    links?: number
): LoopPath | undefined {
    const reach = wheels.map(({ center, radius, isOutside }) =>
        isOutside ? -Infinity : center[0] + radius
    );
    const first = reach.indexOf(Math.max(...reach));
    const around: { wheel: number; from: number; sweep: number }[] = [];
    let [wheel, angle, left] = [first, 0, WHOLE];
    while (left > 1e-9 && around.length <= 2 * wheels.length) {
        const [next] = wheels
            .flatMap((to, i) => {
                const at =
                    i === wheel || to.isOutside
                        ? undefined
                        : leaves(wheels[wheel], to);
                return at === undefined
                    ? []
                    : [{ wheel: i, sweep: wrapped(at - angle) }];
            })
            .sort((a, b) => a.sweep - b.sweep);
        if (!next) return undefined;
        const sweep = Math.min(next.sweep, left);
        around.push({ wheel, from: angle, sweep });
        left -= sweep;
        angle += sweep;
        if (left > 1e-9) wheel = next.wheel;
    }
    // It started partway around the first
    if (around.length < 3 || around.at(-1)!.wheel !== first) return undefined;
    const last = around.pop()!;
    around[0] = {
        wheel: first,
        from: last.from,
        sweep: last.sweep + around[0].sweep
    };

    wheels.forEach(({ isOutside }, i) => {
        if (isOutside) pressOn(wheels, around, i);
    });

    const lengths = around.map(({ wheel, sweep }, i) => {
        const { radius, teeth } = wheels[wheel];
        const next = wheels[around[(i + 1) % around.length].wheel];
        const apart = Math.hypot(...away(wheels[wheel], next));
        return {
            onWheel: teeth
                ? (teeth * sweep) / WHOLE
                : (radius * Math.abs(sweep)) / pitch,
            straight:
                Math.sqrt(
                    apart ** 2 - (reachOf(wheels[wheel]) - reachOf(next)) ** 2
                ) / pitch
        };
    });
    const onWheels = lengths.reduce((sum, { onWheel }) => sum + onWheel, 0);
    const straight = lengths.reduce((sum, each) => sum + each.straight, 0);
    // A chain's links come in pairs
    const step = isChain ? 2 : 1;
    const count = links ?? step * Math.round((onWheels + straight) / step);
    const stretch = (count - onWheels) / straight;
    if (!(stretch > 0)) return undefined;
    let start = 0;
    const stretches = around.map((each, i) => {
        const { onWheel, straight } = lengths[i];
        const own = { ...each, start, onWheel, straight: straight * stretch };
        start += own.onWheel + own.straight;
        return own;
    });
    return { count, stretches };
}

/** Bends a loop in around a wheel outside it, if that reaches any of its straight parts. */
function pressOn(
    wheels: readonly LoopWheel[],
    around: { wheel: number; from: number; sweep: number }[],
    pressing: number
): void {
    const [bend] = around
        .flatMap((before, i) => {
            const after = around[(i + 1) % around.length];
            const comes = leaves(wheels[before.wheel], wheels[pressing]);
            const goes = leaves(wheels[pressing], wheels[after.wheel]);
            if (comes === undefined || goes === undefined) return [];
            // It goes further around the wheels on both sides
            const more = wrapped(comes - before.from - before.sweep);
            const earlier = wrapped(after.from - goes);
            const isReached = more < Math.PI / 2 && earlier < Math.PI / 2;
            return isReached ? [{ i, before, after, more, earlier }] : [];
        })
        .sort((a, b) => a.more + a.earlier - b.more - b.earlier);
    if (!bend) return;
    const { i, before, after, more, earlier } = bend;
    before.sweep += more;
    after.from -= earlier;
    after.sweep += earlier;
    around.splice(i + 1, 0, {
        wheel: pressing,
        from: before.from + before.sweep,
        sweep: -more - earlier
    });
}

/** The nearest place on a loop's straight parts to a point, in links along it, and how far out from there the point is. */
export function nearestOn(
    wheels: readonly LoopWheel[],
    path: LoopPath,
    [x, y]: readonly [number, number]
): { links: number; out: number } | undefined {
    return path.stretches
        .flatMap(({ start, onWheel, straight }) => {
            const from = pointOn(wheels, path, start + onWheel);
            const to = pointOn(wheels, path, start + onWheel + straight - 1e-6);
            const [alongX, alongY] = [to.x - from.x, to.y - from.y];
            const part =
                ((x - from.x) * alongX + (y - from.y) * alongY) /
                (alongX ** 2 + alongY ** 2);
            if (!(part > 0 && part < 1)) return [];
            const out =
                (x - from.x) * Math.cos(from.out) +
                (y - from.y) * Math.sin(from.out);
            return [{ links: start + onWheel + part * straight, out }];
        })
        .sort((a, b) => Math.abs(a.out) - Math.abs(b.out))
        .at(0);
}

/** A point that many links along a loop, in millimeters, and the way out from it, in radians. */
export function pointOn(
    wheels: readonly LoopWheel[],
    { count, stretches }: LoopPath,
    links: number
): { x: number; y: number; out: number } {
    const along = ((links % count) + count) % count;
    let i = stretches.length - 1;
    while (i > 0 && stretches[i].start > along) i--;
    const { wheel, from, sweep, start, onWheel, straight } = stretches[i];
    const past = along - start;
    const at = (wheel: number, out: number) => {
        const { center } = wheels[wheel];
        const reach = reachOf(wheels[wheel]);
        return [
            center[0] + reach * Math.cos(out),
            center[1] + reach * Math.sin(out)
        ];
    };
    if (past < onWheel) {
        const out = from + (sweep * past) / onWheel;
        const [x, y] = at(wheel, out);
        return { x, y, out };
    }
    const out = from + sweep;
    const [x, y] = at(wheel, out);
    const next = stretches[(i + 1) % stretches.length].wheel;
    const [toX, toY] = at(next, out);
    const part = straight ? (past - onWheel) / straight : 0;
    return { x: x + (toX - x) * part, y: y + (toY - y) * part, out };
}

/** How many links along a loop a point of one of its wheels is, at an angle about the wheel's center. */
export function linksTo(
    wheels: readonly LoopWheel[],
    { stretches }: LoopPath,
    wheel: number,
    angle: number
): number | undefined {
    const on = stretches.find((each) => each.wheel === wheel);
    const { teeth } = wheels[wheel];
    if (!on || !teeth) return undefined;
    return on.start + ((angle - on.from) * teeth) / WHOLE;
}
