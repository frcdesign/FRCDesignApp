import {
    Anchor,
    Badge,
    Button,
    Card,
    Divider,
    Group,
    Image,
    NavLink,
    Stack,
    Text,
    Textarea
} from "@mantine/core";
import { GitBranchIcon } from "@phosphor-icons/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type {
    CommentMessage,
    PlacedComment
} from "../../../../../skill/src/assembly/comment.ts";
import { labelOf } from "../../../../../skill/src/assembly/report.ts";
import { useIsPhone } from "../../../lib/layout";
import { showErrorToast } from "../../../lib/notifications";
import {
    CATEGORY_COLOR,
    FontWeight,
    StatusColor
} from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { commentTypeName } from "../comment-type-name";
import type { CommentReply, CommentStore } from "../comments";
import type { VersionsShown } from "./assembly-viewer";
import { ViewerMenu } from "./viewer-menu";

interface CommentsListProps {
    store: CommentStore;
    /** The one that's open. */
    active?: string;
    /** Shows a comment and its parts, or none. */
    onShow: (comment: PlacedComment | undefined) => void;
    /** Shows the parts a comment or a reply is about. */
    onShowParts: (names: string[]) => void;
    /** Before the menu opens for a comment. */
    onMenu: (comment: PlacedComment) => void;
    menuItems: ReactNode;
    versions?: VersionsShown;
}

export function CommentsList(props: CommentsListProps): ReactNode {
    const { store, active, onShow, onShowParts, versions } = props;
    const { onMenu, menuItems } = props;
    const isPhone = useIsPhone();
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
        return (
            <div key={comment.id} ref={isActive ? activeRef : undefined}>
                <ViewerMenu
                    items={menuItems}
                    onContextMenuCapture={() => onMenu(comment)}
                >
                    <NavLink
                        active={isActive}
                        label={
                            <Text truncate={!isActive}>
                                {comment.messages[0].text}
                            </Text>
                        }
                        description={
                            // Its thread links to them
                            !isActive &&
                            comment.parts.length > 0 &&
                            comment.parts.map(labelOf).join(", ")
                        }
                        leftSection={
                            number !== undefined && (
                                <Badge circle color={StatusColor.INFO}>
                                    {number}
                                </Badge>
                            )
                        }
                        rightSection={
                            comment.type !== "change" && (
                                <Badge variant="light" color={CATEGORY_COLOR}>
                                    {commentTypeName(comment.type)}
                                </Badge>
                            )
                        }
                        styles={{
                            description: {
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap"
                            }
                        }}
                        onClick={() => onShow(isActive ? undefined : comment)}
                    />
                </ViewerMenu>
                {isActive && (
                    <Thread
                        store={store}
                        comment={comment}
                        onShowParts={onShowParts}
                        versions={versions}
                    />
                )}
            </div>
        );
    };

    return (
        <Stack gap={0}>
            {store.comments.length === 0 && (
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

interface ThreadProps extends Pick<
    CommentsListProps,
    "store" | "onShowParts" | "versions"
> {
    comment: PlacedComment;
}

/** A comment's picture and replies, and a box for another. */
function Thread(props: ThreadProps): ReactNode {
    const { store, comment, onShowParts, versions } = props;
    const [text, setText] = useState("");
    const [isSending, setIsSending] = useState(false);
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const isOpen = comment.status === "open";
    const [{ version }] = comment.messages;
    const isOlder =
        versions && version !== undefined && version < versions.version;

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
        <Stack gap="xs" p="sm">
            {comment.hasPicture && (
                <Image radius="sm" src={store.pictureUrl(comment)} />
            )}
            {comment.messages.map((message, i) => (
                <Message
                    key={message.at}
                    message={
                        i === 0 ? { ...message, parts: comment.parts } : message
                    }
                    isFirst={i === 0}
                    onShowParts={onShowParts}
                    // Only the last can still be answered
                    onChoose={
                        isOpen && i === comment.messages.length - 1
                            ? choose
                            : undefined
                    }
                />
            ))}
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
            <Textarea
                ref={inputRef}
                autosize
                maxRows={6}
                placeholder={m.assemblyViewerReply()}
                value={text}
                onChange={(event) => setText(event.currentTarget.value)}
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

interface MessageProps {
    message: CommentMessage;
    /** The comment itself, whose words are already in the row above. */
    isFirst: boolean;
    onShowParts: (names: string[]) => void;
    /** Answers with one of its options, by its number; none where it's too late to. */
    onChoose?: (option: number) => void;
}

function Message(props: MessageProps): ReactNode {
    const { message, isFirst, onShowParts, onChoose } = props;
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
                    {text}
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
                <Anchor
                    component="button"
                    size="sm"
                    ta="start"
                    onClick={() => onShowParts(parts)}
                >
                    {parts.map(labelOf).join(", ")}
                </Anchor>
            )}
        </div>
    );
}

/** Who wrote it, where that's known. */
function authorName({ by, name }: CommentMessage): string {
    if (by === "team") return name ?? m.assemblyViewerByTeam();
    return name ? m.assemblyViewerByAiFor({ name }) : m.assemblyViewerByAi();
}
