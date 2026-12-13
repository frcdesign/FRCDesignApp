import { Stat, Tooltip } from "@mantine/core";
import { type ReactNode } from "react";
import {
    ChangeUnavailable,
    type PeriodComparison
} from "@backend/features/analytics/contract";
import { formatCount } from "./format";

interface ChangeIndicatorProps {
    comparison: PeriodComparison;
    /** Rates need a decimal; counts do not. */
    format?: (value: number) => string;
}

/** A `Stat`'s change. Its section's caption names the baseline; the tooltip, its value. */
export function ChangeIndicator({
    comparison,
    format = formatCount
}: ChangeIndicatorProps): ReactNode {
    if (comparison.changeRatio === undefined) {
        return (
            <Tooltip label={explain(comparison)}>
                <Stat.Diff>{shortReason(comparison)}</Stat.Diff>
            </Tooltip>
        );
    }

    return (
        <Tooltip
            label={`${format(comparison.previous)} in ${comparison.baselineLabel}`}
        >
            <Stat.Diff value={comparison.changeRatio * 100} />
        </Tooltip>
    );
}

/** Sits where the change does, so it is kept as short; `explain` has the rest. */
function shortReason(comparison: PeriodComparison): string {
    switch (comparison.unavailable) {
        case ChangeUnavailable.ZERO_BASELINE:
            return "New";
        case ChangeUnavailable.NO_ACTIVITY:
            return "No activity";
        case ChangeUnavailable.PARTIAL_PRIOR_DATA:
            return "Partial baseline";
        default:
            return "No baseline";
    }
}

function explain(comparison: PeriodComparison): string {
    switch (comparison.unavailable) {
        case ChangeUnavailable.ZERO_BASELINE:
            return `Nothing in ${comparison.baselineLabel}, so there is no baseline to grow from.`;
        case ChangeUnavailable.NO_ACTIVITY:
            return `Neither ${comparison.label} nor ${comparison.baselineLabel} recorded any use.`;
        case ChangeUnavailable.PARTIAL_PRIOR_DATA:
            return `Tracking covers only part of ${comparison.baselineLabel}, so a change would overstate the growth.`;
        default:
            return `${comparison.baselineLabel} came before tracking started, so its zero means unmeasured rather than unused.`;
    }
}
