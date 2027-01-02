import { ClockCounterClockwiseIcon } from "@phosphor-icons/react";
import { useMemo } from "react";
import { CHECKS_TOPIC } from "@backend/features/aster/checks-contract";
import { ARTICLES_ID } from "@backend/features/aster/contract";
import { FRONT_PAGE } from "../../../../skill/src/assembly/articles.ts";
import { AppModalBody } from "../../components/app-modal";
import { AppTitle } from "../../components/app-title";
import { openAppModal } from "../../components/open-app-modal";
import { IconSize } from "../../lib/style-constants";
import { m } from "../../paraglide/messages";
import { useNotHeard } from "../agents/use-not-heard";
import type { CommentStore } from "../assemblies/comments";
import { ArticleChangePanel } from "./components/article-change";
import {
    commentedIdOf,
    commentPictureUrl,
    useArticleChangesQuery,
    useAgentPresenceQuery,
    useCommentsQuery,
    useSendCommentMutation,
    useUnread
} from "./queries";
import { useIsWikiAdmin } from "./use-review";

const NONE: never[] = [];

/** Where a comment on an article is kept. Each is on one section, as a robot's is on one assembly. */
export type ArticleCommentStore = Omit<CommentStore, "add"> & {
    add: (
        section: string,
        comment: Parameters<CommentStore["add"]>[0]
    ) => Promise<void>;
};

/** An article's comments: a team's for whoever reads it, and Aster's own for admins. Undefined for everyone else. */
export function useArticleComments(
    topic: string
): ArticleCommentStore | undefined {
    const isAdmin = useIsWikiAdmin();
    const commentedId = commentedIdOf(topic);
    const canComment = commentedId !== ARTICLES_ID || isAdmin;
    const commentsQuery = useCommentsQuery(commentedId, canComment);
    useAgentPresenceQuery(commentedId, canComment);
    const unread = useUnread(commentsQuery);
    const { data: changed } = useArticleChangesQuery(
        topic,
        canComment && topic !== FRONT_PAGE && topic !== CHECKS_TOPIC
    );
    const { mutateAsync } = useSendCommentMutation(commentedId);
    const comments = commentsQuery.data?.comments ?? NONE;
    const changes = changed?.changes ?? NONE;
    const notHeard = useNotHeard(commentedId);
    return useMemo(() => {
        if (!canComment) return undefined;
        return {
            comments: comments.filter(({ file }) =>
                file.startsWith(`${topic}#`)
            ),
            unread,
            add: async (section, comment) => {
                await mutateAsync({
                    body: { ...comment, file: `${topic}#${section}` }
                });
            },
            reply: async (comment, body) => {
                await mutateAsync({ to: comment.id, body });
            },
            pictureUrl: ({ id }) => commentPictureUrl(commentedId, id),
            canPropose: false,
            notHeard,
            changesFor: ({ id }) =>
                changes
                    .filter(({ commentId }) => commentId === id)
                    .map(({ number, at, note }) => ({
                        number,
                        at,
                        note,
                        onOpen: () => openChange(topic, number)
                    }))
        };
    }, [
        canComment,
        changes,
        commentedId,
        comments,
        notHeard,
        mutateAsync,
        topic,
        unread
    ]);
}

function openChange(topic: string, number: number): void {
    const close = openAppModal({
        title: (
            <AppTitle
                title={m.asterFixedIn({ number })}
                icon={<ClockCounterClockwiseIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: "lg",
        children: (
            <AppModalBody>
                <ArticleChangePanel
                    topic={topic}
                    number={number}
                    onClose={() => close()}
                />
            </AppModalBody>
        )
    });
}
