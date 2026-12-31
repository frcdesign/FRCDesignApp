/** Where a belt or chain goes around its wheels, and where each of its links is. A leaf: the viewer draws it as a scene is made. */

export interface LoopWheel {
    /** In the run's own plane, in millimeters. */
    center: readonly [number, number];
    /** To its pitch line. */
    radius: number;
    /** None on an idler. */
    teeth?: number;
}

/** Its way around one wheel, counterclockwise, then straight to the next. */
interface Stretch {
    wheel: number;
    /** Where it meets the wheel, in radians about its center, and how far around it goes. */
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

/** The way out from both wheels at the line a loop leaves one for the other by, or nothing where one is inside the other. */
function leaves(from: LoopWheel, to: LoopWheel): number | undefined {
    const [x, y] = away(from, to);
    const lean = (from.radius - to.radius) / Math.hypot(x, y);
    if (!(Math.abs(lean) < 1)) return undefined;
    return Math.atan2(y, x) - Math.acos(lean);
}

/**
 * A loop pulled tight around wheels, all inside it. Its links fit the teeth they're on, so what's left over or missing for a
 * whole number of them is spread over its straight parts.
 */
export function loopPath(
    wheels: readonly LoopWheel[],
    pitch: number,
    isChain: boolean
): LoopPath | undefined {
    const reach = wheels.map(({ center, radius }) => center[0] + radius);
    const first = reach.indexOf(Math.max(...reach));
    const around: { wheel: number; from: number; sweep: number }[] = [];
    let [wheel, angle, left] = [first, 0, WHOLE];
    while (left > 1e-9 && around.length <= 2 * wheels.length) {
        const [next] = wheels
            .flatMap((to, i) => {
                const at = i === wheel ? undefined : leaves(wheels[wheel], to);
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

    const lengths = around.map(({ wheel, sweep }, i) => {
        const { radius, teeth } = wheels[wheel];
        const next = wheels[around[(i + 1) % around.length].wheel];
        const apart = Math.hypot(...away(wheels[wheel], next));
        return {
            onWheel: teeth ? (teeth * sweep) / WHOLE : (radius * sweep) / pitch,
            straight:
                Math.sqrt(apart ** 2 - (radius - next.radius) ** 2) / pitch
        };
    });
    const onWheels = lengths.reduce((sum, { onWheel }) => sum + onWheel, 0);
    const straight = lengths.reduce((sum, each) => sum + each.straight, 0);
    // A chain's links come in pairs
    const step = isChain ? 2 : 1;
    const count = step * Math.round((onWheels + straight) / step);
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
        const { center, radius } = wheels[wheel];
        return [
            center[0] + radius * Math.cos(out),
            center[1] + radius * Math.sin(out)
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
