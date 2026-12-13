import { Card, Stat, Text } from "@mantine/core";
import { type ReactNode } from "react";
import type { PeriodComparison } from "@backend/features/analytics/contract";
import { ChangeIndicator } from "./change-indicator";
import { AppSparkline } from "./sparkline";
import { formatCount } from "./format";

const SPARKLINE_HEIGHT = 40;

interface StatTileProps {
    label: string;
    value: number;
    /** Rates need a decimal; counts do not. Also formats the change tooltip. */
    format?: (value: number) => string;
    change?: PeriodComparison;
    /** Under the number, for a value the range picker does not reach. */
    caption?: string;
    /** Follows the picker even when the value is all time. */
    spark?: number[];
}

export function StatTile({
    label,
    value,
    format = formatCount,
    change,
    caption,
    spark
}: StatTileProps): ReactNode {
    return (
        <Card>
            <Stat>
                <Stat.Label>{label}</Stat.Label>
                <Stat.Value>{format(value)}</Stat.Value>
                {change && (
                    <ChangeIndicator comparison={change} format={format} />
                )}
                {caption && (
                    <Text size="sm" c="dimmed">
                        {caption}
                    </Text>
                )}
            </Stat>
            {spark && <AppSparkline data={spark} h={SPARKLINE_HEIGHT} />}
        </Card>
    );
}
