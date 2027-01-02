import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode } from "react";
import * as z from "zod";
import { EnvironmentKind } from "@backend/features/environments/environment";
import {
    TIMED_ENVIRONMENTS,
    TIMING_DAYS
} from "@backend/features/performance/contract";
import { PerformancePage } from "../../features/performance/performance-page";
import { parseSearch } from "../../lib/search-params";

const PerformanceSearchType = z.object({
    environment: z.enum(TIMED_ENVIRONMENTS).optional().catch(undefined),
    days: z.literal(TIMING_DAYS).optional().catch(undefined)
});

type PerformanceSearch = z.infer<typeof PerformanceSearchType>;

export const Route = createFileRoute("/dashboard/performance")({
    component: Performance,
    validateSearch: (search: Record<string, unknown>): PerformanceSearch =>
        parseSearch(PerformanceSearchType, search)
});

function Performance(): ReactNode {
    const { environment = EnvironmentKind.PRODUCTION, days = 7 } =
        Route.useSearch();
    const navigate = Route.useNavigate();
    return (
        <PerformancePage
            view={{ environment, days }}
            onView={(view) =>
                void navigate({
                    search: view,
                    replace: true,
                    resetScroll: false
                })
            }
        />
    );
}
