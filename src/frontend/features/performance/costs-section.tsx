import { BarChart, BarsList } from "@mantine/charts";
import { Card, SimpleGrid, Stack, Text } from "@mantine/core";
import { CurrencyDollarIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode } from "react";
import type {
    CostsOut,
    ServiceCost
} from "@backend/features/performance/contract";
import { Section } from "../../components/section";
import { FontWeight, PrimaryColor } from "../../lib/style-constants";
import { m } from "../../paraglide/messages";
import { DashboardEmpty, DashboardState } from "../dashboard/dashboard-state";
import { StatTile } from "../dashboard/stat-tiles";
import { formatCost, formatDay } from "./performance-format";
import { getCostsQuery } from "./performance-queries";

// Imported here so the styles land in the dashboard's chunk.
import "@mantine/charts/styles.layer.css";

const CHART_HEIGHT = 200;

/** Cloudflare's bill, which the whole account shares. */
export function CostsSection(): ReactNode {
    const query = useQuery(getCostsQuery());
    if (!query.data) {
        return (
            <DashboardState
                query={query}
                title={m.performanceCosts()}
                loading={m.performanceCostsLoading()}
            />
        );
    }
    return (
        <Section
            title={m.performanceCosts()}
            caption={m.performanceCostsCaption()}
        >
            <Costs costs={query.data} />
        </Section>
    );
}

interface CostsProps {
    costs: CostsOut;
}

function Costs({ costs }: CostsProps): ReactNode {
    const { periodStart, lastDay, planCost, days } = costs;
    if (periodStart === undefined || lastDay === undefined) {
        return (
            <Card>
                <DashboardEmpty
                    title={
                        costs.isSetUp
                            ? m.performanceCostsWaiting()
                            : m.performanceCostsNotSetUp()
                    }
                    icon={CurrencyDollarIcon}
                />
            </Card>
        );
    }
    return (
        <>
            <SimpleGrid cols={{ base: 1, sm: 3 }}>
                <StatTile
                    label={m.performanceCostsProjected()}
                    value={costs.projected + planCost}
                    format={formatCost}
                    caption={m.performanceCostsPlan({
                        cost: formatCost(planCost)
                    })}
                />
                <StatTile
                    label={m.performanceCostsSoFar()}
                    value={costs.monthToDate}
                    format={formatCost}
                    caption={m.performanceCostsSince({
                        day: formatDay(periodStart)
                    })}
                />
                <StatTile
                    label={m.performanceCostsLastDay()}
                    value={lastDay.cost}
                    format={formatCost}
                    caption={formatDay(lastDay.day)}
                />
            </SimpleGrid>
            {days.some((each) => each.cost > 0) ? (
                <SimpleGrid cols={{ base: 1, sm: 2 }}>
                    <ChartCard title={m.performanceCostsByDay()}>
                        <BarChart
                            h={CHART_HEIGHT}
                            data={totalBy(days, "day").map(
                                ({ name, value }) => ({ day: name, value })
                            )}
                            dataKey="day"
                            xAxisProps={{ tickFormatter: formatDay }}
                            valueFormatter={formatCost}
                            series={[
                                {
                                    name: "value",
                                    label: m.performanceCostsSeries(),
                                    color: PrimaryColor.FILLED
                                }
                            ]}
                        />
                    </ChartCard>
                    <ChartCard title={m.performanceCostsByService()}>
                        <BarsList
                            data={totalBy(days, "service")
                                .filter((each) => each.value > 0)
                                .sort((a, b) => b.value - a.value)}
                            valueFormatter={formatCost}
                        />
                    </ChartCard>
                </SimpleGrid>
            ) : (
                <Text c="dimmed">{m.performanceCostsNoCharges()}</Text>
            )}
        </>
    );
}

interface ChartCardProps {
    title: string;
    children: ReactNode;
}

export function ChartCard({ title, children }: ChartCardProps): ReactNode {
    return (
        <Card>
            <Stack gap="xs">
                <Text fw={FontWeight.SEMI_BOLD}>{title}</Text>
                {children}
            </Stack>
        </Card>
    );
}

function totalBy(costs: ServiceCost[], key: "day" | "service") {
    const totals = new Map<string, number>();
    for (const each of costs) {
        totals.set(each[key], (totals.get(each[key]) ?? 0) + each.cost);
    }
    return [...totals].map(([name, value]) => ({ name, value }));
}
