import { createHash } from "node:crypto";
import type { AssemblyFile } from "./file.ts";
import { type Frame, inverse, within } from "./frames.ts";
import type { Assembly } from "./load.ts";
import type { Finding, Report } from "./report.ts";

type Acceptance = NonNullable<AssemblyFile["accept"]>[number];

/**
 * Takes out what the file accepts, and what each assembly in it accepts of its own, but for when it's alone. Reports what
 * the file accepts that's no longer found or has changed since.
 */
export function accept(
    assembly: Assembly,
    findings: readonly Finding[]
): { kept: Finding[]; accepted: Report["accepted"] } {
    const { file, parts, assemblies } = assembly;
    const entryOf = new Map(parts.map(({ id, entry }) => [id, entry.id]));
    const own = (file.accept ?? []).map((each) => ({ each, folder: "" }));
    const inner = assemblies.flatMap(({ id, file: { accept } }) =>
        (accept ?? [])
            .filter(({ alone }) => !alone)
            .map((each) => ({ each, folder: `${id}/` }))
    );
    const isFor = (
        finding: Finding,
        { each, folder }: { each: Acceptance; folder: string }
    ) =>
        each.check === finding.check &&
        each.parts.length === finding.parts.length &&
        each.parts.every((name) =>
            finding.parts.some(
                (id) =>
                    id === folder + name || entryOf.get(id) === folder + name
            )
        );

    const kept: Finding[] = [];
    const accepted: Report["accepted"] = [];
    const used = new Set<Acceptance>();
    for (const found of findings) {
        const finding = needsState(found)
            ? { ...found, state: stateOf(assembly, found.parts) }
            : found;
        const matches = [...own, ...inner].filter((one) => isFor(finding, one));
        matches.forEach(({ each }) => used.add(each));
        const match = matches.find(
            ({ each: { state } }) =>
                (state === undefined && !needsState(finding)) ||
                state === stateOf(assembly, finding.parts)
        );
        if (match) {
            accepted.push({ ...finding, why: match.each.why });
            continue;
        }
        const [old] = matches;
        kept.push(
            old
                ? {
                      ...finding,
                      inFile: `${finding.inFile ? `${finding.inFile}. ` : ""}${
                          old.each.state === undefined
                              ? "Its accept needs this state"
                              : "Its parts have changed since it was accepted"
                      }: "${old.each.why}"`
                  }
                : finding
        );
    }
    for (const [i, { each }] of own.entries()) {
        if (used.has(each)) continue;
        kept.push({
            check: "accept",
            severity: "warning",
            parts: [],
            message: "A problem that was accepted is gone.",
            inFile: `accept lists ${each.check} for ${each.parts.join(" and ")}. Remove it`,
            changes: [{ folder: "", at: ["accept", i] }]
        });
    }
    return { kept, accepted };
}

/** Someone looked at these as they are, so a change asks again. */
function needsState({ check, severity }: Finding): boolean {
    return severity === "consideration" || check === "overlap";
}

/** A short name for what some parts are and how they sit to each other, wherever they are together. */
function stateOf({ parts, placed }: Assembly, ids: readonly string[]): string {
    const frames = placed("start");
    const entries = new Set(
        parts.filter(({ id }) => ids.includes(id)).map(({ entry }) => entry.id)
    );
    const named = parts.flatMap(({ entry, model, keyAsWritten }, i) =>
        entries.has(entry.id)
            ? [{ key: keyAsWritten ?? model.key, at: frames[i] }]
            : []
    );
    const [first] = named;
    const from = first && inverse(first.at);
    const seen = named.map(({ key, at }) => [
        key,
        ...numbers(within(from, at))
    ]);
    return createHash("sha256")
        .update(JSON.stringify(seen))
        .digest("hex")
        .slice(0, 8);
}

function numbers({ origin, x, z }: Frame): number[] {
    // Off center, since lengths people choose fall on a round number's edge, where the last digit tips them either way
    const steady = (value: number, size: number) =>
        Math.round(value * size + 0.1234);
    return [
        ...origin.map((value) => steady(value, 20)),
        ...[...x, ...z].map((value) => steady(value, 500))
    ];
}
