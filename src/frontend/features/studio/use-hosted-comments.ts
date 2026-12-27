import { useMemo } from "react";
import type { StudioOut } from "@backend/features/studio/contract";
import type { CommentStore } from "../assemblies/comments";
import { placeComments } from "./place-comments";
import {
    commentPictureUrl,
    type ShownDocument,
    useCommentsQuery,
    useSendCommentMutation
} from "./queries";

const NONE: never[] = [];

/** The shown assembly's comments, for the robot's team; undefined for everyone else. */
export function useHostedComments(
    studio: StudioOut,
    shown: ShownDocument | undefined
): CommentStore | undefined {
    const { id, documents, canComment } = studio;
    const { data } = useCommentsQuery(id, canComment);
    const { mutateAsync } = useSendCommentMutation(id);
    const comments = data?.comments ?? NONE;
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
            pictureUrl: (comment) => commentPictureUrl(id, comment.id)
        };
    }, [canComment, comments, documents, id, mutateAsync, shown]);
}
