import {
    Card,
    Group,
    Progress,
    ScrollArea,
    SimpleGrid,
    Table,
    Text
} from "@mantine/core";
import { useMemo, useState, type ReactNode } from "react";
import type {
    FeatureScriptUsage,
    FeatureScriptUsageOut
} from "@backend/features/analytics/contract";
import { Section } from "../../components/section";
import { StatTile } from "./stat-tiles";
import { formatCount, formatFraction } from "./format";
import { DashboardEmpty } from "./dashboard-state";
import { m } from "../../paraglide/messages";
import {
    DEFAULT_FEATURESCRIPT_SORT,
    featureScriptLabel,
    type FeatureScriptSortColumn,
    nextFeatureScriptSort,
    type SortState,
    sortFeatureScripts
} from "./table-sort";
import { type SortableColumn, SortableTh } from "./sortable-th";

/** Wide enough for the share's bar to read, narrow enough to leave the name its room. */
const SHARE_WIDTH = 160;

/** About ten rows, so the section stays short beside the rest of the page. */
const TABLE_MAX_HEIGHT = 440;

/** The sortable headings, in the order they are shown. */
const SORTABLE_COLUMNS: SortableColumn<FeatureScriptSortColumn>[] = [
    { label: m.dashboardFeatureScriptsColumnFeature(), column: "name" },
    {
        label: m.dashboardFeatureScriptsColumnAdds(),
        column: "adds",
        align: "right"
    },
    {
        label: m.dashboardFeatureScriptsColumnUsers(),
        column: "users",
        align: "right"
    }
];

interface FeatureScriptUsageSectionProps {
    usage: FeatureScriptUsageOut;
    /** Beside the title: the window it covers, where the page doesn't pick one. */
    caption?: string;
}

/** FeatureScripts added over the range, and each feature's part of them. */
export function FeatureScriptUsageSection({
    usage,
    caption
}: FeatureScriptUsageSectionProps): ReactNode {
    const [sort, setSort] = useState<SortState<FeatureScriptSortColumn>>(
        DEFAULT_FEATURESCRIPT_SORT
    );
    const features = useMemo(
        () => sortFeatureScripts(usage.features, sort),
        [usage.features, sort]
    );

    const toggle = (column: FeatureScriptSortColumn): void => {
        setSort((prev) => nextFeatureScriptSort(prev, column));
    };

    return (
        <Section title={m.dashboardFeatureScripts()} caption={caption}>
            <SimpleGrid cols={{ base: 1, sm: 2 }}>
                <StatTile
                    label={m.dashboardFeatureScriptsAdded()}
                    value={usage.adds}
                />
                <StatTile
                    label={m.dashboardFeatureScriptsUsers()}
                    value={usage.users}
                />
            </SimpleGrid>
            <Card>
                {features.length === 0 ? (
                    <DashboardEmpty title={m.dashboardFeatureScriptsEmpty()} />
                ) : (
                    <ScrollArea.Autosize
                        mah={TABLE_MAX_HEIGHT}
                        type="auto"
                        offsetScrollbars
                    >
                        <Table stickyHeader>
                            <Table.Thead>
                                <Table.Tr>
                                    {SORTABLE_COLUMNS.map((heading) => (
                                        <SortableTh
                                            key={heading.column}
                                            {...heading}
                                            sort={sort}
                                            onToggle={toggle}
                                        />
                                    ))}
                                    <Table.Th w={SHARE_WIDTH}>
                                        {m.dashboardFeatureScriptsColumnShare()}
                                    </Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {features.map((feature) => (
                                    <FeatureScriptRow
                                        key={feature.featureType}
                                        feature={feature}
                                        totalAdds={usage.adds}
                                    />
                                ))}
                            </Table.Tbody>
                        </Table>
                    </ScrollArea.Autosize>
                )}
            </Card>
        </Section>
    );
}

interface FeatureScriptRowProps {
    feature: FeatureScriptUsage;
    totalAdds: number;
}

function FeatureScriptRow({
    feature,
    totalAdds
}: FeatureScriptRowProps): ReactNode {
    const share = totalAdds === 0 ? 0 : (feature.adds / totalAdds) * 100;
    return (
        <Table.Tr>
            <Table.Td>{featureScriptLabel(feature)}</Table.Td>
            <Table.Td ta="right">{formatCount(feature.adds)}</Table.Td>
            <Table.Td ta="right">{formatCount(feature.users)}</Table.Td>
            <Table.Td>
                <Group gap="xs" wrap="nowrap">
                    <Progress value={share} size="sm" flex={1} />
                    <Text size="xs" c="dimmed">
                        {formatFraction(feature.adds, totalAdds)}
                    </Text>
                </Group>
            </Table.Td>
        </Table.Tr>
    );
}
