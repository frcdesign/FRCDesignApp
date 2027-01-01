import {
    Blockquote,
    Button,
    CopyButton,
    Drawer,
    Group,
    Paper,
    Portal,
    Select,
    Stack,
    Text
} from "@mantine/core";
import { ChatCircleIcon, CopyIcon, TrashIcon } from "@phosphor-icons/react";
import {
    type ReactNode,
    type RefObject,
    useEffect,
    useReducer,
    useRef,
    useState
} from "react";
import {
    type Article,
    INTRO_ID
} from "../../../../../skill/src/assembly/articles.ts";
import {
    COMMENT_TYPES,
    type CommentType,
    type PlacedComment
} from "../../../../../skill/src/assembly/comment.ts";
import { MAX_QUOTE_LENGTH } from "../../../../../skill/src/assembly/comment-schema.ts";
import { useHasRoom, useIsTouchscreen } from "../../../lib/layout";
import { FontWeight, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import {
    commentPrompt,
    responseHelp,
    responseName
} from "../../assemblies/comment-type-name";
import { useCommentDraft } from "../../assemblies/use-comment-draft";
import { CommentFailed } from "../../assemblies/components/comment-failed";
import { CommentInput } from "../../assemblies/components/comment-input";
import { CommentsList } from "../../assemblies/components/comments-list";
import {
    QUOTABLE,
    rangeOf,
    type Word,
    wordAt,
    wordsIn
} from "../article-words";
import type { ArticleCommentStore } from "../use-article-comments";
import type { ArticleQuote, Commenting } from "../use-commenting";
import styles from "./article-comments.module.css";

const HIGHLIGHT = "article-quote";
/** How long to hold a sentence, and how far a finger may slip. */
const HOLD_MS = 350;
const HOLD_REACH = 10;
const NO_PARTS: never[] = [];

interface ArticleCommentsProps {
    /** What names each section that's commented on. */
    article: Pick<Article, "title" | "sections">;
    commenting: Commenting;
}

interface ArticleCommentingProps
    extends ArticleCommentsProps, Pick<QuoteButtonsProps, "articleRef"> {}

/** What offers to comment on a page's words, and its comments once they're open. */
export function ArticleCommenting(props: ArticleCommentingProps): ReactNode {
    const { articleRef, ...shown } = props;
    const { comment, askToDelete, isOpen } = shown.commenting;
    return (
        <>
            <QuoteButtons
                articleRef={articleRef}
                onComment={comment}
                onDelete={(on) => void askToDelete(on)}
            />
            {isOpen && <ArticleComments {...shown} />}
        </>
    );
}

/** An article's comments beside it, or over it where there's no room. */
function ArticleComments(props: ArticleCommentsProps): ReactNode {
    const { article, commenting } = props;
    const { store, draft, setDraft, onSent, setIsOpen } = commenting;
    const { hasDeleteFailed } = commenting;
    const hasRoom = useHasRoom(1300);
    const isTouchscreen = useIsTouchscreen();
    const [active, setActive] = useState<string>();
    // The wiki's front page is all introduction
    const introTitle = article.sections.length
        ? m.asterArticleIntro()
        : article.title;
    const titleOf = (section: string) =>
        section === INTRO_ID
            ? introTitle
            : article.sections.find(({ id }) => id === section)?.title;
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
                    about={`${article.title} ${draft.section} ${draft.quote}`}
                    onSent={() => onSent(draft)}
                    onClose={() => setDraft(undefined)}
                />
            ) : (
                <Text size="sm" c={StatusColor.DIMMED} p="sm">
                    {isTouchscreen
                        ? m.asterArticleHoldHint()
                        : m.asterArticleCommentHint()}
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
                hasFailed={hasDeleteFailed}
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
            // A tap that only puts the keyboard away would close it
            closeOnClickOutside={!draft}
            // Dragging over words to select them would close it too
            withSwipe={false}
            onClose={() => setIsOpen(false)}
        >
            {list}
        </Drawer>
    );
}

function sectionOf({ file }: PlacedComment): string {
    return file.slice(file.indexOf("#") + 1);
}

interface NewCommentProps {
    /** What keeps its words apart from another's. */
    about: string;
    onSent: () => void;
    draft: ArticleQuote;
    title: string | undefined;
    store: ArticleCommentStore;
    onClose: () => void;
}

function NewComment(props: NewCommentProps): ReactNode {
    const { about, draft, title, store, onSent, onClose } = props;
    const { section, quote } = draft;
    const [text, setText] = useCommentDraft(about, "");
    const [type, setType] = useState<CommentType>("auto");
    const [isSaving, setIsSaving] = useState(false);
    const [hasFailed, setHasFailed] = useState(false);
    const save = async () => {
        if (!text.trim() || isSaving) return;
        setIsSaving(true);
        setHasFailed(false);
        try {
            await store.add(section, {
                text: text.trim(),
                type,
                quote,
                parts: []
            });
            setText("");
            onSent();
        } catch (error) {
            console.error(error);
            setHasFailed(true);
            setIsSaving(false);
        }
    };
    return (
        <Stack gap="sm" p="sm" className={styles.words}>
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
            {hasFailed && <CommentFailed />}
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

interface QuoteButtonsProps {
    /** What holds the article. Each section in it has its id. */
    articleRef: RefObject<HTMLElement | null>;
    onComment: (draft: ArticleQuote) => void;
    onDelete: (draft: ArticleQuote) => void;
}

/** Offers to comment on some of the article, or to ask for it to be deleted. */
function QuoteButtons(props: QuoteButtonsProps): ReactNode {
    const isTouchscreen = useIsTouchscreen();
    return isTouchscreen ? (
        <PickedButtons {...props} />
    ) : (
        <SelectedButtons {...props} />
    );
}

function SelectedButtons(props: QuoteButtonsProps): ReactNode {
    const { articleRef, onComment, onDelete } = props;
    const [found, setFound] = useState<
        { section: string; quote: string } & Place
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
                quote,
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
    const { left, top, section, quote } = found;
    return (
        <Portal>
            <Paper
                withBorder
                shadow="md"
                p={4}
                className={styles.over}
                style={{ left, top }}
                // Pressing it would let go of what's selected
                onMouseDown={(event) => event.preventDefault()}
            >
                <Group gap={4} wrap="nowrap">
                    <CommentAndDelete
                        size="compact-sm"
                        section={section}
                        quote={quote}
                        onComment={onComment}
                        onDelete={onDelete}
                        onDone={() =>
                            document.getSelection()?.removeAllRanges()
                        }
                    />
                </Group>
            </Paper>
        </Portal>
    );
}

interface Place {
    left: number;
    top: number;
}

interface Picked {
    section: string;
    words: Word[];
    first: number;
    last: number;
}

type End = "first" | "last";

/**
 * The same for a sentence that's held down, marked by us: a phone covers what
 * it selects with a menu of its own, which a page can't take away.
 */
function PickedButtons(props: QuoteButtonsProps): ReactNode {
    const { articleRef, onComment, onDelete } = props;
    const [picked, setPicked] = useState<Picked>();
    const [, follow] = useReducer((count: number) => count + 1, 0);
    const letGo = () => setPicked(undefined);

    useEffect(() => {
        const article = articleRef.current;
        if (!article) return;
        article.classList.add(styles.pickable);
        let holding: number | undefined;
        let from: Place = { left: 0, top: 0 };
        let isHeld = false;
        const cancel = () => window.clearTimeout(holding);
        const press = (event: PointerEvent) => {
            cancel();
            isHeld = false;
            const target = event.target as Element;
            const section = target.closest("section");
            if (!event.isPrimary || !section) return;
            if (!target.closest(QUOTABLE) || target.closest("a")) return;
            const { clientX: left, clientY: top } = event;
            from = { left, top };
            holding = window.setTimeout(() => {
                const words = wordsIn(section);
                if (words.length === 0) return;
                const { sentence } = words[wordAt(words, left, top)];
                const isIn = (word: Word) => word.sentence === sentence;
                isHeld = true;
                setPicked({
                    section: section.id,
                    words,
                    first: words.findIndex(isIn),
                    last: words.findLastIndex(isIn)
                });
            }, HOLD_MS);
        };
        const move = ({ clientX, clientY }: PointerEvent) => {
            const far = Math.hypot(clientX - from.left, clientY - from.top);
            if (far > HOLD_REACH) cancel();
        };
        const click = () => {
            if (!isHeld) setPicked(undefined);
        };
        article.addEventListener("pointerdown", press);
        article.addEventListener("pointermove", move);
        article.addEventListener("pointerup", cancel);
        article.addEventListener("pointercancel", cancel);
        article.addEventListener("click", click);
        document.addEventListener("scroll", follow, true);
        return () => {
            cancel();
            article.classList.remove(styles.pickable);
            article.removeEventListener("pointerdown", press);
            article.removeEventListener("pointermove", move);
            article.removeEventListener("pointerup", cancel);
            article.removeEventListener("pointercancel", cancel);
            article.removeEventListener("click", click);
            document.removeEventListener("scroll", follow, true);
        };
    }, [articleRef]);

    useEffect(() => {
        if (!picked) return;
        const { words, first, last } = picked;
        const range = document.createRange();
        const { startContainer, startOffset } = words[first].range;
        const { endContainer, endOffset } = words[last].range;
        range.setStart(startContainer, startOffset);
        range.setEnd(endContainer, endOffset);
        mark(range);
        return clearQuote;
    }, [picked]);

    if (!picked) return null;
    const { section, words, first, last } = picked;
    const quote = words
        .slice(first, last + 1)
        .map(({ text }) => text)
        .join(" ");
    const stretch = (end: End, x: number, y: number) => {
        const at = wordAt(words, x, y);
        setPicked({
            ...picked,
            [end]: end === "first" ? Math.min(at, last) : Math.max(at, first)
        });
    };
    return (
        <Portal>
            <Handle end="first" word={words[first]} onStretch={stretch} />
            <Handle end="last" word={words[last]} onStretch={stretch} />
            <Paper withBorder shadow="md" p={4} className={styles.bar}>
                <Group gap={4} wrap="nowrap">
                    <CommentAndDelete
                        size="sm"
                        section={section}
                        quote={quote}
                        onComment={onComment}
                        onDelete={onDelete}
                        onDone={letGo}
                    />
                    <CopyButton value={quote}>
                        {({ copied, copy }) => (
                            <Button
                                size="sm"
                                variant="subtle"
                                leftSection={<CopyIcon />}
                                onClick={copy}
                            >
                                {copied ? m.asterCopied() : m.asterCopy()}
                            </Button>
                        )}
                    </CopyButton>
                </Group>
            </Paper>
        </Portal>
    );
}

interface HandleProps {
    end: End;
    word: Word;
    onStretch: (end: End, x: number, y: number) => void;
}

/** Drags an end of what's picked over more words, or fewer. */
function Handle(props: HandleProps): ReactNode {
    const { end, word, onStretch } = props;
    /** From the finger to the middle of the word's line, which it's under. */
    const offsetRef = useRef<Place>(undefined);
    const rects = [...word.range.getClientRects()];
    const rect = end === "first" ? rects[0] : rects.at(-1);
    if (!rect) return null;
    const left = end === "first" ? rect.left : rect.right;
    return (
        <div
            className={styles.handle}
            data-end={end}
            style={{ left, top: rect.bottom }}
            onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                offsetRef.current = {
                    left: left - event.clientX,
                    top: (rect.top + rect.bottom) / 2 - event.clientY
                };
            }}
            onPointerMove={({ clientX, clientY }) => {
                const offset = offsetRef.current;
                if (!offset) return;
                onStretch(end, clientX + offset.left, clientY + offset.top);
            }}
            onPointerUp={() => (offsetRef.current = undefined)}
            onPointerCancel={() => (offsetRef.current = undefined)}
        />
    );
}

interface CommentAndDeleteProps {
    size: "sm" | "compact-sm";
    section: string;
    quote: string;
    onComment: (draft: ArticleQuote) => void;
    onDelete: (draft: ArticleQuote) => void;
    onDone: () => void;
}

function CommentAndDelete(props: CommentAndDeleteProps): ReactNode {
    const { size, section, quote, onComment, onDelete, onDone } = props;
    const draft = { section, quote: quote.slice(0, MAX_QUOTE_LENGTH) };
    return (
        <>
            <Button
                size={size}
                leftSection={<ChatCircleIcon />}
                onClick={() => {
                    onComment(draft);
                    onDone();
                }}
            >
                {m.assemblyViewerComment()}
            </Button>
            {quote.length <= MAX_QUOTE_LENGTH && (
                <Button
                    size={size}
                    variant="subtle"
                    color={StatusColor.ERROR}
                    leftSection={<TrashIcon />}
                    onClick={() => {
                        onDelete(draft);
                        onDone();
                    }}
                >
                    {m.asterArticleRemove()}
                </Button>
            )}
        </>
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
    if (range) mark(range);
}

function mark(range: Range): void {
    if (typeof Highlight !== "undefined") {
        CSS.highlights.set(HIGHLIGHT, new Highlight(range));
    }
}

function clearQuote(): void {
    if (typeof Highlight !== "undefined") CSS.highlights.delete(HIGHLIGHT);
}
