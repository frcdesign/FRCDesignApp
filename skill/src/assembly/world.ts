import type { Units } from "./file.ts";
import { cornersAt } from "./footprint.ts";
import {
    add,
    dot,
    type Frame,
    norm,
    pointFrom,
    scale,
    sub,
    type Vec3
} from "./frames.ts";
import type { Mesh, Round } from "./geometry.ts";
import type { Assembly, Part } from "./load.ts";
import { type Placed, placed, shifted } from "./overlap.ts";
import { MM_IN } from "./shapes.ts";

/** How parallel axes are, as a cosine, to be one. */
export const PARALLEL = 0.9999;

/** A part where it is in the assembly. */
export interface World {
    part: Part;
    at: Frame;
    holes: Round[];
    shanks: Round[];
    box: [Vec3, Vec3];
    placed: Placed;
}

function roundsAt(rounds: readonly Round[], at: Frame): Round[] {
    return rounds.map(({ radius, start, end }) => ({
        radius,
        start: pointFrom(at, start),
        end: pointFrom(at, end)
    }));
}

export function worldOf(part: Part, at: Frame): World {
    const { mesh } = part.model.geometry;
    return laidOut(part, at, spanOf(cornersAt(mesh, at)), () =>
        placed(mesh, at)
    );
}

/** Its triangles are only placed once something asks for them: most parts are never near enough to another to need it. */
function laidOut(
    part: Part,
    at: Frame,
    box: [Vec3, Vec3],
    place: () => Placed
): World {
    const { holes, shanks } = part.model.geometry;
    let body: Placed | undefined;
    return {
        part,
        at,
        holes: roundsAt(holes, at),
        shanks: roundsAt(shanks, at),
        box,
        get placed() {
            return (body ??= place());
        }
    };
}

function spanOf(corners: readonly Vec3[]): [Vec3, Vec3] {
    const least: Vec3 = [Infinity, Infinity, Infinity];
    const most: Vec3 = [-Infinity, -Infinity, -Infinity];
    for (const corner of corners) {
        for (let axis = 0; axis < 3; axis++) {
            least[axis] = Math.min(least[axis], corner[axis]);
            most[axis] = Math.max(most[axis], corner[axis]);
        }
    }
    return [least, most];
}

export function boxOf({ root: { box } }: Placed): [Vec3, Vec3] {
    return [
        [box[0], box[1], box[2]],
        [box[3], box[4], box[5]]
    ];
}

/** Every part in a pose, but for those that haven't moved since the start. */
export function worldsIn(
    assembly: Assembly,
    start: readonly World[],
    pose: string
): readonly World[] {
    if (pose === "start") return start;
    const known = posed.get(start) ?? new Map<string, readonly World[]>();
    posed.set(start, known);
    const found =
        known.get(pose) ??
        assembly.placed(pose).map((at, i) => movedTo(start[i], at));
    known.set(pose, found);
    return found;
}

/** Each pose's, since every check asks for them. */
const posed = new WeakMap<readonly World[], Map<string, readonly World[]>>();

function movedTo(world: World, at: Frame): World {
    if (at === world.at) return world;
    if (hasTurned(at, world.at)) return worldOf(world.part, at);
    const by = sub(at.origin, world.at.origin);
    return norm(by) < 1e-9 ? world : moved(world, by);
}

function hasTurned(now: Frame, before: Frame): boolean {
    return (["x", "y", "z"] as const).some(
        (axis) => norm(sub(now[axis], before[axis])) > 1e-9
    );
}

/** Whether a part is in the same place in two poses. */
export function isSame(a: Frame, b: Frame): boolean {
    return (
        a === b || (!hasTurned(a, b) && norm(sub(a.origin, b.origin)) < 1e-9)
    );
}

export function near(a: Pick<World, "box">, b: Pick<World, "box">): boolean {
    return [0, 1, 2].every(
        (i) => a.box[0][i] <= b.box[1][i] && b.box[0][i] <= a.box[1][i]
    );
}

export function moved(world: World, by: Vec3): World {
    const at = { ...world.at, origin: add(world.at.origin, by) };
    const [least, most] = world.box;
    return laidOut(world.part, at, [add(least, by), add(most, by)], () =>
        shifted(world.placed, by)
    );
}

export function isBearing({ model }: Part): boolean {
    return /^(ftcB|b)(earings|ushings)\//.test(model.part ?? "");
}

/** A length as people read it, in the file's units. */
export function length(mm: number, units: Units): string {
    const places = units === "in" ? 3 : 2;
    return `${Number((mm / MM_IN[units]).toFixed(places)) + 0} ${units}`;
}

/** Where a round part of `body` and a line from `origin` along `axis` are together: how far apart, and from where to where along it. */
export function besideAxis(round: Round, origin: Vec3, axis: Vec3) {
    const along = sub(round.end, round.start);
    const size = norm(along);
    if (Math.abs(dot(along, axis)) < PARALLEL * size) return undefined;
    const from = sub(round.start, origin);
    const depth = dot(from, axis);
    const other = dot(sub(round.end, origin), axis);
    return {
        offset: norm(sub(from, scale(axis, depth))),
        from: Math.min(depth, other),
        to: Math.max(depth, other)
    };
}

const middles = new WeakMap<Float64Array, Vec3>();

/** A closed mesh's center of volume. */
export function middleOf({ triangles: t }: Mesh): Vec3 {
    const known = middles.get(t);
    if (known) return known;
    let volume = 0;
    const sum: Vec3 = [0, 0, 0];
    for (let i = 0; i < t.length; i += 9) {
        const size =
            t[i] * (t[i + 4] * t[i + 8] - t[i + 5] * t[i + 7]) +
            t[i + 1] * (t[i + 5] * t[i + 6] - t[i + 3] * t[i + 8]) +
            t[i + 2] * (t[i + 3] * t[i + 7] - t[i + 4] * t[i + 6]);
        volume += size;
        for (const axis of [0, 1, 2]) {
            sum[axis] +=
                (size * (t[i + axis] + t[i + 3 + axis] + t[i + 6 + axis])) / 4;
        }
    }
    const middle = sum.map((value) => (volume ? value / volume : 0)) as Vec3;
    middles.set(t, middle);
    return middle;
}

/** Parts as their entries' copies. */
export function byEntry(worlds: readonly World[]): World[][] {
    return [...Map.groupBy(worlds, ({ part }) => part.entry.id).values()];
}
