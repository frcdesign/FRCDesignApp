import { BarChart } from "@mantine/charts";
import { Card, SimpleGrid } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode } from "react";
import type { OnshapeCallsOut } from "@backend/features/performance/contract";
import { Section } from "../../components/section";
import { PrimaryColor } from "../../lib/style-constants";
import { m } from "../../paraglide/messages";
import { DashboardEmpty, DashboardState } from "../dashboard/dashboard-state";
import { formatCount } from "../dashboard/format";
import { StatTile } from "../dashboard/stat-tiles";
import { ShareCard } from "../dashboard/use-mix";
import { ChartCard } from "./costs-section";
import { formatDay, windowLabel } from "./performance-format";
import {
    getOnshapeCallsQuery,
    type PerformanceView
} from "./performance-queries";

const CHART_HEIGHT = 240;
const WORKFLOW_COLOR = "violet.6";

interface ViewProps {
    view: PerformanceView;
}

/** Calls to Onshape, the release workflow's apart, as they count toward a yearly limit. */
export function OnshapeCallsSection({ view }: ViewProps): ReactNode {
    const query = useQuery(getOnshapeCallsQuery(view));
    if (!query.data) {
        return (
            <DashboardState
                query={query}
                title={m.performanceOnshapeCalls()}
                loading={m.performanceOnshapeCallsLoading()}
            />
        );
    }
    return (
        <Section
            title={m.performanceOnshapeCalls()}
            caption={windowLabel(view.days)}
        >
            <OnshapeCalls calls={query.data} view={view} />
        </Section>
    );
}

interface OnshapeCallsProps extends ViewProps {
    calls: OnshapeCallsOut;
}

function OnshapeCalls({ calls, view }: OnshapeCallsProps): ReactNode {
    const { days, features, previous } = calls;
    const workflow = days.reduce((sum, each) => sum + each.workflow, 0);
    const total = days.reduce((sum, each) => sum + each.app, workflow);
    if (total === 0) {
        return (
            <Card>
                <DashboardEmpty title={m.performanceOnshapeCallsEmpty()} />
            </Card>
        );
    }
    return (
        <>
            <SimpleGrid cols={{ base: 1, sm: 2 }}>
                <StatTile
                    label={m.performanceOnshapeCallsTotal()}
                    value={total}
                    caption={m.performanceBefore({
                        value: formatCount(previous),
                        window: windowLabel(view.days)
                    })}
                />
                <StatTile
                    label={m.performanceOnshapeCallsWorkflow()}
                    value={workflow}
                />
            </SimpleGrid>
            <SimpleGrid cols={{ base: 1, sm: 2 }}>
                <ChartCard title={m.performanceOnshapeCallsByDay()}>
                    <BarChart
                        h={CHART_HEIGHT}
                        data={days}
                        dataKey="day"
                        type="stacked"
                        xAxisProps={{ tickFormatter: formatDay }}
                        valueFormatter={formatCount}
                        withLegend
                        series={[
                            {
                                name: "app",
                                label: m.performanceOnshapeCallsApp(),
                                color: PrimaryColor.FILLED
                            },
                            {
                                name: "workflow",
                                label: m.performanceOnshapeCallsWorkflowSeries(),
                                color: WORKFLOW_COLOR
                            }
                        ]}
                    />
                </ChartCard>
                <ShareCard
                    title={m.performanceOnshapeCallsByFeature()}
                    shares={features.map(({ feature, calls: count }) => ({
                        label: feature,
                        count
                    }))}
                />
            </SimpleGrid>
        </>
    );
}
