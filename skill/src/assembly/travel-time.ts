/** How long a mechanism takes to go somewhere. A leaf: the viewer plays by it, and `ratio.ts` picks gearing by it. */

/** How much of what its motors give gets through its gears. Assumed. */
export const EFFICIENCY = 0.8;
/** What a motor's controller is taken to let through, in amps, as nothing says. */
export const USUAL_AMPS = 80;
/** How many steps to time each place along the way by. */
const STEPS = 6;

/** At 12 V, in newton meters, amps and turns a minute. */
export interface MotorNumbers {
    stallTorque: number;
    stallAmps: number;
    freeRpm: number;
}

export interface TimedMotor {
    spec: MotorNumbers;
    /** Radians it turns for each radian or meter of what it moves. */
    turns: number;
}

/** A short way along, in SI units, for a turn by its angle. */
export interface Stretch {
    far: number;
    /** What holds it back. */
    load: number;
    inertia: number;
}

/** What a motor gives while it turns this fast, in newton meters, held to its limit. */
export function torqueAt(
    spec: MotorNumbers,
    speed: number,
    amps: number
): number {
    return (
        spec.stallTorque *
        Math.max(
            0,
            Math.min(amps / spec.stallAmps, 1 - speed / freeSpeed(spec))
        )
    );
}

/**
 * When it's at the end of each stretch, in seconds, from standing still to standing still. It goes as hard as its motors
 * push until it has to brake. Nothing where they can't move it.
 */
export function timesAlong(
    stretches: readonly Stretch[],
    motors: readonly TimedMotor[],
    amps: number
): number[] | undefined {
    const push = (speed: number) =>
        motors.reduce(
            (sum, { spec, turns }) =>
                sum + torqueAt(spec, speed * turns, amps) * turns,
            0
        ) * EFFICIENCY;
    const top = Math.min(
        ...motors.map(({ spec, turns }) => freeSpeed(spec) / turns)
    );
    const steps = stretches.flatMap(({ far, load, inertia }) =>
        Array.from({ length: STEPS }, () => ({
            small: far / STEPS,
            load,
            inertia
        }))
    );
    const speeds = [0];
    for (const [i, { small, load, inertia }] of steps.entries()) {
        const speed = speeds[i];
        const over = (next: number) =>
            next ** 2 -
            speed ** 2 -
            (2 * small * (push(next) - load)) / inertia;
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
    const brake = push(0);
    const taken: number[] = [];
    let braking = 0;
    for (let i = steps.length - 1; i >= 0; i--) {
        const { small, load, inertia } = steps[i];
        const lost = (2 * small * (brake + load)) / inertia;
        const before = Math.min(
            speeds[i],
            Math.sqrt(Math.max(0, braking ** 2 + lost))
        );
        const after = Math.min(speeds[i + 1], braking);
        if (before + after <= 0) return undefined;
        taken[i] = (2 * small) / (before + after);
        braking = before;
    }
    let seconds = 0;
    return taken.flatMap((each, i) => {
        seconds += each;
        return (i + 1) % STEPS ? [] : [seconds];
    });
}

/** In radians a second. */
function freeSpeed({ freeRpm }: MotorNumbers): number {
    return (freeRpm * 2 * Math.PI) / 60;
}
