import type { CommentType } from "../../../../skill/src/assembly/comment.ts";
import { m } from "../../paraglide/messages";

export function commentTypeName(type: CommentType): string {
    switch (type) {
        case "change":
            return m.assemblyViewerTypeChange();
        case "question":
            return m.assemblyViewerTypeQuestion();
        case "idea":
            return m.assemblyViewerTypeIdea();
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
    }
}
