import { Container } from "@mantine/core";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { ARTICLES_ID } from "@backend/features/aster/contract";
import type { ArticleId } from "../../../../../skill/src/assembly/articles.ts";
import { isArticleId } from "../../../../../skill/src/assembly/read-article.ts";
import { PageError, PageLoading } from "../../../components/app-notice";
import { ArticlePage } from "../../../features/aster/components/article-page";
import { ARTICLES_URL } from "../../../features/aster/navigation";
import {
    useArticleQuery,
    useDesignPushes
} from "../../../features/aster/queries";
import { m } from "../../../paraglide/messages";

/** Checks link to a section here, so neither its name nor its article's ever changes. */
export const Route = createFileRoute("/aster/articles/$topic")({
    component: OneArticle,
    beforeLoad: ({ params }) => {
        if (!isArticleId(params.topic)) {
            throw redirect({ to: ARTICLES_URL });
        }
    }
});

function OneArticle(): ReactNode {
    const topic = Route.useParams().topic as ArticleId;
    const { data: article, error } = useArticleQuery(topic);
    useDesignPushes(ARTICLES_ID);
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
