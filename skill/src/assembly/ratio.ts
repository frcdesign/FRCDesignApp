import { type PartLibrary, PartsError } from "../library.ts";
import { dot, type Frame, norm, pointFrom, scale, sub } from "./frames.ts";
import { HOLDING_AMPS } from "./drives.ts";
import { gearPairFor, soldInPlaceOf } from "./gearing.ts";
import type { Assembly } from "./load.ts";
import { sizeOfAmount } from "./motion.ts";
import { partsNamed } from "./names.ts";
import {
    type Drive,
    type Driven,
    loadText,
    MOTORS,
    type MotorSpec,
    type Power,
    travelOf
} from "./power.ts";
import { MM_IN } from "./shapes.ts";
import { energyOf, type Spring } from "./springs.ts";
import { USUAL_AMPS } from "./strength.ts";
import { middleOf } from "./world.ts";

/** How much of what its motors give gets through its gears. Assumed. */
const EFFICIENCY = 0.8;
/** How many places along its travel to weigh something that moves at, and how many steps between two to time it by. */
const PLACES = 36;
const STEPS = 6;
/** Ratios are tried this far apart, each this many times the last. */
const FINER = 1.03;
/** As slow as this many times the fastest is about as good. */
const NEARLY_FASTEST = 1.1;
/** What to show, as times the fastest ratio. */
const SHOWN = [0.4, 0.6, 0.8, 1, 1.25, 1.6, 2.2];
const MOST_SWAPS = 6;
/** Of one part, so that there are other parts to choose from. */
const SWAPS_EACH = 2;
const GRAVITY = 9.81;

export interface RatioOptions {
    motor?: string;
    count?: string;
    amps?: string;
    seconds?: string;
}

type Numbers = Required<
    Pick<MotorSpec, "stallTorque" | "stallAmps" | "freeRpm">
>;

interface Motor {
    spec: Numbers;
    /** Radians it turns for each radian or meter of what it moves, or 1 where nothing's drawn yet. */
    turns: number;
}

/** What moving something takes, at even steps along its travel, in SI units. */
export interface Travel {
    /** How long a step is, in radians or meters. */
    step: number;
    /** What holds it back going up its travel. */
    loads: number[];
    inertias: number[];
}

/** One ratio, how long it takes if it can move at all, and what holding still takes. */
interface Tried {
    ratio: number;
    seconds: number | undefined;
    amps: number;
}

/** How long a mechanism takes at each ratio and what holding it takes, and what sold gears would change it. */
export function ratiosFor(
    assembly: Assembly,
    library: PartLibrary,
    power: Power,
    only: string | undefined,
    options: RatioOptions
) {
    const movers = power.driven.filter(
        ({ mover }) => only === undefined || isNamed(assembly, only, mover.id)
    );
    if (!movers.length) {
        throw new PartsError(
            only === undefined
                ? "Nothing in this file moves"
                : `${only} doesn't move by itself. These do: ${power.driven.map(({ mover }) => mover.id).join(", ")}`
        );
    }
    const amps = positive("--amps", options.amps) ?? USUAL_AMPS;
    const seconds = positive("--seconds", options.seconds);
    return {
        moves: movers.map((driven) =>
            ratiosOf(assembly, library, driven, amps, seconds, options)
        ),
        about: `Times are from standing still to standing still, the slower way, with ${amps} A motor limits and ${EFFICIENCY * 100}% of the motors' push getting through. More gearing holds with less heat but tops out sooner, and less gearing pushes less. Friction and the motors' own spin aren't counted, so leave some room. The choice is the person's: show them the rows, not only the fastest.`
    };
}

function isNamed(assembly: Assembly, name: string, id: string): boolean {
    return (
        name === id || partsNamed(assembly, name).some((part) => part.id === id)
    );
}

function ratiosOf(
    assembly: Assembly,
    library: PartLibrary,
    driven: Driven,
    amps: number,
    seconds: number | undefined,
    { motor: name, count }: RatioOptions
) {
    const { mover, drives, unknown, springs, unknownSprings } = driven;
    const { units } = assembly.file;
    const index = assembly.motion.movers.indexOf(mover);
    const travel = travelIn(assembly.whole ?? assembly, index, springs);
    const told = {
        part: mover.id,
        moves: mover.type,
        holdingTakes: loadText(driven, units),
        ...(unknownSprings.length && {
            notCounted: `Nothing says how hard ${unknownSprings.map(({ id }) => id).join(", ")} pulls. Give it a force`
        })
    };
    if (!travel) {
        return {
            ...told,
            notes: ["Give it a range or poses, which say how far it goes"]
        };
    }
    const isSlide = mover.type === "slide";
    const motors = name
        ? motorsNamed(name, count)
        : motorsOf(drives, isSlide ? 1000 : 1);
    if (!motors.length) {
        return {
            ...told,
            notes: [
                unknown.length
                    ? `Nothing says the reduction of ${unknown.join(", ")}. Give each a reduction in the file`
                    : drives.length
                      ? `Nothing gives all of the stall torque, stall amps and free speed of ${drives.map(({ motor }) => motor.part.id).join(", ")}`
                      : "No motor here drives it. Try one with --motor, such as --motor KRAKEN_X60"
            ]
        };
    }
    const holdsStill = !name && drives.some(({ spec }) => spec?.holdsStill);
    // By the first motor's
    const own = motors[0].turns;
    const at = (ratio: number): Tried => {
        const scaled = motors.map(({ spec, turns }) => ({
            spec,
            turns: (turns / own) * ratio
        }));
        return {
            ratio,
            seconds: secondsFor(travel, scaled, amps),
            amps: holdsStill ? 0 : ampsToHold(travel, scaled)
        };
    };
    const tried = triedFrom(travel, motors, own, amps).map(at);
    const moving = tried.filter((each) => each.seconds !== undefined);
    if (!moving.length) {
        return { ...told, notes: ["These motors can't move it at any ratio"] };
    }
    const fastest = moving.reduce((a, b) => (b.seconds! < a.seconds! ? b : a));
    const most = seconds ?? fastest.seconds! * NEARLY_FASTEST;
    const good = moving.filter(
        (each) => each.seconds! <= most && each.amps <= HOLDING_AMPS
    );
    const written = (ratio: number) =>
        isSlide
            ? {
                  [units === "in" ? "inchesPerTurn" : "mmPerTurn"]: round(
                      (2000 * Math.PI) / ratio / MM_IN[units],
                      3
                  )
              }
            : { reduction: round(ratio, 1) };
    const row = (each: Tried) => ({
        ...written(each.ratio),
        ...(each.seconds === undefined
            ? { cantMove: true }
            : { seconds: round(each.seconds) }),
        ampsToHold: round(each.amps, 1)
    });
    const isDrawn = !name;
    const wanted = good.length
        ? good.reduce((a, b) => (b.seconds! < a.seconds! ? b : a))
        : fastest;
    return {
        ...told,
        ...(isDrawn && { now: row(at(own)) }),
        fastest: row(fastest),
        ...(good.length
            ? {
                  [seconds ? "fastEnough" : "aboutAsFast"]: {
                      from: written(good[0].ratio),
                      to: written(good.at(-1)!.ratio)
                  }
              }
            : {
                  notes: [
                      seconds !== undefined && fastest.seconds! > seconds
                          ? `No ratio moves it in ${seconds} s. It needs more motor or less weight`
                          : "Every ratio that fast takes over 40 A to hold still. A spring or counterweight would help"
                  ]
              }),
        ratios: SHOWN.map((times) => row(at(fastest.ratio * times))),
        ...(isDrawn
            ? {
                  swaps: swapsFor(
                      assembly,
                      library,
                      drives,
                      own,
                      wanted.ratio,
                      good,
                      at,
                      row
                  )
              }
            : !isSlide && { stages: stagesFor(library, wanted.ratio) })
    };
}

/** One gear or sprocket at a time that's sold in place of its own, and brings it to a good ratio, the nearest first. */
function swapsFor(
    assembly: Assembly,
    library: PartLibrary,
    drives: readonly Drive[],
    own: number,
    wanted: number,
    good: readonly { ratio: number }[],
    at: (ratio: number) => Tried,
    row: (each: Tried) => object
) {
    if (!good.length) return [];
    const [least, most] = [good[0].ratio, good.at(-1)!.ratio];
    // One that only some motors turn would leave them turning at odds
    const shared = drives[0].steps.filter(({ parts }) =>
        drives.every(({ steps }) =>
            steps.some((each) => each.parts.join() === parts.join())
        )
    );
    const found = shared.flatMap(({ parts, teeth }) => {
        if (!teeth) return [];
        return parts.flatMap((id, i) =>
            soldInPlaceOf(library, partsNamed(assembly, id)[0]).map((count) => {
                const ratio = own * (i ? count / teeth[1] : teeth[0] / count);
                return {
                    id,
                    change: `${id} from ${teeth[i]}t to ${count}t`,
                    ratio
                };
            })
        );
    });
    return found
        .filter(({ ratio }) => ratio >= least && ratio <= most)
        .toSorted(
            (a, b) =>
                Math.abs(Math.log(a.ratio / wanted)) -
                Math.abs(Math.log(b.ratio / wanted))
        )
        .filter(
            ({ id }, i, all) =>
                all.slice(0, i).filter((each) => each.id === id).length <
                SWAPS_EACH
        )
        .slice(0, MOST_SWAPS)
        .map(({ change, ratio }) => ({ change, ...row(at(ratio)) }));
}

/** Sold gears that make a ratio in one to three stages, where nothing's drawn yet. */
function stagesFor(library: PartLibrary, ratio: number) {
    return [1, 2, 3].flatMap((stages) => {
        const each = ratio ** (1 / stages);
        let made = 1;
        const pairs: string[] = [];
        for (let left = stages; left > 0; left--) {
            const pair = gearPairFor(library, (ratio / made) ** (1 / left));
            if (!pair) return [];
            made *= pair[1] / pair[0];
            pairs.push(pair.join(":"));
        }
        // Far off where no pair goes that far in one stage
        return Math.abs(made / ratio - 1) > 0.1
            ? []
            : [
                  {
                      stages,
                      each: round(each),
                      gears: pairs,
                      makes: round(made, 1)
                  }
              ];
    });
}

function motorsOf(drives: readonly Drive[], perUnit: number): Motor[] {
    const motors = drives.flatMap(({ spec, turns }) => {
        const numbers = numbersOf(spec);
        return numbers ? [{ spec: numbers, turns: turns * perUnit }] : [];
    });
    // One that nothing's known of would make the rest look weak
    return motors.length === drives.length ? motors : [];
}

function numbersOf(spec: MotorSpec | undefined): Numbers | undefined {
    const { stallTorque, stallAmps, freeRpm } = spec ?? {};
    return stallTorque && stallAmps && freeRpm
        ? { stallTorque, stallAmps, freeRpm }
        : undefined;
}

function motorsNamed(name: string, count = "1"): Motor[] {
    const spec = numbersOf(MOTORS[name.toUpperCase()]);
    if (!spec) {
        throw new PartsError(
            `--motor is one of ${Object.keys(MOTORS).join(", ")}, not ${name}`
        );
    }
    return Array.from({ length: positive("--count", count)! }, () => ({
        spec,
        turns: 1
    }));
}

/** What moves along a mover's travel weighs and takes to speed up, by how its height and places change. */
export function travelIn(
    assembly: Assembly,
    index: number,
    springs: readonly Spring[] = []
): Travel | undefined {
    const span = travelOf(assembly, index);
    if (!span) return undefined;
    const mover = assembly.motion.movers[index];
    const step = (span[1] - span[0]) / PLACES;
    const isSlide = mover.type === "slide";
    // Radians or meters
    const size = (step * sizeOfAmount(mover)) / (isSlide ? 1000 : 1);
    const weighed = assembly.parts.flatMap(({ model }, i) => {
        if (!model.massGrams) return [];
        const [low, high] = model.geometry.bounds;
        return [
            {
                i,
                kg: model.massGrams / 1000,
                middle: middleOf(model.geometry.mesh),
                across: norm(sub(high, low)) / 1000
            }
        ];
    });
    const places = Array.from({ length: PLACES + 1 }, (_, k) => {
        const position = assembly.moveTo({
            [mover.id]: span[0] + k * step
        });
        if (!position) return undefined;
        const frames = assembly.framesAt(position);
        return {
            pull: springs.reduce(
                (sum, spring) => sum + energyOf(spring, position),
                0
            ),
            parts: weighed.map(({ i, middle }) => ({
                at: scale(pointFrom(frames[i], middle), 1 / 1000),
                frame: frames[i]
            }))
        };
    });
    const loads: number[] = [];
    const inertias: number[] = [];
    for (let k = 0; k < PLACES; k++) {
        const [from, to] = [places[k], places[k + 1]];
        // Somewhere a linkage can't go
        if (!from || !to) return undefined;
        let load = (to.pull - from.pull) / size;
        let inertia = 0;
        weighed.forEach(({ kg, across }, i) => {
            const [a, b] = [from.parts[i], to.parts[i]];
            const moved = sub(b.at, a.at);
            load += (kg * GRAVITY * moved[2]) / size;
            const turned = turnedBetween(a.frame, b.frame);
            // About its own middle, as a box as long as it is across
            inertia +=
                (kg * (dot(moved, moved) + (turned * across) ** 2 / 12)) /
                size ** 2;
        });
        loads.push(load);
        inertias.push(inertia);
    }
    return { step: size, loads, inertias };
}

/** How far a part turns between two places, in radians. */
function turnedBetween(a: Frame, b: Frame): number {
    const cos = (dot(a.x, b.x) + dot(a.y, b.y) + dot(a.z, b.z) - 1) / 2;
    return Math.acos(Math.min(1, Math.max(-1, cos)));
}

/** Ratios to try, from one that can hardly move it to one that takes far too long. */
function triedFrom(
    { step, loads }: Travel,
    motors: readonly Motor[],
    own: number,
    amps: number
): number[] {
    const far = step * loads.length;
    const push = motors.reduce(
        (sum, { spec, turns }) => sum + torqueAt(spec, 0, amps) * (turns / own),
        0
    );
    const most = Math.max(...loads.map(Math.abs));
    // Fast enough for a second at half of free speed, and what holds it
    const free = (motors[0].spec.freeRpm * 2 * Math.PI) / 60;
    const slowest = Math.max((10 * free) / far, (4 * most) / push);
    const least = Math.max(most / push / EFFICIENCY, slowest / 5000);
    const count = Math.ceil(Math.log(slowest / least) / Math.log(FINER));
    return Array.from({ length: count + 1 }, (_, i) => least * FINER ** i);
}

/** What a motor gives while it turns this fast, in newton meters, held to its limit. */
function torqueAt(spec: Numbers, speed: number, amps: number): number {
    const free = (spec.freeRpm * 2 * Math.PI) / 60;
    return (
        spec.stallTorque *
        Math.max(0, Math.min(amps / spec.stallAmps, 1 - speed / free))
    );
}

function ampsToHold({ loads }: Travel, motors: readonly Motor[]): number {
    const most = Math.max(...loads.map(Math.abs));
    const push = motors.reduce(
        (sum, { spec, turns }) => sum + spec.stallTorque * turns,
        0
    );
    return Math.max(
        ...motors.map(({ spec }) => (most / push) * spec.stallAmps)
    );
}

/** How long it takes to go all the way and stop, the slower of both ways, or nothing where it can't. */
export function secondsFor(
    travel: Travel,
    motors: readonly Motor[],
    amps: number
): number | undefined {
    const back = {
        step: travel.step,
        loads: travel.loads.map((load) => -load).toReversed(),
        inertias: travel.inertias.toReversed()
    };
    const ways = [travel, back].map((way) => secondsOneWay(way, motors, amps));
    const [up, down] = ways;
    return up === undefined || down === undefined
        ? undefined
        : Math.max(up, down);
}

/** As hard as its motors push until it has to brake, by the speed it can have at each place. */
function secondsOneWay(
    { step, loads, inertias }: Travel,
    motors: readonly Motor[],
    amps: number
): number | undefined {
    const push = (speed: number) =>
        motors.reduce(
            (sum, { spec, turns }) =>
                sum + torqueAt(spec, speed * turns, amps) * turns,
            0
        ) * EFFICIENCY;
    const small = step / STEPS;
    const count = loads.length * STEPS;
    const at = (list: readonly number[], i: number) =>
        list[Math.floor(i / STEPS)];
    const top = Math.min(
        ...motors.map(
            ({ spec, turns }) => (spec.freeRpm * 2 * Math.PI) / 60 / turns
        )
    );
    const speeds = [0];
    for (let i = 0; i < count; i++) {
        const speed = speeds[i];
        const over = (next: number) =>
            next ** 2 -
            speed ** 2 -
            (2 * small * (push(next) - at(loads, i))) / at(inertias, i);
        if (over(0) >= 0) return undefined;
        // By where each step ends, as one from standing still can go past top speed
        let [low, high] = [0, top];
        for (let k = 0; k < 30; k++) {
            const middle = (low + high) / 2;
            if (over(middle) > 0) high = middle;
            else low = middle;
        }
        speeds.push(low);
    }
    let braking = 0;
    let seconds = 0;
    const brake = push(0);
    for (let i = count - 1; i >= 0; i--) {
        const lost = (2 * small * (brake + at(loads, i))) / at(inertias, i);
        const before = Math.min(
            speeds[i],
            Math.sqrt(Math.max(0, braking ** 2 + lost))
        );
        const after = Math.min(speeds[i + 1], braking);
        if (before + after <= 0) return undefined;
        seconds += (2 * small) / (before + after);
        braking = before;
    }
    return seconds;
}

function positive(name: string, text?: string): number | undefined {
    if (text === undefined) return undefined;
    const value = Number(text);
    if (value > 0) return value;
    throw new PartsError(`${name} is a number, not ${text}`);
}

const round = (value: number, places = 2) => Number(value.toFixed(places));
