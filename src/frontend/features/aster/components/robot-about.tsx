import { Button, Group, Stack, Text } from "@mantine/core";
import {
    ArrowSquareOutIcon,
    InfoIcon,
    PencilSimpleIcon
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import type { DesignOut } from "@backend/features/aster/contract";
import { blueAllianceUrl } from "@backend/features/aster/records-contract";
import { articlePath } from "../../../../../skill/src/assembly/articles.ts";
import { AppLink } from "../../../components/app-link";
import { SectionNotice } from "../../../components/app-notice";
import {
    FontWeight,
    IconSize,
    StatusColor
} from "../../../lib/style-constants";
import { openUrlInNewTab } from "../../../lib/url";
import { m } from "../../../paraglide/messages";
import { openRecordForm } from "../open-record-form";
import { useArticlesQuery } from "../queries";
import { robotTeamLine, seasonLine } from "../record-values";

interface RobotAboutProps {
    design: DesignOut;
    link: string | undefined;
}

/** When a robot played, and the articles on it. Whoever can change the robot says when here. */
export function RobotAbout(props: RobotAboutProps): ReactNode {
    const { design, link } = props;
    const { id, team, record, manage } = design;
    const sections = useSectionsOn(id);
    const cadUrl = record?.cadUrl;
    if (!record) {
        return (
            <SectionNotice
                icon={<InfoIcon size={IconSize.SECTION} />}
                title={m.asterRecordNone()}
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
    return (
        <Stack>
            <Group justify="space-between" wrap="wrap">
                <Stack gap={0}>
                    <Text c={StatusColor.DIMMED}>
                        {robotTeamLine(team, record)}
                    </Text>
                    <Text c={StatusColor.DIMMED}>{seasonLine(record)}</Text>
                </Stack>
                <Group gap="xs" wrap="wrap">
                    {cadUrl && (
                        <Button
                            variant="default"
                            leftSection={<ArrowSquareOutIcon />}
                            onClick={() => openUrlInNewTab(cadUrl)}
                        >
                            {m.asterOpenCad()}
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
                </Group>
            </Group>
            {sections.length > 0 && <InArticles sections={sections} />}
        </Stack>
    );
}

interface InArticlesProps {
    sections: { url: string; name: string }[];
}

function InArticles(props: InArticlesProps): ReactNode {
    return (
        <Stack gap="xs">
            <Text fw={FontWeight.SEMI_BOLD}>{m.asterInArticles()}</Text>
            {props.sections.map(({ url, name }) => (
                <AppLink key={url} href={url}>
                    {name}
                </AppLink>
            ))}
        </Stack>
    );
}

/** A robot's own article, then the sections of others that show it. */
function useSectionsOn(id: string): InArticlesProps["sections"] {
    const { data } = useArticlesQuery();
    const articles = [
        ...(data?.articles ?? []),
        ...(data?.mine ?? []).map((each) => ({ ...each, topic: each.id }))
    ];
    const own = articles.filter(({ topic }) => topic === id);
    const others = articles.filter(({ topic }) => topic !== id);
    const sections = others.flatMap(({ topic, title, shows }) =>
        shows
            .filter(({ robot }) => robot === id)
            .map(({ section, title: part }) => ({
                url: articlePath(topic, section),
                name: m.asterArticleSection({ article: title, section: part })
            }))
    );
    return [
        ...own.map(({ topic, title }) => ({
            url: articlePath(topic),
            name: title
        })),
        ...sections
    ];
}
