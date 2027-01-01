import { Accordion, Badge, Group, Stack, Text } from "@mantine/core";
import { useInfiniteQuery } from "@tanstack/react-query";
import { type ReactNode } from "react";
import { type LogLine, LogLevel } from "@backend/features/server-logs/contract";
import { formatShortTimeAgo } from "../../lib/format-time";
import { StatusColor } from "../../lib/style-constants";
import { m } from "../../paraglide/messages";
import { useReadsLogs } from "../auth/access-level";
import {
    AdminsOnly,
    Lines,
    ListFilters,
    PagedList
} from "../dashboard/admin-list";
import { getLogsQuery, type LogFilters } from "./queries";

const ALL = "all";

interface LogsPageProps {
    filters: LogFilters;
    onFilter: (filters: LogFilters) => void;
}

/** The server's warnings and errors, newest first. */
export function LogsPage(props: LogsPageProps): ReactNode {
    const allowed = useReadsLogs();
    return (
        <AdminsOnly allowed={allowed} loading={m.logsLoading()}>
            <LogList {...props} />
        </AdminsOnly>
    );
}

function LogList({ filters, onFilter }: LogsPageProps): ReactNode {
    const query = useInfiniteQuery(getLogsQuery(filters));
    return (
        <Stack>
            <ListFilters
                placeholder={m.logsSearch()}
                search={filters.search}
                onSearch={(search) => onFilter({ ...filters, search })}
                kinds={[
                    { value: ALL, label: m.adminPageAll() },
                    { value: LogLevel.ERROR, label: m.adminPageErrors() },
                    { value: LogLevel.WARNING, label: m.logsWarnings() }
                ]}
                kind={filters.level ?? ALL}
                onKind={(kind) =>
                    onFilter({
                        ...filters,
                        level: kind === ALL ? undefined : (kind as LogLevel)
                    })
                }
            />
            <PagedList
                query={query}
                loading={m.logsLoading()}
                failed={m.logsLoadFailed()}
                empty={m.logsEmpty()}
                renderPage={(page) =>
                    page.lines.map((line) => (
                        <LogRow key={line.id} line={line} />
                    ))
                }
            />
        </Stack>
    );
}

interface LogRowProps {
    line: LogLine;
}

function LogRow({ line }: LogRowProps): ReactNode {
    return (
        <Accordion.Item value={String(line.id)}>
            <Accordion.Control>
                <Group gap="sm" pr="sm">
                    <LevelBadge level={line.level} />
                    <Stack gap={0} flex={1} miw={0}>
                        <Text
                            lineClamp={2}
                            style={{ overflowWrap: "anywhere" }}
                        >
                            {line.message}
                        </Text>
                        {line.source && (
                            <Text c="dimmed" size="xs" truncate>
                                {line.source}
                            </Text>
                        )}
                    </Stack>
                    <Text c="dimmed" style={{ whiteSpace: "nowrap" }}>
                        {formatShortTimeAgo(line.at)}
                    </Text>
                </Group>
            </Accordion.Control>
            <Accordion.Panel>
                <Lines>
                    {[
                        new Date(line.at).toLocaleString(),
                        line.message,
                        line.detail
                    ]
                        .filter((each) => each !== undefined)
                        .join("\n")}
                </Lines>
            </Accordion.Panel>
        </Accordion.Item>
    );
}

interface LevelBadgeProps {
    level: LogLevel;
}

function LevelBadge({ level }: LevelBadgeProps): ReactNode {
    switch (level) {
        case LogLevel.ERROR:
            return <Badge color={StatusColor.ERROR}>{m.logsError()}</Badge>;
        case LogLevel.WARNING:
            return <Badge color={StatusColor.WARNING}>{m.logsWarning()}</Badge>;
    }
}
