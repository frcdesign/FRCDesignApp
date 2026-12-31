import { useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import type { DesignOut } from "@backend/features/aster/contract";
import type { CommentStore } from "../assemblies/comments";
import { openAiSetup } from "../agents/open-ai-setup";
import { useAiStatus } from "../agents/use-ai-status";
import { ASTER_URL } from "./navigation";
import { placeComments } from "./place-comments";
import {
    commentPictureUrl,
    type ShownDocument,
    useCommentsQuery,
    useProposalsQuery,
    useSendCommentMutation,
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
    const { data } = useCommentsQuery(id, canComment);
    const { mutateAsync } = useSendCommentMutation(id);
    const proposalsQuery = useProposalsQuery(id, canPropose);
    const versionsQuery = useVersionsQuery(id, canComment);
    const versions = versionsQuery.data?.versions ?? NONE;
    const comments = data?.comments ?? NONE;
    const aiStatus = useAiStatus(id);
    const notHeard = aiStatus && !aiStatus.isHearing && aiStatus.label;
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
            notHeard: notHeard
                ? { label: notHeard, onOpen: () => openAiSetup(id) }
                : undefined,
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
        versions
    ]);
}
