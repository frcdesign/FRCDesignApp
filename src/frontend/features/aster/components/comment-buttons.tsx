import { ActionIcon, Button, Loader } from "@mantine/core";
import { ChatCircleIcon } from "@phosphor-icons/react";
import type { MouseEvent, ReactNode } from "react";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import type { Commenting } from "../use-commenting";

interface CommentButtonProps {
    onComment: () => void;
}

/** Beside what it's on, which can be a link. */
export function CommentButton(props: CommentButtonProps): ReactNode {
    const comment = (event: MouseEvent) => {
        event.preventDefault();
        props.onComment();
    };
    return (
        <ActionIcon
            title={m.assemblyViewerComment()}
            variant="subtle"
            color={StatusColor.NEUTRAL}
            onClick={comment}
        >
            <ChatCircleIcon />
        </ActionIcon>
    );
}

interface CommentsButtonProps {
    commenting: Commenting;
}

/** Opens or closes a page's comments. */
export function CommentsButton(props: CommentsButtonProps): ReactNode {
    const { store, isOpen, setIsOpen } = props.commenting;
    const isReading = store.unread && !store.unread.isFailed;
    const open = store.comments.filter(({ status }) => status === "open");
    return (
        <Button
            flex="none"
            variant={isOpen ? "light" : "default"}
            leftSection={isReading ? <Loader size="xs" /> : <ChatCircleIcon />}
            onClick={() => setIsOpen(!isOpen)}
        >
            {store.unread
                ? m.assemblyViewerComments()
                : m.asterArticleComments({ count: open.length })}
        </Button>
    );
}
