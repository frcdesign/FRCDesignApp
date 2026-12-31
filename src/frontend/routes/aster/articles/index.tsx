import {
    Button,
    Card,
    Container,
    Group,
    SimpleGrid,
    Stack,
    Title
} from "@mantine/core";
import { LightbulbIcon } from "@phosphor-icons/react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { ArticleSummary } from "../../../features/aster/components/article-page";
import { ArticleSearch } from "../../../features/aster/components/article-nav";
import {
    groupArticles,
    groupName
} from "../../../features/aster/article-groups";
import { PROVEN_URL } from "../../../features/aster/navigation";
import { useArticlesQuery } from "../../../features/aster/queries";
import { useHasRoom } from "../../../lib/layout";
import { m } from "../../../paraglide/messages";

export const Route = createFileRoute("/aster/articles/")({
    component: ArticleList
});

function ArticleList(): ReactNode {
    const { data } = useArticlesQuery();
    // Beside it, otherwise
    const hasRoom = useHasRoom(1000);
    const groups = groupArticles(data?.articles ?? []).map(
        ({ group, articles }) => (
            <Stack key={group} gap="sm">
                <Title order={3}>{groupName(group)}</Title>
                <SimpleGrid cols={{ base: 1, sm: 2 }}>
                    {articles.map(({ topic, ...article }) => (
                        <Card
                            key={topic}
                            renderRoot={(others) => (
                                <Link
                                    to="/aster/articles/$topic"
                                    params={{ topic }}
                                    {...others}
                                />
                            )}
                        >
                            <ArticleSummary topic={topic} article={article} />
                        </Card>
                    ))}
                </SimpleGrid>
            </Stack>
        )
    );
    return (
        <Container size="md" py="xl">
            <Stack gap="xl">
                <Group justify="space-between">
                    <Title order={2}>{m.asterArticles()}</Title>
                    <Button
                        variant="default"
                        leftSection={<LightbulbIcon />}
                        renderRoot={(others) => (
                            <Link to={PROVEN_URL} {...others} />
                        )}
                    >
                        {m.asterMethods()}
                    </Button>
                </Group>
                {hasRoom ? (
                    groups
                ) : (
                    <ArticleSearch>
                        <Stack gap="xl">{groups}</Stack>
                    </ArticleSearch>
                )}
            </Stack>
        </Container>
    );
}
