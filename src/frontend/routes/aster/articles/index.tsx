import {
    Button,
    Card,
    Container,
    Group,
    SimpleGrid,
    Stack,
    Text,
    Title
} from "@mantine/core";
import { BookOpenIcon, ListChecksIcon, PlusIcon } from "@phosphor-icons/react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { type ReactNode, useRef } from "react";
import {
    FRONT_PAGE,
    INTRO_ID
} from "../../../../../skill/src/assembly/articles.ts";
import { CHECKS_TOPIC } from "@backend/features/aster/checks-contract";
import { UnreadNotice } from "../../../features/assemblies/components/comment-failed";
import { ArticleCommenting } from "../../../features/aster/components/article-comments";
import {
    CommentButton,
    CommentsButton
} from "../../../features/aster/components/comment-buttons";
import { articleName } from "../../../features/aster/article-groups";
import { useCommenting } from "../../../features/aster/use-commenting";
import { ArticleSummary } from "../../../features/aster/components/article-page";
import { ArticleSearch } from "../../../features/aster/components/article-nav";
import { ReviewCounts } from "../../../features/aster/components/review-counts";
import { CardPicture } from "../../../features/aster/components/card-picture";
import { openNewArticle } from "../../../features/aster/open-modals";
import { useArticlesQuery } from "../../../features/aster/queries";
import {
    useReviews,
    useUnreadReviews
} from "../../../features/aster/use-review";
import { useArticleGroups } from "../../../features/aster/use-article-groups";
import { useNeedsIdentity } from "../../../features/auth/access-level";
import { useTeamContextQuery } from "../../../features/teams/queries";
import { useHasRoom } from "../../../lib/layout";
import { StatusColor } from "../../../lib/style-constants";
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
    const commenting = useCommenting(FRONT_PAGE);
    const reviews = useReviews();
    const unreadReviews = useUnreadReviews();
    const articleReviews =
        reviews &&
        Object.entries(reviews).flatMap(([topic, pieces]) =>
            topic === CHECKS_TOPIC ? [] : pieces
        );
    const pageRef = useRef<HTMLDivElement>(null);
    const groups = useArticleGroups().map(({ name, description, articles }) => (
        <Stack key={name} gap="sm">
            <div>
                <Title order={3}>{name}</Title>
                {description && (
                    <Text c={StatusColor.DIMMED}>{description}</Text>
                )}
            </div>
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
                        <Stack gap="xs" mt="md">
                            <ArticleSummary topic={topic} article={article}>
                                {commenting && (
                                    <CommentButton
                                        onComment={() =>
                                            commenting.comment({
                                                section: INTRO_ID,
                                                quote: articleName(
                                                    topic,
                                                    article
                                                )
                                            })
                                        }
                                    />
                                )}
                            </ArticleSummary>
                            <ReviewCounts pieces={reviews?.[topic]} />
                        </Stack>
                    </Card>
                ))}
            </SimpleGrid>
        </Stack>
    ));
    return (
        <Container size={commenting?.isOpen ? "xl" : "md"} py="xl">
            <Group align="start" gap="xl" wrap="nowrap">
                <Stack
                    gap="xl"
                    ref={pageRef}
                    id={INTRO_ID}
                    component="section"
                    flex={1}
                    miw={0}
                >
                    <Group justify="space-between" wrap="wrap">
                        <Group gap="xs">
                            <Title order={2}>{m.asterArticles()}</Title>
                            {commenting && (
                                <CommentButton
                                    onComment={() =>
                                        commenting.comment({
                                            section: INTRO_ID
                                        })
                                    }
                                />
                            )}
                        </Group>
                        <Group gap="xs">
                            {commenting && (
                                <CommentsButton commenting={commenting} />
                            )}
                            {!needsSignIn && (
                                <Button
                                    leftSection={<PlusIcon />}
                                    onClick={() =>
                                        openNewArticle(
                                            teamsQuery.data?.teams ?? []
                                        )
                                    }
                                >
                                    {m.asterArticleAdd()}
                                </Button>
                            )}
                        </Group>
                    </Group>
                    <Group justify="space-between">
                        <ReviewCounts pieces={articleReviews} />
                        {reviews && (
                            <Button
                                variant="default"
                                leftSection={<ListChecksIcon />}
                                renderRoot={(others) => (
                                    <Link
                                        to="/aster/articles/checks"
                                        {...others}
                                    />
                                )}
                            >
                                {m.asterChecks()}
                            </Button>
                        )}
                    </Group>
                    {unreadReviews && (
                        <UnreadNotice
                            {...unreadReviews}
                            text={m.asterMarksFailed()}
                        />
                    )}
                    {hasRoom ? (
                        groups
                    ) : (
                        <ArticleSearch>
                            <Stack gap="xl">{groups}</Stack>
                        </ArticleSearch>
                    )}
                </Stack>
                {commenting && (
                    <ArticleCommenting
                        commenting={commenting}
                        article={{ title: m.asterArticles(), sections: [] }}
                        articleRef={pageRef}
                    />
                )}
            </Group>
        </Container>
    );
}
