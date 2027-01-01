import { existsSync, readFileSync, writeFileSync } from "node:fs";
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

/** All but its overlaps, which are each okayed by name. */
export function countsOf(found: readonly [string, Finding[]][]): Counts {
    return Object.fromEntries(
        found
            .filter(([kind]) => kind !== "overlap")
            .map(([kind, findings]) => [kind, findings.length])
    );
}

/** Two parts that overlap, as `A | B`, and by how much when someone looked, in inches. */
type Pairs = Record<string, number>;

/** Deeper than it was by this much is worth another look, in inches. Less can be how finely a part is drawn. */
const DEEPER = 0.03;

/** A library robot's `overlaps.json`: each of its overlaps, in one of these. */
export interface Overlaps {
    /** The ones someone looked at and left, by why. */
    okayed: Record<string, Pairs>;
    /** The ones from before each had to be, which may only be taken out. */
    toReview?: Pairs;
}

export function overlapsOf(id: string): Overlaps {
    const path = overlapsPath(id);
    if (!existsSync(path)) return { okayed: {} };
    return JSON.parse(readFileSync(path, "utf-8")) as Overlaps;
}

export function pairOf({ parts }: Finding): string {
    return [...parts].sort().join(" | ");
}

/** How far two parts go into each other, in inches. */
export function inchesOf({ byMm = 0 }: Finding): number {
    return Math.round((byMm / 25.4) * 1000) / 1000;
}

/** What's wrong with a robot's list: overlaps it doesn't have, or that got deeper, and those that are gone. */
export function notOkayed(
    { okayed, toReview = {} }: Overlaps,
    found: readonly [string, Finding[]][]
): { overlaps: Finding[]; gone: string[] } {
    const listed = new Map(
        [...Object.values(okayed), toReview].flatMap((pairs) =>
            Object.entries(pairs)
        )
    );
    const overlaps = new Map(found).get("overlap") ?? [];
    const names = new Set(overlaps.map(pairOf));
    return {
        overlaps: overlaps.filter(
            (finding) =>
                inchesOf(finding) >
                (listed.get(pairOf(finding)) ?? -Infinity) + DEEPER
        ),
        gone: [...listed.keys()].filter((pair) => !names.has(pair))
    };
}

/** Takes the ones that are gone out of a robot's list. A new or deeper one has to be okayed by hand. */
export function dropGone(id: string, gone: readonly string[]): void {
    const { okayed, toReview = {} } = overlapsOf(id);
    const kept = (pairs: Pairs) =>
        Object.fromEntries(
            Object.entries(pairs).filter(([pair]) => !gone.includes(pair))
        );
    const reasons = Object.entries(okayed)
        .map(([why, pairs]) => [why, kept(pairs)] as const)
        .filter(([, pairs]) => Object.keys(pairs).length);
    const left = kept(toReview);
    const overlaps: Overlaps = {
        okayed: Object.fromEntries(reasons),
        ...(Object.keys(left).length && { toReview: left })
    };
    writeFileSync(
        overlapsPath(id),
        `${JSON.stringify(overlaps, undefined, 4)}\n`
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

function overlapsPath(id: string): string {
    return resolve(import.meta.dirname, "../robots", id, "overlaps.json");
}
