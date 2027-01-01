import { useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import type { DesignOut } from "@backend/features/aster/contract";
import type { CommentStore } from "../assemblies/comments";
import { useNotHeard } from "../agents/use-not-heard";
import { ASTER_URL } from "./navigation";
import { placeComments } from "./place-comments";
import {
    commentPictureUrl,
    type ShownDocument,
    useAgentPresenceQuery,
    useCommentsQuery,
    useProposalsQuery,
    useSendCommentMutation,
    useUnread,
    useVersionsQuery
} from "./queries";

const NONE: never[] = [];

/** The shown assembly's comments, for the robot's team; undefined for everyone else. */
export function useHostedComments(
    design: DesignOut,
    shown: ShownDocument | undefined
): CommentStore | undefined {
    const { id, documents, canComment, team, proposal } = design;
    // An example has no team to decide, and a proposal is changed itself
    const canPropose = canComment && team !== undefined && !proposal;
    const navigate = useNavigate();
    const commentsQuery = useCommentsQuery(id, canComment);
    useAgentPresenceQuery(id, canComment);
    const { mutateAsync } = useSendCommentMutation(id);
    const proposalsQuery = useProposalsQuery(id, canPropose);
    const versionsQuery = useVersionsQuery(id, canComment);
    const versions = versionsQuery.data?.versions ?? NONE;
    const comments = commentsQuery.data?.comments ?? NONE;
    const unread = useUnread(commentsQuery);
    const notHeard = useNotHeard(id);
    const proposals = proposalsQuery.data?.proposals ?? NONE;
    return useMemo(() => {
        if (!canComment || !shown) return undefined;
        const { file } = shown.document;
        return {
            comments: placeComments(comments, file, shown.scene.assemblies, {
                top: documents[0].file,
                files: new Set(documents.map((each) => each.file))
            }),
            unread,
            add: async (comment) => {
                await mutateAsync({ body: { ...comment, file } });
            },
            reply: async (comment, reply) => {
                await mutateAsync({ to: comment.id, body: reply });
            },
            pictureUrl: (comment) => commentPictureUrl(id, comment.id),
            canPropose,
            notHeard,
            changesFor: (comment) =>
                versions
                    .flatMap(({ number, at, note, comments }, i) => {
                        const before = versions.at(i + 1)?.number;
                        if (!before || !comments?.includes(comment.id)) {
                            return [];
                        }
                        const onOpen = () =>
                            void navigate({
                                to: `${ASTER_URL}/$designId`,
                                params: { designId: id },
                                search: { compare: before, to: number }
                            });
                        return [{ number, at, note, onOpen }];
                    })
                    .reverse(),
            proposalsFor: (comment) =>
                proposals
                    .filter(({ commentId }) => commentId === comment.id)
                    .map((each) => ({
                        id: each.id,
                        name: each.name,
                        onOpen: () =>
                            void navigate({
                                to: `${ASTER_URL}/$designId`,
                                params: { designId: each.id }
                            })
                    }))
        };
    }, [
        canComment,
        canPropose,
        comments,
        documents,
        id,
        mutateAsync,
        navigate,
        notHeard,
        proposals,
        shown,
        unread,
        versions
    ]);
}
