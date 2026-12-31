import {
    Button,
    FileButton,
    Group,
    SimpleGrid,
    Stack,
    Text
} from "@mantine/core";
import {
    ArrowSquareOutIcon,
    FileArrowUpIcon,
    LightbulbIcon,
    PencilSimpleIcon,
    PlusIcon
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { articlePath } from "../../../../../skill/src/assembly/articles.ts";
import { AppLink } from "../../../components/app-link";
import type { DesignOut } from "@backend/features/aster/contract";
import { blueAllianceUrl } from "@backend/features/aster/methods-contract";
import {
    SectionError,
    SectionLoading,
    SectionNotice
} from "../../../components/app-notice";
import {
    FontWeight,
    IconSize,
    StatusColor
} from "../../../lib/style-constants";
import { openUrlInNewTab } from "../../../lib/url";
import { m } from "../../../paraglide/messages";
import { openMethodForm, openRecordForm } from "../open-method-forms";
import {
    useAddMethodsMutation,
    useArticlesQuery,
    useRobotMethodsQuery
} from "../queries";
import { builtByLabel } from "../record-values";
import { MethodCard } from "./method-card";

interface RobotMethodsProps {
    design: DesignOut;
    link: string | undefined;
}

/** When a robot played, and what worked on it. Whoever can change the robot changes them here. */
export function RobotMethods(props: RobotMethodsProps): ReactNode {
    const { design, link } = props;
    const { id, team, record, documents, manage } = design;
    const methodsQuery = useRobotMethodsQuery(id, link);
    const addFile = useAddMethodsMutation(id, documents);
    const cadUrl = record?.cadUrl;
    if (!record) {
        return (
            <SectionNotice
                icon={<LightbulbIcon size={IconSize.SECTION} />}
                title={m.asterMethodsNone()}
                description={m.asterPastRobotDescription()}
                action={
                    manage && (
                        <Button onClick={() => openRecordForm(id, link)}>
                            {m.asterPastRobot()}
                        </Button>
                    )
                }
            />
        );
    }
    const blueAlliance = blueAllianceUrl(team, record);
    const add = manage && (
        <Button
            leftSection={<PlusIcon />}
            onClick={() => openMethodForm(id, record, documents)}
        >
            {m.asterMethodAdd()}
        </Button>
    );
    return (
        <Stack>
            <Group justify="space-between" wrap="wrap">
                <Text c={StatusColor.DIMMED}>
                    {[
                        record.builtBy !== undefined &&
                            m.asterBuiltByTeam({
                                team: builtByLabel(team, record.builtBy)
                            }),
                        m.asterSeasonOf({ season: String(record.season) }),
                        record.results
                    ]
                        .filter(Boolean)
                        .join(" · ")}
                </Text>
                <Group gap="xs" wrap="wrap">
                    {cadUrl && (
                        <Button
                            variant="default"
                            leftSection={<ArrowSquareOutIcon />}
                            onClick={() => openUrlInNewTab(cadUrl)}
                        >
                            {m.asterMethodOpenCad()}
                        </Button>
                    )}
                    {blueAlliance && (
                        <Button
                            variant="default"
                            leftSection={<ArrowSquareOutIcon />}
                            onClick={() => openUrlInNewTab(blueAlliance)}
                        >
                            {m.asterBlueAlliance()}
                        </Button>
                    )}
                    {manage && (
                        <Button
                            variant="default"
                            leftSection={<PencilSimpleIcon />}
                            onClick={() => openRecordForm(id, link, record)}
                        >
                            {m.asterRecordEdit()}
                        </Button>
                    )}
                    {manage && (
                        <FileButton
                            accept="application/json"
                            onChange={(file) => file && addFile.mutate(file)}
                        >
                            {(props) => (
                                <Button
                                    {...props}
                                    variant="default"
                                    leftSection={<FileArrowUpIcon />}
                                    loading={addFile.isPending}
                                >
                                    {m.asterMethodsAddFile()}
                                </Button>
                            )}
                        </FileButton>
                    )}
                    {add}
                </Group>
            </Group>
            <InArticles robot={id} />
            {methodsQuery.isPending ? (
                <SectionLoading title={m.asterMethodsLoading()} />
            ) : methodsQuery.isError ? (
                <SectionError
                    title={m.asterMethodsFailed()}
                    error={methodsQuery.error}
                />
            ) : methodsQuery.data.methods.length === 0 ? (
                <SectionNotice
                    icon={<LightbulbIcon size={IconSize.SECTION} />}
                    title={m.asterMethodsNone()}
                />
            ) : (
                <SimpleGrid cols={{ base: 1, sm: 2 }}>
                    {methodsQuery.data.methods.map((method) => (
                        <MethodCard
                            key={method.id}
                            method={method}
                            canApprove={methodsQuery.data.canApprove}
                            link={link}
                            isOnRobot
                            onEdit={
                                manage &&
                                (() =>
                                    openMethodForm(
                                        id,
                                        record,
                                        documents,
                                        method
                                    ))
                            }
                        />
                    ))}
                </SimpleGrid>
            )}
        </Stack>
    );
}

interface InArticlesProps {
    robot: string;
}

/** The sections of articles that show a robot, where any do. */
function InArticles(props: InArticlesProps): ReactNode {
    const { data } = useArticlesQuery();
    const found = (data?.articles ?? []).flatMap(({ topic, title, shows }) =>
        shows
            .filter(({ robot }) => robot === props.robot)
            .map(({ section, title: part }) => ({
                url: articlePath(topic, section),
                name: m.asterArticleSection({ article: title, section: part })
            }))
    );
    if (!found.length) return null;
    return (
        <Stack gap="xs">
            <Text fw={FontWeight.SEMI_BOLD}>{m.asterInArticles()}</Text>
            {found.map(({ url, name }) => (
                <AppLink key={url} href={url}>
                    {name}
                </AppLink>
            ))}
        </Stack>
    );
}
