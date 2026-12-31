import {
    ActionIcon,
    Anchor,
    Button,
    Card,
    Checkbox,
    Group,
    List,
    SimpleGrid,
    Stack,
    Table,
    Text,
    Title
} from "@mantine/core";
import { ChatCircleIcon, CubeIcon } from "@phosphor-icons/react";
import { type ReactNode, useRef, useState } from "react";
import { modelPath } from "@backend/features/aster/methods-contract";
import {
    type Article,
    type ArticleExample,
    type ArticleLink,
    articlePath,
    type ArticleSection
} from "../../../../../skill/src/assembly/articles.ts";
import type { LibraryRobot } from "../../../../../skill/src/assembly/library-robots.ts";
import {
    isArticleId,
    methodOf,
    recordOf,
    summarizeArticle
} from "../../../../../skill/src/assembly/read-article.ts";
import {
    TOPIC_IDS,
    type TopicId
} from "../../../../../skill/src/assembly/topics.ts";
import { AppLink } from "../../../components/app-link";
import { showErrorToast, showSuccessToast } from "../../../lib/notifications";
import { useHasRoom } from "../../../lib/layout";
import { FontWeight, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { ArticleText } from "../../assemblies/components/article-text";
import { useNeedsIdentity } from "../../auth/access-level";
import { robotOf } from "../article-groups";
import { robotTeamLine, seasonLine } from "../record-values";
import { useArticlesQuery, useMethodsQuery } from "../queries";
import { useArticleComments } from "../use-article-comments";
import {
    ArticleComments,
    type ArticleQuote,
    SelectionButton
} from "./article-comments";
import { ArticleMenu } from "./article-menu";
import { ExampleModel } from "./example-model";
import { MethodCard } from "./method-card";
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
    const [areCommentsOpen, setAreCommentsOpen] = useState(false);
    const [draft, setDraft] = useState<ArticleQuote>();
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
            {isTopic(topic) && <TeamMethods topic={topic} />}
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
            <SelectionButton
                articleRef={articleRef}
                onComment={comment}
                onDelete={(on) => void askToDelete(on)}
            />
            {areCommentsOpen && (
                <ArticleComments
                    article={article}
                    store={store}
                    draft={draft}
                    onDraft={setDraft}
                    onClose={() => setAreCommentsOpen(false)}
                />
            )}
        </Group>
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
                    <Stack key={id} gap={0}>
                        <AppLink
                            href={own ? articlePath(own.topic) : modelPath(id)}
                        >
                            {name}
                        </AppLink>
                        <RobotLines record={record} />
                    </Stack>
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

function isTopic(id: string): id is TopicId {
    return (TOPIC_IDS as string[]).includes(id);
}

interface SectionProps {
    section: ArticleSection;
    /** Only for whoever can. */
    onComment?: () => void;
}

function Section(props: SectionProps): ReactNode {
    const { section, onComment } = props;
    const { id, title, text, ways, points, examples } = section;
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
                                <Table.Td>{goodFor}</Table.Td>
                                <Table.Td>{costs}</Table.Td>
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
            {examples && (
                <Stack gap="lg">
                    {examples.map((example) => (
                        <Example key={example.title} example={example} />
                    ))}
                </Stack>
            )}
        </Stack>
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
        model,
        around,
        held,
        moves,
        links = []
    } = props.example;
    const [isHeldHidden, setIsHeldHidden] = useState(false);
    const method = methodOf(props.example);
    const shown = method
        ? {
              robot: method.robot.id,
              file: method.file,
              parts: method.parts,
              view: method.view
          }
        : model;
    const { cadUrl: cad, threadUrl: thread } = recordOf(props.example) ?? {};
    const all: ArticleLink[] = [
        ...(cad ? [{ title: m.asterMethodOpenCad(), url: cad }] : []),
        ...(thread ? [{ title: m.asterArticleThread(), url: thread }] : []),
        ...links
    ];
    return (
        <Card>
            {shown && (
                <Card.Section withBorder>
                    <ExampleModel
                        {...shown}
                        around={around}
                        held={held?.parts}
                        moves={moves}
                        isHeldHidden={isHeldHidden}
                    />
                </Card.Section>
            )}
            <Stack gap="xs" mt={shown && "md"}>
                <Title order={4}>{title}</Title>
                <ArticleText>{text}</ArticleText>
                {shown && (
                    <Group wrap="wrap">
                        <Button
                            variant="default"
                            leftSection={<CubeIcon />}
                            renderRoot={(others) => (
                                <a
                                    href={modelPath(shown.robot, shown)}
                                    target="_blank"
                                    rel="noreferrer"
                                    {...others}
                                />
                            )}
                        >
                            {m.asterArticleViewOnRobot()}
                        </Button>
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
        </Card>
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

interface TeamMethodsProps {
    topic: TopicId;
}

/** What teams using Aster wrote about it, where there's any. */
function TeamMethods(props: TeamMethodsProps): ReactNode {
    const needsSignIn = useNeedsIdentity();
    const { data } = useMethodsQuery(props.topic, !needsSignIn);
    if (!data?.methods.length) return null;
    return (
        <Stack gap="md">
            <Title order={3}>{m.asterArticleTeams()}</Title>
            <SimpleGrid cols={{ base: 1, sm: 2 }}>
                {data.methods.map((method) => (
                    <MethodCard
                        key={method.id}
                        method={method}
                        canApprove={data.canApprove}
                    />
                ))}
            </SimpleGrid>
        </Stack>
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
