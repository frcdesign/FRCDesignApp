import { Container } from "@mantine/core";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { ARTICLES } from "../../../../../skill/src/assembly/articles.ts";
import type { TopicId } from "../../../../../skill/src/assembly/topics.ts";
import { ArticlePage } from "../../../features/aster/components/article-page";
import { ARTICLES_URL } from "../../../features/aster/navigation";

/** Checks link to a section here, so neither its name nor its article's ever changes. */
export const Route = createFileRoute("/aster/articles/$topic")({
    component: OneArticle,
    beforeLoad: ({ params }) => {
        if (!Object.hasOwn(ARTICLES, params.topic)) {
            throw redirect({ to: ARTICLES_URL });
        }
    }
});

function OneArticle(): ReactNode {
    const topic = Route.useParams().topic as TopicId;
    return (
        <Container size="md" py="xl">
            <ArticlePage topic={topic} article={ARTICLES[topic]!} />
        </Container>
    );
}
