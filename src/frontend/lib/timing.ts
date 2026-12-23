/**
 * How long people wait, sent to `/api/timing`. Reporting is never waited on,
 * and a report that fails is dropped.
 */
import {
    ClientTiming,
    type TimingIn,
    TimingOutcome
} from "@backend/features/performance/contract";
import { apiPost } from "./api-client";
import { isEmulatingOnshape } from "./onshape-params";

function report(
    timing: ClientTiming,
    outcome: `${TimingOutcome}`,
    startedAt: number
): void {
    // The emulated Onshape answers at once, which says nothing of real waits.
    if (isEmulatingOnshape()) return;
    const durationMs = Math.round(performance.now() - startedAt);
    void apiPost("/timing", {
        body: {
            timing,
            outcome: outcome as TimingOutcome,
            durationMs
        } satisfies TimingIn
    }).catch(() => undefined);
}

/** Reports how long `work` took. */
export async function timed<T>(
    timing: ClientTiming,
    work: () => Promise<T>
): Promise<T> {
    const startedAt = performance.now();
    try {
        const result = await work();
        report(timing, TimingOutcome.SUCCESS, startedAt);
        return result;
    } catch (error) {
        report(timing, TimingOutcome.FAILED, startedAt);
        throw error;
    }
}

interface TimedRun {
    timing: ClientTiming;
    startedAt: number;
}

/** The runs started here and still going, by job id. */
const runs = new Map<string, TimedRun>();

/** Starts a run in a workflow, timed until {@link reportRun} says how it went. */
export async function timedRun<T extends { jobId?: string }>(
    timing: ClientTiming,
    start: () => Promise<T>
): Promise<T> {
    const startedAt = performance.now();
    try {
        const status = await start();
        if (status.jobId) runs.set(status.jobId, { timing, startedAt });
        return status;
    } catch (error) {
        report(timing, TimingOutcome.FAILED, startedAt);
        throw error;
    }
}

/** Reports a finished run, once, and only where it was started. */
export function reportRun(
    jobId: string | undefined,
    outcome: `${TimingOutcome}`
): void {
    const run = jobId ? runs.get(jobId) : undefined;
    if (!jobId || !run) return;
    runs.delete(jobId);
    report(run.timing, outcome, run.startedAt);
}

let isLaunching = false;

/** Onshape opened the app into a library. */
export function startLaunch(): void {
    isLaunching = true;
}

/** The library shows its parts. Timed from the page's navigation, so the redirect through `/init` counts. */
export function finishLaunch(): void {
    if (!isLaunching) return;
    isLaunching = false;
    report(ClientTiming.LAUNCH, TimingOutcome.SUCCESS, 0);
}
