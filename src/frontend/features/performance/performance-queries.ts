import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import type {
    AlertsOut,
    CostsOut,
    OnshapeCallsOut,
    TimedEnvironment,
    TimingDays,
    TimingsOut
} from "@backend/features/performance/contract";
import { apiGet } from "../../lib/api-client";

/** Whose timings to show, and how far back. */
export interface PerformanceView {
    environment: TimedEnvironment;
    days: TimingDays;
}

/** Under the dashboard's key, so that its refresh button reads it again. */
function performanceQuery<T>(area: string, view?: PerformanceView) {
    return queryOptions<T>({
        queryKey: ["analytics", "performance", area, view],
        placeholderData: keepPreviousData,
        queryFn: () =>
            apiGet("/performance/" + area, {
                query: view && {
                    environment: view.environment,
                    days: String(view.days)
                }
            })
    });
}

export function getAlertsQuery() {
    return performanceQuery<AlertsOut>("alerts");
}

export function getCostsQuery() {
    return performanceQuery<CostsOut>("costs");
}

export function getOnshapeCallsQuery(view: PerformanceView) {
    return performanceQuery<OnshapeCallsOut>("onshape-calls", view);
}

export function getTimingsQuery(view: PerformanceView) {
    return performanceQuery<TimingsOut>("timings", view);
}
