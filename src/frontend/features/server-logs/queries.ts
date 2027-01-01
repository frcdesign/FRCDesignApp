import { infiniteQueryOptions } from "@tanstack/react-query";
import type { LogLevel, LogsOut } from "@backend/features/server-logs/contract";
import { apiGet } from "../../lib/api-client";

export interface LogFilters {
    level?: LogLevel;
    search?: string;
}

/** Under the dashboard's key, so that its refresh button reads it again. */
export function getLogsQuery(filters: LogFilters) {
    return infiniteQueryOptions({
        queryKey: ["analytics", "logs", filters],
        queryFn: ({ pageParam }) =>
            apiGet<LogsOut>("/logs", { query: toQuery(filters, pageParam) }),
        initialPageParam: undefined as number | undefined,
        getNextPageParam: (page) => page.next
    });
}

function toQuery({ level, search }: LogFilters, before: number | undefined) {
    return {
        ...(level && { level }),
        ...(search && { search }),
        ...(before !== undefined && { before: String(before) })
    };
}
