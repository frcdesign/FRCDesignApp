import { Textarea, type TextareaProps } from "@mantine/core";
import type { KeyboardEvent, ReactNode, Ref } from "react";
import { useIsTouchscreen } from "../../../lib/layout";

interface CommentInputProps extends Omit<
    TextareaProps,
    "value" | "onChange" | "onKeyDown" | "onSubmit"
> {
    value: string;
    onChange: (value: string) => void;
    /** On Enter, but for a touchscreen's keyboard, where Shift+Enter's new line is hard to type. */
    onSubmit: () => void;
    /** On Escape, or but for a touchscreen's keyboard, a Backspace with nothing left to delete. */
    onQuit: () => void;
    ref?: Ref<HTMLTextAreaElement>;
}

/** Where a comment or a reply is written, and sent or left from the keyboard. */
export function CommentInput(props: CommentInputProps): ReactNode {
    const { value, onChange, onSubmit, onQuit, ...rest } = props;
    const isTouchscreen = useIsTouchscreen();
    const press = (event: KeyboardEvent) => {
        // An Enter that picks a suggested character isn't one to send
        if (event.nativeEvent.isComposing) return;
        // One held down to delete it all stops there
        const isBackingOut =
            event.key === "Backspace" &&
            !value &&
            !event.repeat &&
            // Android's keyboard never says that one is held down
            !isTouchscreen;
        if (event.key === "Enter") {
            if (isTouchscreen || event.shiftKey) return;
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
            enterKeyHint={isTouchscreen ? "enter" : "send"}
            // Or a drawer puts the focus on its first button, and a phone's keyboard away
            data-autofocus={rest.autoFocus || undefined}
            {...rest}
            value={value}
            onChange={(event) => onChange(event.currentTarget.value)}
            onKeyDown={press}
        />
    );
}
