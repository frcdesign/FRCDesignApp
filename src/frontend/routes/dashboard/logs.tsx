import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode } from "react";
import * as z from "zod";
import { LogLevel } from "@backend/features/server-logs/contract";
import { LogsPage } from "../../features/server-logs/logs-page";
import type { LogFilters } from "../../features/server-logs/queries";
import { parseSearch } from "../../lib/search-params";

const LogsSearchType = z.object({
    level: z.enum(LogLevel).optional().catch(undefined),
    // An error id can be all digits, which the router reads as a number.
    search: z.coerce.string().optional().catch(undefined)
});

export const Route = createFileRoute("/dashboard/logs")({
    component: Logs,
    validateSearch: (search: Record<string, unknown>): LogFilters =>
        parseSearch(LogsSearchType, search)
});

function Logs(): ReactNode {
    const { level, search } = Route.useSearch();
    const navigate = Route.useNavigate();
    return (
        <LogsPage
            filters={{ level, search }}
            onFilter={(filters) =>
                void navigate({ search: filters, replace: true })
            }
        />
    );
}
