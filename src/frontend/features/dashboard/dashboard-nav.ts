import { useMatch } from "@tanstack/react-router";
import { LibraryId } from "@backend/features/library/library-id";
import { m } from "../../paraglide/messages";
import { useReadsLogs, useReadsReports } from "../auth/access-level";

export const REPORTS_URL = "/dashboard/reports";
export const LOGS_URL = "/dashboard/logs";
export const PERFORMANCE_URL = "/dashboard/performance";

export function useIsDashboard(): boolean {
    return useMatch({ from: "/dashboard", shouldThrow: false }) !== undefined;
}

/** The library a dashboard page reports on; undefined on the app dashboard. */
export function useDashboardLibraryId(): LibraryId | undefined {
    return useMatch({
        from: "/dashboard/library/$libraryId",
        shouldThrow: false
    })?.params.libraryId;
}

/** The dashboards reachable from the navbar. */
export type DashboardKey =
    | "app"
    | "library"
    | "part"
    | "auto-assembly"
    | "performance"
    | "reports"
    | "logs";

interface DashboardDefinition {
    key: DashboardKey;
    label: string;
    /** The route path; library-scoped ones take a `libraryId` param. */
    to: string;
    /** False for a dashboard that spans every library. */
    needsLibrary: boolean;
    /** Whether the navbar picks its range. */
    hasRange: boolean;
}

export const DASHBOARDS: DashboardDefinition[] = [
    {
        key: "app",
        label: "App dashboard",
        to: "/dashboard",
        needsLibrary: false,
        // Its sections set their own.
        hasRange: false
    },
    {
        key: "library",
        label: "Library dashboard",
        to: "/dashboard/library/$libraryId",
        needsLibrary: true,
        hasRange: true
    },
    {
        key: "part",
        label: "Part dashboard",
        to: "/dashboard/library/$libraryId/part",
        needsLibrary: true,
        hasRange: true
    },
    {
        key: "auto-assembly",
        label: "Auto Assembly dashboard",
        to: "/dashboard/auto-assembly",
        needsLibrary: false,
        hasRange: true
    },
    {
        key: "performance",
        label: m.performanceTitle(),
        to: PERFORMANCE_URL,
        needsLibrary: false,
        // Its own covers less, as timings are kept three months.
        hasRange: false
    },
    {
        key: "reports",
        label: m.reportsTitle(),
        to: REPORTS_URL,
        needsLibrary: false,
        hasRange: false
    },
    {
        key: "logs",
        label: m.logsTitle(),
        to: LOGS_URL,
        needsLibrary: false,
        hasRange: false
    }
];

/** The dashboards this person can open: reports are for a library's admins, and performance and the log for the app's. */
export function useDashboards(): DashboardDefinition[] {
    const readsReports = useReadsReports();
    const readsLogs = useReadsLogs();
    return DASHBOARDS.filter(({ key }) => {
        if (key === "reports") return readsReports;
        if (key === "logs" || key === "performance") return readsLogs;
        return true;
    });
}

/** One part's report, as a row of the dashboard's tables navigates to it. */
export function partDashboardLocation(libraryId: LibraryId, elementId: string) {
    return {
        to: "/dashboard/library/$libraryId/part",
        params: { libraryId },
        search: { element: elementId }
    } as const;
}

/** The same report as a url, for a link that opens it in a new tab. */
export function partDashboardUrl(
    libraryId: LibraryId,
    elementId: string
): string {
    const { to, params, search } = partDashboardLocation(libraryId, elementId);
    const path = to.replace("$libraryId", params.libraryId);
    return `${path}?${new URLSearchParams(search).toString()}`;
}

/** A library's dashboard as a url, for a link that opens it in a new tab. */
export function libraryDashboardUrl(libraryId: LibraryId): string {
    return `/dashboard/library/${libraryId}`;
}

/** The library a scoped dashboard falls back to when none is selected yet. */
export const DEFAULT_LIBRARY = LibraryId.FRC_DESIGN_LIB;

/** Which dashboard a path belongs to, for highlighting the current one. */
export function toDashboardKey(pathname: string): DashboardKey {
    if (pathname.endsWith("/part")) return "part";
    if (pathname.endsWith("/auto-assembly")) return "auto-assembly";
    if (pathname === REPORTS_URL) return "reports";
    if (pathname === LOGS_URL) return "logs";
    if (pathname === PERFORMANCE_URL) return "performance";
    if (pathname.includes("/library/")) return "library";
    return "app";
}
