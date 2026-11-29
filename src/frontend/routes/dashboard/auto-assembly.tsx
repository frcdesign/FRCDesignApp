import { Stack, Title } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { getAutoAssemblyQuery } from "../../features/dashboard/dashboard-queries";
import { DashboardState } from "../../features/dashboard/dashboard-state";
import { AssemblyUsage } from "../../features/dashboard/assembly-usage";
import { toDayRange, useRangePreset } from "../../features/dashboard/range";
import { m } from "../../paraglide/messages";

export const Route = createFileRoute("/dashboard/auto-assembly")({
    component: AutoAssemblyDashboard
});

function AutoAssemblyDashboard(): ReactNode {
    const preset = useRangePreset();
    const usage = useQuery(getAutoAssemblyQuery(toDayRange(preset)));

    return (
        <Stack gap="xl">
            <Title order={2}>{m.dashboardAutoAssembly()}</Title>
            {usage.data ? (
                <AssemblyUsage usage={usage.data} />
            ) : (
                <DashboardState
                    query={usage}
                    loading={m.dashboardAssemblyLoading()}
                />
            )}
        </Stack>
    );
}
