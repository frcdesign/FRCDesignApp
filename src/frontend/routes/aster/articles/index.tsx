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
import { PROVEN_URL } from "../../../features/aster/navigation";
import { useArticlesQuery } from "../../../features/aster/queries";
import { m } from "../../../paraglide/messages";

export const Route = createFileRoute("/aster/articles/")({
    component: ArticleList
});

function ArticleList(): ReactNode {
    const { data } = useArticlesQuery();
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
                <SimpleGrid cols={{ base: 1, sm: 2 }}>
                    {data?.articles.map(({ topic, ...article }) => (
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
                            <ArticleSummary article={article} />
                        </Card>
                    ))}
                </SimpleGrid>
            </Stack>
        </Container>
    );
}
