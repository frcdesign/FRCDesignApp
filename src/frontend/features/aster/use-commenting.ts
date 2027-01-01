import { useState } from "react";
import { showSuccessToast } from "../../lib/notifications";
import { m } from "../../paraglide/messages";
import { useCommentDraft } from "../assemblies/use-comment-draft";
import {
    type ArticleCommentStore,
    useArticleComments
} from "./use-article-comments";

/** What a new comment is on. */
export interface ArticleQuote {
    section: string;
    quote?: string;
}

export interface Commenting {
    store: ArticleCommentStore;
    draft?: ArticleQuote;
    setDraft: (draft: ArticleQuote | undefined) => void;
    /** Once a comment is sent: another can have been started meanwhile. */
    onSent: (draft: ArticleQuote) => void;
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    comment: (on: ArticleQuote) => void;
    askToDelete: (on: ArticleQuote) => Promise<void>;
    hasDeleteFailed: boolean;
}

/** Commenting on a page of the wiki, for whoever can. */
export function useCommenting(topic: string): Commenting | undefined {
    const store = useArticleComments(topic);
    const [draft, setDraft] = useCommentDraft<ArticleQuote | null>(topic, null);
    const [isOpen, setIsOpen] = useState(draft !== null);
    const [hasDeleteFailed, setHasDeleteFailed] = useState(false);
    if (!store) return undefined;
    return {
        store,
        draft: draft ?? undefined,
        setDraft: (on) => setDraft(on ?? null),
        onSent: (sent) => setDraft((on) => (isSameQuote(on, sent) ? null : on)),
        isOpen,
        setIsOpen,
        comment: (on) => {
            setDraft(on);
            setIsOpen(true);
        },
        hasDeleteFailed,
        askToDelete: async ({ section, quote }) => {
            setHasDeleteFailed(false);
            try {
                await store.add(section, {
                    text: m.asterArticleRemoveComment(),
                    type: "change",
                    quote,
                    parts: []
                });
                showSuccessToast(m.asterArticleRemoveAsked());
            } catch (error) {
                console.error(error);
                setHasDeleteFailed(true);
                setIsOpen(true);
            }
        }
    };
}

function isSameQuote(one: ArticleQuote | null, other: ArticleQuote): boolean {
    return one?.section === other.section && one.quote === other.quote;
}
