import { Editable } from "@mantine/core";
import { type ReactNode, useState } from "react";
import classes from "./editable-name.module.css";

interface EditableNameProps {
    name: string;
    isEditing: boolean;
    onEditingChange: (isEditing: boolean) => void;
    /** With the trimmed name, when it is not blank and has changed. */
    onRename: (name: string) => void;
    maxLength?: number;
    /** What shows while not editing. */
    children: ReactNode;
}

/** A name edited where it is shown: Enter or leaving keeps it, Escape drops it. */
export function EditableName(props: EditableNameProps): ReactNode {
    const { name, isEditing, onEditingChange, onRename, maxLength, children } =
        props;
    const [draft, setDraft] = useState<string>();

    const commit = (value: string) => {
        const trimmed = value.trim();
        if (trimmed && trimmed !== name) {
            onRename(trimmed);
        }
    };

    return (
        <Editable
            className={classes.root}
            value={draft ?? name}
            onChange={setDraft}
            editing={isEditing}
            onEditingChange={(editing) => {
                if (!editing) {
                    setDraft(undefined);
                }
                onEditingChange(editing);
            }}
            onValueCommit={commit}
            activationMode="none"
            maxLength={maxLength}
        >
            <Editable.Preview className={classes.preview}>
                {children}
            </Editable.Preview>
            {/* Inside a row or a title, whose own click does something else. */}
            <Editable.Input
                className={classes.input}
                onClick={(event) => event.stopPropagation()}
            />
        </Editable>
    );
}
