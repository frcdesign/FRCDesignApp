import { Textarea, type TextareaProps } from "@mantine/core";
import type { KeyboardEvent, ReactNode, Ref } from "react";

interface CommentInputProps extends Omit<
    TextareaProps,
    "value" | "onChange" | "onKeyDown" | "onSubmit"
> {
    value: string;
    onChange: (value: string) => void;
    /** On Enter. Shift+Enter starts a new line. */
    onSubmit: () => void;
    /** On Escape, or a Backspace with nothing left to delete. */
    onQuit: () => void;
    ref?: Ref<HTMLTextAreaElement>;
}

/** Where a comment or a reply is written, and sent or left from the keyboard. */
export function CommentInput(props: CommentInputProps): ReactNode {
    const { value, onChange, onSubmit, onQuit, ...rest } = props;
    const press = (event: KeyboardEvent) => {
        // An Enter that picks a suggested character isn't one to send
        if (event.nativeEvent.isComposing) return;
        // One held down to delete it all stops there
        const isBackingOut =
            event.key === "Backspace" && !value && !event.repeat;
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            if (!event.repeat) onSubmit();
        } else if (event.key === "Escape" || isBackingOut) {
            event.preventDefault();
            event.stopPropagation();
            onQuit();
        }
    };
    return (
        <Textarea
            autosize
            maxRows={6}
            enterKeyHint="send"
            {...rest}
            value={value}
            onChange={(event) => onChange(event.currentTarget.value)}
            onKeyDown={press}
        />
    );
}
