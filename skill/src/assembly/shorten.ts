import type { Finding, Report } from "./report.ts";

/** The most of each that an agent can read and act on at once. */
const MOST = { findings: 40, guidance: 20, joints: 40, massUnknown: 40 };
/** The most of one check's findings where there are too many, so that they don't hide the others. */
const MOST_OF_ONE = 8;

type List = keyof typeof MOST;
/** How many of each list were left out: of findings, by check. */
type Left = Partial<Record<List, number | Record<string, number>>>;

export interface Shorter {
    /** Only what's found about these parts, entries and assemblies. */
    on?: readonly string[];
    isAll?: boolean;
}

/** A report short enough to read, however big the robot is. */
export function shortened<T extends Report>(
    report: T,
    { on, isAll = false }: Shorter = {}
): T & { notShown?: Left } {
    const about = on ? aboutParts(report, on) : report;
    if (isAll) return about;
    const notShown: Left = {};
    const some = (list: "findings" | "guidance") => {
        const { shown, left } = fewer(about[list], MOST[list]);
        if (left) notShown[list] = left;
        return shown;
    };
    const first = <K extends "joints" | "massUnknown">(list: K): T[K] => {
        const all = about[list];
        if (all.length <= MOST[list]) return all;
        notShown[list] = all.length - MOST[list];
        return all.slice(0, MOST[list]) as T[K];
    };
    const short = {
        ...about,
        findings: some("findings"),
        guidance: some("guidance"),
        joints: first("joints"),
        massUnknown: first("massUnknown")
    };
    return Object.keys(notShown).length ? { ...short, notShown } : short;
}

function aboutParts<T extends Report>(report: T, on: readonly string[]): T {
    const isOn = (id: string) => {
        const entry = id.replace(/#\d+$/, "");
        return on.some(
            (name) => id === name || entry === name || id.startsWith(`${name}/`)
        );
    };
    const about = (all: readonly Finding[]) =>
        all.filter(({ parts }) => parts.some(isOn));
    return {
        ...report,
        findings: about(report.findings),
        guidance: about(report.guidance),
        joints: report.joints.filter(({ between }) => between.some(isOn)),
        massUnknown: report.massUnknown.filter(isOn)
    };
}

function fewer(all: Finding[], most: number) {
    if (all.length <= most) return { shown: all };
    const seen: Record<string, number> = {};
    const left: Record<string, number> = {};
    let count = 0;
    const shown = all.filter(({ check }) => {
        seen[check] = (seen[check] ?? 0) + 1;
        const isShown = seen[check] <= MOST_OF_ONE && count < most;
        if (isShown) count++;
        else left[check] = (left[check] ?? 0) + 1;
        return isShown;
    });
    return { shown, left };
}
