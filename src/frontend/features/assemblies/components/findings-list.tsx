import { Divider, NavLink, Stack, Text } from "@mantine/core";
import { type ReactNode } from "react";
import {
    articlePath,
    type Excerpt,
    excerptOf
} from "../../../../../skill/src/assembly/articles.ts";
import {
    type Guide,
    GUIDES
} from "../../../../../skill/src/assembly/guides.ts";
import {
    type Finding,
    listed,
    type Report,
    titleOf
} from "../../../../../skill/src/assembly/report.ts";
import { AppLink } from "../../../components/app-link";
import { StatusIcon } from "../../../components/status-icon";
import { Status } from "../../../lib/status";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { findingStatus } from "../finding-status";
import { useHover } from "../hovering";
import { ArticleText } from "./article-text";
import { GuideText } from "./guide-text";

interface FindingsListProps {
    findings: Finding[];
    /** Those the file accepts, with why. */
    accepted: (Finding & { why: string })[];
    /** What of it is block CAD. */
    blockCad?: Report["blockCad"];
    /** Checks the team turned off, with why. */
    off?: Report["off"];
    /** Those of the team's own checks, by check. */
    guides?: Report["guides"];
    /** Where the app is, for links to its articles. @default this page's */
    appUrl?: string;
    /** Said where there are none. */
    empty: string;
    /** Shows the parts of findings that are the same but for the copy, in the pose they're in. `hasMore` is whether there's more to read under them. */
    onShow: (findings: Finding[], hasMore: boolean) => void;
}

/** What the checks found, in their own words, with more to go on where there is any. */
export function FindingsList(props: FindingsListProps): ReactNode {
    const { findings, accepted, off = [], guides, empty, onShow } = props;
    const hover = useHover();
    const { appUrl = "", blockCad } = props;
    const shownGuides: Record<string, Guide | undefined> = {
        ...GUIDES,
        ...guides
    };
    return (
        <Stack gap={0}>
            {blockCad && (
                <NavLink
                    component="div"
                    label={m.assemblyViewerBlockCad()}
                    description={blockCadText(blockCad)}
                    leftSection={
                        <StatusIcon
                            status={Status.INFO}
                            size={IconSize.SMALL}
                        />
                    }
                />
            )}
            {findings.length === 0 && (
                <NavLink
                    component="div"
                    disabled
                    label={empty}
                    leftSection={
                        <StatusIcon
                            status={Status.SUCCESS}
                            size={IconSize.SMALL}
                        />
                    }
                />
            )}
            {groupCopies(findings).map(({ message, fix, group }) => {
                const [{ guide: name, article: part }] = group;
                const excerpt = part && excerptOf(part);
                // An article has what its guide does, and more
                const guide = excerpt ? undefined : name && shownGuides[name];
                const hasMore = excerpt !== undefined || guide !== undefined;
                return (
                    <NavLink
                        key={`${message} ${fix}`}
                        label={<Message group={group}>{message}</Message>}
                        description={fix}
                        leftSection={
                            <StatusIcon
                                status={findingStatus(group[0])}
                                size={IconSize.SMALL}
                            />
                        }
                        onClick={() => onShow(group, hasMore)}
                        {...hover(group.flatMap(({ parts }) => parts))}
                    >
                        {(excerpt || guide) && (
                            <>
                                {excerpt && (
                                    <ArticleExcerpt
                                        excerpt={excerpt}
                                        appUrl={appUrl}
                                    />
                                )}
                                {guide && <GuideText guide={guide} />}
                            </>
                        )}
                    </NavLink>
                );
            })}
            {accepted.length > 0 && (
                <Divider
                    label={m.assemblyViewerAccepted()}
                    labelPosition="left"
                    mx="sm"
                    my="xs"
                />
            )}
            {groupCopies(accepted).map(({ message, fix, group }) => (
                <NavLink
                    key={`${message} ${fix}`}
                    label={<Message group={group}>{message}</Message>}
                    description={group[0].why}
                    onClick={() => onShow(group, false)}
                    {...hover(group.flatMap(({ parts }) => parts))}
                />
            ))}
            {off.length > 0 && (
                <Divider
                    label={m.assemblyViewerTurnedOff()}
                    labelPosition="left"
                    mx="sm"
                    my="xs"
                />
            )}
            {off.map(({ check, why }) => (
                <NavLink
                    key={check}
                    component="div"
                    label={titleOf(check)}
                    description={why}
                />
            ))}
        </Stack>
    );
}

/** Which of it has only had its layout checked. */
function blockCadText({
    isWhole,
    others
}: NonNullable<Report["blockCad"]>): string {
    const names = listed(others);
    if (!isWhole) return m.assemblyViewerBlockCadOnly({ names });
    return others.length > 0
        ? m.assemblyViewerBlockCadExcept({ names })
        : m.assemblyViewerBlockCadAll();
}

interface ArticleExcerptProps {
    excerpt: Excerpt;
    appUrl: string;
}

/** The start of what an article says of it, and the way to the rest. */
function ArticleExcerpt(props: ArticleExcerptProps): ReactNode {
    const { excerpt, appUrl } = props;
    const { topic, article, section } = excerpt;
    return (
        <Stack gap="xs" pb="sm" pe="md">
            <ArticleText appUrl={appUrl}>{section.text[0]}</ArticleText>
            <AppLink href={appUrl + articlePath(topic, section.id)} size="sm">
                {m.asterArticleSection({
                    article: article.title,
                    section: section.title
                })}
            </AppLink>
        </Stack>
    );
}

interface MessageProps {
    /** Every finding it's said of. */
    group: Finding[];
    children: string;
}

function Message(props: MessageProps): ReactNode {
    const { group, children } = props;
    return (
        <>
            {children}
            {group.length > 1 && (
                <Text span inherit c={StatusColor.DIMMED}>
                    {` ×${group.length}`}
                </Text>
            )}
        </>
    );
}

interface FindingGroup<T> {
    message: string;
    fix?: string;
    group: T[];
}

/** Findings that differ only in the copy, such as `Screws <2>`, as one. */
function groupCopies<T extends Finding>(findings: T[]): FindingGroup<T>[] {
    const groups = new Map<string, FindingGroup<T>>();
    for (const finding of findings) {
        const message = withoutCopies(finding.message);
        const fix = finding.fix && withoutCopies(finding.fix);
        const key = `${message}\n${fix}`;
        const { group } = groups.get(key) ?? { group: [] };
        groups.set(key, { message, fix, group: [...group, finding] });
    }
    return [...groups.values()].map((each) => {
        const { message, fix } = each.group[0];
        return each.group.length > 1 ? each : { ...each, message, fix };
    });
}

function withoutCopies(text: string): string {
    return text.replace(/ <\d+>/g, "");
}
