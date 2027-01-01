import {
    ActionIcon,
    Button,
    Card,
    Group,
    Pill,
    Stack,
    Text,
    Title,
    Tooltip
} from "@mantine/core";
import { useWindowEvent } from "@mantine/hooks";
import {
    ArrowLeftIcon,
    CaretLeftIcon,
    CaretRightIcon,
    CrosshairIcon
} from "@phosphor-icons/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { CommentView } from "../../../../../skill/src/assembly/comment.ts";
import { labelOf } from "../../../../../skill/src/assembly/report.ts";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import { useIsTouchscreen } from "../../../lib/layout";
import {
    FontWeight,
    IconSize,
    StatusColor
} from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { commentPrompt } from "../comment-type-name";
import { type CommentStore, namesOf, openOnPlate } from "../comments";
import { EMPTY_DRAFT } from "../plate-draft";
import { plateSummary } from "../plate-summary";
import { tagName } from "../tag-name";
import type { PlateReviewState } from "../use-plate-review";
import { CommentFailed } from "./comment-failed";
import { CommentInput } from "./comment-input";

interface PlateCommentProps {
    scene: AssemblyScene;
    review: PlateReviewState;
    /** The open one's. */
    index: number;
    pose: string;
    comments?: CommentStore;
    /** Where the plate is looked at from now. */
    view: () => CommentView | undefined;
    onShow: (names: string[]) => void;
}

/** What the open plate is, with a comment on it ready to be written. */
export function PlateComment(props: PlateCommentProps): ReactNode {
    const { scene, review, index, pose, comments, view, onShow } = props;
    const { plates, draft, onDraft, onTag, open, close } = review;
    const { plate, part } = plates[index];
    const { text, tagged } = draft;
    const isTouchscreen = useIsTouchscreen();
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const [hasFailed, setHasFailed] = useState(false);
    const total = plates.length;
    const isFirst = index === 0;
    const isLast = index === total - 1;
    const previous = () => open(index - 1);
    const next = () => open(index + 1);
    const names = namesOf(scene.parts, new Set(plate.parts));
    const said = openOnPlate(comments, plate, part);
    // On a touchscreen it would bring up the keyboard, over the plate
    useEffect(() => {
        if (!isTouchscreen) inputRef.current?.focus();
    }, [isTouchscreen, index, tagged]);
    const send = async () => {
        if (!text.trim() || !comments) return;
        // Cleared at once, so that the next can be opened while it's sent
        onDraft(() => EMPTY_DRAFT);
        setHasFailed(false);
        const isPinned = tagged.length > 0 && names[0] !== undefined;
        try {
            await comments.add({
                text: text.trim(),
                type: "change",
                parts: names,
                pin: isPinned ? tagged[0].at : undefined,
                tagged: isPinned ? tagged : undefined,
                pose,
                view: view()
            });
        } catch (error) {
            console.error(error);
            setHasFailed(true);
            // Ahead of anything written since
            onDraft((since) => ({
                text: [text, since.text].filter(Boolean).join("\n"),
                tagged: [...tagged, ...since.tagged]
            }));
        }
    };
    const submit = () => (text.trim() ? void send() : next());

    useWindowEvent("keydown", (event) => {
        const { key, target } = event;
        if (event.defaultPrevented || event.repeat) return;
        const isWriting = target === inputRef.current && text !== "";
        if (isWriting || event.altKey || event.ctrlKey || event.metaKey) return;
        const isOnButton =
            target instanceof HTMLElement && target.closest("button") !== null;
        if (key === "ArrowLeft" && !isFirst) previous();
        else if (key === "ArrowRight" && !isLast) next();
        else if (key === "Escape" || key === "Backspace") close();
        else if (key === "Enter" && !isOnButton && !isTouchscreen) submit();
        else return;
        event.preventDefault();
    });

    return (
        <Stack gap="sm" p="sm">
            <Group justify="space-between" wrap="nowrap">
                <Button
                    size="compact-sm"
                    variant="subtle"
                    leftSection={<ArrowLeftIcon size={IconSize.SMALL} />}
                    onClick={close}
                >
                    {m.plateReviewAll()}
                </Button>
                <Group gap="xs" wrap="nowrap">
                    <Tooltip label={m.plateReviewPrevious()}>
                        <ActionIcon
                            variant="default"
                            disabled={isFirst}
                            onClick={previous}
                        >
                            <CaretLeftIcon size={IconSize.SMALL} />
                        </ActionIcon>
                    </Tooltip>
                    <Text size="sm">
                        {m.plateReviewPlace({
                            number: index + 1,
                            total
                        })}
                    </Text>
                    <Tooltip label={m.plateReviewNext()}>
                        <ActionIcon
                            variant="default"
                            disabled={isLast}
                            onClick={next}
                        >
                            <CaretRightIcon size={IconSize.SMALL} />
                        </ActionIcon>
                    </Tooltip>
                </Group>
            </Group>
            <Group justify="space-between" wrap="nowrap">
                <div style={{ minWidth: 0 }}>
                    <Title order={4}>{labelOf(part.entry)}</Title>
                    <Text size="sm" c={StatusColor.DIMMED}>
                        {plateSummary(plate, part, scene.units)}
                    </Text>
                </div>
                <Tooltip label={m.plateReviewShow()}>
                    <ActionIcon variant="default" onClick={() => onShow(names)}>
                        <CrosshairIcon size={IconSize.SMALL} />
                    </ActionIcon>
                </Tooltip>
            </Group>
            {said.map(({ id, messages: [{ text, name }] }) => (
                <Card key={id} withBorder p="xs">
                    {name && (
                        <Text size="xs" fw={FontWeight.SEMI_BOLD}>
                            {name}
                        </Text>
                    )}
                    <Text size="sm" style={{ whiteSpace: "pre-wrap" }}>
                        {text}
                    </Text>
                </Card>
            ))}
            {comments && (
                <>
                    {tagged.length > 0 ? (
                        <Pill.Group>
                            {tagged.map((each, i) => (
                                <Pill
                                    key={i}
                                    withRemoveButton
                                    onRemove={() => onTag(each)}
                                >
                                    {tagName(each)}
                                </Pill>
                            ))}
                        </Pill.Group>
                    ) : (
                        <Text size="xs" c={StatusColor.DIMMED}>
                            {m.plateReviewTagHint()}
                        </Text>
                    )}
                    <CommentInput
                        ref={inputRef}
                        data-autofocus
                        autoFocus={!isTouchscreen}
                        minRows={2}
                        placeholder={commentPrompt("change")}
                        value={text}
                        onChange={(text) =>
                            onDraft(({ tagged }) => ({ text, tagged }))
                        }
                        onSubmit={submit}
                        onQuit={close}
                    />
                    {hasFailed && <CommentFailed />}
                    <Group justify="space-between" wrap="nowrap">
                        <Text size="xs" c={StatusColor.DIMMED}>
                            {!isTouchscreen && m.plateReviewKeys()}
                        </Text>
                        <Button
                            size="compact-sm"
                            flex="none"
                            disabled={!text.trim()}
                            onClick={() => void send()}
                        >
                            {m.assemblyViewerComment()}
                        </Button>
                    </Group>
                </>
            )}
        </Stack>
    );
}
