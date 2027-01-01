import { ClockCounterClockwiseIcon } from "@phosphor-icons/react";
import { useMemo } from "react";
import {
    AccessLevel,
    isWithinAccessLevel
} from "@backend/features/auth/access-level";
import { ARTICLES_ID } from "@backend/features/aster/contract";
import { DEFAULT_LIBRARY } from "@backend/features/library/library-id";
import { FRONT_PAGE } from "../../../../skill/src/assembly/articles.ts";
import { AppModalBody } from "../../components/app-modal";
import { AppTitle } from "../../components/app-title";
import { openAppModal } from "../../components/open-app-modal";
import { IconSize } from "../../lib/style-constants";
import { m } from "../../paraglide/messages";
import { useNotHeard } from "../agents/use-not-heard";
import type { CommentStore } from "../assemblies/comments";
import { useEveryLibraryAccess } from "../auth/access-level";
import { ArticleChangePanel } from "./components/article-change";
import {
    commentedIdOf,
    commentPictureUrl,
    useArticleChangesQuery,
    useCommentsQuery,
    useSendCommentMutation
} from "./queries";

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
    const access = useEveryLibraryAccess()[DEFAULT_LIBRARY];
    // Whatever it's viewed as, as on an example robot
    const isAdmin =
        access.signedIn &&
        isWithinAccessLevel(AccessLevel.ADMIN, access.maxAccessLevel);
    const commentedId = commentedIdOf(topic);
    const canComment = commentedId !== ARTICLES_ID || isAdmin;
    const { data } = useCommentsQuery(commentedId, canComment);
    const { data: changed } = useArticleChangesQuery(
        topic,
        canComment && topic !== FRONT_PAGE
    );
    const { mutateAsync } = useSendCommentMutation(commentedId);
    const comments = data?.comments ?? NONE;
    const changes = changed?.changes ?? NONE;
    const notHeard = useNotHeard(commentedId);
    return useMemo(() => {
        if (!canComment) return undefined;
        return {
            comments: comments.filter(({ file }) =>
                file.startsWith(`${topic}#`)
            ),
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
        topic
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
