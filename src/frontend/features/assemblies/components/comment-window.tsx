import {
    Button,
    CloseButton,
    FloatingWindow,
    Group,
    Image,
    Pill,
    Stack,
    Text,
    Textarea
} from "@mantine/core";
import { CameraIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { type ReactNode, useMemo, useState } from "react";
import type { NewComment } from "../../../../../skill/src/assembly/comment.ts";
import { labelOf } from "../../../../../skill/src/assembly/report.ts";
import { showErrorToast } from "../../../lib/notifications";
import {
    FontWeight,
    IconSize,
    StatusColor
} from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { paintOver, partsUnder, type Screenshot, type Shape } from "../drawing";
import styles from "./comment-window.module.css";
import { DrawingEditor } from "./drawing-editor";

/** What's written, and what goes with its screenshot when it has one. */
export type CommentDraft = Pick<
    NewComment,
    "text" | "drawnOn" | "pose" | "view"
> & {
    /** A PNG, in base 64. */
    picture?: string;
};

interface CommentWindowProps {
    /** The parts it's about. */
    names: string[];
    onRemove: (name: string) => void;
    onCapture: () => Screenshot | undefined;
    onSave: (draft: CommentDraft) => Promise<void>;
    onClose: () => void;
}

/** Writes a comment, in a window that can be moved off what it's about. */
export function CommentWindow(props: CommentWindowProps): ReactNode {
    const { names, onRemove, onCapture, onSave, onClose } = props;
    const [text, setText] = useState("");
    const [screenshot, setScreenshot] = useState<Screenshot>();
    const [shapes, setShapes] = useState<Shape[]>([]);
    const [isDrawing, setIsDrawing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const picture = useMemo(
        () => screenshot && toPng(screenshot, shapes),
        [screenshot, shapes]
    );

    const save = async () => {
        setIsSaving(true);
        try {
            await onSave({
                text: text.trim(),
                picture: picture?.split(",")[1],
                drawnOn:
                    screenshot && shapes.length
                        ? partsUnder(shapes, screenshot)
                        : undefined,
                view: screenshot?.view,
                pose: screenshot?.pose
            });
        } catch (error) {
            console.error(error);
            showErrorToast(m.assemblyViewerCommentFailed());
            setIsSaving(false);
        }
    };
    const removeScreenshot = () => {
        setScreenshot(undefined);
        setShapes([]);
    };

    return (
        <FloatingWindow
            w="22rem"
            withBorder
            shadow="lg"
            radius="md"
            // Under the drawing editor
            zIndex={150}
            // Under the view cube
            initialPosition={{ top: 148, right: 16 }}
            dragHandleSelector={`.${styles.header}`}
            excludeDragHandleSelector="button"
        >
            <Group className={styles.header} justify="space-between" p="sm">
                <Text fw={FontWeight.SEMI_BOLD}>
                    {m.assemblyViewerNewComment()}
                </Text>
                <CloseButton onClick={onClose} />
            </Group>
            <Stack gap="sm" p="sm" pt={0}>
                {names.length > 0 ? (
                    <Pill.Group mah="6rem" style={{ overflowY: "auto" }}>
                        {names.map((name) => (
                            <Pill
                                key={name}
                                withRemoveButton
                                onRemove={() => onRemove(name)}
                            >
                                {labelOf(name)}
                            </Pill>
                        ))}
                    </Pill.Group>
                ) : (
                    <Text size="sm" c={StatusColor.DIMMED}>
                        {m.assemblyViewerCommentHint()}
                    </Text>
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
                {picture && (
                    <Image
                        src={picture}
                        radius="sm"
                        className={styles.picture}
                        onClick={() => setIsDrawing(true)}
                    />
                )}
                <Group gap="xs">
                    {picture ? (
                        <>
                            <Button
                                size="compact-sm"
                                variant="default"
                                leftSection={
                                    <PencilSimpleIcon size={IconSize.SMALL} />
                                }
                                onClick={() => setIsDrawing(true)}
                            >
                                {m.assemblyViewerDraw()}
                            </Button>
                            <Button
                                size="compact-sm"
                                variant="subtle"
                                color={StatusColor.NEUTRAL}
                                onClick={removeScreenshot}
                            >
                                {m.assemblyViewerRemoveScreenshot()}
                            </Button>
                        </>
                    ) : (
                        <Button
                            size="compact-sm"
                            variant="default"
                            leftSection={<CameraIcon size={IconSize.SMALL} />}
                            onClick={() => setScreenshot(onCapture())}
                        >
                            {m.assemblyViewerAddScreenshot()}
                        </Button>
                    )}
                    <Button
                        ml="auto"
                        size="compact-sm"
                        disabled={!text.trim()}
                        loading={isSaving}
                        onClick={() => void save()}
                    >
                        {m.assemblyViewerComment()}
                    </Button>
                </Group>
            </Stack>
            {isDrawing && screenshot && (
                <DrawingEditor
                    screenshot={screenshot}
                    shapes={shapes}
                    onDone={(drawn) => {
                        setShapes(drawn);
                        setIsDrawing(false);
                    }}
                    onCancel={() => setIsDrawing(false)}
                />
            )}
        </FloatingWindow>
    );
}

function toPng(screenshot: Screenshot, shapes: Shape[]): string {
    const canvas = document.createElement("canvas");
    paintOver(canvas, screenshot, shapes);
    return canvas.toDataURL("image/png");
}
