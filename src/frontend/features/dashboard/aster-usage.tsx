import { LineChart } from "@mantine/charts";
import { Card, SimpleGrid, Stack, Table, Text } from "@mantine/core";
import { type ReactNode } from "react";
import {
    ARTICLE_READ_SECONDS,
    type AsterArticleUsage,
    type AsterDay,
    type AsterUsageOut
} from "@backend/features/analytics/contract";
import {
    ASTER_TOOLS,
    type AsterAction,
    type AsterTool,
    EventType
} from "@backend/features/analytics/usage";
import { articlePath } from "../../../../skill/src/assembly/articles.ts";
import { AppLink } from "../../components/app-link";
import { Section, SectionCard } from "../../components/section";
import {
    FontWeight,
    PrimaryColor,
    StatusColor
} from "../../lib/style-constants";
import { m } from "../../paraglide/messages";
import { sectionName } from "../assemblies/section-name";
import { DashboardEmpty } from "./dashboard-state";
import { formatCount, formatFraction } from "./format";
import {
    bucketBy,
    formatBucket,
    type Granularity,
    pickChartGranularity,
    pickGranularity
} from "./series";
import { StatTile } from "./stat-tiles";

// Imported here so the styles land in the dashboard's chunk.
import "@mantine/charts/styles.layer.css";

const CHART_HEIGHT = 280;

/** Apart from the primary green in both themes and for color blindness; the dash tells them apart too. */
const ARTICLES_COLOR = "blue.6";
const ARTICLES_DASH = "5 3";

/** A year of weeks still reads with dots; past that they crowd. */
const MAX_DOTTED_POINTS = 60;

/** Below this the articles' table scrolls, so its numbers keep their columns. */
const ARTICLES_MIN_WIDTH = 480;
const COUNT_WIDTH = 90;

/** What each breakdown lists, in the order it's done. */
const OPENED = [
    EventType.ASTER_VISIT,
    EventType.ASTER_EXAMPLE_OPEN,
    EventType.ASTER_OPEN,
    EventType.ASTER_ARTICLE_OPEN
] as const;
const CHANGES = [
    EventType.ASTER_IMPORT,
    EventType.ASTER_PUBLISH,
    EventType.ASTER_COMMENT,
    EventType.ASTER_COMPARE,
    EventType.ASTER_VERSION,
    EventType.ASTER_PROPOSAL,
    EventType.ASTER_MERGE
] as const;
const AGENTS = [
    EventType.ASTER_AGENT_CHECK,
    EventType.ASTER_AGENT_PARTS,
    EventType.ASTER_AGENT_ARTICLE
] as const;

type ListedAction =
    | (typeof OPENED)[number]
    | (typeof CHANGES)[number]
    | (typeof AGENTS)[number]
    | AsterTool;

function actionLabel(action: ListedAction): string {
    switch (action) {
        case EventType.ASTER_VISIT:
            return m.dashboardAsterFrontPage();
        case EventType.ASTER_OPEN:
            return m.dashboardAsterTeamRobots();
        case EventType.ASTER_EXAMPLE_OPEN:
            return m.dashboardAsterExamples();
        case EventType.ASTER_ARTICLE_OPEN:
            return m.dashboardAsterArticles();
        case EventType.ASTER_IMPORT:
            return m.dashboardAsterImported();
        case EventType.ASTER_PUBLISH:
            return m.dashboardAsterPublished();
        case EventType.ASTER_COMMENT:
            return m.dashboardAsterComments();
        case EventType.ASTER_COMPARE:
            return m.dashboardAsterCompared();
        case EventType.ASTER_VERSION:
            return m.dashboardAsterVersions();
        case EventType.ASTER_PROPOSAL:
            return m.dashboardAsterWorkspaces();
        case EventType.ASTER_MERGE:
            return m.dashboardAsterMerged();
        case EventType.ASTER_AGENT_CHECK:
            return m.dashboardAsterAgentChecks();
        case EventType.ASTER_AGENT_PARTS:
            return m.dashboardAsterAgentParts();
        case EventType.ASTER_AGENT_ARTICLE:
            return m.dashboardAsterAgentArticles();
        case "play":
            return m.dashboardAsterPlay();
        case "measure":
            return m.dashboardAsterMeasure();
        case "views":
        case "plates":
        case "problems":
        case "guidance":
        case "comments":
        case "history":
            return sectionName(action);
    }
}

interface AsterUsageProps {
    usage: AsterUsageOut;
}

/** Aster over the range: who uses it, what they open and do, and which articles they read. */
export function AsterUsage({ usage }: AsterUsageProps): ReactNode {
    const { people, teams, actions, series, now } = usage;
    const timesOf = (...counted: AsterAction[]) =>
        counted.reduce((sum, each) => sum + (actions[each]?.times ?? 0), 0);
    const spark = toSpark(series);
    return (
        <>
            <SimpleGrid cols={{ base: 2, lg: 4 }}>
                <StatTile
                    label={m.dashboardAsterPeople()}
                    value={people}
                    spark={spark.people}
                />
                <StatTile label={m.dashboardAsterTeams()} value={teams} />
                <StatTile
                    label={m.dashboardAsterRobotsOpened()}
                    value={timesOf(
                        EventType.ASTER_OPEN,
                        EventType.ASTER_EXAMPLE_OPEN
                    )}
                    spark={spark.robotOpens}
                />
                <StatTile
                    label={m.dashboardAsterArticlesOpened()}
                    value={timesOf(EventType.ASTER_ARTICLE_OPEN)}
                    spark={spark.articleOpens}
                />
            </SimpleGrid>
            <SectionCard title={m.dashboardAsterOverTime()}>
                {series.length === 0 ? (
                    <DashboardEmpty title={m.dashboardSharesEmpty()} />
                ) : (
                    <OpensChart series={series} />
                )}
            </SectionCard>
            <ArticlesSection usage={usage} />
            <Section title={m.dashboardAsterHowUsed()}>
                <SimpleGrid cols={{ base: 1, md: 2 }}>
                    <ActionsCard
                        title={m.dashboardAsterOpened()}
                        listed={OPENED}
                        actions={actions}
                    />
                    <ActionsCard
                        title={m.dashboardAsterTools()}
                        listed={ASTER_TOOLS}
                        actions={actions}
                    />
                    <ActionsCard
                        title={m.dashboardAsterChanges()}
                        listed={CHANGES}
                        actions={actions}
                    />
                    <ActionsCard
                        title={m.dashboardAsterAgents()}
                        listed={AGENTS}
                        actions={actions}
                    />
                </SimpleGrid>
            </Section>
            <Section
                title={m.dashboardAsterInAster()}
                caption={m.dashboardVersionRightNow()}
            >
                <SimpleGrid cols={{ base: 2, lg: 4 }}>
                    <StatTile
                        label={m.dashboardAsterTeamRobots()}
                        value={now.robots}
                    />
                    <StatTile
                        label={m.dashboardAsterPublicRobots()}
                        value={now.publicRobots}
                    />
                    <StatTile
                        label={m.dashboardAsterTeamArticles()}
                        value={now.teamArticles}
                    />
                    <StatTile
                        label={m.dashboardAsterConnected()}
                        value={now.peopleWithAgents}
                    />
                </SimpleGrid>
            </Section>
        </>
    );
}

interface ActionsCardProps {
    title: string;
    listed: readonly ListedAction[];
    actions: AsterUsageOut["actions"];
}

/** How often each thing was done, and by how many of those signed in. */
function ActionsCard({ title, listed, actions }: ActionsCardProps): ReactNode {
    const rows = listed.map((action) => ({
        label: actionLabel(action),
        usage: actions[action] ?? { times: 0, people: 0, signedOutTimes: 0 }
    }));
    // Most of it takes an account
    const hasSignedOut = rows.some(({ usage }) => usage.signedOutTimes > 0);
    return (
        <Card>
            <Stack gap="xs">
                <Text fw={FontWeight.SEMI_BOLD}>{title}</Text>
                {rows.every(({ usage }) => usage.times === 0) ? (
                    <DashboardEmpty title={m.dashboardSharesEmpty()} />
                ) : (
                    <Table>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th />
                                <Table.Th ta="right">
                                    {m.dashboardAsterColumnTimes()}
                                </Table.Th>
                                {hasSignedOut && (
                                    <Table.Th ta="right">
                                        {m.dashboardAsterColumnSignedOut()}
                                    </Table.Th>
                                )}
                                <Table.Th ta="right">
                                    {m.dashboardPeople()}
                                </Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {rows.map(({ label, usage }) => (
                                <Table.Tr key={label}>
                                    <Table.Td>{label}</Table.Td>
                                    <Table.Td ta="right">
                                        {formatCount(usage.times)}
                                    </Table.Td>
                                    {hasSignedOut && (
                                        <Table.Td ta="right">
                                            {formatCount(usage.signedOutTimes)}
                                        </Table.Td>
                                    )}
                                    <Table.Td ta="right">
                                        {formatCount(usage.people)}
                                    </Table.Td>
                                </Table.Tr>
                            ))}
                        </Table.Tbody>
                    </Table>
                )}
            </Stack>
        </Card>
    );
}

interface ArticlesSectionProps {
    usage: Pick<AsterUsageOut, "articles" | "teamArticles">;
}

/** Each of Aster's articles, most opened first, then the teams' own as one. */
function ArticlesSection({ usage }: ArticlesSectionProps): ReactNode {
    return (
        <Section
            title={m.dashboardAsterArticles()}
            caption={m.dashboardAsterReadMeans({
                seconds: ARTICLE_READ_SECONDS
            })}
        >
            <Card>
                <Table.ScrollContainer minWidth={ARTICLES_MIN_WIDTH}>
                    <Table striped>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th>
                                    {m.dashboardAsterColumnArticle()}
                                </Table.Th>
                                <Table.Th w={COUNT_WIDTH} ta="right">
                                    {m.dashboardAsterColumnOpened()}
                                </Table.Th>
                                <Table.Th w={COUNT_WIDTH} ta="right">
                                    {m.dashboardAsterColumnRead()}
                                </Table.Th>
                                <Table.Th w={COUNT_WIDTH} ta="right">
                                    {m.dashboardPeople()}
                                </Table.Th>
                                <Table.Th w={COUNT_WIDTH} ta="right">
                                    {m.dashboardAsterColumnByAgents()}
                                </Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {usage.articles.map(({ topic, title, ...row }) => (
                                <ArticleRow key={topic} usage={row}>
                                    <AppLink
                                        href={articlePath(topic)}
                                        withIcon={false}
                                    >
                                        {title}
                                    </AppLink>
                                </ArticleRow>
                            ))}
                            <ArticleRow usage={usage.teamArticles}>
                                <Text inherit c={StatusColor.DIMMED}>
                                    {m.dashboardAsterTeamArticles()}
                                </Text>
                            </ArticleRow>
                        </Table.Tbody>
                    </Table>
                </Table.ScrollContainer>
            </Card>
        </Section>
    );
}

interface ArticleRowProps {
    usage: AsterArticleUsage;
    /** Its name. */
    children: ReactNode;
}

function ArticleRow({ usage, children }: ArticleRowProps): ReactNode {
    const { opens, reads, people, agentReads } = usage;
    return (
        <Table.Tr>
            <Table.Td>{children}</Table.Td>
            <Table.Td ta="right">{formatCount(opens)}</Table.Td>
            <Table.Td ta="right">{formatFraction(reads, opens)}</Table.Td>
            <Table.Td ta="right">{formatCount(people)}</Table.Td>
            <Table.Td ta="right">{formatCount(agentReads)}</Table.Td>
        </Table.Tr>
    );
}

interface OpensChartProps {
    series: AsterDay[];
}

function OpensChart({ series }: OpensChartProps): ReactNode {
    const granularity = pickChartGranularity(series.map(({ day }) => day));
    const data = bucketDays(series, granularity).map(({ bucket, totals }) => ({
        bucket: formatBucket(bucket, granularity),
        ...totals
    }));
    return (
        <LineChart
            h={CHART_HEIGHT}
            data={data}
            dataKey="bucket"
            curveType="monotone"
            withLegend
            withDots={data.length <= MAX_DOTTED_POINTS}
            yAxisProps={{ allowDecimals: false }}
            valueFormatter={formatCount}
            series={[
                {
                    name: "robotOpens",
                    label: m.dashboardAsterRobots(),
                    color: PrimaryColor.FILLED
                },
                {
                    name: "articleOpens",
                    label: m.dashboardAsterArticles(),
                    color: ARTICLES_COLOR,
                    strokeDasharray: ARTICLES_DASH
                }
            ]}
        />
    );
}

function bucketDays(series: AsterDay[], granularity: Granularity) {
    return bucketBy(
        series,
        granularity,
        () => ({ people: 0, robotOpens: 0, articleOpens: 0, days: 0 }),
        (totals, day) => {
            totals.people += day.people;
            totals.robotOpens += day.robotOpens;
            totals.articleOpens += day.articleOpens;
            totals.days++;
        }
    );
}

/** People are averaged over a bucket: one person all week is one person. */
function toSpark(series: AsterDay[]) {
    const buckets = bucketDays(
        series,
        pickGranularity(series.map(({ day }) => day))
    ).map(({ totals }) => totals);
    return {
        people: buckets.map(({ people, days }) => people / days),
        robotOpens: buckets.map(({ robotOpens }) => robotOpens),
        articleOpens: buckets.map(({ articleOpens }) => articleOpens)
    };
}
