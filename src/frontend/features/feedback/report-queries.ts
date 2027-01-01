import { infiniteQueryOptions } from "@tanstack/react-query";
import type { FeedbackTopic } from "@backend/features/feedback/contract";
import type { ReportsOut } from "@backend/features/feedback/report";
import { apiGet } from "../../lib/api-client";

export enum ReportKind {
    FEEDBACK = "feedback",
    ERROR = "error"
}

export interface ReportFilters {
    topic?: FeedbackTopic;
    kind?: ReportKind;
    search?: string;
}

/** Under the dashboard's key, so that its refresh button reads it again. */
export function getReportsQuery(filters: ReportFilters) {
    return infiniteQueryOptions({
        queryKey: ["analytics", "reports", filters],
        queryFn: ({ pageParam }) =>
            apiGet<ReportsOut>("/reports", {
                query: toQuery(filters, pageParam)
            }),
        initialPageParam: undefined as number | undefined,
        getNextPageParam: (page) => page.next
    });
}

function toQuery(filters: ReportFilters, before: number | undefined) {
    const { topic, kind, search } = filters;
    return {
        ...(topic && { topic }),
        ...(kind && { isError: String(kind === ReportKind.ERROR) }),
        ...(search && { search }),
        ...(before !== undefined && { before: String(before) })
    };
}
