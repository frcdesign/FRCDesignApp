import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { check } from "../skill/src/assembly/checks.ts";
import type { Assembly } from "../skill/src/assembly/load.ts";
import type { Finding } from "../skill/src/assembly/report.ts";

/** What these ask, a team's CAD doesn't say. */
const UNKNOWN_FROM_CAD = new Set(["shop", "defaults", "mass", "wiring"]);

/** How many of each check's findings a library robot has. */
export type Counts = Record<string, number>;

/** What the checks find on a library robot, by check, the most first. */
export function foundOn(robot: Assembly): [string, Finding[]][] {
    const { findings, guidance } = check(robot);
    const byCheck = Map.groupBy(
        [...findings, ...guidance].filter(
            (finding) => !UNKNOWN_FROM_CAD.has(finding.check)
        ),
        (finding) => finding.check
    );
    return [...byCheck].sort(([, a], [, b]) => b.length - a.length);
}

export function countsOf(found: readonly [string, Finding[]][]): Counts {
    return Object.fromEntries(
        found.map(([kind, findings]) => [kind, findings.length])
    );
}

/** The most of each a robot may have, which only goes down as its import and our checks get better. */
export function limitsOf(id: string): Counts {
    return JSON.parse(readFileSync(limitsPath(id), "utf-8")) as Counts;
}

export function saveLimits(id: string, counts: Counts): void {
    writeFileSync(limitsPath(id), `${JSON.stringify(counts, undefined, 4)}\n`);
}

/** Each check that finds more than it did, said in a line. */
export function overLimit(id: string, counts: Counts): string[] {
    const limits = limitsOf(id);
    return Object.entries(counts)
        .filter(([kind, count]) => count > (limits[kind] ?? 0))
        .map(
            ([kind, count]) => `${id}: ${kind} ${limits[kind] ?? 0} -> ${count}`
        );
}

function limitsPath(id: string): string {
    return resolve(import.meta.dirname, "../robots", id, "checks.json");
}
