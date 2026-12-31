import {
    Anchor,
    Card,
    Group,
    Image,
    List,
    SimpleGrid,
    Stack,
    Table,
    Text,
    Title
} from "@mantine/core";
import type { ReactNode } from "react";
import { modelPath } from "@backend/features/aster/methods-contract";
import {
    type Article,
    type ArticleExample,
    type ArticleLink,
    type ArticleSection
} from "../../../../../skill/src/assembly/articles.ts";
import {
    cadOf,
    methodOf
} from "../../../../../skill/src/assembly/read-article.ts";
import type { TopicId } from "../../../../../skill/src/assembly/topics.ts";
import { AppLink } from "../../../components/app-link";
import {
    FontWeight,
    RENDER_BACKGROUND,
    StatusColor
} from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { ArticleText } from "../../assemblies/components/article-text";
import { useNeedsIdentity } from "../../auth/access-level";
import { methodPictureUrl, useMethodsQuery } from "../queries";
import { MethodCard } from "./method-card";

const PICTURE_HEIGHT = 200;

interface ArticlePageProps {
    topic: TopicId;
    article: Article;
}

/** An article: what there is to choose from, what each costs, and robots that did it. */
export function ArticlePage(props: ArticlePageProps): ReactNode {
    const { topic, article } = props;
    const { title, intro, sections, links } = article;
    return (
        <Stack gap="xl">
            <Stack gap="sm">
                <Title order={2}>{title}</Title>
                <ArticleText>{intro}</ArticleText>
                <Group gap="md" wrap="wrap">
                    {sections.map(({ id, title }) => (
                        <Anchor key={id} href={`#${id}`}>
                            {title}
                        </Anchor>
                    ))}
                </Group>
            </Stack>
            {sections.map((section) => (
                <Section key={section.id} section={section} />
            ))}
            <TeamMethods topic={topic} />
            {links.length > 0 && (
                <Stack gap="xs">
                    <Title order={3}>{m.asterArticleMore()}</Title>
                    <Links links={links} />
                </Stack>
            )}
        </Stack>
    );
}

interface SectionProps {
    section: ArticleSection;
}

function Section(props: SectionProps): ReactNode {
    const { id, title, text, ways, points, examples } = props.section;
    return (
        <Stack gap="md" id={id}>
            <Title order={3}>{title}</Title>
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
                <SimpleGrid cols={{ base: 1, sm: 2 }}>
                    {examples.map((example) => (
                        <Example key={example.title} example={example} />
                    ))}
                </SimpleGrid>
            )}
        </Stack>
    );
}

interface ExampleProps {
    example: ArticleExample;
}

/** What one robot did, with its model where we have it. */
function Example(props: ExampleProps): ReactNode {
    const { title, text, model, links = [] } = props.example;
    const method = methodOf(props.example);
    const opens = method
        ? modelPath(method.robot.id, method)
        : model && modelPath(model.robot, model);
    const cad = cadOf(props.example);
    const picture = method?.picture
        ? methodPictureUrl(method.robot.id, method.picture, undefined)
        : model?.picture && `/articles/${model.picture}`;
    const all: ArticleLink[] = [
        ...(opens ? [{ title: m.asterMethodOpenModel(), url: opens }] : []),
        ...(cad ? [{ title: m.asterMethodOpenCad(), url: cad }] : []),
        ...links
    ];
    return (
        <Card>
            {picture && (
                <Card.Section bg={RENDER_BACKGROUND}>
                    <Image src={picture} h={PICTURE_HEIGHT} fit="contain" />
                </Card.Section>
            )}
            <Stack gap="xs" mt={picture && "md"} flex={1}>
                <Text fw={FontWeight.SEMI_BOLD}>{title}</Text>
                <ArticleText>{text}</ArticleText>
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
    article: Article;
}

/** What an article is about, for a list of them. */
export function ArticleSummary(props: ArticleSummaryProps): ReactNode {
    const { title, intro } = props.article;
    return (
        <Stack gap="xs">
            <Text fw={FontWeight.SEMI_BOLD}>{title}</Text>
            <Text c={StatusColor.DIMMED}>{intro}</Text>
        </Stack>
    );
}
