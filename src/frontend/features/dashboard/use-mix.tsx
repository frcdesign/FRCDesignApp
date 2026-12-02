import { Card, Group, Progress, Stack, Text } from "@mantine/core";
import { type ReactNode } from "react";
import {
    type AnalyticsTotals,
    insertsOf,
    type UseSourceUsage
} from "@backend/features/analytics/contract";
import { UseSource, UseTarget } from "@backend/features/analytics/usage";
import { FontWeight } from "../../lib/style-constants";
import { formatCount, formatFraction } from "./format";
import { DashboardEmpty } from "./dashboard-state";
import { m } from "../../paraglide/messages";

function sourceLabel(source: UseSource): string {
    switch (source) {
        case UseSource.SEARCH:
            return m.dashboardSourceSearch();
        case UseSource.GROUP_SEARCH:
            return m.dashboardSourceGroupSearch();
        case UseSource.BROWSE:
            return m.dashboardSourceBrowse();
        case UseSource.FAVORITES:
            return m.dashboardSourceFavorites();
        case UseSource.RECENTS:
            return m.dashboardSourceRecents();
        case UseSource.TEAM_FAVORITES:
            return m.dashboardSourceTeamFavorites();
        case UseSource.TEAM_RECENTS:
            return m.dashboardSourceTeamRecents();
        case UseSource.AUTO_ASSEMBLY:
            return m.dashboardAutoAssembly();
        case UseSource.FEATURESCRIPT_PARTS:
            return m.dashboardSourceFeatureScriptParts();
        case UseSource.UNKNOWN:
            return m.dashboardSourceUnknown();
        case UseSource.EDIT:
            return m.dashboardSourceEdit();
    }
}

/** One bar of a breakdown: its share of the bars' sum. */
export interface Share {
    label: string;
    count: number;
}

interface ShareBarsProps {
    shares: Share[];
    empty: string;
}

/** Each share as a fraction of their sum. */
function ShareBars({ shares, empty }: ShareBarsProps): ReactNode {
    const total = shares.reduce((sum, share) => sum + share.count, 0);

    if (total === 0) {
        return <DashboardEmpty title={empty} />;
    }

    return (
        <Stack gap="xs">
            {shares.map((share) => (
                <div key={share.label}>
                    <Group justify="space-between" gap="xs" mb={4}>
                        <Text>{share.label}</Text>
                        <Text c="dimmed">
                            {formatCount(share.count)} (
                            {formatFraction(share.count, total)})
                        </Text>
                    </Group>
                    <Progress value={(share.count / total) * 100} size="sm" />
                </div>
            ))}
        </Stack>
    );
}

interface UseSourceBreakdownProps {
    sources: UseSourceUsage[];
}

/** Where uses started from, each as a fraction of every use. */
export function UseSourceBreakdown({
    sources
}: UseSourceBreakdownProps): ReactNode {
    return (
        <ShareBars
            shares={sources.map((source) => ({
                label: sourceLabel(source.source),
                count: source.count
            }))}
            empty={m.dashboardSourcesEmpty()}
        />
    );
}

interface ShareCardProps {
    title: string;
    shares: Share[];
}

export function ShareCard({ title, shares }: ShareCardProps): ReactNode {
    return (
        <Card>
            <Stack gap="xs">
                <Text fw={FontWeight.SEMI_BOLD}>{title}</Text>
                <ShareBars shares={shares} empty={m.dashboardSharesEmpty()} />
            </Stack>
        </Card>
    );
}

interface TotalsBreakdownProps {
    totals: AnalyticsTotals;
}

function targetLabel(target: UseTarget): string {
    switch (target) {
        case UseTarget.PART_STUDIO:
            return m.dashboardUseTargetPartStudio();
        case UseTarget.ASSEMBLY:
            return m.dashboardUseTargetAssembly();
        case UseTarget.DOWNLOAD:
            return m.dashboardUseTargetDownload();
    }
}

/** Every use by where it went, each target listed even at zero. */
export function UseTargetBreakdown({
    totals
}: TotalsBreakdownProps): ReactNode {
    return (
        <ShareCard
            title={m.dashboardUseTargetTitle()}
            shares={Object.values(UseTarget).map((target) => ({
                label: targetLabel(target),
                count: totals.targets[target]
            }))}
        />
    );
}

/** Every insert, by the way it was made; downloads aren't inserts. */
export function InsertMethodBreakdown({
    totals
}: TotalsBreakdownProps): ReactNode {
    const { quickInserts, autoAssemblyInserts } = totals;
    const inserts = insertsOf(totals.targets);
    return (
        <ShareCard
            title={m.dashboardInsertMethodTitle()}
            shares={[
                {
                    label: m.dashboardInsertMethodMenu(),
                    count: Math.max(
                        0,
                        inserts - quickInserts - autoAssemblyInserts
                    )
                },
                { label: m.dashboardInsertMethodQuick(), count: quickInserts },
                { label: m.dashboardAutoAssembly(), count: autoAssemblyInserts }
            ]}
        />
    );
}

/** A part offering insert and fasten, inserted into an assembly, by how it was placed. */
export function FastenMethodBreakdown({
    totals
}: TotalsBreakdownProps): ReactNode {
    const { fastenableInserts, preselectedInserts, autoAssemblyInserts } =
        totals;
    return (
        <ShareCard
            title={m.dashboardFastenMethodTitle()}
            shares={[
                {
                    label: m.dashboardFastenMethodNormal(),
                    count: Math.max(
                        0,
                        fastenableInserts -
                            preselectedInserts -
                            autoAssemblyInserts
                    )
                },
                {
                    label: m.dashboardFastenMethodPreselected(),
                    count: preselectedInserts
                },
                { label: m.dashboardAutoAssembly(), count: autoAssemblyInserts }
            ]}
        />
    );
}
