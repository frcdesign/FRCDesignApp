import { readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { applyEdits, type JSONPath, modify } from "jsonc-parser";
import { findPart, type PartLibrary, PartsError } from "../library.ts";
import { options } from "../options.ts";
import { check } from "./checks.ts";
import type { Assembly, Loader } from "./load.ts";
import type { Change, Finding, Report } from "./report.ts";
import { MM_IN } from "./shapes.ts";

interface Edit {
    path: string;
    at: JSONPath;
    to: unknown;
    /** Whose problem it settles. */
    finding: Finding;
}

interface Fixed {
    file: string;
    /** The field that changed, as `parts.Arm.corner`. */
    field: string;
    /** What it is now, or nothing where it was taken out. */
    to?: unknown;
    message: string;
}

export interface FixReport extends Report {
    fixed: Fixed[];
    /** What it tried, but put back, since that made a new problem. */
    putBack: Fixed[];
}

/**
 * Makes each change that settles a problem and has one clear answer, in the file it belongs to, and puts back those that
 * cause a new one or don't settle it.
 */
export function fix(
    loader: Loader,
    library: PartLibrary,
    path: string
): FixReport {
    const assembly = loader.load(path);
    const before = check(assembly);
    const edits = editsFor(assembly, library, path, [
        ...before.findings,
        ...before.guidance
    ]);
    if (!edits.length) return { fixed: [], putBack: [], ...before };
    const originals = new Map(
        edits.map((edit) => [edit.path, readFileSync(edit.path, "utf8")])
    );
    const write = (kept: readonly Edit[]) => {
        for (const [file, text] of originals) {
            const own = kept.filter((edit) => edit.path === file);
            writeFileSync(file, changed(text, own));
        }
    };
    const known = new Set(before.findings.map(nameOf));
    let kept = edits;
    try {
        while (kept.length) {
            write(kept);
            const after = checked(loader, path);
            const worse = after?.findings.filter(
                (finding) => !known.has(nameOf(finding))
            );
            const left = new Set(
                [...(after?.findings ?? []), ...(after?.guidance ?? [])].map(
                    nameOf
                )
            );
            const failed = kept.filter(({ finding }) =>
                left.has(nameOf(finding))
            );
            if (after && !worse?.length && !failed.length) {
                return {
                    fixed: kept.map(told),
                    putBack: edits
                        .filter((edit) => !kept.includes(edit))
                        .map(told),
                    ...after
                };
            }
            const blamed = kept.filter(
                (edit) =>
                    failed.includes(edit) ||
                    worse?.some(({ parts }) =>
                        parts.some((id) => edit.finding.parts.includes(id))
                    )
            );
            // With nothing to blame it on, the last is as likely as any
            const worst = blamed.length ? blamed : kept.slice(-1);
            // Pockets change the most of a part, so they go before its smaller fixes
            const pockets = worst.filter(({ at }) => at.at(-1) === "lighten");
            const out = pockets.length ? pockets : worst;
            kept = kept.filter((edit) => !out.includes(edit));
        }
    } catch (error) {
        write([]);
        throw error;
    }
    write([]);
    return { fixed: [], putBack: edits.map(told), ...before };
}

function checked(loader: Loader, path: string): Report | undefined {
    try {
        return check(loader.load(path));
    } catch (error) {
        if (error instanceof PartsError) return undefined;
        throw error;
    }
}

export function nameOf({ check, parts, pose, inFile }: Finding): string {
    // Those have no parts to tell them apart by
    const own = check === "accept" ? inFile : undefined;
    // Fixing some of an entry's copies leaves the rest named apart
    const entries = parts.map((id) => id.replace(/#\d+$/, ""));
    return JSON.stringify([check, entries, pose, own]);
}

function told({ path, at, to, finding }: Edit): Fixed {
    return {
        file: basename(path),
        field: at.join("."),
        to,
        message: finding.message
    };
}

/** A file's text with only these fields changed, indented as it is. */
export function changed(
    text: string,
    edits: readonly { at: JSONPath; to?: unknown }[]
): string {
    // From the end of a list, so that taking one out doesn't move the rest
    const inOrder = [...edits].sort(
        (a, b) => Number(b.at.at(-1)) - Number(a.at.at(-1)) || 0
    );
    const [, indent] = /^\{\s*?\n( +)"/.exec(text) ?? [];
    const tabSize = indent?.length ?? 4;
    return inOrder.reduce(
        (left, { at, to }) =>
            applyEdits(
                left,
                modify(left, at, to, {
                    formattingOptions: { insertSpaces: true, tabSize }
                })
            ),
        text
    );
}

function editsFor(
    { assemblies }: Assembly,
    library: PartLibrary,
    path: string,
    findings: readonly Finding[]
): Edit[] {
    const files = new Map([
        ["", path],
        ...assemblies.map(({ id, path }) => [`${id}/`, path] as const)
    ]);
    const edits = new Map<string, Edit>();
    /** The most any of a part's screws needs, since they're all one length. */
    const longest = new Map<string, number>();
    for (const finding of findings) {
        for (const change of finding.changes ?? []) {
            const file = files.get(change.folder)!;
            const key = JSON.stringify([file, change.at]);
            let { to } = change;
            if (change.longerMm !== undefined) {
                const most = longest.get(key) ?? -Infinity;
                if (change.longerMm <= most) continue;
                longest.set(key, change.longerMm);
                to = lengthFor(library, file, change);
                if (to === undefined) continue;
            }
            // Two screws through one set of holes take the bigger
            const other = edits.get(key)?.to;
            if (typeof to === "number" && Number(other) > to) continue;
            edits.set(key, { path: file, at: change.at, to, finding });
        }
    }
    return [...edits.values()];
}

/** The shortest length a screw is sold in that's this much longer than its own. */
function lengthFor(
    library: PartLibrary,
    path: string,
    { at, longerMm = 0 }: Change
): string | undefined {
    const file = JSON.parse(readFileSync(path, "utf8")) as {
        parts: Record<
            string,
            { part?: string; choices?: Record<string, string> }
        >;
    };
    const { part, choices } = file.parts[at[1]];
    if (!part || !choices?.length) return undefined;
    const { length, ...rest } = choices;
    const now = millimeters(length);
    if (now === undefined) return undefined;
    const { open } = options(findPart(library, part), rest);
    const sold = open.find(({ input }) => input === "length")?.options ?? {};
    const [best] = Object.keys(sold)
        .map((option) => ({ option, size: millimeters(option) ?? 0 }))
        .filter(({ size }) => size >= now + longerMm - 1e-6)
        .sort((a, b) => a.size - b.size);
    return best && best.option !== length ? best.option : undefined;
}

/** How long an option such as `IN_0_625` or `MM_12` is. */
export function millimeters(option: string): number | undefined {
    const [, unit, whole, part] =
        /^(IN|MM)_(\d+)(?:_(\d+))?$/.exec(option) ?? [];
    if (!unit) return undefined;
    const value = Number(`${whole}.${part ?? 0}`);
    return value * (unit === "IN" ? MM_IN.in : 1);
}
