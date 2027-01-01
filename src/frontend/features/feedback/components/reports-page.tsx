import {
    Accordion,
    Anchor,
    Badge,
    Button,
    Group,
    Select,
    Stack,
    Text
} from "@mantine/core";
import { ListMagnifyingGlassIcon } from "@phosphor-icons/react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { type ReactNode } from "react";
import {
    FEEDBACK_TOPICS,
    FeedbackSource,
    FeedbackTopic,
    topicLibrary
} from "@backend/features/feedback/contract";
import type { KeptReport } from "@backend/features/feedback/report";
import {
    detailLines,
    errorLines
} from "@backend/features/feedback/report-lines";
import {
    AccessLevel,
    isWithinAccessLevel
} from "@backend/features/auth/access-level";
import { DEFAULT_LIBRARY } from "@backend/features/library/library-id";
import { formatShortTimeAgo } from "../../../lib/format-time";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import {
    useEveryLibraryAccess,
    useReadsLogs,
    useReadsReports
} from "../../auth/access-level";
import {
    AdminsOnly,
    Lines,
    ListFilters,
    PagedList
} from "../../dashboard/admin-list";
import { LOGS_URL } from "../../dashboard/dashboard-nav";
import { topicLabel, typeLabel } from "../labels";
import {
    getReportsQuery,
    type ReportFilters,
    ReportKind
} from "../report-queries";

const ALL = "all";

interface ReportsPageProps {
    filters: ReportFilters;
    onFilter: (filters: ReportFilters) => void;
}

/** What people sent from the app, newest first. */
export function ReportsPage(props: ReportsPageProps): ReactNode {
    const allowed = useReadsReports();
    return (
        <AdminsOnly allowed={allowed} loading={m.dashboardLoadingReports()}>
            <ReportList {...props} />
        </AdminsOnly>
    );
}

/** As the server decides it; see `readableTopics`. */
function useReadableTopics(): FeedbackTopic[] {
    const access = useEveryLibraryAccess();
    return FEEDBACK_TOPICS.filter((topic) =>
        isWithinAccessLevel(
            AccessLevel.ADMIN,
            access[topicLibrary(topic) ?? DEFAULT_LIBRARY].currentAccessLevel
        )
    );
}

function ReportList({ filters, onFilter }: ReportsPageProps): ReactNode {
    const topics = useReadableTopics();
    const query = useInfiniteQuery(getReportsQuery(filters));
    return (
        <Stack>
            <ListFilters
                placeholder={m.reportsSearch()}
                search={filters.search}
                onSearch={(search) => onFilter({ ...filters, search })}
                kinds={[
                    { value: ALL, label: m.adminPageAll() },
                    {
                        value: ReportKind.FEEDBACK,
                        label: m.reportsFeedback()
                    },
                    { value: ReportKind.ERROR, label: m.adminPageErrors() }
                ]}
                kind={filters.kind ?? ALL}
                onKind={(kind) =>
                    onFilter({
                        ...filters,
                        kind: kind === ALL ? undefined : (kind as ReportKind)
                    })
                }
            >
                <Select
                    clearable
                    placeholder={m.reportsAllTopics()}
                    data={topics.map((topic) => ({
                        value: topic,
                        label: topicLabel(topic)
                    }))}
                    value={filters.topic ?? null}
                    onChange={(topic) =>
                        onFilter({
                            ...filters,
                            topic: topic ?? undefined
                        })
                    }
                />
            </ListFilters>
            <PagedList
                query={query}
                loading={m.dashboardLoadingReports()}
                failed={m.reportsLoadFailed()}
                empty={m.reportsEmpty()}
                renderPage={(page) =>
                    page.reports.map((report) => (
                        <ReportRow key={report.id} report={report} />
                    ))
                }
            />
        </Stack>
    );
}

interface ReportRowProps {
    report: KeptReport;
}

function ReportRow({ report }: ReportRowProps): ReactNode {
    const isError = report.source === FeedbackSource.ERROR;
    return (
        <Accordion.Item value={report.id}>
            <Accordion.Control>
                <Group gap="sm" pr="sm">
                    <Stack gap={0} flex={1} miw={0}>
                        <Text lineClamp={2}>{report.title}</Text>
                        <Text c="dimmed" size="xs" truncate>
                            {m.reportsAbout({
                                topic: topicLabel(report.topic),
                                type: typeLabel(report.category)
                            })}
                        </Text>
                    </Stack>
                    {report.times > 1 && (
                        <Badge>{m.reportsTimes({ count: report.times })}</Badge>
                    )}
                    {isError && (
                        <Badge color={StatusColor.ERROR}>{m.logsError()}</Badge>
                    )}
                    <Text c="dimmed" style={{ whiteSpace: "nowrap" }}>
                        {formatShortTimeAgo(report.lastSentAt)}
                    </Text>
                </Group>
            </Accordion.Control>
            <Accordion.Panel>
                <ReportContents report={report} />
            </Accordion.Panel>
        </Accordion.Item>
    );
}

function ReportContents({ report }: ReportRowProps): ReactNode {
    const { part, featureScript, contact, teamNumber, diagnostics } = report;
    const readsLogs = useReadsLogs();
    const navigate = useNavigate();
    const errorId = diagnostics.error?.errorId;
    return (
        <Stack gap="sm">
            {report.message && (
                <Text
                    style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
                >
                    {report.message}
                </Text>
            )}
            {part && (
                <Fact label={m.reportsPart()}>
                    <Anchor href={part.url} target="_blank" size="sm">
                        {part.groupName} / {part.name}
                    </Anchor>
                </Fact>
            )}
            {part?.configuration?.length ? (
                <Lines>{part.configuration.join("\n")}</Lines>
            ) : undefined}
            {featureScript && (
                <Fact label={m.feedbackFeatureScriptLabel()}>
                    <Anchor href={featureScript.url} target="_blank" size="sm">
                        {featureScript.name} {featureScript.releaseVersion}
                    </Anchor>
                </Fact>
            )}
            {contact && (
                <Fact label={m.reportsDiscordUsername()}>{contact}</Fact>
            )}
            {teamNumber !== undefined && (
                <Fact label={m.reportsTeamNumber()}>{teamNumber}</Fact>
            )}
            {diagnostics.error && (
                <Lines>{errorLines(diagnostics.error).join("\n")}</Lines>
            )}
            <Lines>
                {[
                    `Sent: ${new Date(report.createdAt).toLocaleString()}`,
                    ...detailLines(report)
                ].join("\n")}
            </Lines>
            {errorId && readsLogs && (
                <Group>
                    <Button
                        leftSection={<ListMagnifyingGlassIcon />}
                        onClick={() =>
                            void navigate({
                                to: LOGS_URL,
                                search: { search: errorId }
                            })
                        }
                    >
                        {m.reportsShowLogs()}
                    </Button>
                </Group>
            )}
        </Stack>
    );
}

interface FactProps {
    label: string;
    children: ReactNode;
}

function Fact({ label, children }: FactProps): ReactNode {
    return (
        <Group gap="xs">
            <Text c="dimmed">{label}</Text>
            <Text component="div">{children}</Text>
        </Group>
    );
}
