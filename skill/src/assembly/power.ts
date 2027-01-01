import { actsAs, axisOf, boundsOnAxis } from "./acts.ts";
import type { Units } from "./file.ts";
import {
    add,
    dot,
    type Frame,
    norm,
    scale,
    sub,
    type Vec3,
    within
} from "./frames.ts";
import { Groups } from "./groups.ts";
import type { Assembly, Part } from "./load.ts";
import { type Mover, type Position, sizeOfAmount } from "./motion.ts";
import { isDrive, isMotor, motorNamed, SHAFT } from "./motors.ts";
import { gearOf, isWheel, partsNamed } from "./names.ts";
import { labelOf } from "./report.ts";
import {
    energyOf,
    isForceKnown,
    type Spring,
    springsMoved
} from "./springs.ts";
import { ropePassed } from "./rope-path.ts";
import { type RunPart, teethOf } from "./runs.ts";
import { isShaft, shaftSize, turnedBy } from "./shaft-slide.ts";
import { MM_IN } from "./shapes.ts";
import {
    besideAxis,
    isSame,
    middleOf,
    near,
    PARALLEL,
    type World
} from "./world.ts";

/** At 12 V, in newton meters, amps and turns a minute. A team's own can be missing any. */
export interface MotorSpec {
    stallTorque?: number;
    stallAmps?: number;
    freeRpm?: number;
    /** Whether it stays where it is without power. */
    holdsStill?: boolean;
}

/** By the library's names for them, from WPILib's DCMotor, REV's page for the NEO 2.0, The Thrifty Bot's for the Pulsar and AndyMark's for the 775. */
export const MOTORS: Record<string, MotorSpec> = {
    KRAKEN_X60: { stallTorque: 7.09, stallAmps: 366, freeRpm: 6000 },
    KRAKEN_X44: { stallTorque: 4.11, stallAmps: 279, freeRpm: 7758 },
    FALCON_500_V1_V2: { stallTorque: 4.69, stallAmps: 257, freeRpm: 6380 },
    FALCON_500_V3: { stallTorque: 4.69, stallAmps: 257, freeRpm: 6380 },
    NEO: { stallTorque: 2.6, stallAmps: 105, freeRpm: 5676 },
    NEO_1_0: { stallTorque: 2.6, stallAmps: 105, freeRpm: 5676 },
    NEO_2_0: { stallTorque: 3.75, stallAmps: 150, freeRpm: 5676 },
    NEO_550: { stallTorque: 0.97, stallAmps: 100, freeRpm: 11000 },
    NEO_VORTEX: { stallTorque: 3.6, stallAmps: 211, freeRpm: 6784 },
    THRIFTY_PULSAR: { stallTorque: 3.1, stallAmps: 189, freeRpm: 7500 },
    MINION: { stallTorque: 3.17, stallAmps: 212, freeRpm: 7704 },
    RS_775: { stallTorque: 0.7, stallAmps: 130, freeRpm: 21020 },
    CIM: { stallTorque: 2.42, stallAmps: 133, freeRpm: 5310 }
};

const GRAVITY = 9.81;
const IN_LB = 0.112985;
const LB_FORCE = 4.44822;
/** How far off one line two things that turn together can be, in millimeters. */
const SAME_AXIS = 0.5;
/** How far past a shaft's end an encoder on it can be, in millimeters. */
const AT_END = 40;
/** How far gears can be from their ideal spacing and still be meant to mesh, in millimeters. */
const NEARLY_MESHED = 1;
/** How much of a slide's travel a belt has to go past a pulley by to turn it. */
const LEAST_PASSED = 0.01;
/** How many places along its travel to weigh something that moves at. */
const PLACES = 16;

/** What a motor gives, from the library's name for it or what its file says. */
export function specOf(part: Part): MotorSpec | undefined {
    const acts = actsAs(part, "motor");
    if (!acts) return MOTORS[motorNamed(part) ?? ""];
    const { stallTorqueNm, stallTorqueInLb, stallAmps, peakWatts } = acts;
    const torque =
        stallTorqueNm ?? (stallTorqueInLb && stallTorqueInLb * IN_LB);
    // It gives the most at half of both
    const rest = peakWatts && (4 * peakWatts * 60) / (2 * Math.PI);
    return {
        stallTorque: torque ?? (rest && acts.freeRpm && rest / acts.freeRpm),
        stallAmps,
        freeRpm: acts.freeRpm ?? (rest && torque && rest / torque),
        holdsStill: acts.holdsStill
    };
}

/** Two rotors that drive each other. One turn of `from` is `ratio` turns of `to`, by size alone. */
export interface Link {
    from: string;
    to: string;
    ratio: number;
    /** The parts that meet, `from`'s first, and their teeth. */
    parts: [string, string];
    teeth?: [number, number];
    /** Only by a belt with two ends: 1 where both turn counterclockwise about their own axes, or a slide goes forward. */
    way?: 1 | -1;
}

/** How a motor turns something: each pair that meets on the way, from the motor on. */
export interface Drive {
    motor: World;
    spec?: MotorSpec;
    /** How far it turns, in radians, for each radian or millimeter what it moves goes. */
    turns: number;
    steps: Link[];
}

/** Something that moves, and what moves it. */
export interface Driven {
    mover: Mover;
    /** All that goes along with it. */
    carried: Part[];
    drives: Drive[];
    /**
     * The most it takes to hold still, against its weight and the springs whose force is known, in newton meters for a turn
     * and newtons for a slide.
     */
    load: number;
    /** The same, without those springs. */
    weight: number;
    springs: Spring[];
    /** The springs that nothing says the force of. */
    unknownSprings: Spring[];
    /** How much of its motors' stall torque holding it up takes. */
    share?: number;
    /** Gearboxes on the way whose reduction the file doesn't give. */
    unknown: string[];
}

/** How everything in an assembly that turns is joined, by meshing gears, belts, chains and gearboxes. */
export class Power {
    private readonly groups = new Groups<string>();
    /** Everything that meets. */
    readonly links: Link[] = [];
    private readonly byId: Map<string, World>;
    private readonly motors: World[];
    private readonly gearboxes: World[];
    readonly driven: Driven[];

    constructor(
        private readonly assembly: Assembly,
        private readonly worlds: readonly World[],
        welds: readonly (readonly string[])[]
    ) {
        this.byId = new Map(worlds.map((world) => [world.part.id, world]));
        this.motors = worlds.filter(({ part }) => isMotor(part));
        this.gearboxes = worlds.filter(({ part }) => isGearbox(part));
        this.joinShafts(welds);
        this.joinGearboxes();
        this.meshGears();
        this.linkRuns();
        this.driven = this.findDriven(welds);
    }

    /** Everything that turns together with something, by its id or a mover's `moverNode`. */
    rotorOf(id: string): ReadonlySet<string> {
        return this.groups.of(id);
    }

    /** Whether a motor turns a part by what it meets, not through the shaft it's on. */
    isDrivenThrough(id: string, shaft: string): boolean {
        const own = this.groups.of(shaft);
        return this.links.some((link) =>
            [link, reversed(link)].some(
                ({ to, from, parts }) =>
                    parts[1] === id &&
                    this.groups.of(to) === own &&
                    this.groups.of(from) !== own &&
                    this.drivesOf(from, shaft).length > 0
            )
        );
    }

    /** The motors and gearboxes straight on a shaft, and how far along it each is. */
    turningOn(shaft: World): { part: Part; at: number }[] {
        const { origin, z } = axisOf(shaft);
        const own = this.groups.of(shaft.part.id);
        return [...this.gearboxes, ...this.motors]
            .filter(({ part }) => own.has(part.id))
            .map(({ part, at }) => ({
                part,
                at: dot(sub(at.origin, origin), z)
            }));
    }

    /** Whether something meets what a mover turns by, even if no motor here turns that. */
    isLinked({ id }: Mover): boolean {
        const own = this.groups.of(moverNode(id));
        return (
            own.size > 1 ||
            this.links.some(
                ({ from, to }) =>
                    this.groups.of(from) === own || this.groups.of(to) === own
            )
        );
    }

    /** What motors turn a rotor by, without going through `without`. */
    drivesOf(rotor: string, without?: string): Drive[] {
        const reached = this.reachedFrom(rotor, without);
        return this.motors.flatMap((motor) => {
            const found = reached.get(this.groups.of(motor.part.id));
            return found ? [{ motor, spec: specOf(motor.part), ...found }] : [];
        });
    }

    /** How many times what an encoder is on the end of turns, as a mover turns once. */
    encoderTurns({ id }: Mover, encoder: World): number | undefined {
        const shaft = this.worlds.find((each) => {
            if (!isShaft(each) || !isCoaxial(each, encoder)) return false;
            const { at, long } = shaftSize(each);
            const along = dot(sub(encoder.at.origin, at.origin), at.z);
            return along > -AT_END && along < long + AT_END;
        });
        return (
            shaft &&
            this.reachedFrom(moverNode(id)).get(this.groups.of(shaft.part.id))
                ?.turns
        );
    }

    /** Every rotor that turns with one, how many times for each of its turns, and what meets on the way. */
    private reachedFrom(
        rotor: string,
        without?: string
    ): Map<Set<string>, Pick<Drive, "turns" | "steps">> {
        const apart = without && this.groups.of(without);
        const seen = new Map([
            [this.groups.of(rotor), { turns: 1, steps: [] as Link[] }]
        ]);
        for (const [group, { turns, steps }] of seen) {
            for (const link of this.links) {
                for (const each of [link, reversed(link)]) {
                    if (this.groups.of(each.to) !== group) continue;
                    const next = this.groups.of(each.from);
                    if (seen.has(next) || next === apart) continue;
                    // On from a rotor by its own turns: `from` turns 1 / ratio for each of `to`'s
                    seen.set(next, {
                        turns: turns / each.ratio,
                        steps: [each, ...steps]
                    });
                }
            }
        }
        return seen;
    }

    /** The rotors a motor turns last, with nothing after them, and how many times it turns for each of theirs. */
    endsOf(motor: World): { parts: World[]; turns: number }[] {
        const start = this.groups.of(motor.part.id);
        const seen = new Map([[start, 1]]);
        const ends: { parts: World[]; turns: number }[] = [];
        for (const [group, turns] of seen) {
            let isEnd = true;
            for (const link of this.links) {
                for (const each of [link, reversed(link)]) {
                    if (this.groups.of(each.from) !== group) continue;
                    const next = this.groups.of(each.to);
                    if (seen.has(next)) continue;
                    isEnd = false;
                    seen.set(next, turns / each.ratio);
                }
            }
            const parts = [...group].flatMap((id) => this.byId.get(id) ?? []);
            const isRolling = parts.some(({ part }) => isWheel(part));
            if ((isEnd || isRolling) && group !== start) {
                ends.push({ parts, turns });
            }
        }
        return ends;
    }

    private joinShafts(welds: readonly (readonly string[])[]): void {
        const onShaft = new Set<string>();
        for (const shaft of this.worlds.filter(isShaft)) {
            for (const { part } of turnedBy(shaft, this.worlds, TURNERS)) {
                this.groups.join([shaft.part.id, part.id]);
                onShaft.add(part.id);
            }
        }
        for (const pair of welds) {
            const [a, b] = pair.map((id) => this.byId.get(id)!);
            if (isTurner(a) && isTurner(b) && isCoaxial(a, b)) {
                this.groups.join(pair);
            }
        }
        for (const motor of this.motors) {
            for (const drive of this.worlds) {
                const { id } = drive.part;
                if (!isDrive(drive.part) || onShaft.has(id)) continue;
                const { origin, z } = axisOf(motor);
                const away = dot(sub(axisOf(drive).origin, origin), z);
                if (away < 0 || away > SHAFT || !isCoaxial(motor, drive)) {
                    continue;
                }
                this.groups.join([motor.part.id, id]);
            }
        }
    }

    /** A gearbox turns with what's on its output. What drives it is a motor on it. */
    private joinGearboxes(): void {
        for (const box of this.gearboxes) {
            const { id, entry } = box.part;
            for (const world of this.worlds) {
                const isOn =
                    world !== box &&
                    isTurner(world) &&
                    near(box, world) &&
                    isCoaxial(box, world);
                if (!isOn) continue;
                const isInput = isMotor(world.part);
                this.groups.join([isInput ? inputOf(id) : id, world.part.id]);
            }
            const { reduction } = entry.entry as { reduction?: number };
            if (reduction === undefined) continue;
            this.links.push({
                from: inputOf(id),
                to: id,
                ratio: 1 / reduction,
                parts: [id, id]
            });
        }
    }

    private meshGears(): void {
        const gears = this.worlds.flatMap((world) => {
            const gear = gearOf(world.part);
            return gear ? [{ ...gear, world }] : [];
        });
        gears.forEach((one, i) => {
            for (const other of gears.slice(i + 1)) {
                const [a, b] = [one.world, other.world];
                if (one.pitch !== other.pitch || !near(a, b)) continue;
                const [at, bAt] = [axisOf(a), axisOf(b)];
                if (Math.abs(dot(at.z, bAt.z)) < PARALLEL) continue;
                const [from, to] = spanAlong(a, a);
                const [start, end] = spanAlong(b, a);
                if (Math.min(to, end) - Math.max(from, start) < 0.5) continue;
                const away = sub(bAt.origin, at.origin);
                const apart = norm(sub(away, scale(at.z, dot(away, at.z))));
                const ideal =
                    ((one.spaced + other.spaced) / (2 * one.pitch)) * MM_IN.in;
                if (Math.abs(apart - ideal) > NEARLY_MESHED) continue;
                this.meet([a.part.id, b.part.id], [one.teeth, other.teeth]);
            }
        });
    }

    private linkRuns(): void {
        for (const each of this.assembly.runs) {
            const { run, around } = each;
            if (run.type !== "chain" && run.type !== "belt") continue;
            if (each.rope) {
                this.linkOpenBelt(each);
                continue;
            }
            const toothed = around.flatMap((each) => {
                const teeth = teethOf(each);
                return teeth ? [{ id: each.part.id, teeth }] : [];
            });
            const [first, ...others] = toothed;
            for (const { id, teeth } of others) {
                this.meet([first.id, id], [first.teeth, teeth]);
            }
        }
    }

    /** Links a belt's pulleys that don't move apart. What moves between two others takes up some of the belt. */
    private linkOpenBelt(run: RunPart): void {
        const { parts, places } = this.assembly;
        const firsts = new Map<number | undefined, number>();
        run.around.forEach((each, i) => {
            const { part } = each;
            const teeth = teethOf(each);
            const place = places[parts.indexOf(part)];
            if (!teeth || !place || !("joint" in place)) return;
            const { joint } = place;
            const first = firsts.get(joint);
            if (first === undefined) {
                firsts.set(joint, i);
                return;
            }
            const other = run.around[first];
            this.meet(
                [other.part.id, part.id],
                [teethOf(other)!, teeth],
                this.sideOf(run, first) === this.sideOf(run, i) ? 1 : -1
            );
        });
    }

    /** 1 where a belt with two ends goes counterclockwise about a pulley's own axis. */
    private sideOf({ rope, around }: RunPart, i: number): 1 | -1 {
        const world = this.byId.get(around[i].part.id)!;
        const { z } = within(world.at, rope!.inParts[i]);
        const facing = dot(z, axisOf(world).z) < 0 ? -1 : 1;
        return rope!.path.wheels[i].side === facing ? 1 : -1;
    }

    private meet(
        parts: [string, string],
        teeth: [number, number],
        way?: 1 | -1
    ): void {
        const [from, to] = parts;
        const ratio = teeth[0] / teeth[1];
        this.links.push({ from, to, ratio, parts, teeth, way });
    }

    private findDriven(welds: readonly (readonly string[])[]): Driven[] {
        const { assembly } = this;
        const { motion, parts } = assembly;
        const solved = new Set(motion.linkages.flatMap(({ solves }) => solves));
        return motion.movers.flatMap((mover, i): Driven[] => {
            if (mover.follows || solved.has(i)) return [];
            const still = assembly.moveTo({});
            const moved = [1, -1]
                .map((amount) => assembly.moveTo({ [mover.id]: amount }))
                .find(Boolean);
            if (!still || !moved) return [];
            const start = assembly.framesAt(still);
            const nudged = assembly.framesAt(moved);
            const carried = parts.filter(
                (_, k) => !isSame(start[k], nudged[k])
            );
            const ids = new Set(carried.map(({ id }) => id));
            const node = moverNode(mover.id);
            if (mover.type === "turn") this.joinTurn(node, i, ids, welds);
            else {
                this.linkSlide(node, ids);
                const by =
                    (moved.amounts[i] - still.amounts[i]) * sizeOfAmount(mover);
                this.linkOpenBelts(node, ids, [start, nudged], by);
            }
            const drives = this.drivesOf(node);
            const springs = springsMoved(assembly, still, moved);
            const known = springs.filter(isForceKnown);
            const { whole = assembly } = assembly;
            const weight = loadOf(whole, mover, i);
            const load = known.length ? loadOf(whole, mover, i, known) : weight;
            const torque = drives.reduce(
                (sum, { spec, turns }) =>
                    spec?.stallTorque ? sum + spec.stallTorque * turns : NaN,
                0
            );
            // A slide's is per millimeter, and its load in newtons
            const most = mover.type === "slide" ? torque * 1000 : torque;
            const unknown = drives.length ? [] : this.unknownFrom(node);
            return [
                {
                    mover,
                    carried,
                    drives,
                    load,
                    weight,
                    springs: known,
                    unknownSprings: springs.filter(
                        (each) => !isForceKnown(each)
                    ),
                    share: most > 0 ? load / most : undefined,
                    unknown
                }
            ];
        });
    }

    /** Joins an arm to what on it is driven from off it, or to a gearbox straight on its axis. */
    private joinTurn(
        node: string,
        mover: number,
        carried: ReadonlySet<string>,
        welds: readonly (readonly string[])[]
    ): void {
        const joint = this.assembly.motion.joints.find(
            (each) => each.mover === mover
        )!;
        const isOnAxis = (id: string) => {
            const world = this.byId.get(id);
            return (
                world !== undefined && isOnLine(world, joint.origin, joint.axis)
            );
        };
        // On a shaft that comes out of a gearbox or motor
        for (const id of carried) {
            const world = this.byId.get(id);
            if (!world || !isTurner(world) || !isOnAxis(id)) continue;
            const isTurned = [...this.gearboxes, ...this.motors].some(
                ({ part }) =>
                    !carried.has(part.id) && this.groups.of(id).has(part.id)
            );
            if (isTurned) this.groups.join([node, id]);
        }
        const others = this.links.flatMap(({ parts: [a, b] }) => [
            [a, b],
            [b, a]
        ]);
        for (const [own, other] of [
            ...others,
            ...welds.flatMap(([a, b]) => [
                [a, b],
                [b, a]
            ])
        ]) {
            const isDriven =
                carried.has(own) && !carried.has(other) && isOnAxis(own);
            if (!isDriven) continue;
            const isGeared = others.some(
                ([a, b]) => a !== b && a === own && b === other
            );
            const from = this.byId.get(other)!.part;
            // Welded, only to what turns it
            if (!isGeared && !isGearbox(from) && !isMotor(from)) continue;
            this.groups.join([node, isGeared ? own : other]);
        }
    }

    /** Links a lift to each sprocket or pulley of a run that's fixed to it. */
    private linkSlide(node: string, carried: ReadonlySet<string>): void {
        for (const { id, entry, run, around, pulleys } of this.assembly.runs) {
            if (run.type !== "chain" && run.type !== "belt") continue;
            const isPulled = (run.fixedTo ?? []).some((name) =>
                partsNamed(this.assembly, entry.folder + name).some((part) =>
                    carried.has(part.id)
                )
            );
            if (!isPulled || !pulleys) continue;
            around.forEach(({ part }, i) => {
                if (carried.has(part.id) || !teethOf(around[i])) return;
                this.links.push({
                    from: part.id,
                    to: node,
                    ratio: pulleys[i].radius,
                    parts: [part.id, id]
                });
            });
        }
    }

    /** Links a slide to each pulley that a belt with two ends goes past as it moves `by`, in millimeters. */
    private linkOpenBelts(
        node: string,
        carried: ReadonlySet<string>,
        [start, nudged]: readonly (readonly Frame[])[],
        by: number
    ): void {
        const { parts, runs } = this.assembly;
        for (const run of runs) {
            const { id, run: made, rope, around, band } = run;
            if (made.type !== "belt" || !rope) continue;
            const framesIn = (frames: readonly Frame[]) =>
                around.map(({ part }, i) =>
                    within(frames[parts.indexOf(part)], rope.inParts[i])
                );
            const passed = ropePassed(
                framesIn(start),
                framesIn(nudged),
                rope.path.wheels
            );
            around.forEach(({ part }, i) => {
                const teeth = teethOf(around[i]);
                if (!teeth || carried.has(part.id)) return;
                const share = passed[i] / by;
                if (Math.abs(share) < LEAST_PASSED) return;
                this.links.push({
                    from: part.id,
                    to: node,
                    ratio:
                        (teeth * band.pitch) / (2 * Math.PI) / Math.abs(share),
                    parts: [part.id, id],
                    way: this.sideOf(run, i) === Math.sign(share) ? 1 : -1
                });
            });
        }
    }

    /** Gearboxes that might drive something, but don't say by how much. */
    private unknownFrom(rotor: string): string[] {
        const seen = new Set([this.groups.of(rotor)]);
        for (const group of seen) {
            for (const { from, to } of this.links) {
                const [a, b] = [this.groups.of(from), this.groups.of(to)];
                if (a === group) seen.add(b);
                if (b === group) seen.add(a);
            }
        }
        return this.gearboxes
            .filter(
                ({ part: { id, entry } }) =>
                    !(entry.entry as { reduction?: number }).reduction &&
                    seen.has(this.groups.of(id))
            )
            .map(({ part }) => part.id);
    }
}

const TURNERS =
    /^(gears|pulleys|sprockets|customPulleys|wheels|rollerHardware|hubs)\//;

const inputOf = (id: string) => `${id}>in`;
export const moverNode = (id: string) => `${id}>moves`;

const reversed = ({ from, to, ratio, parts, teeth, way }: Link): Link => ({
    from: to,
    to: from,
    ratio: 1 / ratio,
    parts: [parts[1], parts[0]],
    ...(teeth && { teeth: [teeth[1], teeth[0]] }),
    way
});

export function isGearbox({ model, entry: { entry } }: Part): boolean {
    return (
        /^(blockPlanetaries|planetaries)\//.test(model.part ?? "") ||
        ("reduction" in entry && entry.reduction !== undefined)
    );
}

function isTurner(world: World): boolean {
    return (
        isShaft(world) ||
        isDrive(world.part) ||
        isMotor(world.part) ||
        isWheel(world.part)
    );
}

function isOnLine(world: World, origin: Vec3, axis: Vec3): boolean {
    const at = axisOf(world);
    const beside = besideAxis(
        { radius: 0, start: at.origin, end: add(at.origin, at.z) },
        origin,
        axis
    );
    return beside !== undefined && beside.offset < SAME_AXIS;
}

function isCoaxial(a: World, b: World): boolean {
    const { origin, z } = axisOf(a);
    return isOnLine(b, origin, z);
}

/** Where a part starts and ends along another's axis. */
function spanAlong(world: World, other: World): [number, number] {
    const at = axisOf(world);
    const { z, origin } = axisOf(other);
    const middle = dot(sub(at.origin, origin), z);
    const [low, high] = boundsOnAxis(world.part).map(
        (corner) => middle + corner[2] * Math.sign(dot(at.z, z))
    );
    return low < high ? [low, high] : [high, low];
}

/**
 * The most it takes to hold a mover still anywhere it goes, by how fast its weight rises and its springs stretch: newton
 * meters for a turn, and newtons for a slide. One that nothing says the travel of could go anywhere.
 */
function loadOf(
    assembly: Assembly,
    mover: Mover,
    index: number,
    springs: readonly Spring[] = []
): number {
    const travel = travelOf(assembly, index);
    const [from, to] = travel ?? (mover.type === "turn" ? [0, 360] : [0, 1]);
    const { parts } = assembly;
    const energyAt = (amount: number) => {
        const position = assembly.moveTo({ [mover.id]: amount });
        return position && weightAt(position) + pullAt(position);
    };
    const pullAt = (position: Position) =>
        springs.reduce((sum, each) => sum + energyOf(each, position), 0);
    const weightAt = (position: Position) =>
        assembly.framesAt(position).reduce((sum, at, i) => {
            const { massGrams = 0, geometry } = parts[i].model;
            if (!massGrams) return sum;
            const [x, y, z] = middleOf(geometry.mesh);
            const up = at.origin[2] + at.x[2] * x + at.y[2] * y + at.z[2] * z;
            return sum + ((massGrams / 1000) * GRAVITY * up) / 1000;
        }, 0);
    const step = (to - from) / PLACES;
    // Millimeters or radians
    const size = step * sizeOfAmount(mover);
    const energies = Array.from({ length: PLACES + 1 }, (_, i) =>
        energyAt(from + i * step)
    );
    const loads = energies.slice(1).flatMap((energy, i) => {
        const before = energies[i];
        return energy === undefined || before === undefined
            ? []
            : [Math.abs(energy - before) / size];
    });
    const most = Math.max(0, ...loads);
    return mover.type === "slide" ? most * 1000 : most;
}

/** How far a mover goes, where its range or poses say. */
export function travelOf(
    { motion, poses, positionIn }: Assembly,
    index: number
): [number, number] | undefined {
    const { range } = motion.movers[index];
    const amounts = poses.map((pose) => positionIn(pose).amounts[index]);
    const [from, to] = range ?? [Math.min(...amounts), Math.max(...amounts)];
    return to > from ? [from, to] : undefined;
}

/** A turn's or slide's load as people read it. */
export function loadText(
    { mover, load }: Pick<Driven, "mover" | "load">,
    units: Units
): string {
    if (mover.type === "slide") {
        return units === "in"
            ? `${Math.round(load / LB_FORCE)} lb`
            : `${Math.round(load)} N`;
    }
    return units === "in"
        ? `${Math.round(load / IN_LB)} in lb`
        : `${load.toFixed(1)} N m`;
}

const round = (value: number, places = 2) => Number(value.toFixed(places));

/** How each thing that moves or rolls is driven, with the numbers behind it. */
export function powerReport(
    assembly: Assembly,
    worlds: readonly World[],
    power: Power
) {
    const { units } = assembly.file;
    const turnsMovers = new Set<World>();
    const moves = power.driven.map((driven) => {
        const { mover, drives, share, unknown, carried } = driven;
        const { springs, unknownSprings, weight } = driven;
        drives.forEach(({ motor }) => turnsMovers.add(motor));
        const index = assembly.motion.movers.indexOf(mover);
        const travel = travelOf(assembly, index);
        const isSlide = mover.type === "slide";
        const unweighed = carried.filter(
            ({ model }) => model.massGrams === undefined
        );
        const [slowest] = drives
            .flatMap(({ spec, turns }) =>
                spec?.freeRpm ? [(spec.freeRpm * 2 * Math.PI) / 60 / turns] : []
            )
            .sort((a, b) => a - b);
        const far = travel && (travel[1] - travel[0]) * sizeOfAmount(mover);
        const notes = [
            ...(unknown.length
                ? [
                      `Nothing says the reduction of ${unknown.join(", ")}. Give each a reduction in the file`
                  ]
                : []),
            ...(!drives.length && !unknown.length
                ? ["No motor in this file drives it"]
                : []),
            ...(!isSlide && driven.load < 0.01
                ? [
                      "Its axis is upright in this file, so nothing here says what holding it up takes. Look in the file of the whole robot"
                  ]
                : []),
            ...(unknownSprings.length
                ? [
                      `Nothing says how hard ${unknownSprings.map(({ id }) => id).join(", ")} pulls, so it isn't counted. Give it a force`
                  ]
                : []),
            ...drives
                .filter(({ spec }) => !spec?.stallTorque)
                .map(
                    ({ motor }) =>
                        `Nothing says the stall torque of ${motor.part.id}, so whether it can move this isn't known`
                ),
            ...drives
                .filter(({ spec }) => spec?.holdsStill)
                .map(
                    ({ motor }) =>
                        `${motor.part.id} stays where it is without power, so holding still takes it no current`
                ),
            ...(unweighed.length
                ? [
                      `Its load leaves out ${unweighed.length} parts whose mass isn't known`
                  ]
                : [])
        ];
        return {
            part: mover.id,
            moves: mover.type,
            ...(travel && { travel: { from: travel[0], to: travel[1] } }),
            holdingTakes: loadText(driven, units),
            ...(springs.length && {
                withoutSprings: loadText({ mover, load: weight }, units),
                springs: springs.map(({ id }) => id)
            }),
            ...(share !== undefined && {
                shareOfStall: round(share, 3)
            }),
            motors: drives.map(({ motor, spec, turns, steps }) => ({
                part: motor.part.id,
                motor: motorNamed(motor.part) ?? motor.part.model.name,
                ...(isSlide
                    ? {
                          [units === "in" ? "inchesPerTurn" : "mmPerTurn"]:
                              round((2 * Math.PI) / turns / MM_IN[units], 3)
                      }
                    : { reduction: round(turns) }),
                steps: steps.map((each) => stepText(each)),
                ...(spec?.stallAmps &&
                    !spec.holdsStill &&
                    share !== undefined && {
                        ampsToHold: round(share * spec.stallAmps, 1)
                    })
            })),
            ...(far &&
                slowest && {
                    secondsAtFreeSpeed: round(far / slowest)
                }),
            ...(notes.length && { notes })
        };
    });
    const rolls = worlds
        .filter((each) => isMotor(each.part) && !turnsMovers.has(each))
        .map((motor) => {
            const spec = specOf(motor.part);
            return {
                part: motor.part.id,
                motor: motorNamed(motor.part) ?? motor.part.model.name,
                turns: distinct(
                    power.endsOf(motor).map(({ parts, turns }) => {
                        const wheels = parts.filter(({ part }) =>
                            isWheel(part)
                        );
                        const rpm = spec?.freeRpm && spec.freeRpm / turns;
                        const radius = Math.max(
                            0,
                            ...wheels.map(
                                ({ part }) => boundsOnAxis(part)[1][0]
                            )
                        );
                        const speed = rpm && (rpm / 60) * 2 * Math.PI * radius;
                        return {
                            parts: [
                                ...new Set(
                                    (wheels.length ? wheels : parts).map(
                                        ({ part }) => part.entry.id
                                    )
                                )
                            ],
                            reduction: round(turns),
                            ...(rpm && { freeRpm: Math.round(rpm) }),
                            ...(speed && {
                                surfaceSpeed:
                                    units === "in"
                                        ? `${(speed / MM_IN.in / 12).toFixed(1)} ft/s`
                                        : `${(speed / 1000).toFixed(1)} m/s`
                            })
                        };
                    })
                )
            };
        });
    return {
        moves,
        rolls,
        about: "Speeds are at 12 V with nothing slowing the motors, so real ones are lower: 80% is a usual guess. Loads are only what holding still takes, with no friction or acceleration."
    };
}

/** Each once, since the same roller can be on both sides. */
function distinct<T>(some: readonly T[]): T[] {
    return [
        ...new Map(some.map((each) => [JSON.stringify(each), each])).values()
    ];
}

function stepText({ parts: [from, to], teeth, ratio }: Link): string {
    if (teeth) {
        return `${labelOf(from)} (${teeth[0]}t) to ${labelOf(to)} (${teeth[1]}t)`;
    }
    return from === to
        ? `${labelOf(from)}, ${round(1 / ratio)}:1`
        : `${labelOf(from)} pulls ${labelOf(to)}`;
}
