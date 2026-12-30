import { changeTo, resized } from "./changes.ts";
import type { Point } from "./footprint.ts";
import { screwsOf } from "./mounts.ts";
import { edgeOf, holesOf, isInside, nearestTo } from "./outline.ts";
import { MM_IN } from "./shapes.ts";
import {
    add,
    cross,
    dot,
    inverse,
    norm,
    pointFrom,
    scale,
    sub,
    type Vec3,
    within
} from "./frames.ts";
import type { Assembly } from "./load.ts";
import { type Finding, labelOf, listed } from "./report.ts";
import type { Body } from "./overlap.ts";
import { Remembered } from "./remembered.ts";
import { length, PARALLEL, type World } from "./world.ts";

/** How far in front of a motor its pinion can be, in millimeters. */
export const SHAFT = 65;
/** How far past a pinion a plate still closes it in, in millimeters: 3 in. */
const ACROSS = 76;
/** What a pinion needs to slide through a hole, in millimeters, on each side. */
const SLIDE = 0.25;
/** Off a motor's axis by less than this, in millimeters, is on it. */
const ON_AXIS = 0.1;
/** A 10-32 screw's hole, and the least plate beside it, in millimeters from its center. */
const BESIDE_SCREW = 5;
/** A plate this near a motor's face is what it's on, in millimeters, with or without a spacer. */
const ON_MOTOR = 25;
/** An edge this much of the way out to a motor's own goes around it. */
const ALL_OF_IT = 0.98;
/** This many spacers of their own between a motor and its plate could be one. */
const MANY = 3;

export function isMotor({ model }: World["part"]): boolean {
    return model.part === "blockMotors/blockMotor";
}

/** Motors that don't come out of their plate with what's on their shaft, and those on a spacer for each screw. */
export function checkMotors(
    assembly: Assembly,
    worlds: readonly World[],
    findings: Finding[]
): void {
    const { units } = assembly.file;
    const plates = worlds.filter(({ part }) => shapeOf(part) === "plate");
    for (const motor of worlds.filter(({ part }) => isMotor(part))) {
        const { origin, z } = motor.at;
        const holes = mountsOf(motor);
        const reach = holes.length
            ? Math.min(...holes) - BESIDE_SCREW
            : Infinity;

        const swept = new Map<World, Sweep>();
        const along = (world: World) => {
            const known = swept.get(world) ?? sweep(world, origin, z);
            swept.set(world, known);
            return known;
        };
        const inFront = worlds.filter(
            (world) =>
                world !== motor &&
                isDrive(world.part) &&
                isOnAxis(world, origin, z) &&
                along(world).from < SHAFT &&
                along(world).to > 0
        );
        for (const pinion of inFront) {
            const own = along(pinion);
            const needed = own.most + SLIDE;
            const tight = plates.filter((plate) => {
                if (!isAcross(plate, z)) return false;
                const { least, most } = along(plate);
                return least < needed && most > needed;
            });
            const [behind, past] = [true, false].map((isBehind) =>
                tight.filter((plate) => {
                    const { from, to } = along(plate);
                    const middle = (from + to) / 2;
                    const isFirst = middle < (own.from + own.to) / 2;
                    return (
                        isFirst === isBehind &&
                        to > -1 &&
                        from < own.to + ACROSS
                    );
                })
            );
            if (!behind.length) continue;
            const isPossible = needed <= reach;
            if (!isPossible && !past.length) continue;
            const closed = isPossible ? behind : past;
            const names = closed.map(({ part }) => part.id);
            findings.push({
                check: "motor-bore",
                severity: past.length ? "warning" : "consideration",
                parts: [motor.part.id, pinion.part.id, ...names],
                message: `${labelOf(motor.part.id)} can't come out with ${labelOf(pinion.part.id)} on it.`,
                fix: `${past.length ? "Make" : "Consider making"} the hole in ${listed(names)} larger than ${length(2 * needed, units)}.`,
                changes: closed.flatMap((plate) =>
                    resized(plate, origin, 2 * (needed + SLIDE))
                )
            });
        }

        findings.push(...plates.flatMap((plate) => aroundMotor(motor, plate)));

        const spacers = worlds.filter(
            (world) =>
                shapeOf(world.part) === "shaft" &&
                holes.length > 0 &&
                isAcross(world, z) &&
                isBesideMotor(world, motor, holes)
        );
        if (spacers.length < MANY) continue;
        findings.push({
            check: "motor-spacer",
            severity: "consideration",
            parts: [motor.part.id, ...spacers.map(({ part }) => part.id)],
            message: `${labelOf(motor.part.id)} is on ${spacers.length} separate spacers.`,
            fix: "Consider one printed spacer shaped like a C, open where its belt leaves."
        });
    }
}

/** The holes in a plate for its motors' screws. */
export function motorScrewsIn(
    { id, entry, units }: World["part"]["entry"],
    worlds: readonly World[]
): Set<string> {
    if (!("shape" in entry) || entry.shape !== "plate") return new Set();
    const holes = holesOf(entry);
    const own = Object.keys(entry.motors ?? {}).map(screwsOf);
    const plates = worlds.filter(({ part }) => part.entry.id === id);
    const motors = worlds.filter(({ part }) => isMotor(part));
    const screws = plates.flatMap((plate) =>
        motors
            .filter((motor) => isOnMotor(plate, motor))
            .flatMap((motor) =>
                motor.holes.map(({ start }) =>
                    pointFrom(inverse(plate.at), start)
                )
            )
    );
    const mm = MM_IN[units];
    return new Set(
        holes
            .filter(
                ({ name, at }) =>
                    own.includes(name.split("#")[0]) ||
                    screws.some(
                        ([x, y]) =>
                            Math.hypot(at[0] * mm - x, at[1] * mm - y) < 0.5
                    )
            )
            .map(({ name }) => name)
    );
}

/** Whether a plate is against a motor's face, or a spacer away. */
function isOnMotor(plate: World, { at }: World): boolean {
    if (!isAcross(plate, at.z)) return false;
    const [from, to] = spanAlong(plate, at.origin, at.z);
    return to >= 0 && from <= ON_MOTOR;
}

/** What's wrong where a plate a motor is on leaves part of the motor past its edge. */
function aroundMotor(motor: World, plate: World): Finding[] {
    const { entry, units } = plate.part.entry;
    if (!("shape" in entry) || entry.shape !== "plate") return [];
    if (!isOnMotor(plate, motor)) return [];
    const mm = MM_IN[units];
    const { origin } = within(inverse(plate.at), motor.at);
    const center: Point = [origin[0] / mm, origin[1] / mm];
    // Its power connector sticks out toward +X
    const radius = -motor.part.model.geometry.bounds[0][0] / mm;
    const { outline } = edgeOf(entry);
    const isAround = nearestTo(outline, center) >= radius * ALL_OF_IT;
    if (!isInside(outline, center) || isAround) return [];
    const [name, on] = [labelOf(motor.part.id), labelOf(plate.part.id)];
    const own = holesOf(entry).map((hole) => ({
        ...hole,
        away: Math.hypot(hole.at[0] - center[0], hole.at[1] - center[1])
    }));
    const covered = own.filter((hole) => hole.away + hole.radius < radius);
    const names = new Set(covered.map((hole) => hole.name.split("#")[0]));
    const isAlone = (hole: string) =>
        own.every(
            (each) => each.name.split("#")[0] !== hole || covered.includes(each)
        );
    const round = (size: number) => Math.floor(size * 1000) / 1000;
    const isDrawn = !Array.isArray(entry.outline);
    const hasBore = covered.some(({ away }) => away * mm < ON_AXIS);
    return [
        {
            check: "plate-motor",
            severity: "consideration",
            parts: [plate.part.id, motor.part.id],
            message: `${on} doesn't go all the way around ${name}.`,
            fix: "Consider a circle the size of the motor, with straight edges that just touch it.",
            inFile: "Name the motor in the plate's motors, which makes its holes and goes around it",
            changes:
                isDrawn && hasBore
                    ? [...names]
                          .filter(isAlone)
                          .map((hole) =>
                              changeTo(
                                  plate.part,
                                  ["holes", hole, "wall"],
                                  round(
                                      Math.min(
                                          ...covered
                                              .filter(
                                                  (each) =>
                                                      each.name.split(
                                                          "#"
                                                      )[0] === hole
                                              )
                                              .map(
                                                  (each) =>
                                                      radius -
                                                      each.away -
                                                      each.radius
                                              )
                                      )
                                  )
                              )
                          )
                    : undefined
        }
    ];
}

function shapeOf({ entry: { entry } }: World["part"]): string | undefined {
    return "shape" in entry ? entry.shape : undefined;
}

export function isDrive({ entry: { entry }, model }: World["part"]): boolean {
    const shape = "shape" in entry ? entry.shape : "";
    return (
        ["gear", "pulley", "hub"].includes(shape) ||
        /^(gears|pulleys|sprockets|customPulleys)\//.test(model.part ?? "")
    );
}

function isAcross({ at }: World, z: Vec3): boolean {
    return Math.abs(dot(at.z, z)) >= PARALLEL;
}

function isOnAxis(world: World, origin: Vec3, z: Vec3): boolean {
    const away = norm(cross(sub(world.at.origin, origin), z));
    return isAcross(world, z) && away < ON_AXIS;
}

/** How far a motor's mounting holes are from its shaft. */
function mountsOf(motor: World): number[] {
    const { origin, z } = motor.at;
    return motor.holes
        .map(({ start }) => norm(cross(sub(start, origin), z)))
        .filter((away) => away > ON_AXIS);
}

/** Whether it's a spacer on one of a motor's screws, against its face. */
function isBesideMotor(
    { at: { origin }, placed, holes: own }: World,
    motor: World,
    mounts: readonly number[]
): boolean {
    const { z } = motor.at;
    const from = sub(origin, motor.at.origin);
    const away = norm(cross(from, z));
    if (!own.length || !mounts.some((m) => Math.abs(m - away) < 1))
        return false;
    const { whole } = placed.body;
    const heights = Array.from({ length: whole.length / 3 }, (_, i) =>
        dot(sub(pointAt(whole, i), motor.at.origin), z)
    );
    return Math.abs(Math.min(...heights)) < 1;
}

function pointAt(whole: Float64Array, i: number): Vec3 {
    return [whole[3 * i], whole[3 * i + 1], whole[3 * i + 2]];
}

interface Sweep {
    /** How close to the axis it comes, and how far it goes. */
    least: number;
    most: number;
    /** Where it is along it. */
    from: number;
    to: number;
}

/** More than a robot has parts near its motors, in every pose. */
const MOST_KEPT = 50_000;
const sweeps = new Remembered<string, Sweep>(MOST_KEPT);
const spans = new Remembered<string, [number, number]>(MOST_KEPT);

/** The room something takes up around an axis. */
function sweep({ placed }: World, origin: Vec3, axis: Vec3): Sweep {
    return sweeps.get([placed.id, origin, axis].join(), () =>
        sweepOf(placed.body, origin, axis)
    );
}

function sweepOf({ whole }: Body, origin: Vec3, axis: Vec3): Sweep {
    let [least, most, from, to] = [Infinity, 0, Infinity, -Infinity];
    for (let i = 0; i < whole.length / 9; i++) {
        const corners = [0, 1, 2].map((k) => {
            const point = sub(pointAt(whole, 3 * i + k), origin);
            const along = dot(point, axis);
            from = Math.min(from, along);
            to = Math.max(to, along);
            return sub(point, scale(axis, along));
        });
        corners.forEach((corner, k) => {
            most = Math.max(most, norm(corner));
            least = Math.min(least, toCenter(corner, corners[(k + 1) % 3]));
        });
        if (isAroundCenter(corners, axis)) least = 0;
    }
    return { least, most, from, to };
}

/** How far along an axis a part starts and ends. */
function spanAlong(
    { placed }: World,
    origin: Vec3,
    axis: Vec3
): [number, number] {
    return spans.get([placed.id, origin, axis].join(), () =>
        spanOf(placed.body, origin, axis)
    );
}

function spanOf({ whole }: Body, origin: Vec3, axis: Vec3): [number, number] {
    const start = dot(origin, axis);
    let [from, to] = [Infinity, -Infinity];
    for (let i = 0; i < whole.length; i += 3) {
        const along =
            whole[i] * axis[0] +
            whole[i + 1] * axis[1] +
            whole[i + 2] * axis[2] -
            start;
        from = Math.min(from, along);
        to = Math.max(to, along);
    }
    return [from, to];
}

/** How close a line between two points comes to 0. */
function toCenter(a: Vec3, b: Vec3): number {
    const along = sub(b, a);
    const size = dot(along, along);
    const part = size ? Math.max(0, Math.min(1, -dot(a, along) / size)) : 0;
    return norm(add(a, scale(along, part)));
}

function isAroundCenter(corners: readonly Vec3[], axis: Vec3): boolean {
    const sides = corners.map((corner, k) =>
        dot(cross(corner, corners[(k + 1) % 3]), axis)
    );
    return (
        sides.every((side) => side > 1e-6) ||
        sides.every((side) => side < -1e-6)
    );
}
