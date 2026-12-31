import { Container } from "@mantine/core";
import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { PageError, PageLoading } from "../../../components/app-notice";
import { ArticlePage } from "../../../features/aster/components/article-page";
import {
    commentedIdOf,
    useArticleQuery,
    useDesignPushes
} from "../../../features/aster/queries";
import { m } from "../../../paraglide/messages";

/** Checks link to a section here, so neither its name nor its article's ever changes. */
export const Route = createFileRoute("/aster/articles/$topic")({
    component: OneArticle
});

function OneArticle(): ReactNode {
    const topic = Route.useParams().topic;
    const { data: article, error } = useArticleQuery(topic);
    useDesignPushes(commentedIdOf(topic));
    if (!article) {
        return error ? (
            <PageError title={m.asterArticleFailed()} error={error} />
        ) : (
            <PageLoading title={m.asterArticleLoading()} />
        );
    }
    return (
        <Container size="xl" py="xl">
            <ArticlePage key={topic} topic={topic} article={article} />
        </Container>
    );
}
