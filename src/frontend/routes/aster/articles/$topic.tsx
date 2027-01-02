import { Container } from "@mantine/core";
import { LockIcon } from "@phosphor-icons/react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { ApiErrorKind } from "@backend/lib/api-error";
import {
    PageError,
    PageLoading,
    PageNotice
} from "../../../components/app-notice";
import { ArticlePage } from "../../../features/aster/components/article-page";
import {
    useArticleQuery,
    useCountArticle
} from "../../../features/aster/queries";
import { AppError } from "../../../lib/errors";
import { IconSize } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";

/** Where most of an article that's gone went, as links to it are still around. */
const MOVED: Record<string, string> = { manufacturing: "plates" };

/** Checks link to a section here, so neither its name nor its article's ever changes. */
export const Route = createFileRoute("/aster/articles/$topic")({
    beforeLoad: ({ params }) => {
        const topic = MOVED[params.topic];
        if (topic)
            throw redirect({ to: "/aster/articles/$topic", params: { topic } });
    },
    component: OneArticle
});

function OneArticle(): ReactNode {
    const topic = Route.useParams().topic;
    const { data: article, error } = useArticleQuery(topic);
    useCountArticle(topic, article !== undefined);
    // One that's gone, or its team's alone now, isn't left showing
    if (error instanceof AppError && error.body.kind === ApiErrorKind.HANDLED) {
        return (
            <PageNotice
                icon={<LockIcon size={IconSize.SECTION} />}
                title={error.body.message}
            />
        );
    }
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
