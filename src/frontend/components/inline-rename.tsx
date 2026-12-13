import { TextInput } from "@mantine/core";
import { type ReactNode, useRef, useState } from "react";

interface InlineRenameInputProps {
    value: string;
    /** With the trimmed name, when it is not blank and has changed. */
    onRename: (name: string) => void;
    /** However editing ends: after a rename, a cancel or a blank name. */
    onDone: () => void;
    maxLength?: number;
    /** @default "sm" */
    size?: "xs" | "sm";
}

/** A name edited where it is shown: Enter or leaving keeps it, Escape drops it. */
export function InlineRenameInput(props: InlineRenameInputProps): ReactNode {
    const { value, onRename, onDone, maxLength, size = "sm" } = props;
    const [draft, setDraft] = useState(value);
    // Enter ends editing, and the blur as the input unmounts would end it again.
    const finished = useRef(false);

    const finish = (keep: boolean) => {
        if (finished.current) return;
        finished.current = true;
        const name = draft.trim();
        if (keep && name && name !== value) {
            onRename(name);
        }
        onDone();
    };

    return (
        <TextInput
            size={size}
            flex={1}
            miw={0}
            value={draft}
            maxLength={maxLength}
            autoFocus
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => setDraft(event.currentTarget.value)}
            // Inside a row or a title, whose own click does something else.
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => {
                if (event.key === "Enter") {
                    event.preventDefault();
                    finish(true);
                } else if (event.key === "Escape") {
                    // Not the modal's own Escape, which would close it.
                    event.stopPropagation();
                    finish(false);
                }
            }}
            onBlur={() => finish(true)}
        />
    );
}
