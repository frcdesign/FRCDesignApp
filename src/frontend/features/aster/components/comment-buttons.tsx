import { ActionIcon, Button } from "@mantine/core";
import { ChatCircleIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import type { Commenting } from "../use-commenting";

interface CommentButtonProps {
    onComment: () => void;
}

/** Beside what it's on. */
export function CommentButton(props: CommentButtonProps): ReactNode {
    return (
        <ActionIcon
            title={m.assemblyViewerComment()}
            variant="subtle"
            color={StatusColor.NEUTRAL}
            onClick={props.onComment}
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
    const open = store.comments.filter(({ status }) => status === "open");
    return (
        <Button
            flex="none"
            variant={isOpen ? "light" : "default"}
            leftSection={<ChatCircleIcon />}
            onClick={() => setIsOpen(!isOpen)}
        >
            {m.asterArticleComments({ count: open.length })}
        </Button>
    );
}
