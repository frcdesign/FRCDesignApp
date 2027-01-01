import {
    dot,
    type Frame,
    pointFrom,
    sub,
    type Vec3
} from "../../../../skill/src/assembly/frames.ts";
import type {
    AssemblyScene,
    ScenePart
} from "../../../../skill/src/assembly/scene.ts";

/** How far around each picked part to look, as a share of its size. */
const REACH = 0.35;
/** At least that far, in meters, for a part that's small. */
const LEAST_REACH = 0.12;
/** How much of what's picked may be behind something else. */
const MOST_COVERED = 0.12;
/** How many points to look at along each side of a part's box. */
const SAMPLES = 4;
const MAX_POINTS = 600;

interface Placed {
    id: string;
    frame: Frame;
    low: Vec3;
    high: Vec3;
    /** How much of its outline is open to see through. */
    open: number;
}

/**
 * The parts around some others that can be drawn as they are without covering
 * much of them, seen from a direction: the plates, bearings and hardware that
 * show what they do. It goes by what's `shown` with them already.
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
    const around = subject.map((box) => {
        const { low, high } = boundsOf([box]);
        const size = Math.hypot(...high.map((to, i) => to - low[i]));
        const reach = Math.max(size * REACH, LEAST_REACH);
        return {
            low: low.map((at) => at - reach),
            high: high.map((at) => at + reach)
        };
    });
    const isNear = (box: Placed) => {
        const { low, high } = boundsOf([box]);
        return around.some((each) =>
            low.every((at, i) => at < each.high[i] && high[i] > each.low[i])
        );
    };
    const points = subject.flatMap(pointsIn);
    const every = Math.ceil(points.length / MAX_POINTS);
    const seen = points.filter((_, i) => i % every === 0);
    const candidates = boxes
        .filter((box) => !shown.has(box.id) && isNear(box))
        .map((box) => {
            const covered = seen.flatMap((point, i) =>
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

function placedIn(
    { models }: AssemblyScene,
    { id, model, placed }: ScenePart,
    pose: string
): Placed[] {
    const at = placed[pose];
    if (!at) return [];
    const { bounds, plate } = models[model];
    const axis = (i: number) => at.slice(i, i + 3) as Vec3;
    return [
        {
            id,
            frame: { x: axis(0), y: axis(3), z: axis(6), origin: axis(9) },
            low: [...bounds[0]] as Vec3,
            high: [...bounds[1]] as Vec3,
            open: plate?.cutAway ?? 0
        }
    ];
}

function boundsOf(boxes: Placed[]): { low: Vec3; high: Vec3 } {
    const low: Vec3 = [Infinity, Infinity, Infinity];
    const high: Vec3 = [-Infinity, -Infinity, -Infinity];
    for (const box of boxes) {
        for (let corner = 0; corner < 8; corner++) {
            const own = [0, 1, 2].map((i) =>
                corner & (1 << i) ? box.high[i] : box.low[i]
            ) as Vec3;
            pointFrom(box.frame, own).forEach((at, i) => {
                low[i] = Math.min(low[i], at);
                high[i] = Math.max(high[i], at);
            });
        }
    }
    return { low, high };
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

/** Whether a line from a point toward the viewer goes through a box. */
function isBehind(point: Vec3, toward: Vec3, box: Placed): boolean {
    const { x, y, z, origin } = box.frame;
    const axes = [x, y, z];
    const start = axes.map((axis) => dot(axis, sub(point, origin)));
    const way = axes.map((axis) => dot(axis, toward));
    let near = 0;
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
    return near < far;
}
