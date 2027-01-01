import {
    Button,
    Group,
    Image,
    Pill,
    SegmentedControl,
    Select,
    Stack,
    Text
} from "@mantine/core";
import { PencilSimpleIcon, PolygonIcon } from "@phosphor-icons/react";
import { type ReactNode, useMemo, useState } from "react";
import {
    COMMENT_TYPES,
    type CommentType,
    type NewComment,
    PROPOSAL_DETAILS,
    type ProposalDetail,
    type TaggedGeometry
} from "../../../../../skill/src/assembly/comment.ts";
import { labelOf } from "../../../../../skill/src/assembly/report.ts";
import { useIsTouchscreen } from "../../../lib/layout";
import {
    FontWeight,
    IconSize,
    StatusColor
} from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import {
    commentPrompt,
    proposalDetailName,
    responseHelp,
    responseName
} from "../comment-type-name";
import { useHover } from "../hovering";
import { tagName } from "../tag-name";
import { paintOver, partsUnder, type Screenshot, type Shape } from "../drawing";
import type { MouseControls } from "../mouse-controls";
import { useCommentDraft } from "../use-comment-draft";
import { CommentFailed } from "./comment-failed";
import { CommentInput } from "./comment-input";
import styles from "./comment-window.module.css";
import { DrawingEditor } from "./drawing-editor";
import { ViewerWindow } from "./viewer-window";

/** What's written, and what goes with its screenshot when it has one. */
export type CommentDraft = Pick<
    NewComment,
    "text" | "type" | "detail" | "drawnOn" | "pose" | "moved" | "view"
> & {
    /** A PNG, in base 64. */
    picture?: string;
};

interface CommentWindowProps {
    /** What keeps its words apart from another's. */
    about: string;
    /** The parts it's about. */
    names: string[];
    onRemove: (name: string) => void;
    onCapture: () => Screenshot | undefined;
    mouse: MouseControls;
    canPropose: boolean;
    onSave: (draft: CommentDraft) => Promise<void>;
    onClose: () => void;
    /** The edges and faces picked out so far. */
    tagged: readonly TaggedGeometry[];
    onUntag: (tag: TaggedGeometry) => void;
    /** Whether a click tags what's under it. */
    isTagging: boolean;
    onTagging: (isTagging: boolean) => void;
}

/** Writes a comment, in a window that can be moved off what it's about. */
export function CommentWindow(props: CommentWindowProps): ReactNode {
    const { about, names, onRemove, onCapture, mouse } = props;
    const { canPropose, onSave, onClose } = props;
    const { tagged, onUntag, isTagging, onTagging } = props;
    const hover = useHover();
    const [text, setText] = useCommentDraft(about, "");
    const [type, setType] = useCommentDraft<CommentType>(
        `${about} type`,
        "auto"
    );
    const [detail, setDetail] = useState<ProposalDetail>("blocks");
    const [screenshot, setScreenshot] = useState<Screenshot>();
    const [shapes, setShapes] = useState<Shape[]>([]);
    /** What's being drawn on, which only goes with the comment once that's done. */
    const [drawnOn, setDrawnOn] = useState<Screenshot>();
    const [isSaving, setIsSaving] = useState(false);
    const [hasFailed, setHasFailed] = useState(false);
    const isTouchscreen = useIsTouchscreen();
    const picture = useMemo(
        () => screenshot && toPng(screenshot, shapes),
        [screenshot, shapes]
    );

    const save = async () => {
        if (!text.trim() || isSaving) return;
        setIsSaving(true);
        setHasFailed(false);
        try {
            await onSave({
                text: text.trim(),
                type,
                detail: type === "proposal" ? detail : undefined,
                picture: picture?.split(",")[1],
                drawnOn:
                    screenshot && shapes.length
                        ? partsUnder(shapes, screenshot)
                        : undefined,
                view: screenshot?.view,
                pose: screenshot?.pose,
                moved: screenshot?.moved
            });
            setText("");
            setType("auto");
        } catch (error) {
            console.error(error);
            setHasFailed(true);
            setIsSaving(false);
        }
    };
    const close = () => {
        if (!text.trim()) setType("auto");
        onClose();
    };
    const removeDrawing = () => {
        setScreenshot(undefined);
        setShapes([]);
    };

    return (
        <>
            <ViewerWindow
                name="comment"
                width="22rem"
                // Under the view cube
                initialPlace={{ top: 148, right: 16 }}
                title={
                    <Text fw={FontWeight.SEMI_BOLD}>
                        {m.assemblyViewerNewComment()}
                    </Text>
                }
                onClose={close}
            >
                <Stack gap="sm" p="sm" pt={0}>
                    <Select
                        label={m.assemblyViewerResponse()}
                        description={responseHelp(type)}
                        value={type}
                        onChange={(value) => value !== null && setType(value)}
                        data={COMMENT_TYPES.filter(
                            (value) => canPropose || value !== "proposal"
                        ).map((value) => ({
                            value,
                            label: responseName(value)
                        }))}
                        allowDeselect={false}
                    />
                    {type === "proposal" && (
                        <SegmentedControl
                            fullWidth
                            size="xs"
                            value={detail}
                            onChange={setDetail}
                            data={PROPOSAL_DETAILS.map((value) => ({
                                value,
                                label: proposalDetailName(value)
                            }))}
                        />
                    )}
                    {names.length > 0 || isTagging ? (
                        <Pill.Group mah="6rem" style={{ overflowY: "auto" }}>
                            {tagged.map((tag, i) => (
                                <Pill
                                    key={i}
                                    withRemoveButton
                                    onRemove={() => onUntag(tag)}
                                    {...hover([tag.part])}
                                >
                                    {tagName(tag)}
                                </Pill>
                            ))}
                            {names.map((name) => (
                                <Pill
                                    key={name}
                                    withRemoveButton
                                    onRemove={() => onRemove(name)}
                                    {...hover([name])}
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
                    <Button
                        size="compact-sm"
                        variant={isTagging ? "light" : "default"}
                        leftSection={<PolygonIcon size={IconSize.SMALL} />}
                        onClick={() => onTagging(!isTagging)}
                    >
                        {isTagging
                            ? m.assemblyViewerTagging()
                            : m.assemblyViewerTag()}
                    </Button>
                    <CommentInput
                        // Its keyboard would be over the parts to tag
                        autoFocus={!isTouchscreen}
                        minRows={2}
                        placeholder={commentPrompt(type)}
                        value={text}
                        onChange={setText}
                        onSubmit={() => void save()}
                        onQuit={close}
                    />
                    {hasFailed && <CommentFailed />}
                    {picture && (
                        <Image
                            src={picture}
                            radius="sm"
                            className={styles.picture}
                            onClick={() => setDrawnOn(screenshot)}
                        />
                    )}
                    <Group gap="xs">
                        {picture ? (
                            <>
                                <Button
                                    size="compact-sm"
                                    variant="default"
                                    leftSection={
                                        <PencilSimpleIcon
                                            size={IconSize.SMALL}
                                        />
                                    }
                                    onClick={() => setDrawnOn(screenshot)}
                                >
                                    {m.assemblyViewerEditDrawing()}
                                </Button>
                                <Button
                                    size="compact-sm"
                                    variant="subtle"
                                    color={StatusColor.NEUTRAL}
                                    onClick={removeDrawing}
                                >
                                    {m.assemblyViewerRemoveDrawing()}
                                </Button>
                            </>
                        ) : (
                            <Button
                                size="compact-sm"
                                variant="default"
                                leftSection={
                                    <PencilSimpleIcon size={IconSize.SMALL} />
                                }
                                onClick={() => setDrawnOn(onCapture())}
                            >
                                {m.assemblyViewerAddDrawing()}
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
            </ViewerWindow>
            {drawnOn && (
                <DrawingEditor
                    screenshot={drawnOn}
                    shapes={shapes}
                    mouse={mouse}
                    onDone={(drawn) => {
                        setScreenshot(drawnOn);
                        setShapes(drawn);
                        setDrawnOn(undefined);
                    }}
                    onCancel={() => setDrawnOn(undefined)}
                />
            )}
        </>
    );
}

function toPng(screenshot: Screenshot, shapes: Shape[]): string {
    const canvas = document.createElement("canvas");
    paintOver(canvas, screenshot, shapes);
    return canvas.toDataURL("image/png");
}
