import type {
    CommentType,
    ProposalDetail
} from "../../../../skill/src/assembly/comment.ts";
import { m } from "../../paraglide/messages";

export function commentTypeName(type: CommentType): string {
    switch (type) {
        case "change":
            return m.assemblyViewerTypeChange();
        case "question":
            return m.assemblyViewerTypeQuestion();
        case "idea":
            return m.assemblyViewerTypeIdea();
        case "proposal":
            return m.assemblyViewerTypeProposal();
    }
}

export function proposalDetailName(detail: ProposalDetail): string {
    switch (detail) {
        case "blocks":
            return m.assemblyViewerDetailBlocks();
        case "full":
            return m.assemblyViewerDetailFull();
    }
}

/** What a comment of a type is asked to say. */
export function commentPrompt(type: CommentType): string {
    switch (type) {
        case "change":
            return m.assemblyViewerCommentPlaceholder();
        case "question":
            return m.assemblyViewerQuestionPlaceholder();
        case "idea":
            return m.assemblyViewerIdeaPlaceholder();
        case "proposal":
            return m.assemblyViewerProposalPlaceholder();
    }
}
