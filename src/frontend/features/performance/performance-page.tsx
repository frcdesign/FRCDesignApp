import { Group, SegmentedControl, Stack } from "@mantine/core";
import { type ReactNode } from "react";
import { EnvironmentKind } from "@backend/features/environments/environment";
import {
    TIMED_ENVIRONMENTS,
    type TimedEnvironment,
    TIMING_DAYS
} from "@backend/features/performance/contract";
import { m } from "../../paraglide/messages";
import { useReadsLogs } from "../auth/access-level";
import { AdminsOnly } from "../dashboard/admin-list";
import { AlertsSection } from "./alerts-section";
import { CostsSection } from "./costs-section";
import { OnshapeCallsSection } from "./onshape-calls-section";
import { windowLabel } from "./performance-format";
import type { PerformanceView } from "./performance-queries";
import { SpeedSection } from "./speed-section";

interface PerformancePageProps {
    view: PerformanceView;
    onView: (view: PerformanceView) => void;
}

/** What's wrong now, what it all costs, then how much the app is used and how fast it is. */
export function PerformancePage({
    view,
    onView
}: PerformancePageProps): ReactNode {
    const allowed = useReadsLogs();
    return (
        <AdminsOnly allowed={allowed} loading={m.performanceLoading()}>
            <Stack gap="xl">
                <AlertsSection />
                <CostsSection />
                <ViewControls view={view} onView={onView} />
                <OnshapeCallsSection view={view} />
                <SpeedSection view={view} />
            </Stack>
        </AdminsOnly>
    );
}

function ViewControls({ view, onView }: PerformancePageProps): ReactNode {
    return (
        <Group gap="sm" wrap="wrap">
            <SegmentedControl
                data={TIMED_ENVIRONMENTS.map((value) => ({
                    value,
                    label: environmentLabel(value)
                }))}
                value={view.environment}
                onChange={(environment) => onView({ ...view, environment })}
            />
            <SegmentedControl
                data={TIMING_DAYS.map((value) => ({
                    value,
                    label: windowLabel(value)
                }))}
                value={view.days}
                onChange={(days) => onView({ ...view, days })}
            />
        </Group>
    );
}

function environmentLabel(environment: TimedEnvironment): string {
    switch (environment) {
        case EnvironmentKind.PRODUCTION:
            return m.performanceEnvironmentProduction();
        case EnvironmentKind.STAGING:
            return m.performanceEnvironmentStaging();
        case EnvironmentKind.PREVIEW:
            return m.performanceEnvironmentPreview();
    }
}
