import { actsAs, actsOf, axisOf } from "./acts.ts";
import { changeTo, resized } from "./changes.ts";
import type { Point } from "./footprint.ts";
import { screwsOf } from "./mounts.ts";
import { edgeOf, holesOf, isInside, nearestTo } from "./outline.ts";
import { MM_IN } from "./shapes.ts";
import {
    cross,
    directionFrom,
    dot,
    type Frame,
    frame,
    inverse,
    norm,
    pointFrom,
    sub,
    type Vec3,
    within
} from "./frames.ts";
import type { Assembly } from "./load.ts";
import { type Finding, labelOf, listed } from "./report.ts";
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

/** The motors of parts that always have one, so it isn't a choice. */
export const OWN_MOTORS: Record<string, string | undefined> = {
    "blockSwerves/revMaxSwerve": "NEO_550",
    "motors/krakenX60": "KRAKEN_X60",
    "motors/krakenX44": "KRAKEN_X44",
    "motors/neoVortex": "NEO_VORTEX",
    "motors/neo20": "NEO_2_0",
    "motors/neo": "NEO",
    "motors/neo550": "NEO_550",
    "motors/falcon500V1V2": "FALCON_500_V1_V2",
    "motors/falcon500V3": "FALCON_500_V3",
    "motors/minion": "MINION",
    "motors/thriftyPulsar": "THRIFTY_PULSAR",
    "motors/redLine775": "RS_775",
    "motors/cim": "CIM"
};

export function isMotor(part: World["part"]): boolean {
    return (
        /^(blockMotors|motors)\//.test(part.model.part ?? "") ||
        actsAs(part, "motor") !== undefined
    );
}

/** Which motor one is, as the library names it. */
export function motorNamed({ model }: World["part"]): string | undefined {
    return model.choices?.motor ?? OWN_MOTORS[model.part ?? ""];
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
        const { origin, z } = axisOf(motor);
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
function isOnMotor(plate: World, motor: World): boolean {
    const at = axisOf(motor);
    if (!isAcross(plate, at.z)) return false;
    const [from, to] = spanAlong(plate, at.origin, at.z);
    return to >= 0 && from <= ON_MOTOR;
}

/** What's wrong where a plate a motor is on leaves part of the motor past its edge. */
function aroundMotor(motor: World, plate: World): Finding[] {
    const { entry, units } = plate.part.entry;
    if (!("shape" in entry) || entry.shape !== "plate") return [];
    // One that isn't the library's can stick out anywhere
    if (!isOnMotor(plate, motor) || actsOf(motor.part.entry)) return [];
    const mm = MM_IN[units];
    const { origin } = within(inverse(plate.at), motor.at);
    const center: Point = [origin[0] / mm, origin[1] / mm];
    // Its connectors and wires stick out toward +X, and past Y on some
    const [least, most] = motor.part.model.geometry.bounds;
    const radius = Math.min(-least[0], -least[1], most[1]) / mm;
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

export function isDrive({ entry, model }: World["part"]): boolean {
    const { entry: made } = entry;
    const role = actsOf(entry)?.as ?? "";
    const shape = "shape" in made ? made.shape : "";
    return (
        ["gear", "pulley", "sprocket"].includes(role) ||
        ["gear", "pulley", "hub"].includes(shape) ||
        /^(gears|pulleys|sprockets|customPulleys)\//.test(model.part ?? "")
    );
}

function isAcross({ at }: World, z: Vec3): boolean {
    return Math.abs(dot(at.z, z)) >= PARALLEL;
}

function isOnAxis(world: World, origin: Vec3, z: Vec3): boolean {
    const own = axisOf(world);
    const away = norm(cross(sub(own.origin, origin), z));
    return Math.abs(dot(own.z, z)) >= PARALLEL && away < ON_AXIS;
}

/** How far a motor's mounting holes are from its shaft. */
function mountsOf(motor: World): number[] {
    const { origin, z } = axisOf(motor);
    return motor.holes
        .map(({ start }) => norm(cross(sub(start, origin), z)))
        .filter((away) => away > ON_AXIS);
}

/** Whether it's a spacer on one of a motor's screws, against its face. */
function isBesideMotor(
    world: World,
    motor: World,
    mounts: readonly number[]
): boolean {
    const { origin, z } = axisOf(motor);
    const { holes: own } = world;
    const from = sub(world.at.origin, origin);
    const away = norm(cross(from, z));
    if (!own.length || !mounts.some((m) => Math.abs(m - away) < 1))
        return false;
    const [nearest] = spanAlong(world, origin, z);
    return Math.abs(nearest) < 1;
}

interface Sweep {
    /** How close to the axis it comes, and how far it goes. */
    least: number;
    most: number;
    /** Where it is along it. */
    from: number;
    to: number;
}

/** An axis in a part's own axes, which its triangles are in. */
function ownAxis({ at }: World, origin: Vec3, axis: Vec3): Frame {
    const own = inverse(at);
    return frame(pointFrom(own, origin), directionFrom(own, axis));
}

/** The room something takes up around an axis. */
function sweep(world: World, origin: Vec3, axis: Vec3): Sweep {
    const { triangles: t } = world.part.model.geometry.mesh;
    const { origin: o, x, y, z } = ownAxis(world, origin, axis);
    let [least, most, from, to] = [Infinity, 0, Infinity, -Infinity];
    // Each triangle seen along the axis, which is at 0
    const seen = new Float64Array(6);
    for (let i = 0; i < t.length; i += 9) {
        for (let k = 0; k < 3; k++) {
            const px = t[i + 3 * k] - o[0];
            const py = t[i + 3 * k + 1] - o[1];
            const pz = t[i + 3 * k + 2] - o[2];
            const along = px * z[0] + py * z[1] + pz * z[2];
            if (along < from) from = along;
            if (along > to) to = along;
            const across = px * x[0] + py * x[1] + pz * x[2];
            const up = px * y[0] + py * y[1] + pz * y[2];
            seen[2 * k] = across;
            seen[2 * k + 1] = up;
            most = Math.max(most, across * across + up * up);
        }
        if (least === 0) continue;
        let [isLeft, isRight] = [true, true];
        for (let k = 0; k < 6; k += 2) {
            const [ax, ay] = [seen[k], seen[k + 1]];
            const [bx, by] = [seen[(k + 2) % 6], seen[(k + 3) % 6]];
            least = Math.min(least, toCenter(ax, ay, bx, by));
            const side = ax * by - ay * bx;
            isLeft &&= side > 1e-6;
            isRight &&= side < -1e-6;
        }
        if (isLeft || isRight) least = 0;
    }
    return { least: Math.sqrt(least), most: Math.sqrt(most), from, to };
}

/** How far along an axis a part starts and ends. */
function spanAlong(world: World, origin: Vec3, axis: Vec3): [number, number] {
    const { triangles: t } = world.part.model.geometry.mesh;
    const { origin: o, z } = ownAxis(world, origin, axis);
    const start = dot(o, z);
    let [from, to] = [Infinity, -Infinity];
    for (let i = 0; i < t.length; i += 3) {
        const along = t[i] * z[0] + t[i + 1] * z[1] + t[i + 2] * z[2] - start;
        if (along < from) from = along;
        if (along > to) to = along;
    }
    return [from, to];
}

/** The square of how close a line between two points comes to 0. */
function toCenter(ax: number, ay: number, bx: number, by: number): number {
    const [dx, dy] = [bx - ax, by - ay];
    const size = dx * dx + dy * dy;
    const part = size
        ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / size))
        : 0;
    const [x, y] = [ax + dx * part, ay + dy * part];
    return x * x + y * y;
}
