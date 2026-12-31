import {
    Box,
    Button,
    Card,
    Container,
    Group,
    SimpleGrid,
    Stack,
    Title
} from "@mantine/core";
import { BookOpenIcon, PlusIcon } from "@phosphor-icons/react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { ArticleSummary } from "../../../features/aster/components/article-page";
import { ArticleSearch } from "../../../features/aster/components/article-nav";
import { CardPicture } from "../../../features/aster/components/card-picture";
import { openNewArticle } from "../../../features/aster/open-modals";
import { useArticlesQuery } from "../../../features/aster/queries";
import { useArticleGroups } from "../../../features/aster/use-article-groups";
import { useNeedsIdentity } from "../../../features/auth/access-level";
import { useTeamContextQuery } from "../../../features/teams/queries";
import { useHasRoom } from "../../../lib/layout";
import { m } from "../../../paraglide/messages";

export const Route = createFileRoute("/aster/articles/")({
    component: ArticleList
});

const PICTURE_HEIGHT = 180;

function ArticleList(): ReactNode {
    const needsSignIn = useNeedsIdentity();
    const teamsQuery = useTeamContextQuery();
    // Beside it, otherwise
    const hasRoom = useHasRoom(1000);
    const { isPlaceholderData } = useArticlesQuery();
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
                        <Card.Section>
                            <CardPicture
                                src={article.picture}
                                isPending={isPlaceholderData}
                                height={PICTURE_HEIGHT}
                                icon={BookOpenIcon}
                            />
                        </Card.Section>
                        <Box mt="md">
                            <ArticleSummary topic={topic} article={article} />
                        </Box>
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
