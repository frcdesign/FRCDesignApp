import {
    Alert,
    Anchor,
    Button,
    Card,
    Checkbox,
    Group,
    SegmentedControl,
    SimpleGrid,
    Stack,
    Text,
    Title
} from "@mantine/core";
import { BookOpenIcon, CubeIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { type ReactNode, useMemo, useRef, useState } from "react";
import {
    blueAllianceUrl,
    modelPath
} from "@backend/features/aster/records-contract";
import {
    type Article,
    type ArticleAlert,
    type ArticleExample,
    type ArticleLabel,
    type ArticleLink,
    articlePath,
    INTRO_ID,
    LESSON_IDS,
    type ArticleSection,
    type ArticleWay
} from "../../../../../skill/src/assembly/articles.ts";
import {
    INTRO_PIECE,
    pieceId
} from "../../../../../skill/src/assembly/article-marks.ts";
import type { LibraryRobot } from "../../../../../skill/src/assembly/library-robots.ts";
import {
    heldIn,
    isArticleId,
    recordOf,
    summarizeArticle
} from "../../../../../skill/src/assembly/read-article.ts";
import { AppLink } from "../../../components/app-link";
import { StatusIcon } from "../../../components/status-icon";
import { useHasRoom } from "../../../lib/layout";
import { Status, STATUS_COLOR } from "../../../lib/status";
import {
    FontWeight,
    IconSize,
    StatusColor
} from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { articleName, robotOf } from "../article-groups";
import { robotTeamLine, seasonLine } from "../record-values";
import { useArticlesQuery } from "../queries";
import { useCommenting } from "../use-commenting";
import { ReviewProvider, useReview, useUnreadReviews } from "../use-review";
import { UnreadNotice } from "../../assemblies/components/comment-failed";
import { ArticleCommenting } from "./article-comments";
import { CommentButton, CommentsButton } from "./comment-buttons";
import { ArticleMenu } from "./article-menu";
import { MarkButton } from "./mark-button";
import { ReviewBar } from "./review-bar";
import {
    ArticleWords,
    PointingProvider,
    SectionMentions
} from "./article-words";
import { WikiLink } from "./wiki-link";
import { CopyLinkButton } from "./copy-link-button";
import { ExampleModel } from "./example-model";
import { PlateDrawing } from "./plate-drawing";
import { VerdictFrame } from "./verdict-frame";
import { RobotThumbnail } from "./robot-thumbnail";
import styles from "./article-page.module.css";

interface ArticlePageProps {
    topic: string;
    article: Article;
}

/** An article: what there is to choose from, what each costs, and robots that did it. */
export function ArticlePage(props: ArticlePageProps): ReactNode {
    const { topic, article } = props;
    const { title, intro, sections, links } = article;
    const commenting = useCommenting(topic);
    const review = useReview(topic, article.version);
    const unreadReviews = useUnreadReviews();
    const robot = robotOf(topic);
    const articleRef = useRef<HTMLDivElement>(null);
    // The comments take its place
    const hasAside = useHasRoom(1400) && !commenting?.isOpen;
    const anchors = sections.map(({ id, title }) => (
        <Anchor key={id} href={`#${id}`}>
            {title}
        </Anchor>
    ));
    const aside = hasAside && (
        <Stack className={styles.aside}>
            <AsideList title={m.asterArticleOnPage()}>{anchors}</AsideList>
            <RobotsShown topic={topic} article={article} />
        </Stack>
    );
    const words = (
        <Stack
            gap="xl"
            ref={articleRef}
            flex={1}
            miw={0}
            className={styles.words}
        >
            {review && <ReviewBar review={review} />}
            {unreadReviews && (
                <UnreadNotice {...unreadReviews} text={m.asterMarksFailed()} />
            )}
            <Stack gap="sm" id={INTRO_ID} component="section">
                <Group justify="space-between" wrap="wrap">
                    <Group gap="xs">
                        <Title order={2}>{title}</Title>
                        <CopyLinkButton path={articlePath(topic)} />
                        {commenting && (
                            <CommentButton
                                onComment={() =>
                                    commenting.comment({ section: INTRO_ID })
                                }
                            />
                        )}
                        <MarkButton target={INTRO_PIECE} />
                    </Group>
                    <Group gap="xs" flex="none" wrap="nowrap">
                        {commenting && (
                            <CommentsButton commenting={commenting} />
                        )}
                        {!isArticleId(topic) && (
                            <ArticleMenu id={topic} article={article} />
                        )}
                    </Group>
                </Group>
                {robot && <RobotHeader robot={robot} />}
                <ArticleWords>{intro}</ArticleWords>
                {!hasAside && (
                    <Group gap="md" wrap="wrap">
                        {anchors}
                    </Group>
                )}
            </Stack>
            {sections.map((section) => (
                <SectionMentions key={section.id} section={section}>
                    <Section
                        topic={topic}
                        section={section}
                        onComment={
                            commenting &&
                            ((quote) =>
                                commenting.comment({
                                    section: section.id,
                                    quote
                                }))
                        }
                    />
                </SectionMentions>
            ))}
            {links.length > 0 && (
                <Stack gap="xs">
                    <Title order={3}>{m.asterArticleMore()}</Title>
                    <Links links={links} />
                </Stack>
            )}
        </Stack>
    );
    return (
        <ReviewProvider value={review}>
            <Group align="start" gap="xl" wrap="nowrap">
                {words}
                {aside}
                {commenting && (
                    <ArticleCommenting
                        commenting={commenting}
                        article={article}
                        articleRef={articleRef}
                    />
                )}
            </Group>
        </ReviewProvider>
    );
}

interface RobotHeaderProps {
    robot: LibraryRobot;
}

/** When the robot played, and where its team and others show it. */
function RobotHeader(props: RobotHeaderProps): ReactNode {
    const { record } = props.robot;
    const { cadUrl, threadUrl } = record;
    const blueAlliance = blueAllianceUrl(undefined, record);
    const links: ArticleLink[] = [
        ...(cadUrl ? [{ title: m.asterOpenCad(), url: cadUrl }] : []),
        { title: m.asterArticleThread(), url: threadUrl },
        ...(blueAlliance
            ? [{ title: m.asterBlueAlliance(), url: blueAlliance }]
            : [])
    ];
    return (
        <Stack gap="xs">
            <Stack gap={0}>
                <RobotLines record={record} />
            </Stack>
            <Links links={links} />
        </Stack>
    );
}

interface AsideListProps {
    title: string;
    children: ReactNode;
}

function AsideList(props: AsideListProps): ReactNode {
    return (
        <Stack gap="xs">
            <Text size="xs" c={StatusColor.DIMMED} fw={FontWeight.SEMI_BOLD}>
                {props.title}
            </Text>
            {props.children}
        </Stack>
    );
}

/** To each robot's own article, or to its model where it has none. */
function RobotsShown(props: ArticlePageProps): ReactNode {
    const { topic, article } = props;
    const { data } = useArticlesQuery();
    const ids = new Set(
        summarizeArticle(article).shows.map(({ robot }) => robot)
    );
    const robots = [...ids].flatMap((id) => robotOf(id) ?? []);
    if (!robots.length || robotOf(topic)) return null;
    return (
        <AsideList title={m.asterArticleRobotsShown()}>
            {robots.map(({ id, name, record }) => {
                const own = data?.articles.find(({ topic }) => topic === id);
                return (
                    <Group key={id} gap="sm" wrap="nowrap">
                        <RobotThumbnail topic={id} />
                        <Stack gap={0}>
                            <WikiLink
                                href={
                                    own ? articlePath(own.topic) : modelPath(id)
                                }
                            >
                                {name}
                            </WikiLink>
                            <RobotLines record={record} />
                        </Stack>
                    </Group>
                );
            })}
        </AsideList>
    );
}

interface RobotLinesProps {
    record: LibraryRobot["record"];
}

function RobotLines(props: RobotLinesProps): ReactNode {
    const { record } = props;
    return (
        <>
            <Text c={StatusColor.DIMMED}>
                {robotTeamLine(undefined, record)}
            </Text>
            <Text c={StatusColor.DIMMED}>{seasonLine(record)}</Text>
        </>
    );
}

/** Comments on a section, or on the example with that title. Absent for whoever can't. */
type OnComment = (example?: string) => void;

interface SectionProps {
    topic: string;
    section: ArticleSection;
    onComment?: OnComment;
}

function Section(props: SectionProps): ReactNode {
    const { topic, section, onComment } = props;
    const { id, title, text, ways, points = [], alerts, examples } = section;
    return (
        <Stack gap="md" id={id} component="section">
            <Group gap="xs">
                <Title order={3}>{title}</Title>
                <CopyLinkButton path={articlePath(topic, id)} />
                {onComment && <CommentButton onComment={() => onComment()} />}
                <MarkButton target={pieceId(id)} />
            </Group>
            {[...text, ...points].map((each) => (
                <ArticleWords key={each}>{each}</ArticleWords>
            ))}
            {ways && (
                <Ways
                    topic={topic}
                    ways={ways}
                    section={id}
                    onComment={onComment}
                />
            )}
            {alerts?.map((alert) => (
                <SectionAlert key={alert.title} alert={alert} />
            ))}
            {examples && (
                <Examples
                    topic={topic}
                    examples={examples}
                    section={id}
                    onComment={onComment}
                />
            )}
        </Stack>
    );
}

interface WaysProps {
    topic: string;
    ways: ArticleWay[];
    /** The one they're in. */
    section: string;
    onComment?: OnComment;
}

/** What there is to choose from, a section each. */
function Ways(props: WaysProps): ReactNode {
    const { topic, ways, section, onComment } = props;
    return ways.map(({ title, text, goodFor, costs, examples }) => (
        <Stack key={title} gap="sm">
            <Title order={4}>
                <ArticleWords isInline>{title}</ArticleWords>
            </Title>
            {text && <ArticleWords>{text}</ArticleWords>}
            {goodFor && (
                <WayPoint name={m.asterArticlePros()}>{goodFor}</WayPoint>
            )}
            {costs && <WayPoint name={m.asterArticleCons()}>{costs}</WayPoint>}
            {examples && (
                <Examples
                    topic={topic}
                    examples={examples}
                    section={section}
                    onComment={onComment}
                />
            )}
        </Stack>
    ));
}

interface WayPointProps {
    name: string;
    children: string;
}

function WayPoint(props: WayPointProps): ReactNode {
    const { name, children } = props;
    return (
        <Stack gap={0}>
            <Text size="sm" c={StatusColor.DIMMED} fw={FontWeight.SEMI_BOLD}>
                {name}
            </Text>
            <ArticleWords>
                {/[.!?]$/.test(children) ? children : `${children}.`}
            </ArticleWords>
        </Stack>
    );
}

interface ExamplesProps {
    topic: string;
    examples: ArticleExample[];
    section: string;
    onComment?: OnComment;
}

function Examples(props: ExamplesProps): ReactNode {
    const { topic, examples, section, onComment } = props;
    return (
        <Stack gap="lg">
            {inRows(examples).map((row) => (
                <SimpleGrid
                    key={row[0].title}
                    type="container"
                    cols={{ base: 1, "36rem": row.length }}
                >
                    {row.map((example) => (
                        <Example
                            key={example.title}
                            topic={topic}
                            example={example}
                            section={section}
                            onComment={onComment}
                        />
                    ))}
                </SimpleGrid>
            ))}
        </Stack>
    );
}

const MOST_IN_ROW = 2;

/** Examples to copy, or not to, go beside those they're compared with. Any other has a row of its own. */
function inRows(examples: ArticleExample[]): ArticleExample[][] {
    const rows: ArticleExample[][] = [];
    for (const example of examples) {
        const row = rows.at(-1);
        const isCompared = example.verdict && row?.[0].verdict;
        if (row && isCompared && row.length < MOST_IN_ROW) row.push(example);
        else rows.push([example]);
    }
    return rows;
}

const ALERT_STATUS: Record<ArticleAlert["severity"], Status> = {
    info: Status.INFO,
    warning: Status.WARNING,
    error: Status.ERROR
};

interface SectionAlertProps {
    alert: ArticleAlert;
}

function SectionAlert(props: SectionAlertProps): ReactNode {
    const { severity, title, text } = props.alert;
    const status = ALERT_STATUS[severity];
    return (
        <Alert
            color={STATUS_COLOR[status]}
            title={title}
            icon={
                <StatusIcon
                    status={status}
                    size={IconSize.MEDIUM}
                    weight="fill"
                    color="var(--alert-icon-color)"
                />
            }
        >
            <ArticleWords>{text}</ArticleWords>
        </Alert>
    );
}

interface ExampleProps {
    example: ArticleExample;
    /** The article it's in, and its section there. Absent elsewhere, where it isn't marked. */
    topic?: string;
    section?: string;
    onComment?: OnComment;
}

/** What one robot did, with its model where we have it. */
export function Example(props: ExampleProps): ReactNode {
    const {
        title,
        source,
        text,
        verdict,
        model: shown,
        drawing,
        labels,
        around,
        faint,
        isAlone,
        ghostsWithin,
        moves,
        from,
        links = []
    } = props.example;
    const { topic, section, onComment } = props;
    const [pointed, setPointed] = useState<ArticleLabel>();
    const [pinned, setPinned] = useState<ArticleLabel>();
    const pointing = useMemo(
        () =>
            labels && {
                labels,
                pinned,
                onPoint: setPointed,
                onPin: setPinned
            },
        [labels, pinned]
    );
    const choices = heldIn(props.example);
    /** One is drawn at a time, or none. */
    const [heldName, setHeldName] = useState(choices[0]?.name ?? "");
    // Kept as it is while another is picked, since a new one is fitted again
    const held = useMemo(() => {
        const all = heldIn({ held: props.example.held });
        return all.length ? all.flatMap(({ parts }) => parts) : undefined;
    }, [props.example.held]);
    const heldHidden = useMemo(
        () =>
            heldIn({ held: props.example.held })
                .filter(({ name }) => name !== heldName)
                .flatMap(({ parts }) => parts),
        [props.example.held, heldName]
    );
    const isWhole = shown && !shown.file && !shown.parts && !shown.view;
    const whole = isWhole ? robotOf(shown.robot) : undefined;
    // A whole robot's own article has its links
    const record = whole ? undefined : recordOf(props.example);
    const { cadUrl: cad, threadUrl: thread } = record ?? {};
    const all: ArticleLink[] = [
        ...(cad ? [{ title: m.asterOpenCad(), url: cad }] : []),
        ...(thread ? [{ title: m.asterArticleThread(), url: thread }] : []),
        ...links
    ];
    const robot =
        shown && !LESSON_IDS.includes(shown.robot) ? shown : undefined;
    // A lesson's one is drawn as the rest of a robot is
    const hasHeldPicker = choices.length > (robot ? 0 : 1);
    return (
        <VerdictFrame verdict={verdict}>
            {shown && (
                <Card.Section withBorder>
                    <ExampleModel
                        {...shown}
                        labels={labels}
                        pointed={pointed ?? pinned}
                        pointer={pointing}
                        around={around}
                        faint={faint}
                        isAlone={isAlone}
                        ghostsWithin={ghostsWithin}
                        held={held}
                        moves={moves}
                        from={from}
                        heldHidden={heldHidden}
                    >
                        {hasHeldPicker && (
                            <HeldPicker
                                names={choices.map(({ name }) => name)}
                                value={heldName}
                                onChange={setHeldName}
                            />
                        )}
                    </ExampleModel>
                </Card.Section>
            )}
            {drawing === "plate" && (
                <Card.Section withBorder>
                    <PlateDrawing />
                </Card.Section>
            )}
            <Stack gap="xs" mt={(shown || drawing) && "md"}>
                <Stack gap={0}>
                    <Group gap="xs" wrap="nowrap">
                        <Title order={5}>{title}</Title>
                        {onComment && (
                            <CommentButton onComment={() => onComment(title)} />
                        )}
                        {section && (
                            <MarkButton target={pieceId(section, title)} />
                        )}
                    </Group>
                    {source && <Text c={StatusColor.DIMMED}>{source}</Text>}
                </Stack>
                <PointingProvider value={pointing}>
                    <ArticleWords>{text}</ArticleWords>
                </PointingProvider>
                {robot && (
                    <Group gap="xs" wrap="wrap">
                        {whole && whole.id !== topic && (
                            <Button
                                leftSection={<BookOpenIcon />}
                                renderRoot={(others) => (
                                    <Link
                                        to={articlePath(whole.id)}
                                        {...others}
                                    />
                                )}
                            >
                                {m.asterArticleReadAbout({ name: whole.name })}
                            </Button>
                        )}
                        <Button
                            variant="default"
                            leftSection={<CubeIcon />}
                            renderRoot={(others) => (
                                <a
                                    href={modelPath(robot.robot, robot)}
                                    target="_blank"
                                    rel="noreferrer"
                                    {...others}
                                />
                            )}
                        >
                            {m.asterArticleViewOnRobot()}
                        </Button>
                    </Group>
                )}
                <Links links={all} />
            </Stack>
        </VerdictFrame>
    );
}

interface HeldPickerProps {
    names: string[];
    /** Empty for none. */
    value: string;
    onChange: (name: string) => void;
}

/** Hides what an example holds, or picks which of them to show. */
function HeldPicker(props: HeldPickerProps): ReactNode {
    const { names, value, onChange } = props;
    const [name] = names;
    if (names.length === 1) {
        return (
            <Checkbox
                label={m.asterArticleHide({ name })}
                checked={!value}
                onChange={({ currentTarget }) =>
                    onChange(currentTarget.checked ? "" : name)
                }
            />
        );
    }
    return (
        <SegmentedControl
            value={value}
            onChange={onChange}
            data={[
                ...names.map((each) => ({ value: each, label: each })),
                { value: "", label: m.asterArticleHeldNone() }
            ]}
        />
    );
}

interface LinksProps {
    links: ArticleLink[];
}

function Links(props: LinksProps): ReactNode {
    return (
        <Group gap="md" mt="auto" wrap="wrap">
            {props.links.map(({ title, url }) => (
                <AppLink key={url} href={url}>
                    {title}
                </AppLink>
            ))}
        </Group>
    );
}

interface ArticleSummaryProps {
    topic: string;
    article: Pick<Article, "title" | "intro">;
    /** Beside its title. */
    children?: ReactNode;
}

/** What an article is about, for a list of them. */
export function ArticleSummary(props: ArticleSummaryProps): ReactNode {
    const { topic, article } = props;
    const robot = robotOf(topic);
    return (
        <Stack gap="xs">
            <Group gap="xs" wrap="nowrap">
                <Text fw={FontWeight.SEMI_BOLD}>
                    {articleName(topic, article)}
                </Text>
                {props.children}
            </Group>
            {robot && (
                <Stack gap={0}>
                    <RobotLines record={robot.record} />
                </Stack>
            )}
            <Text c={StatusColor.DIMMED}>{article.intro}</Text>
        </Stack>
    );
}
