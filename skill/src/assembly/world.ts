import type { Units } from "./file.ts";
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
import type { Round } from "./geometry.ts";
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
    const { mesh, holes, shanks } = part.model.geometry;
    const body = placed(mesh, at);
    return {
        part,
        at,
        holes: roundsAt(holes, at),
        shanks: roundsAt(shanks, at),
        box: boxOf(body),
        placed: body
    };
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
    return assembly.placed(pose).map((at, i) => {
        const isStill = at === assembly.placed("start")[i];
        return isStill ? start[i] : worldOf(start[i].part, at);
    });
}

export function near(a: Pick<World, "box">, b: Pick<World, "box">): boolean {
    return [0, 1, 2].every(
        (i) => a.box[0][i] <= b.box[1][i] && b.box[0][i] <= a.box[1][i]
    );
}

export function moved(world: World, by: Vec3): World {
    const { part, at } = world;
    const { holes, shanks } = part.model.geometry;
    const to = { ...at, origin: add(at.origin, by) };
    const body = shifted(world.placed, by);
    return {
        part,
        at: to,
        holes: roundsAt(holes, to),
        shanks: roundsAt(shanks, to),
        box: boxOf(body),
        placed: body
    };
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
