import { useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import type { StudioOut } from "@backend/features/studio/contract";
import type { CommentStore } from "../assemblies/comments";
import { STUDIO_URL } from "./navigation";
import { placeComments } from "./place-comments";
import {
    commentPictureUrl,
    type ShownDocument,
    useCommentsQuery,
    useProposalsQuery,
    useSendCommentMutation
} from "./queries";

const NONE: never[] = [];

/** The shown assembly's comments, for the robot's team; undefined for everyone else. */
export function useHostedComments(
    studio: StudioOut,
    shown: ShownDocument | undefined
): CommentStore | undefined {
    const { id, documents, canComment, team, proposal } = studio;
    // An example has no team to decide, and a proposal is changed itself
    const canPropose = canComment && team !== undefined && !proposal;
    const navigate = useNavigate();
    const { data } = useCommentsQuery(id, canComment);
    const { mutateAsync } = useSendCommentMutation(id);
    const proposalsQuery = useProposalsQuery(id, canPropose);
    const comments = data?.comments ?? NONE;
    const proposals = proposalsQuery.data?.proposals ?? NONE;
    return useMemo(() => {
        if (!canComment || !shown) return undefined;
        const { file } = shown.document;
        return {
            comments: placeComments(comments, file, shown.scene.assemblies, {
                top: documents[0].file,
                files: new Set(documents.map((each) => each.file))
            }),
            add: async (comment) => {
                await mutateAsync({ body: { ...comment, file } });
            },
            reply: async (comment, reply) => {
                await mutateAsync({ to: comment.id, body: reply });
            },
            pictureUrl: (comment) => commentPictureUrl(id, comment.id),
            canPropose,
            proposalsFor: (comment) =>
                proposals
                    .filter(({ commentId }) => commentId === comment.id)
                    .map((each) => ({
                        id: each.id,
                        name: each.name,
                        onOpen: () =>
                            void navigate({
                                to: `${STUDIO_URL}/$studioId`,
                                params: { studioId: each.id }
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
        proposals,
        shown
    ]);
}
