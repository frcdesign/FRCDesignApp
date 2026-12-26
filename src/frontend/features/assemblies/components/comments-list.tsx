import {
    Badge,
    Button,
    Divider,
    Group,
    Image,
    NavLink,
    Stack,
    Text,
    Textarea
} from "@mantine/core";
import { type ReactNode, useState } from "react";
import type {
    CommentMessage,
    PlacedComment
} from "../../../../../skill/src/assembly/comment.ts";
import { labelOf } from "../../../../../skill/src/assembly/report.ts";
import { showErrorToast } from "../../../lib/notifications";
import { FontWeight, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import type { CommentReply, CommentStore } from "../comments";

interface CommentsListProps {
    store: CommentStore;
    /** The one that's open. */
    active?: string;
    /** Shows a comment and its parts, or none. */
    onShow: (comment: PlacedComment | undefined) => void;
}

export function CommentsList(props: CommentsListProps): ReactNode {
    const { store, active, onShow } = props;
    const open = store.comments.filter(({ status }) => status === "open");
    const resolved = store.comments.filter(
        ({ status }) => status === "resolved"
    );

    const rowOf = (comment: PlacedComment, number?: number) => {
        const isActive = comment.id === active;
        return (
            <div key={comment.id}>
                <NavLink
                    active={isActive}
                    label={
                        <Text truncate={!isActive}>
                            {comment.messages[0].text}
                        </Text>
                    }
                    description={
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
                    styles={{
                        description: {
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: isActive ? undefined : "nowrap"
                        }
                    }}
                    onClick={() => onShow(isActive ? undefined : comment)}
                />
                {isActive && <Thread store={store} comment={comment} />}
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

interface ThreadProps {
    store: CommentStore;
    comment: PlacedComment;
}

/** A comment's picture and replies, and a box for another. */
function Thread(props: ThreadProps): ReactNode {
    const { store, comment } = props;
    const [text, setText] = useState("");
    const [isSending, setIsSending] = useState(false);
    const isOpen = comment.status === "open";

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
                <Message key={message.at} message={message} isFirst={i === 0} />
            ))}
            <Textarea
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
            </Group>
        </Stack>
    );
}

interface MessageProps {
    message: CommentMessage;
    /** The comment itself, whose words are already in the row above. */
    isFirst: boolean;
}

function Message(props: MessageProps): ReactNode {
    const { message, isFirst } = props;
    const { by, at, text } = message;
    return (
        <div>
            <Group gap="xs">
                <Text size="sm" fw={FontWeight.SEMI_BOLD}>
                    {by === "ai"
                        ? m.assemblyViewerByAi()
                        : m.assemblyViewerByTeam()}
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
        </div>
    );
}
