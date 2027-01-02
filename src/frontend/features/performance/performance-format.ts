/** How the performance page spells its measures. */
import {
    ClientTiming,
    type TimingDays
} from "@backend/features/performance/contract";
import { m } from "../../paraglide/messages";
import { formatBucket, Granularity } from "../dashboard/series";

/** "450 ms", then "2.3 s". */
export function formatDuration(ms: number): string {
    return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`;
}

export function formatCost(value: number): string {
    return value.toLocaleString("en-US", {
        style: "currency",
        currency: "USD"
    });
}

export function formatBytes(bytes: number): string {
    return `${(bytes / 1e9).toFixed(1)} GB`;
}

/** "Jan 2", for a "YYYY-MM-DD". */
export function formatDay(day: string): string {
    return formatBucket(day, Granularity.DAY);
}

export function windowLabel(days: TimingDays): string {
    return days === 1 ? m.performanceDay() : m.performanceDays({ days });
}

/** A {@link ClientTiming}'s name; a route's stays as it is. */
export function waitLabel(name: string): string {
    switch (name as ClientTiming) {
        case ClientTiming.LAUNCH:
            return m.performanceWaitLaunch();
        case ClientTiming.INSERT:
            return m.performanceWaitInsert();
        case ClientTiming.DERIVE:
            return m.performanceWaitDerive();
        case ClientTiming.AUTO_ASSEMBLY:
            return m.performanceWaitAutoAssembly();
        case ClientTiming.VERSION_PUSH:
            return m.performanceWaitVersionPush();
        case ClientTiming.VERSION_PULL:
            return m.performanceWaitVersionPull();
        default:
            return name;
    }
}
