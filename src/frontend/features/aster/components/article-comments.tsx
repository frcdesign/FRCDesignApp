import {
    Blockquote,
    Button,
    Drawer,
    Group,
    Paper,
    Portal,
    Select,
    Stack,
    Text
} from "@mantine/core";
import { ChatCircleIcon, TrashIcon } from "@phosphor-icons/react";
import { type ReactNode, type RefObject, useEffect, useState } from "react";
import type { Article } from "../../../../../skill/src/assembly/articles.ts";
import {
    COMMENT_TYPES,
    type CommentType,
    type PlacedComment
} from "../../../../../skill/src/assembly/comment.ts";
import { MAX_QUOTE_LENGTH } from "../../../../../skill/src/assembly/comment-schema.ts";
import { useHasRoom, useIsTouchscreen } from "../../../lib/layout";
import { showErrorToast } from "../../../lib/notifications";
import { FontWeight, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import {
    commentPrompt,
    responseHelp,
    responseName
} from "../../assemblies/comment-type-name";
import { CommentInput } from "../../assemblies/components/comment-input";
import { CommentsList } from "../../assemblies/components/comments-list";
import type { ArticleCommentStore } from "../use-article-comments";
import styles from "./article-comments.module.css";

const HIGHLIGHT = "article-quote";
const NO_PARTS: never[] = [];

/** What a new comment is on. */
export interface ArticleQuote {
    section: string;
    quote?: string;
}

interface ArticleCommentsProps {
    article: Article;
    store: ArticleCommentStore;
    /** What's being commented on, if anything is. */
    draft?: ArticleQuote;
    onDraft: (draft: ArticleQuote | undefined) => void;
    onClose: () => void;
}

/** An article's comments beside it, or over it where there's no room. */
export function ArticleComments(props: ArticleCommentsProps): ReactNode {
    const { article, store, draft, onDraft, onClose } = props;
    const hasRoom = useHasRoom(1300);
    const [active, setActive] = useState<string>();
    const titleOf = (section: string) =>
        article.sections.find(({ id }) => id === section)?.title;
    const show = (comment: PlacedComment | undefined) => {
        setActive(comment?.id);
        if (comment) showQuote(sectionOf(comment), comment.quote);
        else clearQuote();
    };
    useEffect(() => clearQuote, []);
    const list = (
        <Stack gap={0}>
            {draft ? (
                <NewComment
                    key={`${draft.section} ${draft.quote}`}
                    draft={draft}
                    title={titleOf(draft.section)}
                    store={store}
                    onClose={() => onDraft(undefined)}
                />
            ) : (
                <Text size="sm" c={StatusColor.DIMMED} p="sm">
                    {m.asterArticleCommentHint()}
                </Text>
            )}
            <CommentsList
                store={{ ...store, add: () => Promise.resolve() }}
                parts={NO_PARTS}
                active={active}
                isHighlighted
                onShow={show}
                onShowParts={() => undefined}
                aboutOf={(comment) => titleOf(sectionOf(comment))}
            />
        </Stack>
    );
    if (hasRoom) {
        return (
            <Paper withBorder className={styles.panel}>
                {list}
            </Paper>
        );
    }
    return (
        <Drawer
            opened
            position="bottom"
            title={m.assemblyViewerComments()}
            onClose={onClose}
        >
            {list}
        </Drawer>
    );
}

function sectionOf({ file }: PlacedComment): string {
    return file.slice(file.indexOf("#") + 1);
}

interface NewCommentProps {
    draft: ArticleQuote;
    title: string | undefined;
    store: ArticleCommentStore;
    onClose: () => void;
}

function NewComment(props: NewCommentProps): ReactNode {
    const { draft, title, store, onClose } = props;
    const { section, quote } = draft;
    const [text, setText] = useState("");
    const [type, setType] = useState<CommentType>("auto");
    const [isSaving, setIsSaving] = useState(false);
    const save = async () => {
        if (!text.trim() || isSaving) return;
        setIsSaving(true);
        try {
            await store.add(section, {
                text: text.trim(),
                type,
                quote,
                parts: []
            });
            onClose();
        } catch (error) {
            console.error(error);
            showErrorToast(m.assemblyViewerCommentFailed());
            setIsSaving(false);
        }
    };
    return (
        <Stack gap="sm" p="sm">
            <Text fw={FontWeight.SEMI_BOLD}>
                {title
                    ? m.asterArticleAbout({ section: title })
                    : m.assemblyViewerNewComment()}
            </Text>
            {quote && (
                <Blockquote p="xs" fz="sm">
                    <Text inherit lineClamp={4}>
                        {quote}
                    </Text>
                </Blockquote>
            )}
            <CommentInput
                autoFocus
                minRows={2}
                placeholder={commentPrompt(type)}
                value={text}
                onChange={setText}
                onSubmit={() => void save()}
                onQuit={onClose}
            />
            <Select
                label={m.assemblyViewerResponse()}
                description={responseHelp(type)}
                value={type}
                onChange={(value) => value !== null && setType(value)}
                data={COMMENT_TYPES.filter((each) => each !== "proposal").map(
                    (value) => ({ value, label: responseName(value) })
                )}
                allowDeselect={false}
            />
            <Group justify="flex-end">
                <Button
                    size="compact-sm"
                    disabled={!text.trim()}
                    loading={isSaving}
                    onClick={() => void save()}
                >
                    {m.assemblyViewerComment()}
                </Button>
            </Group>
        </Stack>
    );
}

interface SelectionButtonProps {
    /** What holds the article. Each section in it has its id. */
    articleRef: RefObject<HTMLElement | null>;
    onComment: (draft: ArticleQuote) => void;
    onDelete: (draft: ArticleQuote) => void;
}

/** Offers to comment on what's selected, or to ask for it to be deleted. */
export function SelectionButton(props: SelectionButtonProps): ReactNode {
    const { articleRef, onComment, onDelete } = props;
    const isTouchscreen = useIsTouchscreen();
    const [found, setFound] = useState<
        ArticleQuote & { left: number; top: number; isWhole: boolean }
    >();
    useEffect(() => {
        const look = () => {
            const selection = document.getSelection();
            const quote = selection?.toString().trim();
            const section =
                selection?.anchorNode?.parentElement?.closest("section");
            if (
                !quote ||
                !section ||
                !articleRef.current?.contains(section) ||
                !selection?.rangeCount
            ) {
                setFound(undefined);
                return;
            }
            const { left, width, top } = selection
                .getRangeAt(0)
                .getBoundingClientRect();
            setFound({
                section: section.id,
                quote: quote.slice(0, MAX_QUOTE_LENGTH),
                isWhole: quote.length <= MAX_QUOTE_LENGTH,
                left: left + width / 2,
                top: Math.max(top, 64)
            });
        };
        document.addEventListener("selectionchange", look);
        // It stays where it is while what's selected scrolls
        document.addEventListener("scroll", look, true);
        return () => {
            document.removeEventListener("selectionchange", look);
            document.removeEventListener("scroll", look, true);
        };
    }, [articleRef]);
    if (!found) return null;
    const { left, top, isWhole, ...draft } = found;
    const size = isTouchscreen ? "sm" : "compact-sm";
    return (
        <Portal>
            <Paper
                withBorder
                shadow="md"
                p={4}
                // A phone's own menu is over what's selected
                className={isTouchscreen ? styles.bar : styles.over}
                style={isTouchscreen ? undefined : { left, top }}
                // Pressing it would let go of what's selected
                onMouseDown={(event) => event.preventDefault()}
            >
                <Group gap={4} wrap="nowrap">
                    <Button
                        size={size}
                        leftSection={<ChatCircleIcon />}
                        onClick={() => {
                            onComment(draft);
                            document.getSelection()?.removeAllRanges();
                        }}
                    >
                        {m.assemblyViewerComment()}
                    </Button>
                    {isWhole && (
                        <Button
                            size={size}
                            variant="subtle"
                            color={StatusColor.ERROR}
                            leftSection={<TrashIcon />}
                            onClick={() => {
                                onDelete(draft);
                                document.getSelection()?.removeAllRanges();
                            }}
                        >
                            {m.asterArticleRemove()}
                        </Button>
                    )}
                </Group>
            </Paper>
        </Portal>
    );
}

/** Scrolls to a section, or to the words quoted from it, which are marked. */
function showQuote(section: string, quote: string | undefined): void {
    clearQuote();
    const element = document.getElementById(section);
    if (!element) return;
    const range = quote && rangeOf(element, quote);
    const at = range ? range.startContainer.parentElement! : element;
    at.scrollIntoView({
        behavior: "smooth",
        block: range ? "center" : "start"
    });
    if (range && typeof Highlight !== "undefined") {
        CSS.highlights.set(HIGHLIGHT, new Highlight(range));
    }
}

function clearQuote(): void {
    if (typeof Highlight !== "undefined") CSS.highlights.delete(HIGHLIGHT);
}

/** Where some words are, which can go from one element to the next. None once they've been changed. */
function rangeOf(element: HTMLElement, quote: string): Range | undefined {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    // Selecting puts line breaks between elements, which the document has none of
    const plain = (text: string) => text.replaceAll(/\s+/g, "");
    let all = "";
    const places: [globalThis.Text, number][] = [];
    while (walker.nextNode()) {
        const node = walker.currentNode as globalThis.Text;
        for (const [i, letter] of [...node.data].entries()) {
            if (/\s/.test(letter)) continue;
            all += letter;
            places.push([node, i]);
        }
    }
    const wanted = plain(quote);
    const start = all.indexOf(wanted);
    if (start < 0 || !wanted) return undefined;
    const range = document.createRange();
    range.setStart(...places[start]);
    const [last, i] = places[start + wanted.length - 1];
    range.setEnd(last, i + 1);
    return range;
}
