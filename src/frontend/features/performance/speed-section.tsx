import { ScrollArea, SimpleGrid, Table, Text } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode } from "react";
import type { Timing } from "@backend/features/performance/contract";
import { Section } from "../../components/section";
import { m } from "../../paraglide/messages";
import { DashboardState } from "../dashboard/dashboard-state";
import { formatCount } from "../dashboard/format";
import { StatTile } from "../dashboard/stat-tiles";
import { ChartCard } from "./costs-section";
import { formatDuration, waitLabel, windowLabel } from "./performance-format";
import { getTimingsQuery, type PerformanceView } from "./performance-queries";

interface SpeedSectionProps {
    view: PerformanceView;
}

export function SpeedSection({ view }: SpeedSectionProps): ReactNode {
    const query = useQuery(getTimingsQuery(view));
    if (!query.data) {
        return (
            <DashboardState
                query={query}
                title={m.performanceSpeed()}
                loading={m.performanceSpeedLoading()}
            />
        );
    }
    const { requests, failures, waits, routes } = query.data;
    const before = (value: number) =>
        m.performanceBefore({
            value: formatCount(value),
            window: windowLabel(view.days)
        });
    return (
        <Section title={m.performanceSpeed()} caption={windowLabel(view.days)}>
            <SimpleGrid cols={{ base: 1, sm: 2 }}>
                <StatTile
                    label={m.performanceRequests()}
                    value={requests.current}
                    caption={before(requests.previous)}
                />
                <StatTile
                    label={m.performanceFailures()}
                    value={failures.current}
                    caption={before(failures.previous)}
                />
            </SimpleGrid>
            <TimingsCard
                title={m.performanceWaits()}
                column={m.performanceColumnWait()}
                timings={waits}
            />
            <TimingsCard
                title={m.performanceRoutes()}
                column={m.performanceColumnRoute()}
                timings={routes}
            />
        </Section>
    );
}

interface TimingsCardProps {
    title: string;
    column: string;
    timings: Timing[];
}

function TimingsCard(props: TimingsCardProps): ReactNode {
    const { title, column, timings } = props;
    return (
        <ChartCard title={title}>
            {timings.length === 0 ? (
                <Text c="dimmed">{m.performanceTimingsEmpty()}</Text>
            ) : (
                <ScrollArea type="auto" offsetScrollbars>
                    <Table>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>{column}</Table.Th>
                                {[
                                    m.performanceColumnTimes(),
                                    m.performanceColumnTypical(),
                                    m.performanceColumnSlow(),
                                    m.performanceColumnBefore()
                                ].map((label) => (
                                    <Table.Th key={label} ta="right">
                                        {label}
                                    </Table.Th>
                                ))}
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {timings.map((timing) => (
                                <TimingRow key={timing.name} timing={timing} />
                            ))}
                        </Table.Tbody>
                    </Table>
                </ScrollArea>
            )}
        </ChartCard>
    );
}

interface TimingRowProps {
    timing: Timing;
}

function TimingRow({ timing }: TimingRowProps): ReactNode {
    const { name, times, p50Ms, p95Ms, previousP95Ms } = timing;
    return (
        <Table.Tr>
            <Table.Td>{waitLabel(name)}</Table.Td>
            <Table.Td ta="right">{formatCount(times)}</Table.Td>
            <Table.Td ta="right">{formatDuration(p50Ms)}</Table.Td>
            <Table.Td ta="right">{formatDuration(p95Ms)}</Table.Td>
            <Table.Td ta="right" c="dimmed">
                {previousP95Ms !== undefined && formatDuration(previousP95Ms)}
            </Table.Td>
        </Table.Tr>
    );
}
