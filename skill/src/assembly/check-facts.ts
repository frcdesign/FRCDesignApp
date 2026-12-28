import { categoryOf } from "./category.ts";
import { roleOf } from "./electronics.ts";
import type { Fastened } from "./fastened.ts";
import { frameOutline } from "./footprint.ts";
import { dot, norm, pointFrom, scale, sub, type Vec3 } from "./frames.ts";
import { Groups } from "./groups.ts";
import type { Assembly } from "./load.ts";
import { overlaps } from "./overlap.ts";
import { labelOf, listed } from "./report.ts";
import { isIn, isShaft, slid } from "./shaft-slide.ts";
import { MM_IN } from "./shapes.ts";
import {
    isBearing,
    length,
    middleOf,
    moved,
    near,
    type World,
    worldsIn
} from "./world.ts";

/** What's already been worked out about an assembly, which a check in the sandbox can use. */
export interface Known {
    /** Without its game pieces. */
    assembly: Assembly;
    worlds: readonly World[];
    fastened: readonly Fastened[];
    /** Each bearing with a shaft through it. */
    turning: readonly (readonly [World, World])[];
    /** The ids of parts ever past the frame. */
    outside: ReadonlySet<string>;
    welds: readonly (readonly string[])[];
}

/** What a check is told to start with. Parts are named by their place in the list. */
export function factsOf(known: Known): object {
    const { assembly, worlds, fastened, turning, outside, welds } = known;
    const { file, poses } = assembly;
    const placeOf = new Map(worlds.map((world, i) => [world, i]));
    const places = (some: Iterable<World>) =>
        [...some].map((each) => placeOf.get(each)!);
    const groups = joinedOf(worlds, fastened, welds);
    const joined = [...new Set(worlds.map((each) => groups.of(each)))];
    const groupPlace = new Map(joined.map((group, i) => [group, i]));
    const byScrew = new Map(fastened.map((each) => [each.screw, each]));
    const parts = worlds.map((world) => {
        const { part, at } = world;
        const { entry, model } = part;
        const shape = "shape" in entry.entry ? entry.entry.shape : undefined;
        const plate =
            "shape" in entry.entry && entry.entry.shape === "plate"
                ? entry.entry
                : undefined;
        const [least, most] = model.geometry.bounds;
        const along = turning
            .filter(([, shaft]) => shaft === world)
            .map(([bearing]): [number, number] => [
                placeOf.get(bearing)!,
                dot(sub(bearing.at.origin, at.origin), at.z)
            ])
            .sort(([, a], [, b]) => a - b);
        const spans = along.slice(1).map(([, to], i) => to - along[i][1]);
        const seat =
            isBearing(part) &&
            worlds.find(
                (each) =>
                    !isBearing(each.part) &&
                    !each.part.model.fastener &&
                    !isShaft(each) &&
                    isIn(world, each)
            );
        const fastener = byScrew.get(world);
        return {
            id: part.id,
            name: labelOf(part.id),
            entry: entry.id,
            category: categoryOf(part),
            shape: shape ?? null,
            library: model.part ?? null,
            choices: model.choices ?? null,
            vendor: model.vendor ?? null,
            partNumber: model.partNumber ?? null,
            material: model.material ?? null,
            massGrams: model.massGrams ?? null,
            fastener: model.fastener ?? null,
            thread: model.thread ?? null,
            electrical: roleOf(part) ?? null,
            sizeMm: most.map((value, axis) => steady(value - least[axis])),
            thicknessMm: plate
                ? steady(plate.thickness * MM_IN[entry.units])
                : null,
            wallMm: model.wallMm === undefined ? null : steady(model.wallMm),
            diameterMm: isShaft(world) ? steady(2 * most[1]) : null,
            longestSpanMm: spans.length ? Math.max(...spans) : null,
            isOutsideFrame: outside.has(part.id),
            seat: seat ? placeOf.get(seat)! : null,
            joined: groupPlace.get(groups.of(world))!,
            bearings: along,
            holds: places(fastener?.held ?? []),
            nuts: places(fastener?.nuts ?? [])
        };
    });
    return {
        name: file.name,
        kind: file.kind ?? null,
        units: file.units,
        poses,
        frameMm: file.limits?.frame ? frameOutline(assembly) : null,
        parts,
        groups: joined.map(places),
        shafts: places(worlds.filter(isShaft)),
        bearings: places(worlds.filter(({ part }) => isBearing(part))),
        fasteners: places(worlds.filter(({ part }) => part.model.fastener))
    };
}

/** What moves as one, as screws and `fixedTo` hold it. A shaft isn't: what it goes through can slide along it. */
function joinedOf(
    worlds: readonly World[],
    fastened: readonly Fastened[],
    welds: readonly (readonly string[])[]
): Groups<World> {
    const groups = new Groups<World>();
    const byId = new Map(worlds.map((world) => [world.part.id, world]));
    for (const { screw, nuts, held } of fastened) {
        const still = held.filter((each) => !isShaft(each));
        if (still.length) groups.join([...still, screw, ...nuts]);
    }
    for (const pair of welds) {
        const both = pair.map((id) => byId.get(id)!);
        if (!both.some(isShaft)) groups.join(both);
    }
    return groups;
}

/** Answers what a check asks, by name. What it's asked with is whatever the check gave. */
export function answersFor({
    assembly,
    worlds
}: Known): Record<string, (...args: never[]) => unknown> {
    const inPose = (pose: string) => worldsIn(assembly, worlds, pose);
    return {
        places: (pose: string) =>
            inPose(pose).map(({ part, at, box }) => ({
                at: { originMm: at.origin, x: at.x, y: at.y, z: at.z },
                boxMm: box,
                middleMm: pointFrom(at, middleOf(part.model.geometry.mesh))
            })),
        holes: (i: number, pose: string) =>
            inPose(pose)[i].holes.map(({ radius, start, end }) => ({
                diameterMm: 2 * radius,
                startMm: start,
                endMm: end
            })),
        hits: (i: number, pose: string, others: number[], by: Vec3) => {
            const all = inPose(pose);
            const now = moved(all[i], vector(by));
            return others.filter(
                (n) => near(now, all[n]) && overlaps(now.placed, all[n].placed)
            );
        },
        canSlide: (i: number, pose: string, way: Vec3, stops: number[]) => {
            const all = inPose(pose);
            const size = norm(vector(way));
            if (!size)
                throw new Error("Give a way to slide, such as [0, 0, 1]");
            const holding = new Set(stops.map((n) => all[n]));
            const along = scale(way, 1 / size);
            const pushed = slid(all, new Set([all[i]]), along, (each) =>
                holding.has(each)
            );
            return pushed !== undefined;
        },
        length: (mm: number) => length(mm, assembly.file.units),
        listed: (some: number[]) => listed(some.map((i) => worlds[i].part.id))
    };
}

/** Without what converting inches adds, so that a 0.18 in plate isn't under 4.572. */
function steady(mm: number): number {
    return Number(mm.toFixed(6));
}

function vector(value: unknown): Vec3 {
    const isVector =
        Array.isArray(value) &&
        value.length === 3 &&
        value.every((each) => Number.isFinite(each));
    if (isVector) return value as Vec3;
    throw new Error("A direction is three numbers, such as [0, 0, 1]");
}
