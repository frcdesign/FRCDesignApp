import { Badge, Card, Group, Stack, Text } from "@mantine/core";
import { CheckCircleIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode } from "react";
import {
    type Alert,
    AlertRule,
    type KeptAlert
} from "@backend/features/performance/contract";
import { Section } from "../../components/section";
import { formatShortTimeAgo } from "../../lib/format-time";
import { StatusColor } from "../../lib/style-constants";
import { m } from "../../paraglide/messages";
import { DashboardEmpty, DashboardState } from "../dashboard/dashboard-state";
import { formatCount, formatPercent } from "../dashboard/format";
import {
    formatBytes,
    formatCost,
    formatDuration,
    waitLabel
} from "./performance-format";
import { getAlertsQuery } from "./performance-queries";

/** Limits that were passed on this site, those that still are first. */
export function AlertsSection(): ReactNode {
    const query = useQuery(getAlertsQuery());
    if (!query.data) {
        return (
            <DashboardState
                query={query}
                title={m.performanceAlerts()}
                loading={m.performanceAlertsLoading()}
            />
        );
    }
    const { alerts, isPosted } = query.data;
    return (
        <Section
            title={m.performanceAlerts()}
            caption={isPosted ? undefined : m.performanceAlertsNotPosted()}
        >
            <Card>
                {alerts.length === 0 ? (
                    <DashboardEmpty
                        title={m.performanceAlertsEmpty()}
                        icon={CheckCircleIcon}
                    />
                ) : (
                    <Stack gap="md">
                        {alerts.map((alert) => (
                            <AlertRow key={alert.id} alert={alert} />
                        ))}
                    </Stack>
                )}
            </Card>
        </Section>
    );
}

interface AlertRowProps {
    alert: KeptAlert;
}

function AlertRow({ alert }: AlertRowProps): ReactNode {
    const { title, limit } = describe(alert);
    const hasEnded = alert.endedAt !== undefined;
    return (
        <Group gap="sm" wrap="nowrap">
            <Badge
                color={hasEnded ? StatusColor.NEUTRAL : StatusColor.ERROR}
                style={{ flexShrink: 0 }}
            >
                {hasEnded
                    ? m.performanceAlertEnded()
                    : m.performanceAlertActive()}
            </Badge>
            <Stack gap={0} flex={1} miw={0}>
                <Text style={{ overflowWrap: "anywhere" }}>{title}</Text>
                <Text size="xs" c="dimmed">
                    {m.performanceAlertLimit({ limit })}
                </Text>
            </Stack>
            <Text c="dimmed" style={{ whiteSpace: "nowrap" }}>
                {formatShortTimeAgo(alert.startedAt)}
            </Text>
        </Group>
    );
}

function describe(alert: Alert): { title: string; limit: string } {
    const { rule, subject = "", value, limit } = alert;
    switch (rule) {
        case AlertRule.WORKFLOW_CALLS:
            return {
                title: m.performanceAlertWorkflowCalls({
                    count: formatCount(value)
                }),
                limit: formatCount(limit)
            };
        case AlertRule.ONSHAPE_CALLS:
            return {
                title: m.performanceAlertOnshapeCalls({
                    count: formatCount(value)
                }),
                limit: formatCount(Math.round(limit))
            };
        case AlertRule.REQUESTS:
            return {
                title: m.performanceAlertRequests({
                    count: formatCount(value)
                }),
                limit: formatCount(Math.round(limit))
            };
        case AlertRule.FAILURES:
            return {
                title: m.performanceAlertFailures({
                    share: formatPercent(value * 100)
                }),
                limit: formatPercent(limit * 100)
            };
        case AlertRule.SLOW_ROUTE:
        case AlertRule.SLOW_WAIT:
            return {
                title: m.performanceAlertSlow({
                    name: waitLabel(subject),
                    time: formatDuration(value)
                }),
                limit: formatDuration(limit)
            };
        case AlertRule.DAY_COST:
            return {
                title: m.performanceAlertDayCost({ cost: formatCost(value) }),
                limit: formatCost(limit)
            };
        case AlertRule.PERIOD_COST:
            return {
                title: m.performanceAlertPeriodCost({
                    cost: formatCost(value)
                }),
                limit: formatCost(limit)
            };
        case AlertRule.DATABASE_SIZE:
            return {
                title: m.performanceAlertDatabaseSize({
                    size: formatBytes(value)
                }),
                limit: formatBytes(limit)
            };
    }
}
