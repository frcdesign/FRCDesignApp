import { Stack, Title } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { AsterUsage } from "../../features/dashboard/aster-usage";
import { getAsterUsageQuery } from "../../features/dashboard/dashboard-queries";
import { DashboardState } from "../../features/dashboard/dashboard-state";
import { toDayRange, useRangePreset } from "../../features/dashboard/range";
import { m } from "../../paraglide/messages";

export const Route = createFileRoute("/dashboard/aster")({
    component: AsterDashboard
});

function AsterDashboard(): ReactNode {
    const preset = useRangePreset();
    const usage = useQuery(getAsterUsageQuery(toDayRange(preset)));

    return (
        <Stack gap="xl">
            <Title order={2}>{m.dashboardFeatureAster()}</Title>
            {usage.data ? (
                <AsterUsage usage={usage.data} />
            ) : (
                <DashboardState
                    query={usage}
                    loading={m.dashboardAsterLoading()}
                />
            )}
        </Stack>
    );
}
