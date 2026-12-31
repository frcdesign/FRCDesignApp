import {
    Button,
    Card,
    Container,
    Group,
    SimpleGrid,
    Stack,
    Title
} from "@mantine/core";
import { LightbulbIcon, PlusIcon } from "@phosphor-icons/react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { ArticleSummary } from "../../../features/aster/components/article-page";
import { ArticleSearch } from "../../../features/aster/components/article-nav";
import { openNewArticle } from "../../../features/aster/open-modals";
import { PROVEN_URL } from "../../../features/aster/navigation";
import { useArticleGroups } from "../../../features/aster/use-article-groups";
import { useNeedsIdentity } from "../../../features/auth/access-level";
import { useTeamContextQuery } from "../../../features/teams/queries";
import { useHasRoom } from "../../../lib/layout";
import { m } from "../../../paraglide/messages";

export const Route = createFileRoute("/aster/articles/")({
    component: ArticleList
});

function ArticleList(): ReactNode {
    const needsSignIn = useNeedsIdentity();
    const teamsQuery = useTeamContextQuery();
    // Beside it, otherwise
    const hasRoom = useHasRoom(1000);
    const groups = useArticleGroups().map(({ name, articles }) => (
        <Stack key={name} gap="sm">
            <Title order={3}>{name}</Title>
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
    ));
    return (
        <Container size="md" py="xl">
            <Stack gap="xl">
                <Group justify="space-between" wrap="wrap">
                    <Title order={2}>{m.asterArticles()}</Title>
                    <Group gap="xs">
                        {!needsSignIn && (
                            <Button
                                leftSection={<PlusIcon />}
                                onClick={() =>
                                    openNewArticle(teamsQuery.data?.teams ?? [])
                                }
                            >
                                {m.asterArticleAdd()}
                            </Button>
                        )}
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
