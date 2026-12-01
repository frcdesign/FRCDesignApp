/**
 * Runs a Workflow's `run` in a Preview, where Cloudflare provisions no
 * Workflows of its own. Each wake replays `run` from the start: a finished
 * step returns what it returned before, and the first step that has to wait
 * suspends the run until a Durable Object alarm wakes it again.
 */

/** Where a run keeps what its steps did; a Durable Object's storage in a Preview. */
export interface RunStore {
    get<T>(key: string): Promise<T | undefined>;
    put(key: string, value: unknown): Promise<void>;
}

export type Duration = number | string;

interface RetryDelayInput {
    ctx: { attempt: number };
    error: Error;
}

export interface StepConfig {
    retries?: {
        limit: number;
        delay: Duration | ((input: RetryDelayInput) => Duration);
        backoff?: "constant" | "linear" | "exponential";
    };
    timeout?: Duration;
}

export interface ReceivedEvent {
    type: string;
    payload: unknown;
    timestamp: Date;
}

/** The steps the app's Workflows call, as Cloudflare's `WorkflowStep` has them. */
export interface RunnerStep {
    do<T>(name: string, callback: () => Promise<T>): Promise<T>;
    do<T>(
        name: string,
        config: StepConfig,
        callback: () => Promise<T>
    ): Promise<T>;
    sleep(name: string, duration: Duration): Promise<void>;
    sleepUntil(name: string, timestamp: Date | number): Promise<void>;
    waitForEvent(
        name: string,
        options: { type: string; timeout?: Duration }
    ): Promise<ReceivedEvent>;
}

export type RunOutcome =
    | { kind: "complete"; output: unknown }
    /** `waiting` on a sleep or an event; `retrying` after a failed step. */
    | { kind: "suspended"; wakeAt: number; waiting: boolean }
    | { kind: "errored"; error: { name: string; message: string } };

/** Cloudflare's defaults for a step given no config. */
const DEFAULT_RETRIES = {
    limit: 5,
    delay: 10_000,
    backoff: "exponential" as const
};
const DEFAULT_EVENT_TIMEOUT = 24 * 3600 * 1000;

const UNITS: Record<string, number> = {
    millisecond: 1,
    second: 1000,
    minute: 60_000,
    hour: 3_600_000,
    day: 86_400_000,
    week: 604_800_000
};

/** Milliseconds, from a number of them or a string such as `"10 seconds"`. */
export function toMilliseconds(duration: Duration): number {
    if (typeof duration === "number") return duration;
    const match = /^\s*(\d+(?:\.\d+)?)\s*([a-z]+?)s?\s*$/.exec(duration);
    const unit = match ? UNITS[match[2]] : undefined;
    if (!match || unit === undefined) {
        throw new Error(`Not a duration: ${duration}`);
    }
    return Number(match[1]) * unit;
}

/** The wait before retry `attempt` (from 1), as Cloudflare's backoff curves have it. */
export function retryDelay(
    retries: NonNullable<StepConfig["retries"]>,
    attempt: number,
    error: Error
): number {
    const base = toMilliseconds(
        typeof retries.delay === "function"
            ? retries.delay({ ctx: { attempt }, error })
            : retries.delay
    );
    switch (retries.backoff ?? "constant") {
        case "constant":
            return base;
        case "linear":
            return base * attempt;
        case "exponential":
            return base * 2 ** (attempt - 1);
    }
}

/** Thrown through `run` to stop it where it has to wait. */
class Suspend extends Error {
    constructor(
        readonly wakeAt: number,
        readonly waiting: boolean
    ) {
        super("Suspended");
    }
}

type StepRecord =
    | { state: "done"; value: unknown }
    | { state: "failed"; error: { name: string; message: string } }
    | { state: "retrying"; attempts: number; retryAt: number };

const EVENTS_KEY = "events";

/** Queues an event for the run's next `waitForEvent` of its type. */
export async function queueEvent(
    store: RunStore,
    event: { type: string; payload: unknown },
    now = Date.now()
): Promise<void> {
    const queued = (await store.get<QueuedEvent[]>(EVENTS_KEY)) ?? [];
    queued.push({ ...event, timestamp: now });
    await store.put(EVENTS_KEY, queued);
}

interface QueuedEvent {
    type: string;
    payload: unknown;
    timestamp: number;
}

function toErrorRecord(error: unknown): { name: string; message: string } {
    return error instanceof Error
        ? { name: error.name, message: error.message }
        : { name: "Error", message: String(error) };
}

function rebuildError(record: { name: string; message: string }): Error {
    const error = new Error(record.message);
    error.name = record.name;
    return error;
}

/**
 * One wake of a run: replays `run` until it finishes or a step has to wait.
 * A step called after the run suspended suspends too, so code that catches
 * the suspension can't move on past it.
 */
export async function runOnce<E>(
    run: (event: E, step: RunnerStep) => Promise<unknown>,
    event: E,
    store: RunStore,
    now = Date.now()
): Promise<RunOutcome> {
    const seen = new Map<string, number>();
    let suspended: Suspend | undefined;

    const keyOf = (name: string): string => {
        const count = seen.get(name) ?? 0;
        seen.set(name, count + 1);
        return `step:${name}:${count}`;
    };
    const suspend = (wakeAt: number, waiting: boolean): never => {
        suspended ??= new Suspend(wakeAt, waiting);
        if (wakeAt < suspended.wakeAt) suspended = new Suspend(wakeAt, waiting);
        throw suspended;
    };

    const doStep = async (
        name: string,
        configOrCallback: StepConfig | (() => Promise<unknown>),
        maybeCallback?: () => Promise<unknown>
    ): Promise<unknown> => {
        const key = keyOf(name);
        const config =
            typeof configOrCallback === "function" ? {} : configOrCallback;
        const callback =
            typeof configOrCallback === "function"
                ? configOrCallback
                : maybeCallback!;
        const record = await store.get<StepRecord>(key);
        if (record?.state === "done") return record.value;
        if (record?.state === "failed") throw rebuildError(record.error);
        if (suspended) suspend(suspended.wakeAt, suspended.waiting);
        if (record?.state === "retrying" && record.retryAt > now) {
            suspend(record.retryAt, false);
        }
        const attempts = record?.state === "retrying" ? record.attempts : 0;
        try {
            const value = await withTimeout(callback(), config.timeout);
            await store.put(key, { state: "done", value } satisfies StepRecord);
            return value;
        } catch (error) {
            if (error instanceof Suspend) throw error;
            const retries = config.retries ?? DEFAULT_RETRIES;
            const attempt = attempts + 1;
            const final =
                (error instanceof Error &&
                    error.name === "NonRetryableError") ||
                attempt > retries.limit;
            if (final) {
                const failed = toErrorRecord(error);
                await store.put(key, {
                    state: "failed",
                    error: failed
                } satisfies StepRecord);
                throw rebuildError(failed);
            }
            const retryAt =
                now +
                retryDelay(
                    retries,
                    attempt,
                    error instanceof Error ? error : new Error(String(error))
                );
            await store.put(key, {
                state: "retrying",
                attempts: attempt,
                retryAt
            } satisfies StepRecord);
            return suspend(retryAt, false);
        }
    };

    const waitUntil = async (key: string, at: () => number): Promise<void> => {
        let wakeAt = await store.get<number>(key);
        if (wakeAt === undefined) {
            if (suspended) suspend(suspended.wakeAt, suspended.waiting);
            wakeAt = at();
            await store.put(key, wakeAt);
        }
        if (wakeAt > now) suspend(wakeAt, true);
    };

    const step: RunnerStep = {
        do: doStep,
        sleep: (name, duration) =>
            waitUntil(keyOf(name), () => now + toMilliseconds(duration)),
        sleepUntil: (name, timestamp) =>
            waitUntil(keyOf(name), () =>
                timestamp instanceof Date ? timestamp.getTime() : timestamp
            ),
        waitForEvent: async (name, options) => {
            const key = keyOf(name);
            const received = await store.get<QueuedEvent>(key);
            if (received)
                return { ...received, timestamp: new Date(received.timestamp) };
            if (suspended) suspend(suspended.wakeAt, suspended.waiting);
            const queued = (await store.get<QueuedEvent[]>(EVENTS_KEY)) ?? [];
            const at = queued.findIndex((each) => each.type === options.type);
            if (at >= 0) {
                const [event] = queued.splice(at, 1);
                await store.put(EVENTS_KEY, queued);
                await store.put(key, event);
                return { ...event, timestamp: new Date(event.timestamp) };
            }
            const deadlineKey = `${key}:deadline`;
            let deadline = await store.get<number>(deadlineKey);
            if (deadline === undefined) {
                deadline =
                    now +
                    (options.timeout === undefined
                        ? DEFAULT_EVENT_TIMEOUT
                        : toMilliseconds(options.timeout));
                await store.put(deadlineKey, deadline);
            }
            if (deadline <= now) {
                throw new Error(
                    `Timed out waiting for a ${options.type} event`
                );
            }
            return suspend(deadline, true);
        }
    };

    try {
        const output = await run(event, step);
        if (suspended) return suspendedOutcome(suspended);
        return { kind: "complete", output };
    } catch (error) {
        if (suspended) return suspendedOutcome(suspended);
        return { kind: "errored", error: toErrorRecord(error) };
    }
}

function suspendedOutcome(suspended: Suspend): RunOutcome {
    return {
        kind: "suspended",
        wakeAt: suspended.wakeAt,
        waiting: suspended.waiting
    };
}

async function withTimeout<T>(
    work: Promise<T>,
    timeout?: Duration
): Promise<T> {
    if (timeout === undefined) return work;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const expired = new Promise<never>((_, reject) => {
        timer = setTimeout(
            () => reject(new Error("Step timed out")),
            toMilliseconds(timeout)
        );
    });
    try {
        return await Promise.race([work, expired]);
    } finally {
        clearTimeout(timer);
    }
}
