/** A report in lines, as Discord and the app both show it. A leaf, so the frontend can import it. */
import type { LibraryId } from "../library/library-id";
import {
    FEEDBACK_CATEGORY_LABELS,
    FEEDBACK_SOURCE_LABELS,
    FEEDBACK_TOPIC_LABELS,
    type FeedbackDiagnostics,
    LAUNCH_CONTEXT_LABELS,
    libraryTopic
} from "./contract";
import type { ReportContent } from "./report";

/** Keeps the details short, whatever a url or browser string holds. */
const DETAIL_LIMIT = 500;

export function truncate(text: string, limit: number): string {
    return text.length <= limit ? text : text.slice(0, limit - 1) + "…";
}

function describeLaunch(
    launch: FeedbackDiagnostics["launch"]
): string | undefined {
    if (!launch?.elementType) return undefined;
    const where = [launch.elementType];
    if (launch.instanceType === "w") where.push("workspace");
    if (launch.enterprise) where.push("Enterprise");
    return where.join(", ");
}

/** One level when every library agrees; the level chosen to view at, when one was. */
function describeAccess(
    levels: ReportContent["accessLevels"],
    viewedAs: string | undefined
): string {
    let granted = "unknown";
    if (levels) {
        const distinct = new Set(Object.values(levels));
        granted =
            distinct.size === 1
                ? [...distinct][0]
                : Object.entries(levels)
                      .map(
                          ([libraryId, level]) =>
                              `${FEEDBACK_TOPIC_LABELS[libraryTopic(libraryId as LibraryId)]} ${level}`
                      )
                      .join(", ");
    }
    return viewedAs ? `${granted} (viewing as ${viewedAs})` : granted;
}

/** What went wrong, as the app had it. */
export function errorLines(
    error: NonNullable<FeedbackDiagnostics["error"]>
): string[] {
    const { shown, kind, detail, request, errorId } = error;
    const lines = [shown];
    if (kind) lines.push(`kind: ${kind}`);
    if (request) lines.push(`request: ${request}`);
    if (errorId) lines.push(`error id: ${errorId}`);
    if (detail && detail !== shown) lines.push(`detail: ${detail}`);
    return lines;
}

/** Where and how it was sent, `Label: value` per line, for the team to dig into. */
export function detailLines(report: ReportContent): string[] {
    const { diagnostics } = report;
    const lines = [
        `Topic: ${FEEDBACK_TOPIC_LABELS[report.topic]}`,
        `Type: ${FEEDBACK_CATEGORY_LABELS[report.category]}`,
        `From: ${FEEDBACK_SOURCE_LABELS[report.source]}`,
        `Page: ${truncate(diagnostics.url, DETAIL_LIMIT)}`,
        `Launched in: ${describeLaunch(diagnostics.launch) ?? "Not in Onshape"}`,
        `Launch context: ${diagnostics.launchContext ? LAUNCH_CONTEXT_LABELS[diagnostics.launchContext] : "unknown"}`,
        `Signed in: ${report.signedIn ? "Yes" : "No"}`,
        `Access level: ${describeAccess(report.accessLevels, diagnostics.viewedAccessLevel)}`,
        ...(report.cookies
            ? [
                  `Cookies: ${truncate(report.cookies.join(", ") || "none", DETAIL_LIMIT)}`
              ]
            : []),
        `Build: ${diagnostics.build ?? "unknown"}`
    ];
    if (diagnostics.viewport) {
        lines.push(`Window: ${diagnostics.viewport}`);
    }
    if (report.userAgent) {
        lines.push(`Browser: ${truncate(report.userAgent, DETAIL_LIMIT)}`);
    }
    return lines;
}
