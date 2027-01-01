import { actsOf } from "./acts.ts";
import { closeTo } from "./close.ts";
import { categoryOf, isGuess } from "./category.ts";
import { roleOf } from "./electronics.ts";
import type { Fastened } from "./fastened.ts";
import { frameOutline } from "./footprint.ts";
import { dot, norm, pointFrom, scale, sub, type Vec3 } from "./frames.ts";
import { standsOn } from "./ground-clearance.ts";
import { Groups } from "./groups.ts";
import type { Assembly } from "./load.ts";
import { overlaps } from "./overlap.ts";
import { isMotor } from "./motors.ts";
import { type Around, gearOf, isWheel, partsNamed } from "./names.ts";
import { type Power, specOf } from "./power.ts";
import { teethOf } from "./runs.ts";
import { forceOf } from "./springs.ts";
import { sizeOfAmount } from "./motion.ts";
import { labelOf, listed } from "./report.ts";
import { isIn, isShaft, joinedTo, shaftSize, slid } from "./shaft-slide.ts";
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
    power: Power;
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
            isGuess: isGuess(part),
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
            acts: roleIn(world) ?? null,
            teeth: gearOf(part)?.teeth ?? teethOf({ part }) ?? null,
            sizeMm: most.map((value, axis) => steady(value - least[axis])),
            thicknessMm: plate
                ? steady(plate.thickness * MM_IN[entry.units])
                : null,
            wallMm: model.wallMm === undefined ? null : steady(model.wallMm),
            diameterMm: isShaft(world) ? steady(shaftSize(world).across) : null,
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
        standsOnMm: file.kind === "robot" ? standsOn(worlds) : null,
        parts,
        groups: joined.map(places),
        shafts: places(worlds.filter(isShaft)),
        bearings: places(worlds.filter(({ part }) => isBearing(part))),
        fasteners: places(worlds.filter(({ part }) => part.model.fastener)),
        ...movementOf(known)
    };
}

/** What a part does for what moves, whether it's the library's or its file says. */
export function roleIn(world: World): string | undefined {
    const { part } = world;
    const acts = actsOf(part.entry)?.as;
    if (acts) return acts;
    if (isMotor(part)) return "motor";
    if (isBearing(part)) return "bearing";
    if (isWheel(part)) return "wheel";
    if (gearOf(part)) return "gear";
    const { part: library = "" } = part.model;
    if (library === "sprockets/sprocket") return "sprocket";
    const shape = "shape" in part.entry.entry && part.entry.entry.shape;
    return shape === "pulley" || /^(p|customP)ulleys\//.test(library)
        ? "pulley"
        : undefined;
}

/** Its runs, springs and joints, and what drives what. */
function movementOf({ assembly, worlds, power }: Known): object {
    const { motion, poses, positionIn } = assembly;
    const placeOf = new Map(worlds.map(({ part }, i) => [part.id, i]));
    const places = (ids: Iterable<string>) => [
        ...new Set([...ids].flatMap((id) => placeOf.get(id) ?? []))
    ];
    const named = (folder: string, names: readonly string[] = []) =>
        places(
            names.flatMap((name) =>
                partsNamed(assembly, folder + name).map(({ id }) => id)
            )
        );
    const solved = new Set(motion.linkages.flatMap(({ solves }) => solves));
    const driven = new Map(power.driven.map((each) => [each.mover, each]));
    const inPoses = <T>(valueIn: (pose: string) => T) =>
        Object.fromEntries(poses.map((pose) => [pose, valueIn(pose)]));
    return {
        runs: assembly.runs.map(({ id, entry, run, around, length }) => ({
            id,
            name: labelOf(id),
            type: run.type,
            around: around.map(({ part }) => placeOf.get(part.id)!),
            teeth: around.map((each: Around) => teethOf(each) ?? null),
            lengthMm: steady(length),
            tensioner: named(
                entry.folder,
                run.tensioner ? [run.tensioner] : []
            ),
            fixedTo: named(entry.folder, run.fixedTo)
        })),
        springs: assembly.springs.map((spring) => ({
            id: spring.id,
            name: labelOf(spring.id),
            on: places(spring.on.map((each) => each.replace(/\.[^./]+$/, ""))),
            pushes: spring.pushes,
            isForceKnown:
                spring.force !== undefined || spring.rate !== undefined,
            restMm: spring.rest ?? null,
            lengthMm: inPoses((pose) =>
                steady(spring.lengthAt(positionIn(pose)))
            ),
            forceN:
                spring.force === undefined && spring.rate === undefined
                    ? null
                    : inPoses((pose) =>
                          steady(
                              forceOf(spring, spring.lengthAt(positionIn(pose)))
                          )
                      )
        })),
        joints: motion.movers.map((mover, i) => {
            const found = driven.get(mover);
            const isSlide = mover.type === "slide";
            const size = isSlide ? sizeOfAmount(mover) : 1;
            const range = mover.range?.map((value) => steady(value * size));
            return {
                id: mover.id,
                name: labelOf(mover.id),
                type: mover.type,
                range: range ?? null,
                amounts: inPoses((pose) =>
                    steady(positionIn(pose).amounts[i] * size)
                ),
                follows: mover.follows
                    ? motion.movers[mover.follows.mover].id
                    : null,
                isInLinkage: solved.has(i),
                carries: found
                    ? places(found.carried.map(({ id }) => id))
                    : null,
                holdNm: found && !isSlide ? steady(found.load) : null,
                holdN: found && isSlide ? steady(found.load) : null,
                motors: (found?.drives ?? []).map(({ motor, turns }) => {
                    const spec = specOf(motor.part);
                    return {
                        part: placeOf.get(motor.part.id)!,
                        reduction: isSlide ? null : steady(turns),
                        mmPerTurn: isSlide
                            ? steady((2 * Math.PI) / turns)
                            : null,
                        stallTorqueNm: spec?.stallTorque ?? null,
                        stallAmps: spec?.stallAmps ?? null,
                        freeRpm: spec?.freeRpm ?? null,
                        holdsStill: spec?.holdsStill ?? false
                    };
                })
            };
        }),
        meshes: power.links.flatMap(({ parts, teeth }) =>
            teeth ? [{ parts: places(parts), teeth }] : []
        )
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
    worlds,
    fastened,
    welds
}: Known): Record<string, (...args: never[]) => unknown> {
    const inPose = (pose: string) => worldsIn(assembly, worlds, pose);
    const placeOf = new Map(worlds.map(({ part }, i) => [part, i]));
    let groups: Groups<World> | undefined;
    const joined = (i: number) => {
        groups ??= joinedTo(worlds, fastened, welds).groups;
        return [...groups.of(worlds[i])].map(({ part }) => placeOf.get(part)!);
    };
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
        touching: (i: number, pose: string, byMm: number) => {
            const all = inPose(pose);
            const close = new Set(closeTo(all[i], all, byMm));
            return all.flatMap((each, n) => (close.has(each) ? [n] : []));
        },
        canSlide: (i: number, pose: string, way: Vec3, stops: number[]) => {
            const all = inPose(pose);
            const size = norm(vector(way));
            if (!size)
                throw new Error("Give a way to slide, such as [0, 0, 1]");
            const holding = new Set(stops.map((n) => all[n]));
            const along = scale(way, 1 / size);
            const pushed = slid(
                all,
                new Set([all[i]]),
                along,
                (each) => holding.has(each),
                ({ part }) => joined(placeOf.get(part)!).map((n) => all[n])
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
