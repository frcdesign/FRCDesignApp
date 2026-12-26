import { Button, Group, Pill, Stack, Textarea } from "@mantine/core";
import {
    ArrowCounterClockwiseIcon,
    PencilSimpleIcon
} from "@phosphor-icons/react";
import { type ReactNode, useState } from "react";
import { showErrorToast } from "../../../lib/notifications";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";

interface CommentEditorProps {
    /** The parts it's about. */
    names: string[];
    onRemove: (name: string) => void;
    isDrawing: boolean;
    onDrawing: (isDrawing: boolean) => void;
    /** Takes back the last line drawn, if there is one. */
    onUndo?: () => void;
    onSave: (text: string) => Promise<void>;
    onCancel: () => void;
}

export function CommentEditor(props: CommentEditorProps): ReactNode {
    const { names, onRemove, isDrawing, onDrawing } = props;
    const { onUndo, onSave, onCancel } = props;
    const [text, setText] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    const save = async () => {
        setIsSaving(true);
        try {
            await onSave(text.trim());
        } catch (error) {
            console.error(error);
            showErrorToast(m.assemblyViewerCommentFailed());
            setIsSaving(false);
        }
    };

    return (
        <Stack gap="xs">
            {names.length > 0 && (
                <Pill.Group mah="6rem" style={{ overflowY: "auto" }}>
                    {names.map((name) => (
                        <Pill
                            key={name}
                            withRemoveButton
                            onRemove={() => onRemove(name)}
                        >
                            {name}
                        </Pill>
                    ))}
                </Pill.Group>
            )}
            <Textarea
                autoFocus
                autosize
                minRows={2}
                maxRows={6}
                placeholder={m.assemblyViewerCommentPlaceholder()}
                value={text}
                onChange={(event) => setText(event.currentTarget.value)}
            />
            <Group gap="xs">
                <Button
                    size="compact-sm"
                    disabled={!text.trim()}
                    loading={isSaving}
                    onClick={() => void save()}
                >
                    {m.assemblyViewerComment()}
                </Button>
                <Button
                    size="compact-sm"
                    variant={isDrawing ? "filled" : "default"}
                    leftSection={<PencilSimpleIcon size={IconSize.SMALL} />}
                    onClick={() => onDrawing(!isDrawing)}
                >
                    {m.assemblyViewerDraw()}
                </Button>
                {onUndo && (
                    <Button
                        size="compact-sm"
                        variant="default"
                        leftSection={
                            <ArrowCounterClockwiseIcon size={IconSize.SMALL} />
                        }
                        onClick={onUndo}
                    >
                        {m.assemblyViewerUndo()}
                    </Button>
                )}
                <Button
                    size="compact-sm"
                    variant="subtle"
                    color={StatusColor.NEUTRAL}
                    onClick={onCancel}
                >
                    {m.assemblyViewerCancel()}
                </Button>
            </Group>
        </Stack>
    );
}
