import {
    ActionIcon,
    Alert,
    Anchor,
    Button,
    Card,
    Checkbox,
    Group,
    List,
    SegmentedControl,
    SimpleGrid,
    Stack,
    Table,
    Text,
    Title
} from "@mantine/core";
import { ChatCircleIcon, CubeIcon } from "@phosphor-icons/react";
import { type ReactNode, useMemo, useRef, useState } from "react";
import { modelPath } from "@backend/features/aster/records-contract";
import {
    type Article,
    type ArticleExample,
    type ArticleLink,
    articlePath,
    type ArticleRule,
    LESSON_IDS,
    type ArticleSection,
    type ArticleWay,
    type Verdict,
    VERDICTS
} from "../../../../../skill/src/assembly/articles.ts";
import type { LibraryRobot } from "../../../../../skill/src/assembly/library-robots.ts";
import {
    heldIn,
    isArticleId,
    recordOf,
    summarizeArticle
} from "../../../../../skill/src/assembly/read-article.ts";
import { AppLink } from "../../../components/app-link";
import { StatusIcon } from "../../../components/status-icon";
import { showErrorToast, showSuccessToast } from "../../../lib/notifications";
import { useHasRoom } from "../../../lib/layout";
import { Status, STATUS_COLOR } from "../../../lib/status";
import {
    FontWeight,
    IconSize,
    StatusColor
} from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { useCommentDraft } from "../../assemblies/use-comment-draft";
import { ArticleText } from "../../assemblies/components/article-text";
import { robotOf } from "../article-groups";
import { verdictName } from "../verdict-name";
import { robotTeamLine, seasonLine } from "../record-values";
import { useArticlesQuery } from "../queries";
import { useArticleComments } from "../use-article-comments";
import {
    ArticleComments,
    type ArticleQuote,
    INTRO_ID,
    QuoteButtons
} from "./article-comments";
import { ArticleMenu } from "./article-menu";
import { restAtFirst } from "../../assemblies/example-focus";
import { ExampleModel } from "./example-model";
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
    const store = useArticleComments(topic);
    const articleRef = useRef<HTMLDivElement>(null);
    const [draft, setDraft] = useCommentDraft<ArticleQuote | null>(topic, null);
    const [areCommentsOpen, setAreCommentsOpen] = useState(draft !== null);
    const comment = (on: ArticleQuote) => {
        setDraft(on);
        setAreCommentsOpen(true);
    };
    const askToDelete = async ({ section, quote }: ArticleQuote) => {
        try {
            await store?.add(section, {
                text: m.asterArticleRemoveComment(),
                type: "change",
                quote,
                parts: []
            });
            showSuccessToast(m.asterArticleRemoveAsked());
        } catch (error) {
            console.error(error);
            showErrorToast(m.assemblyViewerCommentFailed());
        }
    };
    const open =
        store?.comments.filter(({ status }) => status === "open") ?? [];
    // The comments take its place
    const hasAside = useHasRoom(1400) && !areCommentsOpen;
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
            <Stack gap="sm" id={INTRO_ID} component="section">
                <Group justify="space-between" wrap="nowrap">
                    <Group gap="xs">
                        <Title order={2}>{title}</Title>
                        {store && (
                            <CommentButton
                                onComment={() => comment({ section: INTRO_ID })}
                            />
                        )}
                    </Group>
                    <Group gap="xs" flex="none" wrap="nowrap">
                        {store && (
                            <Button
                                flex="none"
                                variant={areCommentsOpen ? "light" : "default"}
                                leftSection={<ChatCircleIcon />}
                                onClick={() =>
                                    setAreCommentsOpen(!areCommentsOpen)
                                }
                            >
                                {m.asterArticleComments({ count: open.length })}
                            </Button>
                        )}
                        {!isArticleId(topic) && (
                            <ArticleMenu id={topic} article={article} />
                        )}
                    </Group>
                </Group>
                <ArticleText>{intro}</ArticleText>
                {!hasAside && (
                    <Group gap="md" wrap="wrap">
                        {anchors}
                    </Group>
                )}
            </Stack>
            {sections.map((section) => (
                <Section
                    key={section.id}
                    section={section}
                    onComment={
                        store &&
                        ((quote) => comment({ section: section.id, quote }))
                    }
                />
            ))}
            {links.length > 0 && (
                <Stack gap="xs">
                    <Title order={3}>{m.asterArticleMore()}</Title>
                    <Links links={links} />
                </Stack>
            )}
        </Stack>
    );
    if (!store) {
        return (
            <Group align="start" gap="xl" wrap="nowrap">
                {words}
                {aside}
            </Group>
        );
    }
    return (
        <Group align="start" gap="xl" wrap="nowrap">
            {words}
            {aside}
            <QuoteButtons
                articleRef={articleRef}
                onComment={comment}
                onDelete={(on) => void askToDelete(on)}
            />
            {areCommentsOpen && (
                <ArticleComments
                    article={article}
                    store={store}
                    draft={draft ?? undefined}
                    onDraft={(on) => setDraft(on ?? null)}
                    onSent={(sent) =>
                        setDraft((on) => (isSameQuote(on, sent) ? null : on))
                    }
                    onClose={() => setAreCommentsOpen(false)}
                />
            )}
        </Group>
    );
}

function isSameQuote(one: ArticleQuote | null, other: ArticleQuote): boolean {
    return one?.section === other.section && one.quote === other.quote;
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
                            <AppLink
                                href={
                                    own ? articlePath(own.topic) : modelPath(id)
                                }
                            >
                                {name}
                            </AppLink>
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
    section: ArticleSection;
    onComment?: OnComment;
}

function Section(props: SectionProps): ReactNode {
    const { section, onComment } = props;
    const { id, title, text, ways, points, rules, examples } = section;
    return (
        <Stack gap="md" id={id} component="section">
            <Group gap="xs">
                <Title order={3}>{title}</Title>
                {onComment && <CommentButton onComment={() => onComment()} />}
            </Group>
            {text.map((each) => (
                <ArticleText key={each}>{each}</ArticleText>
            ))}
            {ways && <Ways ways={ways} onComment={onComment} />}
            {points && (
                <List spacing="xs">
                    {points.map((point) => (
                        <List.Item key={point}>
                            <ArticleText>{point}</ArticleText>
                        </List.Item>
                    ))}
                </List>
            )}
            {rules && <Rules rules={rules} />}
            {examples && <Examples examples={examples} onComment={onComment} />}
        </Stack>
    );
}

interface CommentButtonProps {
    onComment: () => void;
}

function CommentButton(props: CommentButtonProps): ReactNode {
    return (
        <ActionIcon
            title={m.assemblyViewerComment()}
            variant="subtle"
            color={StatusColor.NEUTRAL}
            onClick={props.onComment}
        >
            <ChatCircleIcon />
        </ActionIcon>
    );
}

interface WaysProps {
    ways: ArticleWay[];
    onComment?: OnComment;
}

/** In a table to compare them, or a section each where there are robots to see. */
function Ways(props: WaysProps): ReactNode {
    const { ways, onComment } = props;
    if (ways.some(({ examples }) => examples)) {
        return ways.map(({ title, goodFor, costs, examples }) => (
            <Stack key={title} gap="sm">
                <Title order={4}>{title}</Title>
                <WayPoint name={m.asterArticleGoodFor()}>{goodFor}</WayPoint>
                <WayPoint name={m.asterArticleCosts()}>{costs}</WayPoint>
                {examples && (
                    <Examples examples={examples} onComment={onComment} />
                )}
            </Stack>
        ));
    }
    return (
        <Table withTableBorder layout="fixed" verticalSpacing="xs">
            <Table.Thead>
                <Table.Tr>
                    <Table.Th>{m.asterArticleWay()}</Table.Th>
                    <Table.Th>{m.asterArticleGoodFor()}</Table.Th>
                    <Table.Th>{m.asterArticleCosts()}</Table.Th>
                </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
                {ways.map(({ title, goodFor, costs }) => (
                    <Table.Tr key={title}>
                        <Table.Td fw={FontWeight.SEMI_BOLD}>{title}</Table.Td>
                        <Table.Td>
                            <ArticleText>{goodFor}</ArticleText>
                        </Table.Td>
                        <Table.Td>
                            <ArticleText>{costs}</ArticleText>
                        </Table.Td>
                    </Table.Tr>
                ))}
            </Table.Tbody>
        </Table>
    );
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
            <ArticleText>
                {/[.!?]$/.test(children) ? children : `${children}.`}
            </ArticleText>
        </Stack>
    );
}

interface ExamplesProps {
    examples: ArticleExample[];
    onComment?: OnComment;
}

function Examples(props: ExamplesProps): ReactNode {
    const { examples, onComment } = props;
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
                            example={example}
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

interface RulesProps {
    rules: ArticleRule[];
}

const RULE_STATUS: Record<Verdict, Status> = {
    do: Status.INFO,
    dont: Status.ERROR,
    maybe: Status.WARNING
};

/** An alert for each verdict there is. Frames are for examples, which can be compared at a glance. */
function Rules(props: RulesProps): ReactNode {
    return VERDICTS.map((verdict) => {
        const rules = props.rules.filter((rule) => rule.verdict === verdict);
        if (!rules.length) return null;
        const status = RULE_STATUS[verdict];
        return (
            <Alert
                key={verdict}
                color={STATUS_COLOR[status]}
                // The others would say the opposite without theirs
                title={verdict === "do" ? undefined : verdictName(verdict)}
                icon={
                    <StatusIcon
                        status={status}
                        size={IconSize.MEDIUM}
                        weight="fill"
                        color="var(--alert-icon-color)"
                    />
                }
            >
                <List spacing="xs">
                    {rules.map(({ text }) => (
                        <List.Item key={text}>
                            <ArticleText>{text}</ArticleText>
                        </List.Item>
                    ))}
                </List>
            </Alert>
        );
    });
}

interface ExampleProps {
    example: ArticleExample;
    onComment?: OnComment;
}

/** What one robot did, with its model where we have it. */
function Example(props: ExampleProps): ReactNode {
    const {
        title,
        text,
        verdict,
        model: shown,
        around,
        faint,
        moves,
        from,
        links = []
    } = props.example;
    const { onComment } = props;
    const choices = heldIn(props.example);
    /** One is drawn at a time, or none. */
    const [heldName, setHeldName] = useState(choices[0]?.name ?? "");
    const held = useMemo(() => {
        const all = heldIn({ held: props.example.held });
        const others = all.filter(({ name }) => name !== heldName);
        return all.length
            ? {
                  parts: all.flatMap(({ parts }) => parts),
                  hidden: others.flatMap(({ parts }) => parts)
              }
            : undefined;
    }, [props.example.held, heldName]);
    const [rest, setRest] = useState(() =>
        restAtFirst({ ...shown, around, faint, held: held?.parts })
    );
    const isPartOfIt = !!shown?.parts?.length || !!shown?.view;
    const { cadUrl: cad, threadUrl: thread } = recordOf(props.example) ?? {};
    const all: ArticleLink[] = [
        ...(cad ? [{ title: m.asterOpenCad(), url: cad }] : []),
        ...(thread ? [{ title: m.asterArticleThread(), url: thread }] : []),
        ...links
    ];
    const robot =
        shown && !LESSON_IDS.includes(shown.robot) ? shown : undefined;
    return (
        <VerdictFrame verdict={verdict}>
            {shown && (
                <Card.Section withBorder>
                    <ExampleModel
                        {...shown}
                        around={around}
                        faint={faint}
                        rest={rest}
                        held={held?.parts}
                        moves={moves}
                        from={from}
                        heldHidden={held?.hidden}
                    />
                </Card.Section>
            )}
            <Stack gap="xs" mt={shown && "md"}>
                <Group gap="xs" wrap="nowrap">
                    <Title order={4}>{title}</Title>
                    {onComment && (
                        <CommentButton onComment={() => onComment(title)} />
                    )}
                </Group>
                <ArticleText>{text}</ArticleText>
                {(robot || held) && (
                    <Group wrap="wrap">
                        {robot && (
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
                        )}
                        {robot && isPartOfIt && (
                            <SegmentedControl
                                value={rest}
                                onChange={setRest}
                                data={[
                                    {
                                        value: "hidden",
                                        label: m.asterArticleCloseUp()
                                    },
                                    {
                                        value: "ghost",
                                        label: m.asterArticleGhost()
                                    },
                                    {
                                        value: "real",
                                        label: m.asterArticleRealCad()
                                    }
                                ]}
                            />
                        )}
                        {choices.length === 1 && (
                            <Checkbox
                                label={m.asterArticleHide({
                                    name: choices[0].name
                                })}
                                checked={!heldName}
                                onChange={({ currentTarget }) =>
                                    setHeldName(
                                        currentTarget.checked
                                            ? ""
                                            : choices[0].name
                                    )
                                }
                            />
                        )}
                        {choices.length > 1 && (
                            <SegmentedControl
                                value={heldName}
                                onChange={setHeldName}
                                data={[
                                    ...choices.map(({ name }) => ({
                                        value: name,
                                        label: name
                                    })),
                                    {
                                        value: "",
                                        label: m.asterArticleHeldNone()
                                    }
                                ]}
                            />
                        )}
                    </Group>
                )}
                <Links links={all} />
            </Stack>
        </VerdictFrame>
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
}

/** What an article is about, for a list of them. */
export function ArticleSummary(props: ArticleSummaryProps): ReactNode {
    const { title, intro } = props.article;
    const robot = robotOf(props.topic);
    return (
        <Stack gap="xs">
            <Text fw={FontWeight.SEMI_BOLD}>{robot?.name ?? title}</Text>
            {robot && (
                <Stack gap={0}>
                    <RobotLines record={robot.record} />
                </Stack>
            )}
            <Text c={StatusColor.DIMMED}>{intro}</Text>
        </Stack>
    );
}
