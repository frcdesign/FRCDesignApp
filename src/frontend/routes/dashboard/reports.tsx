import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode } from "react";
import * as z from "zod";
import { FeedbackTopic } from "@backend/features/feedback/contract";
import { ReportsPage } from "../../features/feedback/components/reports-page";
import {
    type ReportFilters,
    ReportKind
} from "../../features/feedback/report-queries";
import { parseSearch } from "../../lib/search-params";

const ReportsSearchType = z.object({
    topic: z.enum(FeedbackTopic).optional().catch(undefined),
    kind: z.enum(ReportKind).optional().catch(undefined),
    // The router reads a search that is all digits as a number.
    search: z.coerce.string().optional().catch(undefined)
});

export const Route = createFileRoute("/dashboard/reports")({
    component: Reports,
    validateSearch: (search: Record<string, unknown>): ReportFilters =>
        parseSearch(ReportsSearchType, search)
});

function Reports(): ReactNode {
    const { topic, kind, search } = Route.useSearch();
    const navigate = Route.useNavigate();
    return (
        <ReportsPage
            filters={{ topic, kind, search }}
            onFilter={(filters) =>
                void navigate({ search: filters, replace: true })
            }
        />
    );
}
