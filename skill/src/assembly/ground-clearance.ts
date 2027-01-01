/** What hangs low under a robot, and what a ramp on the field would catch. */
import { footprint } from "./footprint.ts";
import { pointFrom, type Vec3 } from "./frames.ts";
import type { Assembly } from "./load.ts";
import { type Finding, listed } from "./report.ts";
import { length, type World } from "./world.ts";

/** As near the floor as what stands on it can be, in millimeters. A drop center wheel is up to 1/8 in lower. */
const ON_FLOOR = 3.2;
/** Lower than this catches on the carpet's tape and seams, in millimeters: 3/8 in. Assumed: good robots go down to 0.42 in. */
const LEAST = 9.5;
/** A point this little above a part's lowest is its bottom too, in millimeters. */
const BOTTOM = 1;

/** The wheels' places on the floor, seen from above: none for what doesn't stand. */
export function standsOn(worlds: readonly World[]): [number, number][] {
    const floor = floorOf(worlds);
    const points = worlds
        .filter(({ box }) => box[0][2] <= floor + ON_FLOOR)
        .flatMap((world) => lowPoints(world, floor + ON_FLOOR));
    return footprint(points);
}

export function checkGroundClearance(
    assembly: Assembly,
    start: readonly World[],
    findings: Finding[]
): void {
    const { file, places } = assembly;
    if (file.kind !== "robot" || !start.length) return;
    const floor = floorOf(start);
    // What moves can reach down on purpose, as an intake does
    const still = start.filter(({ box }, i) => {
        const place = places[i];
        const isStill = !("at" in place) || place.joint === undefined;
        return isStill && box[0][2] > floor + ON_FLOOR;
    });
    const low = still.filter(({ box }) => box[0][2] - floor < LEAST - 0.05);
    const { units, limits } = file;
    if (low.length) {
        const gap = Math.min(...low.map(({ box }) => box[0][2])) - floor;
        findings.push({
            check: "ground-clearance",
            severity: "consideration",
            parts: idsOf(low),
            message: `${listed(idsOf(low))} ${idsOf(low).length > 1 ? "are" : "is"} only ${length(gap, units)} off the floor.`,
            fix: `Consider ${length(LEAST, units)} or more. Wheels wear and sink into the carpet, and what's this low catches on its seams.`
        });
    }
    if (!limits?.ramp) return;
    const stands = standsOn(start);
    const { slope, crest = slope } = limits.ramp;
    const most = Math.max(
        ...[0, 1].map((axis) => mostNeeded(still, stands, axis, slope, crest))
    );
    const caught = still.flatMap((world) => {
        if (world.box[0][2] - floor >= most) return [];
        const short = Math.max(
            ...[0, 1].map((axis) => {
                const wheels = stands.map((point) => point[axis]);
                return shortBy(world, axis, floor, wheels, slope, crest);
            })
        );
        return short > 0.05 ? [{ world, short }] : [];
    });
    if (!caught.length) return;
    const worst = caught.reduce((a, b) => (b.short > a.short ? b : a));
    const ids = idsOf(
        caught.toSorted((a, b) => b.short - a.short).map(({ world }) => world)
    );
    findings.push({
        check: "ground-clearance",
        severity: "consideration",
        parts: ids,
        message: `${listed(ids)} would hit the field's ramp as the robot drives over it.`,
        fix: `Consider raising ${listed(idsOf([worst.world]))} by ${length(worst.short, units)}, or moving the wheels closer to it. Halfway between two wheels and far out past them are the worst places.`,
        inFile: `limits.ramp is ${slope}° up, and ${crest}° over its top`
    });
}

/** The most height that anything under a robot could need along an axis, in millimeters. */
function mostNeeded(
    still: readonly World[],
    stands: readonly [number, number][],
    axis: number,
    slope: number,
    crest: number
): number {
    const wheels = stands.map((point) => point[axis]);
    const [back, front] = [Math.min(...wheels), Math.max(...wheels)];
    const half = (front - back) / 2;
    const past = still.reduce(
        (most, { box }) =>
            Math.max(most, back - box[0][axis], box[1][axis] - front),
        0
    );
    return Math.max(
        half && crestBetween(half, half, crest),
        past * Math.tan((slope * Math.PI) / 180)
    );
}

/** How much too low a part is to clear a ramp when driving along an axis, in millimeters. */
function shortBy(
    world: World,
    axis: number,
    floor: number,
    wheels: readonly number[],
    slope: number,
    crest: number
): number {
    const [back, front] = [Math.min(...wheels), Math.max(...wheels)];
    const bottom = world.box[0][2];
    const places = lowPoints(world, bottom + BOTTOM).map(
        (point) => point[axis]
    );
    const [from, to] = [Math.min(...places), Math.max(...places)];
    const middle = Math.min(Math.max((back + front) / 2, from), to);
    return Math.max(
        ...[from, middle, to].map((at) => {
            const isBetween = at > back && at < front;
            const needed = isBetween
                ? crestBetween(at - back, front - at, crest)
                : Math.max(back - at, at - front) *
                  Math.tan((slope * Math.PI) / 180);
            return needed - (bottom - floor);
        })
    );
}

/** How high a ramp's top is between two wheels this far from it, where it bends by so many degrees. */
function crestBetween(a: number, b: number, degrees: number): number {
    const bend = Math.tan((degrees * Math.PI) / 180);
    return (
        (Math.sqrt((a + b) ** 2 + 4 * a * b * bend ** 2) - a - b) / (2 * bend)
    );
}

function lowPoints({ part, at }: World, below: number): Vec3[] {
    const { triangles: t } = part.model.geometry.mesh;
    const points: Vec3[] = [];
    for (let i = 0; i < t.length; i += 3) {
        const z =
            at.origin[2] +
            at.x[2] * t[i] +
            at.y[2] * t[i + 1] +
            at.z[2] * t[i + 2];
        if (z <= below) points.push(pointFrom(at, [t[i], t[i + 1], t[i + 2]]));
    }
    return points;
}

function floorOf(worlds: readonly World[]): number {
    return worlds.reduce(
        (least, { box }) => Math.min(least, box[0][2]),
        Infinity
    );
}

function idsOf(worlds: readonly World[]): string[] {
    return [...new Set(worlds.map(({ part }) => part.entry.id))];
}
