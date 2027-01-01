import {
    Anchor,
    Badge,
    Blockquote,
    Box,
    Button,
    Card,
    Center,
    Divider,
    Group,
    Image,
    Loader,
    NavLink,
    Stack,
    Text,
    Tooltip
} from "@mantine/core";
import {
    ArrowClockwiseIcon,
    GitBranchIcon,
    LinkBreakIcon
} from "@phosphor-icons/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import {
    needsReply,
    type CommentMessage,
    type PlacedComment
} from "../../../../../skill/src/assembly/comment.ts";
import { labelOf } from "../../../../../skill/src/assembly/report.ts";
import type { ScenePart } from "../../../../../skill/src/assembly/scene.ts";
import { Callout, CalloutButton } from "../../../components/callout";
import { formatShortTimeAgo, formatTimeAgo } from "../../../lib/format-time";
import { useIsPhone } from "../../../lib/layout";
import { showErrorToast } from "../../../lib/notifications";
import { Status } from "../../../lib/status";
import {
    CATEGORY_COLOR,
    FontWeight,
    IconSize,
    StatusColor
} from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { tagName } from "../tag-name";
import { commentTypeName } from "../comment-type-name";
import { useHover } from "../hovering";
import {
    type CommentReply,
    type CommentStore,
    isGone,
    type Unread
} from "../comments";
import type { VersionsShown } from "./assembly-viewer";
import { useCommentDraft } from "../use-comment-draft";
import { useWordCards } from "../word-cards";
import { CommentInput } from "./comment-input";
import styles from "./comments-list.module.css";
import { ViewerMenu } from "./viewer-menu";

interface CommentsListProps {
    store: CommentStore;
    /** What there is for them to be about. */
    parts: readonly ScenePart[];
    /** The one that's open. */
    active?: string;
    /** Whether its parts are still picked. */
    isHighlighted: boolean;
    /** Shows a comment and its parts, or none. */
    onShow: (comment: PlacedComment | undefined) => void;
    /** Shows the parts a comment or a reply is about. */
    onShowParts: (names: string[]) => void;
    /** Before the menu opens for a comment. */
    onMenu?: (comment: PlacedComment) => void;
    /** None where comments have no menu. */
    menuItems?: ReactNode;
    /** What a comment is about, where that isn't parts. */
    aboutOf?: (comment: PlacedComment) => string | undefined;
    versions?: VersionsShown;
}

export function CommentsList(props: CommentsListProps): ReactNode {
    const { store, parts, active, isHighlighted, versions } = props;
    const { onShow, onShowParts, onMenu, menuItems, aboutOf } = props;
    const isPhone = useIsPhone();
    const withCards = useWordCards();
    const hover = useHover();
    const activeRef = useRef<HTMLDivElement>(null);
    // What opens under a comment, or one opened from its pin, can be past the list's end
    useEffect(() => {
        void activeRef.current?.scrollIntoView({
            block: isPhone ? "start" : "nearest"
        });
    }, [active, isPhone]);
    const open = store.comments.filter(({ status }) => status === "open");
    const resolved = store.comments.filter(
        ({ status }) => status === "resolved"
    );

    const rowOf = (comment: PlacedComment, number?: number) => {
        const isActive = comment.id === active;
        const about = aboutOf?.(comment);
        const link = (
            <NavLink
                active={isActive}
                label={
                    <Text
                        truncate={!isActive}
                        className={isActive ? styles.words : undefined}
                    >
                        {isActive
                            ? withCards(comment.messages[0].text)
                            : comment.messages[0].text}
                    </Text>
                }
                description={
                    // Its thread says it all
                    !isActive && (
                        <>
                            {whenSaid(comment)}
                            {about && ` · ${about}`}
                            {comment.parts.length > 0 && (
                                <>
                                    {" · "}
                                    <PartNames
                                        names={comment.parts}
                                        parts={parts}
                                    />
                                </>
                            )}
                        </>
                    )
                }
                leftSection={
                    number !== undefined && (
                        <Badge circle color={StatusColor.INFO}>
                            {number}
                        </Badge>
                    )
                }
                rightSection={
                    <Group gap="xs" wrap="nowrap">
                        {comment.isWorking && !isActive && (
                            <Tooltip label={m.assemblyViewerAiWorking()}>
                                <Loader size="xs" />
                            </Tooltip>
                        )}
                        {comment.type !== "auto" && (
                            <Badge variant="light" color={CATEGORY_COLOR}>
                                {commentTypeName(comment.type)}
                            </Badge>
                        )}
                    </Group>
                }
                styles={{
                    description: {
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap"
                    }
                }}
                onClick={() =>
                    onShow(isActive && isHighlighted ? undefined : comment)
                }
                {...hover(comment.parts)}
            />
        );
        return (
            <div key={comment.id} ref={isActive ? activeRef : undefined}>
                {menuItems ? (
                    <ViewerMenu
                        items={menuItems}
                        onContextMenuCapture={() => onMenu?.(comment)}
                    >
                        {link}
                    </ViewerMenu>
                ) : (
                    link
                )}
                {isActive && (
                    <Thread
                        store={store}
                        parts={parts}
                        comment={comment}
                        onShowParts={onShowParts}
                        versions={versions}
                        onClose={() => onShow(undefined)}
                    />
                )}
            </div>
        );
    };

    return (
        <Stack gap={0}>
            {store.unread && <UnreadComments {...store.unread} />}
            {store.comments.length === 0 && !store.unread && (
                <Text c={StatusColor.DIMMED} m="sm">
                    {m.assemblyViewerNoComments()}
                </Text>
            )}
            {open.map((comment, i) => rowOf(comment, i + 1))}
            {resolved.length > 0 && (
                <Divider
                    label={m.assemblyViewerResolved()}
                    labelPosition="left"
                    mx="sm"
                    my="xs"
                />
            )}
            {resolved.map((comment) => rowOf(comment))}
        </Stack>
    );
}

function UnreadComments(props: Unread): ReactNode {
    const { isFailed, retry } = props;
    if (!isFailed) {
        return (
            <Center p="md">
                <Loader />
            </Center>
        );
    }
    return (
        <Box p="sm">
            <Callout
                status={Status.ERROR}
                text={m.assemblyViewerCommentsFailed()}
                action={
                    <CalloutButton
                        status={Status.ERROR}
                        icon={<ArrowClockwiseIcon />}
                        onClick={retry}
                    >
                        {m.asterRetry()}
                    </CalloutButton>
                }
            />
        </Box>
    );
}

interface ThreadProps extends Pick<
    CommentsListProps,
    "store" | "parts" | "onShowParts" | "versions"
> {
    comment: PlacedComment;
    /** Absent where it's always open. */
    onClose?: () => void;
}

/** When a comment was last written on, after its author where that's an AI. */
function whenSaid({ messages }: PlacedComment): string {
    const when = formatShortTimeAgo(Date.parse(messages.at(-1)!.at));
    const [first] = messages;
    return first.by === "ai" ? `${authorName(first)} · ${when}` : when;
}

/** A comment's picture and replies, and a box for another. */
export function Thread(props: ThreadProps): ReactNode {
    const { store, parts, comment, onShowParts, versions, onClose } = props;
    const [text, setText] = useCommentDraft(comment.id, "");
    const [isSending, setIsSending] = useState(false);
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const isOpen = comment.status === "open";
    const [{ version }] = comment.messages;
    const changes = store.changesFor?.(comment) ?? [];
    const isOlder =
        changes.length === 0 &&
        versions &&
        version !== undefined &&
        version < versions.version;

    /** Starts the reply, for whoever picks it to say why. */
    const choose = (option: number) => {
        setText(m.assemblyViewerChosen({ option }));
        inputRef.current?.focus();
    };
    const send = async (reply: CommentReply) => {
        setIsSending(true);
        try {
            await store.reply(comment, {
                ...reply,
                text: text.trim() || undefined
            });
            setText("");
        } catch (error) {
            console.error(error);
            showErrorToast(m.assemblyViewerCommentFailed());
        } finally {
            setIsSending(false);
        }
    };

    return (
        <Stack gap="xs" p="sm" className={styles.words}>
            {comment.hasPicture && (
                <Image radius="sm" src={store.pictureUrl(comment)} />
            )}
            {comment.quote && (
                <Blockquote p="xs" fz="sm">
                    {comment.quote}
                </Blockquote>
            )}
            {comment.messages.map((message, i) => (
                <Message
                    key={message.at}
                    message={
                        i === 0 ? { ...message, parts: comment.parts } : message
                    }
                    isFirst={i === 0}
                    assemblyParts={parts}
                    onShowParts={onShowParts}
                    // Only the last can still be answered
                    onChoose={
                        isOpen && i === comment.messages.length - 1
                            ? choose
                            : undefined
                    }
                />
            ))}
            {comment.tagged && (
                <Text size="sm" c={StatusColor.DIMMED}>
                    {comment.tagged.map(tagName).join(", ")}
                </Text>
            )}
            {store.proposalsFor?.(comment).map(({ id, name, onOpen }) => (
                <Button
                    key={id}
                    size="compact-sm"
                    variant="light"
                    leftSection={<GitBranchIcon />}
                    onClick={onOpen}
                >
                    {name}
                </Button>
            ))}
            {changes.map(({ number, at, note, onOpen }) => (
                <Card key={number} withBorder p="xs">
                    <Group gap="xs" justify="space-between" wrap="nowrap">
                        <div>
                            <Text size="sm" fw={FontWeight.SEMI_BOLD}>
                                {m.asterFixedIn({ number })}
                            </Text>
                            <Text size="xs" c={StatusColor.DIMMED}>
                                {formatTimeAgo(Date.parse(at))}
                            </Text>
                        </div>
                        <Button
                            size="compact-sm"
                            variant="light"
                            onClick={onOpen}
                        >
                            {m.asterSeeChanges()}
                        </Button>
                    </Group>
                    {note && (
                        <Text size="sm" mt="xs">
                            {note}
                        </Text>
                    )}
                </Card>
            ))}
            {comment.isWorking && (
                <Group gap="xs">
                    <Loader size="xs" />
                    <Text size="sm" c={StatusColor.DIMMED}>
                        {m.assemblyViewerAiWorking()}
                    </Text>
                </Group>
            )}
            {store.notHeard && needsReply(comment) && !comment.isWorking && (
                <Anchor
                    component="button"
                    size="sm"
                    ta="start"
                    onClick={store.notHeard.onOpen}
                >
                    {store.notHeard.label}
                </Anchor>
            )}
            <CommentInput
                ref={inputRef}
                placeholder={m.assemblyViewerReply()}
                value={text}
                onChange={setText}
                onSubmit={() => {
                    if (text.trim() && !isSending) void send({});
                }}
                onQuit={onClose ?? (() => inputRef.current?.blur())}
            />
            <Group gap="xs">
                <Button
                    size="compact-sm"
                    disabled={!text.trim() || isSending}
                    onClick={() => void send({})}
                >
                    {m.assemblyViewerReply()}
                </Button>
                <Button
                    size="compact-sm"
                    variant="default"
                    disabled={isSending}
                    onClick={() =>
                        void send({ status: isOpen ? "resolved" : "open" })
                    }
                >
                    {isOpen
                        ? m.assemblyViewerResolve()
                        : m.assemblyViewerReopen()}
                </Button>
                {isOlder && (
                    <Button
                        ml="auto"
                        size="compact-sm"
                        variant="subtle"
                        onClick={() => versions.onCompare(version)}
                    >
                        {m.assemblyViewerSeeChanges()}
                    </Button>
                )}
            </Group>
        </Stack>
    );
}

interface PartNamesProps {
    names: string[];
    parts: readonly ScenePart[];
    /** Links to those that are there. */
    onShow?: (names: string[]) => void;
}

/** What a comment is about, with what's no longer there marked. */
function PartNames(props: PartNamesProps): ReactNode {
    const { names, parts, onShow } = props;
    const hover = useHover();
    const gone = names.filter((name) => isGone(parts, name));
    const there = names.filter((name) => !gone.includes(name));
    const label = there.map(labelOf).join(", ");
    return (
        <>
            {onShow && there.length > 0 ? (
                <Anchor
                    component="button"
                    inherit
                    ta="start"
                    onClick={() => onShow(there)}
                    {...hover(there)}
                >
                    {label}
                </Anchor>
            ) : (
                label
            )}
            {gone.map((name, i) => (
                <span key={name}>
                    {(i > 0 || there.length > 0) && ", "}
                    <Tooltip label={m.assemblyViewerPartGone()}>
                        <Text span inherit c={StatusColor.ERROR}>
                            <LinkBreakIcon
                                size={IconSize.TINY}
                                style={{ verticalAlign: "-0.125em" }}
                            />{" "}
                            {labelOf(name)}
                        </Text>
                    </Tooltip>
                </span>
            ))}
        </>
    );
}

interface MessageProps {
    message: CommentMessage;
    /** The comment itself, whose words are already in the row above. */
    isFirst: boolean;
    assemblyParts: readonly ScenePart[];
    onShowParts: (names: string[]) => void;
    /** Answers with one of its options, by its number; none where it's too late to. */
    onChoose?: (option: number) => void;
}

function Message(props: MessageProps): ReactNode {
    const { message, isFirst, assemblyParts } = props;
    const { onShowParts, onChoose } = props;
    const withCards = useWordCards();
    const { at, text, parts = [], options = [] } = message;
    return (
        <div>
            <Group gap="xs">
                <Text size="sm" fw={FontWeight.SEMI_BOLD}>
                    {authorName(message)}
                </Text>
                <Text size="xs" c={StatusColor.DIMMED}>
                    {new Date(at).toLocaleString(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short"
                    })}
                </Text>
            </Group>
            {!isFirst && (
                <Text size="sm" style={{ whiteSpace: "pre-wrap" }}>
                    {withCards(text)}
                </Text>
            )}
            {options.length > 0 && (
                <Stack gap="xs" mt="xs">
                    {options.map((option, i) => (
                        <Card key={option} withBorder p="xs">
                            <Group gap="xs" wrap="nowrap" align="start">
                                <Text size="sm" flex={1}>
                                    {`${i + 1}. ${option}`}
                                </Text>
                                {onChoose && (
                                    <Button
                                        size="compact-xs"
                                        variant="light"
                                        onClick={() => onChoose(i + 1)}
                                    >
                                        {m.assemblyViewerChoose()}
                                    </Button>
                                )}
                            </Group>
                        </Card>
                    ))}
                </Stack>
            )}
            {parts.length > 0 && (
                <Text size="sm">
                    <PartNames
                        names={parts}
                        parts={assemblyParts}
                        onShow={onShowParts}
                    />
                </Text>
            )}
        </div>
    );
}

/** Who wrote it, where that's known. */
function authorName({ by, name }: CommentMessage): string {
    if (by === "team") return name ?? m.assemblyViewerByTeam();
    return name ? m.assemblyViewerByAiFor({ name }) : m.assemblyViewerByAi();
}
