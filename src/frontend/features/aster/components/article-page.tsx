import {
    ActionIcon,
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
import { type ReactNode, useRef, useState } from "react";
import { modelPath } from "@backend/features/aster/records-contract";
import {
    type Article,
    type ArticleExample,
    type ArticleLink,
    articlePath,
    type ArticleRule,
    LESSON_IDS,
    type ArticleSection,
    VERDICTS
} from "../../../../../skill/src/assembly/articles.ts";
import type { LibraryRobot } from "../../../../../skill/src/assembly/library-robots.ts";
import {
    isArticleId,
    recordOf,
    summarizeArticle
} from "../../../../../skill/src/assembly/read-article.ts";
import { AppLink } from "../../../components/app-link";
import { showErrorToast, showSuccessToast } from "../../../lib/notifications";
import { useHasRoom } from "../../../lib/layout";
import { FontWeight, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { useCommentDraft } from "../../assemblies/use-comment-draft";
import { ArticleText } from "../../assemblies/components/article-text";
import { robotOf } from "../article-groups";
import { robotTeamLine, seasonLine } from "../record-values";
import { useArticlesQuery } from "../queries";
import { useArticleComments } from "../use-article-comments";
import {
    ArticleComments,
    type ArticleQuote,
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
            <Stack gap="sm">
                <Group justify="space-between" wrap="nowrap">
                    <Title order={2}>{title}</Title>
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
                        store && (() => comment({ section: section.id }))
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

interface SectionProps {
    section: ArticleSection;
    /** Only for whoever can. */
    onComment?: () => void;
}

function Section(props: SectionProps): ReactNode {
    const { section, onComment } = props;
    const { id, title, text, ways, points, rules, examples } = section;
    return (
        <Stack gap="md" id={id} component="section">
            <Group gap="xs">
                <Title order={3}>{title}</Title>
                {onComment && (
                    <ActionIcon
                        title={m.assemblyViewerComment()}
                        variant="subtle"
                        color={StatusColor.NEUTRAL}
                        onClick={onComment}
                    >
                        <ChatCircleIcon />
                    </ActionIcon>
                )}
            </Group>
            {text.map((each) => (
                <ArticleText key={each}>{each}</ArticleText>
            ))}
            {ways && (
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
                                <Table.Td fw={FontWeight.SEMI_BOLD}>
                                    {title}
                                </Table.Td>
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
            )}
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
            {examples && (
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
                                />
                            ))}
                        </SimpleGrid>
                    ))}
                </Stack>
            )}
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

function Rules(props: RulesProps): ReactNode {
    const framed = VERDICTS.map((verdict) => ({
        verdict,
        rules: props.rules.filter((rule) => rule.verdict === verdict)
    })).filter(({ rules }) => rules.length > 0);
    return (
        <SimpleGrid
            type="container"
            cols={{ base: 1, "36rem": Math.min(framed.length, MOST_IN_ROW) }}
        >
            {framed.map(({ verdict, rules }) => (
                <VerdictFrame key={verdict} verdict={verdict}>
                    <List spacing="xs" mt="md">
                        {rules.map(({ text }) => (
                            <List.Item key={text}>
                                <ArticleText>{text}</ArticleText>
                            </List.Item>
                        ))}
                    </List>
                </VerdictFrame>
            ))}
        </SimpleGrid>
    );
}

interface ExampleProps {
    example: ArticleExample;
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
        held,
        moves,
        from,
        links = []
    } = props.example;
    const [isHeldHidden, setIsHeldHidden] = useState(false);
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
                        isHeldHidden={isHeldHidden}
                    />
                </Card.Section>
            )}
            <Stack gap="xs" mt={shown && "md"}>
                <Title order={4}>{title}</Title>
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
                        {held && (
                            <Checkbox
                                label={m.asterArticleHide({ name: held.name })}
                                checked={isHeldHidden}
                                onChange={({ currentTarget }) =>
                                    setIsHeldHidden(currentTarget.checked)
                                }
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
