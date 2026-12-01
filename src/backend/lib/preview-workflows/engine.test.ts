import { describe, expect, it } from "vitest";
import {
    queueEvent,
    retryDelay,
    type RunnerStep,
    type RunStore,
    runOnce,
    toMilliseconds
} from "./engine";

function memoryStore(): RunStore & { data: Map<string, unknown> } {
    const data = new Map<string, unknown>();
    return {
        data,
        get: <T>(key: string) =>
            Promise.resolve(data.get(key) as T | undefined),
        put: (key, value) => {
            data.set(key, structuredClone(value));
            return Promise.resolve();
        }
    };
}

describe("the Preview Workflow runner", () => {
    it("runs each step once, replaying its result on a later wake", async () => {
        const store = memoryStore();
        let calls = 0;
        const run = async (_: unknown, step: RunnerStep) => {
            const a = await step.do("a", () => Promise.resolve(++calls));
            await step.sleep("nap", "1 minute");
            const b = await step.do("b", () => Promise.resolve(a + 10));
            return b;
        };
        const first = await runOnce(run, {}, store, 0);
        expect(first).toEqual({
            kind: "suspended",
            wakeAt: 60_000,
            waiting: true
        });
        expect(await runOnce(run, {}, store, 30_000)).toMatchObject({
            kind: "suspended"
        });
        expect(await runOnce(run, {}, store, 60_000)).toEqual({
            kind: "complete",
            output: 11
        });
        expect(calls).toBe(1);
    });

    it("tells apart steps that share a name by their order", async () => {
        const store = memoryStore();
        const run = async (_: unknown, step: RunnerStep) => [
            await step.do("same", () => Promise.resolve(1)),
            await step.do("same", () => Promise.resolve(2))
        ];
        expect(await runOnce(run, {}, store, 0)).toEqual({
            kind: "complete",
            output: [1, 2]
        });
    });

    it("retries a failed step after its delay, then fails the run past its limit", async () => {
        const store = memoryStore();
        let attempts = 0;
        const run = async (_: unknown, step: RunnerStep) =>
            step.do(
                "flaky",
                {
                    retries: {
                        limit: 1,
                        delay: "5 seconds",
                        backoff: "constant"
                    }
                },
                () => {
                    attempts++;
                    return Promise.reject(new Error("boom"));
                }
            );
        expect(await runOnce(run, {}, store, 0)).toEqual({
            kind: "suspended",
            wakeAt: 5000,
            waiting: false
        });
        expect(await runOnce(run, {}, store, 1000)).toMatchObject({
            kind: "suspended"
        });
        expect(attempts).toBe(1);
        expect(await runOnce(run, {}, store, 5000)).toEqual({
            kind: "errored",
            error: { name: "Error", message: "boom" }
        });
        expect(attempts).toBe(2);
    });

    it("fails at once on a NonRetryableError, which the run may catch", async () => {
        const store = memoryStore();
        const run = async (_: unknown, step: RunnerStep) => {
            try {
                await step.do("final", () => {
                    const error = new Error("no");
                    error.name = "NonRetryableError";
                    return Promise.reject(error);
                });
            } catch (error) {
                return (error as Error).message;
            }
        };
        expect(await runOnce(run, {}, store, 0)).toEqual({
            kind: "complete",
            output: "no"
        });
    });

    it("keeps a run suspended even when its code catches the suspension", async () => {
        const store = memoryStore();
        let after = 0;
        const run = async (_: unknown, step: RunnerStep) => {
            try {
                await step.sleep("nap", 1000);
            } catch {
                // A Workflow that catches everything around a step
            }
            await step
                .do("after", () => Promise.resolve(++after))
                .catch(() => undefined);
            return "done";
        };
        expect(await runOnce(run, {}, store, 0)).toMatchObject({
            kind: "suspended",
            wakeAt: 1000
        });
        expect(after).toBe(0);
        expect(await runOnce(run, {}, store, 1000)).toEqual({
            kind: "complete",
            output: "done"
        });
        expect(after).toBe(1);
    });

    it("waits for an event, taking one sent before or after it asked", async () => {
        const store = memoryStore();
        const run = async (_: unknown, step: RunnerStep) =>
            (
                await step.waitForEvent("approval", {
                    type: "approve",
                    timeout: "1 hour"
                })
            ).payload;
        expect(await runOnce(run, {}, store, 0)).toEqual({
            kind: "suspended",
            wakeAt: 3_600_000,
            waiting: true
        });
        await queueEvent(store, { type: "other", payload: 1 }, 10);
        await queueEvent(store, { type: "approve", payload: "yes" }, 20);
        expect(await runOnce(run, {}, store, 30)).toEqual({
            kind: "complete",
            output: "yes"
        });
    });

    it("times out an event that never comes", async () => {
        const store = memoryStore();
        const run = async (_: unknown, step: RunnerStep) =>
            step.waitForEvent("approval", { type: "approve", timeout: 100 });
        await runOnce(run, {}, store, 0);
        expect(await runOnce(run, {}, store, 100)).toMatchObject({
            kind: "errored"
        });
    });

    it("sleeps until a timestamp", async () => {
        const store = memoryStore();
        const run = async (_: unknown, step: RunnerStep) => {
            await step.sleepUntil("later", new Date(5000));
            return "woke";
        };
        expect(await runOnce(run, {}, store, 0)).toMatchObject({
            wakeAt: 5000
        });
        expect(await runOnce(run, {}, store, 5000)).toEqual({
            kind: "complete",
            output: "woke"
        });
    });

    it("reads durations and backoff curves as Cloudflare does", () => {
        expect(toMilliseconds("2 seconds")).toBe(2000);
        expect(toMilliseconds("1 minute")).toBe(60_000);
        expect(toMilliseconds(250)).toBe(250);
        expect(() => toMilliseconds("soon")).toThrow();
        const error = new Error("x");
        expect(
            retryDelay(
                { limit: 3, delay: 100, backoff: "exponential" },
                3,
                error
            )
        ).toBe(400);
        expect(
            retryDelay({ limit: 3, delay: 100, backoff: "linear" }, 3, error)
        ).toBe(300);
        expect(
            retryDelay(
                {
                    limit: 3,
                    delay: ({ ctx }) => `${ctx.attempt} seconds`,
                    backoff: "constant"
                },
                2,
                error
            )
        ).toBe(2000);
    });
});
