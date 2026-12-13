import { Card, Group, SimpleGrid, Stat, Text } from "@mantine/core";
import { type ReactNode } from "react";
import type { LibraryHealthCounts } from "@backend/features/analytics/contract";
import { BuildIssueSeverity } from "@backend/features/build-checker/issues";
import { IssueIcon } from "../build-status/components/issues";
import { formatCount, formatFraction } from "./format";
import { m } from "../../paraglide/messages";

interface HealthTile {
    label: string;
    value: string;
    icon?: ReactNode;
    caption?: string;
}

interface HealthTilesProps {
    counts: LibraryHealthCounts;
}

/** What the library holds, how much of it is clean, and what isn't. */
export function HealthTiles({ counts }: HealthTilesProps): ReactNode {
    const total = counts.groupCount + counts.insertableCount;

    const shareOfParts = (count: number) =>
        m.dashboardHealthShareOfParts({
            share: formatFraction(count, counts.insertableCount)
        });

    // Info issues get no tile: nobody acts on them.
    const tiles: HealthTile[] = [
        {
            label: m.dashboardHealthParts(),
            value: formatCount(counts.insertableCount)
        },
        {
            label: m.dashboardHealthPartStudios(),
            value: formatCount(counts.partStudioCount),
            caption: shareOfParts(counts.partStudioCount)
        },
        {
            label: m.dashboardHealthAssemblies(),
            value: formatCount(counts.assemblyCount),
            caption: shareOfParts(counts.assemblyCount)
        },
        {
            label: m.dashboardHealthHealthy(),
            value: formatFraction(counts.healthyItems, total),
            // Every check passing is drawn as the absence of a severity.
            icon: <IssueIcon />
        },
        {
            label: m.dashboardHealthErrors(),
            value: formatCount(counts.errorCount),
            icon: <IssueIcon severity={BuildIssueSeverity.ERROR} />
        },
        {
            label: m.dashboardHealthWarnings(),
            value: formatCount(counts.warningCount),
            icon: <IssueIcon severity={BuildIssueSeverity.WARNING} />
        }
    ];

    return (
        <SimpleGrid cols={{ base: 1, sm: 3 }}>
            {tiles.map((tile) => (
                <Card key={tile.label}>
                    <Stat>
                        <Stat.Label>
                            <Group gap="xs">
                                {tile.icon}
                                {tile.label}
                            </Group>
                        </Stat.Label>
                        <Stat.Value>{tile.value}</Stat.Value>
                        {tile.caption && (
                            <Text size="sm" c="dimmed">
                                {tile.caption}
                            </Text>
                        )}
                    </Stat>
                </Card>
            ))}
        </SimpleGrid>
    );
}
