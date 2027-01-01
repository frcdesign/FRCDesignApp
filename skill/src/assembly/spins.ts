/** How gears, belts and chains turn, for the viewer to show. */
import { axisOf, boundsOnAxis } from "./acts.ts";
import { fixed } from "./checks.ts";
import {
    add,
    cross,
    dot,
    type Frame,
    inverse,
    pointFrom,
    rotated,
    scale,
    sub,
    type Vec3,
    within
} from "./frames.ts";
import type { Assembly, Part } from "./load.ts";
import { linksTo, loopPath, type LoopWheel, nearestOn } from "./loop-path.ts";
import { sizeOfAmount } from "./motion.ts";
import { isMotor } from "./motors.ts";
import { gearOf, partsNamed } from "./names.ts";
import { isGearbox, moverNode, Power } from "./power.ts";
import { middleOfPulley, type RunPart, teethOf } from "./runs.ts";
import type { SceneLoop, SceneSpin, SceneTrain } from "./scene.ts";
import { isRound, type TensionerSlide } from "./tensioner-slides.ts";
import { isBearing, near, PARALLEL, type World, worldOf } from "./world.ts";

const WHOLE = 2 * Math.PI;
/** What goes along with whatever it's on. */
const HARDWARE =
    /^(fasteners|shaftHardware|shaftSpacers|rollerHardware|hubs)\//;
/** How far apart what's on something can be from it, in millimeters. */
const TOUCHING = 0.5;
/** How wide each ring looked for teeth in is, in millimeters. */
const RING = 0.25;
/** How much of a ring points where its teeth do, from 0 to 1, for it to have them. */
const TOOTHED = 0.5;
/** How near its end a gear's corners are, in millimeters. */
const END = 0.1;

type Rotor = ReadonlySet<string>;

/** One rotor turning another, with how far the other goes for each radian of it. */
interface Turn {
    from: Rotor;
    to: Rotor;
    turns: number;
}

export interface Spins {
    trains: SceneTrain[];
    spins: Map<Part, SceneSpin>;
    loops: Map<Part, SceneLoop>;
}

export function spinsOf(
    assembly: Assembly,
    slides: ReadonlyMap<Part, TensionerSlide> = new Map()
): Spins {
    const { motion, runs } = assembly;
    const at = assembly.placed("start");
    const worlds = assembly.parts.map((part, i) => worldOf(part, at[i]));
    const byId = new Map(worlds.map((world) => [world.part.id, world]));
    const power = new Power(assembly, worlds, fixed(assembly));
    const rotor = (id: string) => power.rotorOf(id);

    /** What a run is held to. */
    const clampOf = ({ entry: { folder }, run }: RunPart) =>
        (run.fixedTo ?? [])
            .flatMap((name) => partsNamed(assembly, folder + name))
            .map(({ id }) => byId.get(id))
            .at(0);

    const nodes = motion.movers.map(({ id }) => moverNode(id));
    /** What a rotor turns about, or a slide goes along: the way that's forward for it. */
    const axes = new Map<Rotor, Vec3>();
    const axisOfRotor = (group: Rotor): Vec3 => {
        const known = axes.get(group);
        if (known) return known;
        const mover = nodes.findIndex((node) => group.has(node));
        const joint = motion.joints.find((each) => each.mover === mover);
        const world = [...group].flatMap((id) => byId.get(id) ?? []).at(0);
        const axis = joint?.axis ?? (world ? axisOf(world).z : [0, 0, 1]);
        axes.set(group, axis);
        return axis;
    };
    const wayOf = (id: string) => Math.sign(turning(id));
    /** Which way a part's own axis is from its rotor's. */
    const turning = (id: string) =>
        dot(axisOf(byId.get(id)!).z, axisOfRotor(rotor(id)));

    const turns: Turn[] = [];
    const meet = (from: Rotor, to: Rotor, ratio: number) => {
        if (from === to || !ratio) return;
        turns.push({ from, to, turns: ratio });
        turns.push({ from: to, to: from, turns: 1 / ratio });
    };
    const isInOneRun = (ids: readonly string[]) =>
        runs.some(({ around }) =>
            ids.every((id) => around.some(({ part }) => part.id === id))
        );
    const meshes = power.links.filter(
        ({ parts: [a, b], teeth }) =>
            teeth &&
            gearOf(byId.get(a)!.part) &&
            gearOf(byId.get(b)!.part) &&
            !isInOneRun([a, b])
    );
    for (const link of power.links) {
        const { from, to, ratio, parts, teeth, way } = link;
        const [a, b] = parts;
        if (a === b) meet(rotor(from), rotor(to), ratio);
        else if (way) {
            const other = teeth ? wayOf(b) : 1;
            meet(rotor(from), rotor(to), ratio * way * wayOf(a) * other);
        } else if (!teeth) {
            const run = runs.find(({ id }) => id === b)!;
            const slide = slideWay(
                byId.get(a)!,
                clampOf(run),
                axisOfRotor(rotor(to))
            );
            meet(rotor(from), rotor(to), ratio * slide * wayOf(a));
        } else if (meshes.includes(link)) {
            const facing = Math.sign(
                dot(axisOf(byId.get(a)!).z, axisOf(byId.get(b)!).z)
            );
            meet(rotor(from), rotor(to), -ratio * facing * wayOf(a) * wayOf(b));
        }
    }
    for (const run of runs) {
        const { around, pulleys } = run;
        if (!isLoop(run) || !pulleys) continue;
        const [first] = around;
        const facing = (part: Part) =>
            wayOf(part.id) *
            Math.sign(
                dot(
                    axisOf(byId.get(part.id)!).z,
                    axisOf(byId.get(first.part.id)!).z
                )
            );
        around.forEach(({ part }, i) => {
            if (!i) return;
            meet(
                rotor(first.part.id),
                rotor(part.id),
                (sizeAround(run, 0) / sizeAround(run, i)) *
                    facing(first.part) *
                    facing(part)
            );
        });
    }
    const loops = new Map<Part, SceneLoop>();
    for (const run of runs) if (isLoop(run)) loops.set(run, loopOf(run));

    const trains: SceneTrain[] = [];
    const spins = new Map<Part, SceneSpin>();
    const seen = new Set<Rotor>();
    const motors = worlds.filter(({ part }) => isMotor(part));
    const starts = [
        ...motors.map(({ part }) => rotor(part.id)),
        ...turns.map(({ from }) => from)
    ];
    for (const start of starts) {
        if (seen.has(start)) continue;
        const speeds = new Map([[start, 1]]);
        for (const [group, speed] of speeds) {
            seen.add(group);
            for (const { from, to, turns: ratio } of turns) {
                if (from !== group || speeds.has(to)) continue;
                speeds.set(to, speed * ratio);
            }
        }
        if (speeds.size === 1) continue;
        addTrain(speeds);
    }
    return { trains, spins, loops };

    function addTrain(speeds: Map<Rotor, number>): void {
        const isSlide = (group: Rotor) =>
            nodes.some(
                (node, i) =>
                    group.has(node) && motion.movers[i].type === "slide"
            );
        const fastest = Math.max(
            ...[...speeds].map(([group, speed]) =>
                isSlide(group) ? 0 : Math.abs(speed)
            )
        );
        const index = nodes.findIndex((node) => speeds.has(rotor(node)));
        const mover = motion.movers.at(index);
        const moverAt = (i: number) => ({
            index: i,
            turns:
                (sizeOfAmount(motion.movers[i]) * fastest) /
                speeds.get(rotor(nodes[i]))!
        });
        // A belt goes past its pulleys by how far all that slide on it have
        const also =
            mover?.type === "slide"
                ? nodes.flatMap((node, i) =>
                      i > index &&
                      speeds.has(rotor(node)) &&
                      isSlide(rotor(node))
                          ? [moverAt(i)]
                          : []
                  )
                : [];
        const motor = motors.find(({ part }) => speeds.has(rotor(part.id)));
        const train = trains.length;
        trains.push({
            ...(motor && {
                motor: motor.part.id,
                motorTurns:
                    Math.abs(speeds.get(rotor(motor.part.id))!) / fastest
            }),
            ...(index >= 0 && { mover: moverAt(index) }),
            ...(also.length && { also })
        });
        const carried = new Set(
            index < 0
                ? []
                : power.driven.find((each) => each.mover === mover)?.carried
        );
        const clocked = clock(speeds);
        for (const [group, speed] of speeds) {
            if (isSlide(group)) continue;
            const line = [...group].flatMap((id) => byId.get(id) ?? []).at(0);
            if (!line) continue;
            const { origin } = axisOf(line);
            const axis = axisOfRotor(group);
            for (const { part, at } of withRiders(group, worlds)) {
                if (carried.has(part)) continue;
                const own = inverse(at);
                spins.set(part, {
                    train,
                    turns: speed / fastest,
                    origin: pointFrom(own, origin),
                    axis: pointFrom({ ...own, origin: [0, 0, 0] }, axis),
                    clocked: clocked.get(group) || undefined
                });
            }
        }
        for (const [run, loop] of loops) {
            const { around } = run as RunPart;
            const i = around.findIndex(({ part }) =>
                speeds.has(rotor(part.id))
            );
            if (i < 0) continue;
            const { id } = around[i].part;
            const speed = speeds.get(rotor(id))! / fastest;
            const facing = Math.sign(
                dot(axisOfRotor(rotor(id)), byId.get(run.id)!.at.z)
            );
            loop.train = {
                index: train,
                links: (speed * facing * sizeAround(run as RunPart, i)) / WHOLE
            };
            turnIdler(run as RunPart, loop, loop.train);
        }
    }

    /** An idler rolls along with what it presses on. */
    function turnIdler(
        run: RunPart,
        { wheels, pitch, inside, outside }: SceneLoop,
        { index, links }: NonNullable<SceneLoop["train"]>
    ): void {
        const idler = idlerOf(run);
        const wheel = wheels.at(-1);
        if (!idler || !wheel || spins.has(idler.part)) return;
        const { at } = byId.get(run.id)!;
        const own = inverse(idler.at);
        const facing = wheel.isOutside ? -1 : 1;
        spins.set(idler.part, {
            train: index,
            turns:
                (facing * links * pitch) /
                (wheel.radius - (wheel.isOutside ? outside : inside)),
            origin: pointFrom(own, axisOf(idler).origin),
            axis: pointFrom({ ...own, origin: [0, 0, 0] }, at.z)
        });
    }

    /** What presses on a belt or chain to tighten it, if it's round. */
    function idlerOf({ entry: { folder }, run }: RunPart): World | undefined {
        return partsNamed(assembly, folder + (run.tensioner ?? ""))
            .filter(isRound)
            .map(({ id }) => byId.get(id)!)
            .at(0);
    }

    function loopOf(run: RunPart): SceneLoop {
        const loop = loopIn(run);
        const { at } = byId.get(run.id)!;
        const { joint } = run;
        if (joint) {
            const [{ id }] = partsNamed(
                assembly,
                run.entry.folder + run.run.tensioner!
            );
            loop.joined = { part: id, from: joint.from, to: joint.to };
        }
        if (run.breaks?.length) {
            loop.breaks = run.breaks.map(({ from, to }) => ({ from, to }));
        }
        const idler = idlerOf(run);
        if (!idler || Math.abs(dot(axisOf(idler).z, at.z)) < PARALLEL) {
            return loop;
        }
        const [x, y] = pointFrom(inverse(at), axisOf(idler).origin);
        const path = loopPath(loop.wheels, loop.pitch, isChain(run));
        const near = path && nearestOn(loop.wheels, path, [x, y]);
        if (!near) return loop;
        const [, [across]] = boundsOnAxis(idler.part);
        const isOutside = near.out > 0;
        loop.wheels.push({
            center: [x, y],
            radius: across + (isOutside ? loop.outside : loop.inside),
            ...(isOutside && { isOutside })
        });
        const slide = slides.get(idler.part);
        if (slide) {
            const { mover, way } = slide;
            loop.slides = { mover, by: [dot(way, at.x), dot(way, at.y)] };
        }
        return loop;
    }

    /** How far to turn each rotor of a train for its teeth to go between those it meets, from its first on. */
    function clock(speeds: Map<Rotor, number>): Map<Rotor, number> {
        // What it moves is where its pose has it
        const moved = motion.movers.findIndex(
            ({ type, id }) =>
                type === "turn" && speeds.has(rotor(moverNode(id)))
        );
        const first = moved < 0 ? [...speeds.keys()][0] : rotor(nodes[moved]);
        const clocked = new Map<Rotor, number>([[first, 0]]);
        const done = new Set<Part>();
        /** A tooth's angle about an axis, once its rotor is turned. */
        const toothOf = (world: World, teeth: number, about: Frame) => {
            const tooth = toothAngle(world, teeth, about);
            const group = rotor(world.part.id);
            const by = clocked.get(group) ?? 0;
            const way = Math.sign(dot(axisOfRotor(group), about.z));
            return tooth === undefined ? undefined : tooth + by * way;
        };
        /** Turns one back or on to the nearest place its teeth fit, `past` teeth on about an axis. */
        const turnBy = (
            group: Rotor,
            about: Frame,
            past: number,
            teeth: number
        ) => {
            const least = past - Math.round(past);
            const way = Math.sign(dot(axisOfRotor(group), about.z));
            clocked.set(group, (way * least * WHOLE) / teeth);
        };
        let isMore = true;
        while (isMore) {
            isMore = false;
            for (const { parts, teeth } of meshes) {
                for (const [i, j] of [
                    [0, 1],
                    [1, 0]
                ]) {
                    const [a, b] = [byId.get(parts[i])!, byId.get(parts[j])!];
                    const to = rotor(b.part.id);
                    if (!clocked.has(rotor(a.part.id)) || clocked.has(to)) {
                        continue;
                    }
                    isMore = true;
                    const about = axisOf(a);
                    const [m, n] = [teeth![i], teeth![j]];
                    const own = toothOf(a, m, about);
                    const other = toothOf(b, n, {
                        ...about,
                        origin: axisOf(b).origin
                    });
                    clocked.set(to, 0);
                    if (own === undefined || other === undefined) continue;
                    const away = pointFrom(inverse(about), axisOf(b).origin);
                    const toward = Math.atan2(away[1], away[0]);
                    // A tooth of one is between two of the other where they meet
                    const past =
                        0.5 -
                        (m * (own - toward) + n * (other - toward - Math.PI)) /
                            WHOLE;
                    turnBy(to, about, past, n);
                }
            }
            for (const [part, loop] of loops) {
                if (done.has(part)) continue;
                const { around } = part as RunPart;
                const from = around.findIndex((each) =>
                    clocked.has(rotor(each.part.id))
                );
                if (from < 0) continue;
                done.add(part);
                isMore = true;
                const { at } = byId.get(part.id)!;
                const path = loopPath(loop.wheels, loop.pitch, isChain(part));
                /** The angle of the gap after a wheel's tooth. */
                const gapOf = (i: number) => {
                    const { teeth } = loop.wheels[i];
                    const world = byId.get(around[i].part.id)!;
                    const { origin } = middleOfPulley(around[i], world.at);
                    const tooth =
                        teeth && toothOf(world, teeth, { ...at, origin });
                    return tooth === undefined || !teeth
                        ? undefined
                        : tooth + Math.PI / teeth;
                };
                const linksOf = (i: number, gap: number | undefined) =>
                    path && gap !== undefined
                        ? linksTo(loop.wheels, path, i, gap)
                        : undefined;
                const angle = gapOf(from);
                const first = linksOf(from, angle);
                if (angle !== undefined) loop.fits = { wheel: from, angle };
                around.forEach(({ part: { id } }, i) => {
                    if (clocked.has(rotor(id))) return;
                    const gap = linksOf(i, gapOf(i));
                    clocked.set(rotor(id), 0);
                    if (gap === undefined || first === undefined) return;
                    turnBy(rotor(id), at, first - gap, loop.wheels[i].teeth!);
                });
            }
            const next = [...speeds.keys()].find((each) => !clocked.has(each));
            if (!isMore && next) {
                // Only a slide joins it to those
                clocked.set(next, 0);
                isMore = true;
            }
        }
        return clocked;
    }
}

/** Where a part that turns is drawn at the start, with its teeth between those they meet. */
export function inMesh(at: Frame, spin: SceneSpin | undefined): Frame {
    if (!spin?.clocked) return at;
    const line: [Vec3, Vec3] = [spin.origin, spin.axis];
    const turned = (v: Vec3) => rotated(v, line, spin.clocked!);
    const origin = turned([0, 0, 0]);
    const way = (v: Vec3) => sub(turned(v), origin);
    return within(at, {
        origin,
        x: way([1, 0, 0]),
        y: way([0, 1, 0]),
        z: way([0, 0, 1])
    });
}

function isLoop({ run, pulleys }: RunPart): boolean {
    return (
        (run.type === "belt" || run.type === "chain") && pulleys !== undefined
    );
}

const isChain = (part: Part) => (part as RunPart).run.type === "chain";

/** How many links go once around one of a run's wheels. */
function sizeAround({ around, pulleys, band }: RunPart, i: number): number {
    return teethOf(around[i]) ?? (WHOLE * pulleys![i].radius) / band.pitch;
}

function loopIn(run: RunPart): SceneLoop {
    const { around, pulleys, band, model } = run;
    const [low, high] = model.geometry.bounds;
    return {
        wheels: pulleys!.map(
            ({ center, radius }, i): LoopWheel => ({
                center,
                radius,
                teeth: teethOf(around[i])
            })
        ),
        pitch: band.pitch,
        inside: band.inside,
        outside: band.outside,
        width: high[2] - low[2]
    };
}

/** 1 where a slide goes forward as a pulley turns counterclockwise about its own axis, by the side of it the run is held on. */
function slideWay(pulley: World, clamp: World | undefined, way: Vec3): number {
    if (!clamp) return 1;
    const { origin, z } = axisOf(pulley);
    const [low, high] = clamp.box;
    const middle = scale(add(low, high), 0.5);
    return Math.sign(dot(cross(z, sub(middle, origin)), way)) || 1;
}

/** All that turns with a rotor's parts: those that do by themselves, then what's on or fixed to them. */
function withRiders(group: Rotor, worlds: readonly World[]): World[] {
    const isStill = ({ part }: World) =>
        isMotor(part) || isGearbox(part) || isBearing(part);
    const riding = new Set(
        worlds.filter((world) => group.has(world.part.id) && !isStill(world))
    );
    for (const rider of riding) {
        for (const world of worlds) {
            const { part } = world;
            if (riding.has(world) || isStill(world) || "run" in part) continue;
            const { entry, folder } = part.entry;
            const isHardware = HARDWARE.test(part.model.part ?? "");
            const names = [
                ...(entry.fixedTo ?? []),
                ...(isHardware && "on" in entry ? [entry.on ?? []].flat() : [])
            ];
            const isOn = names.some((name) =>
                `${folder}${name}.`.startsWith(`${rider.part.entry.id}.`)
            );
            if (isOn && isTouching(world, rider)) riding.add(world);
        }
    }
    return [...riding];
}

/** Whether two parts are at least about as near as what's on each other is. */
function isTouching(world: World, { box: [low, high] }: World): boolean {
    const room: Vec3 = [TOUCHING, TOUCHING, TOUCHING];
    return near(world, { box: [sub(low, room), add(high, room)] });
}

/** The angle about an axis of one of a part's teeth, or nothing where they aren't drawn. */
function toothAngle(
    { part, at }: World,
    teeth: number,
    about: Frame
): number | undefined {
    const { triangles } = part.model.geometry.mesh;
    const own = within(inverse(about), at);
    const points: Vec3[] = [];
    for (let i = 0; i < triangles.length; i += 3) {
        points.push(
            pointFrom(own, [triangles[i], triangles[i + 1], triangles[i + 2]])
        );
    }
    // Slanted teeth are only known where they end
    const isSlanted = Boolean(gearOf(part)?.helix);
    const end =
        points.reduce((least, [, , z]) => Math.min(least, z), Infinity) + END;
    const rings = new Map<number, [number, number, number]>();
    for (const [x, y, z] of points) {
        if (isSlanted && z > end) continue;
        const ring = Math.round(Math.hypot(x, y) / RING);
        const angle = teeth * Math.atan2(y, x);
        const [across, up, count] = rings.get(ring) ?? [0, 0, 0];
        rings.set(ring, [
            across + Math.cos(angle),
            up + Math.sin(angle),
            count + 1
        ]);
    }
    // Their tips are the furthest out of what goes around as they do, past any flanges
    const tips = [...rings]
        .sort(([a], [b]) => b - a)
        .find(
            ([, [across, up, count]]) =>
                count >= teeth && Math.hypot(across, up) > TOOTHED * count
        );
    if (!tips) return undefined;
    const [, [across, up]] = tips;
    return Math.atan2(up, across) / teeth;
}
