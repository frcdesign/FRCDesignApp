import type {
    Finding,
    Report
} from "../../../../../skill/src/assembly/report.ts";

/** More than this buries an agent, and it can't act on so many at once. */
const MOST = 60;

/** What a check found, in what an agent can read at once. */
export function briefReport(report: Report) {
    const { findings, guidance, accepted, off, blockCad } = report;
    const { parts, massGrams, massUnknown, mockups, sizeMm } = report;
    const shown = findings.slice(0, MOST);
    const advice = guidance.slice(0, MOST - shown.length);
    const left =
        findings.length + guidance.length - shown.length - advice.length;
    return {
        parts,
        massGrams,
        massUnknown,
        mockups,
        sizeMm,
        blockCad,
        findings: shown.map(briefFinding),
        guidance: advice.map(briefFinding),
        notShown: left || undefined,
        accepted: accepted.length || undefined,
        off: off?.length ? off : undefined
    };
}

/** Without what only the command and the viewer use. */
function briefFinding({
    check,
    severity,
    parts,
    message,
    fix,
    guide,
    inFile,
    pose
}: Finding) {
    return { check, severity, parts, message, fix, guide, inFile, pose };
}
