import {
    Badge,
    Button,
    Card,
    Code,
    Collapse,
    Group,
    List,
    Paper,
    SegmentedControl,
    Select,
    Stack,
    Table,
    Text,
    TextInput,
    Title
} from "@mantine/core";
import {
    BookOpenIcon,
    CaretDownIcon,
    CaretRightIcon,
    MagnifyingGlassIcon,
    WarningIcon
} from "@phosphor-icons/react";
import { type ReactNode, useMemo, useRef, useState } from "react";
import {
    type CheckLimit,
    type CheckOut,
    CHECKS_TOPIC,
    type ChecksOut,
    type GuideOut,
    guidePiece,
    type SaidFinding
} from "@backend/features/aster/checks-contract";
import { isToReview } from "../../../../../skill/src/assembly/article-marks.ts";
import {
    articlePath,
    excerptOf
} from "../../../../../skill/src/assembly/articles.ts";
import { titleOf } from "../../../../../skill/src/assembly/report.ts";
import { Callout } from "../../../components/callout";
import { StatusIcon } from "../../../components/status-icon";
import { useIsNarrow } from "../../../lib/layout";
import { Status } from "../../../lib/status";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import appStyles from "../../../lib/styles.module.css";
import { m } from "../../../paraglide/messages";
import { UnreadNotice } from "../../assemblies/components/comment-failed";
import { findingStatus } from "../../assemblies/finding-status";
import { type Commenting, useCommenting } from "../use-commenting";
import { ReviewProvider, useReview, useUnreadReviews } from "../use-review";
import { ArticleCommenting } from "./article-comments";
import { CommentButton, CommentsButton } from "./comment-buttons";
import { MarkButton } from "./mark-button";
import { ReviewCounts } from "./review-counts";
import { WikiLink } from "./wiki-link";
import styles from "./article-page.module.css";

const NONE: ReadonlySet<string> = new Set();

enum Shown {
    ALL = "all",
    TO_REVIEW = "to-review",
    NO_ARTICLE = "no-article",
    GUIDES = "guides"
}

/** What every check and guide says, for the wiki's admins to mark and comment on. */
export function ChecksPage(props: ChecksOut): ReactNode {
    const { version, checks, guides } = props;
    const commenting = useCommenting(CHECKS_TOPIC);
    const review = useReview(CHECKS_TOPIC, version);
    const unreadReviews = useUnreadReviews();
    const isNarrow = useIsNarrow();
    const pageRef = useRef<HTMLDivElement>(null);
    const [shown, setShown] = useState(Shown.ALL);
    const [search, setSearch] = useState("");
    /** Those to review when that was picked, so that one stays once it's marked. */
    const [toReview, setToReview] = useState<ReadonlySet<string>>(NONE);
    const show = (next: Shown) => {
        setShown(next);
        setToReview(
            new Set(review?.pieces.filter(isToReview).map(({ id }) => id))
        );
    };
    const choices = [
        { value: Shown.ALL, label: m.asterChecksAll() },
        { value: Shown.TO_REVIEW, label: m.asterChecksToReview() },
        {
            value: Shown.NO_ARTICLE,
            label: m.asterChecksNoArticleCount({
                count: checks.filter(({ article }) => !article).length
            })
        },
        { value: Shown.GUIDES, label: m.asterChecksGuides() }
    ];
    const sections = useMemo(
        () => [
            ...checks.map(({ id }) => ({
                id: id,
                title: titleOf(id)
            })),
            ...guides.map(({ id, title }) => ({ id: guidePiece(id), title }))
        ],
        [checks, guides]
    );
    const sought = search.trim().toLowerCase();
    const isShown = (piece: string, words: object) =>
        (shown !== Shown.TO_REVIEW || toReview.has(piece)) &&
        JSON.stringify([piece, words]).toLowerCase().includes(sought);
    const shownChecks = checks.filter(
        (check) =>
            shown !== Shown.GUIDES &&
            (shown !== Shown.NO_ARTICLE || !check.article) &&
            isShown(check.id, [titleOf(check.id), check])
    );
    const shownGuides = guides.filter(
        (guide) =>
            shown !== Shown.NO_ARTICLE && isShown(guidePiece(guide.id), guide)
    );
    return (
        <ReviewProvider value={review}>
            <Group align="start" gap="xl" wrap="nowrap">
                <Stack
                    ref={pageRef}
                    flex={1}
                    miw={0}
                    maw={900}
                    mx="auto"
                    className={styles.words}
                >
                    <Group justify="space-between">
                        <Title order={2}>{m.asterChecks()}</Title>
                        {commenting && (
                            <CommentsButton commenting={commenting} />
                        )}
                    </Group>
                    {unreadReviews && (
                        <UnreadNotice
                            {...unreadReviews}
                            text={m.asterMarksFailed()}
                        />
                    )}
                    <Paper
                        withBorder
                        shadow="sm"
                        p="xs"
                        className={styles.review}
                    >
                        <Stack gap="xs">
                            <Group gap="sm" justify="space-between">
                                {isNarrow ? (
                                    <Select
                                        value={shown}
                                        onChange={(next) => next && show(next)}
                                        data={choices}
                                    />
                                ) : (
                                    <SegmentedControl
                                        value={shown}
                                        onChange={show}
                                        data={choices}
                                    />
                                )}
                                <ReviewCounts pieces={review?.pieces} />
                            </Group>
                            <TextInput
                                type="search"
                                placeholder={m.asterChecksSearch()}
                                leftSection={<MagnifyingGlassIcon />}
                                value={search}
                                onChange={({ currentTarget }) =>
                                    setSearch(currentTarget.value)
                                }
                            />
                            {review?.failure && (
                                <Callout
                                    status={Status.ERROR}
                                    text={review.failure}
                                />
                            )}
                        </Stack>
                    </Paper>
                    {shownChecks.map((check) => (
                        <CheckCard
                            key={check.id}
                            check={check}
                            guide={guides.find(({ id }) => id === check.guide)}
                            commenting={commenting}
                        />
                    ))}
                    {shownGuides.map((guide) => (
                        <GuideCard
                            key={guide.id}
                            guide={guide}
                            checks={checks.filter(
                                (check) =>
                                    check.guide === guide.id && !check.article
                            )}
                            commenting={commenting}
                        />
                    ))}
                    {!shownChecks.length && !shownGuides.length && (
                        <Text c={StatusColor.DIMMED}>
                            {m.asterArticleNoMatches()}
                        </Text>
                    )}
                </Stack>
                {commenting && (
                    <ArticleCommenting
                        commenting={commenting}
                        article={{ title: m.asterChecks(), sections }}
                        articleRef={pageRef}
                    />
                )}
            </Group>
        </ReviewProvider>
    );
}

interface ReviewedCardProps {
    /** What it's marked and commented on as. */
    piece: string;
    title: string;
    commenting: Commenting | undefined;
    children: ReactNode;
}

function ReviewedCard(props: ReviewedCardProps): ReactNode {
    const { piece, title, commenting, children } = props;
    return (
        <Card withBorder component="section" id={piece}>
            <Stack gap="sm">
                <Group gap="xs">
                    <Title order={4}>{title}</Title>
                    {commenting && (
                        <CommentButton
                            onComment={() =>
                                commenting.comment({ section: piece })
                            }
                        />
                    )}
                    <MarkButton target={piece} />
                </Group>
                {children}
            </Stack>
        </Card>
    );
}

interface CheckCardProps {
    check: CheckOut;
    /** What its findings show where there's no article. */
    guide: GuideOut | undefined;
    commenting: Commenting | undefined;
}

function CheckCard(props: CheckCardProps): ReactNode {
    const { check, guide, commenting } = props;
    const { id, findings, limits, article } = check;
    const excerpt = article && excerptOf(article);
    return (
        <ReviewedCard piece={id} title={titleOf(id)} commenting={commenting}>
            {byMessage(findings).map(([finding, fixes]) => (
                <Group
                    key={finding.severity + finding.message}
                    gap="sm"
                    align="start"
                    wrap="nowrap"
                >
                    <StatusIcon
                        status={findingStatus(finding)}
                        size={IconSize.SMALL}
                        className={appStyles.noShrink}
                    />
                    <Stack gap={4}>
                        <Text>{withGaps(finding.message)}</Text>
                        {fixes.map((fix) => (
                            <Text key={fix} size="sm" c={StatusColor.DIMMED}>
                                {withGaps(fix)}
                            </Text>
                        ))}
                    </Stack>
                </Group>
            ))}
            <Group gap="sm">
                {excerpt ? (
                    <Group gap={6} wrap="nowrap">
                        <BookOpenIcon />
                        <WikiLink
                            href={articlePath(
                                excerpt.topic,
                                excerpt.section.id
                            )}
                        >
                            {m.asterArticleSection({
                                article: excerpt.article.title,
                                section: excerpt.section.title
                            })}
                        </WikiLink>
                    </Group>
                ) : (
                    <Badge
                        color={StatusColor.WARNING}
                        leftSection={<WarningIcon />}
                    >
                        {m.asterChecksNoArticle()}
                    </Badge>
                )}
                {!excerpt && guide && (
                    <Text size="sm" c={StatusColor.DIMMED}>
                        {m.asterCheckGuide({ title: guide.title })}
                    </Text>
                )}
            </Group>
            {limits.length > 0 && <Limits limits={limits} />}
        </ReviewedCard>
    );
}

/** Each thing that's said, with every way to fix it. */
function byMessage(findings: SaidFinding[]): [SaidFinding, string[]][] {
    const groups = Map.groupBy(
        findings,
        ({ severity, message }) => severity + message
    );
    return [...groups.values()].map((group) => [
        group[0],
        group.flatMap(({ fix }) => fix ?? [])
    ]);
}

/** What's in brackets is filled in once the check has looked. */
function withGaps(text: string): ReactNode {
    return text
        .split(/\[(.+?)\]/)
        .map((each, i) => (i % 2 ? <Code key={i}>{each}</Code> : each));
}

interface LimitsProps {
    limits: CheckLimit[];
}

function Limits(props: LimitsProps): ReactNode {
    const { limits } = props;
    const [isOpen, setIsOpen] = useState(false);
    return (
        <div>
            <Button
                variant="subtle"
                color={StatusColor.NEUTRAL}
                size="compact-sm"
                leftSection={isOpen ? <CaretDownIcon /> : <CaretRightIcon />}
                onClick={() => setIsOpen(!isOpen)}
            >
                {m.asterCheckLimits()}
            </Button>
            <Collapse expanded={isOpen}>
                <Table>
                    <Table.Tbody>
                        {limits.map(({ value, about }) => (
                            <Table.Tr key={value + about}>
                                <Table.Td>{value}</Table.Td>
                                <Table.Td>{about}</Table.Td>
                            </Table.Tr>
                        ))}
                    </Table.Tbody>
                </Table>
            </Collapse>
        </div>
    );
}

interface GuideCardProps {
    guide: GuideOut;
    /** Those whose findings show it. */
    checks: CheckOut[];
    commenting: Commenting | undefined;
}

function GuideCard(props: GuideCardProps): ReactNode {
    const { guide, checks, commenting } = props;
    const { id, title, points } = guide;
    return (
        <ReviewedCard
            piece={guidePiece(id)}
            title={m.asterCheckGuide({ title })}
            commenting={commenting}
        >
            <List spacing="xs">
                {points.map((point) => (
                    <List.Item key={point}>
                        <Text>{point}</Text>
                    </List.Item>
                ))}
            </List>
            <Text size="sm" c={StatusColor.DIMMED}>
                {checks.length
                    ? m.asterGuideShownWith({
                          checks: checks.map(({ id }) => titleOf(id)).join(", ")
                      })
                    : m.asterGuideNotShown()}
            </Text>
        </ReviewedCard>
    );
}
