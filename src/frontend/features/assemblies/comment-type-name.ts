import type {
    CommentType,
    ProposalDetail
} from "../../../../skill/src/assembly/comment.ts";
import { m } from "../../paraglide/messages";

export function commentTypeName(type: CommentType): string {
    switch (type) {
        case "auto":
            return m.assemblyViewerTypeAuto();
        case "note":
            return m.assemblyViewerTypeNote();
        case "change":
            return m.assemblyViewerTypeChange();
        case "update":
            return m.assemblyViewerTypeUpdate();
        case "question":
            return m.assemblyViewerTypeQuestion();
        case "idea":
            return m.assemblyViewerTypeIdea();
        case "proposal":
            return m.assemblyViewerTypeProposal();
    }
}

/** What an AI does with a comment of a type, as whoever writes it picks. */
export function commentTypeHelp(type: CommentType): string {
    switch (type) {
        case "auto":
            return m.assemblyViewerAutoHelp();
        case "change":
            return m.assemblyViewerFixHelp();
        case "update":
            return m.assemblyViewerUpdateHelp();
        case "question":
            return m.assemblyViewerAnswerHelp();
        case "idea":
            return m.assemblyViewerOptionsHelp();
        case "proposal":
            return m.assemblyViewerProposeHelp();
        case "note":
            return m.assemblyViewerNoneHelp();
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
        case "auto":
            return m.assemblyViewerAutoPlaceholder();
        case "note":
            return m.assemblyViewerNotePlaceholder();
        case "change":
            return m.assemblyViewerCommentPlaceholder();
        case "update":
            return m.assemblyViewerUpdatePlaceholder();
        case "question":
            return m.assemblyViewerQuestionPlaceholder();
        case "idea":
            return m.assemblyViewerIdeaPlaceholder();
        case "proposal":
            return m.assemblyViewerProposalPlaceholder();
    }
}
