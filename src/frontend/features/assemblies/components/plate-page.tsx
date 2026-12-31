import {
    ActionIcon,
    Button,
    Card,
    Group,
    Pill,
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
import { type ReactNode, useEffect, useMemo, useRef } from "react";
import type {
    PlacedComment,
    TaggedGeometry
} from "../../../../../skill/src/assembly/comment.ts";
import { labelOf } from "../../../../../skill/src/assembly/report.ts";
import type {
    AssemblyScene,
    ScenePart
} from "../../../../../skill/src/assembly/scene.ts";
import { useIsTouchscreen } from "../../../lib/layout";
import { showErrorToast } from "../../../lib/notifications";
import {
    FontWeight,
    IconSize,
    StatusColor
} from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import type { Packs, Shown } from "../assembly-stage";
import { commentPrompt } from "../comment-type-name";
import { type CommentStore, namesOf } from "../comments";
import { EMPTY_DRAFT, type PlateDraft } from "../plate-draft";
import { lookAtPlate, turnIn } from "../plate-look";
import { plateSummary } from "../plate-summary";
import type { Plate } from "../plates";
import { isSameTag, tagName } from "../tag-name";
import { useMouseControls } from "../use-mouse-controls";
import { AssemblyCanvas, type CanvasHandle } from "./assembly-canvas";
import { CommentInput } from "./comment-input";
import styles from "./plate-review.module.css";

const NONE: ReadonlySet<string> = new Set();
const NO_GUIDES = { hasOrigin: false, hasLimits: false };
/** Mantine's gray 6. */
const PLATE_COLOR = "#868e96";
const ignore = () => undefined;
const NO_PINS: never[] = [];

interface PlatePageProps {
    scene: AssemblyScene;
    packs?: Packs;
    plate: Plate;
    /** The copy that's drawn. */
    part: ScenePart;
    pose: string;
    /** Its place among them all, from 1. */
    number: number;
    total: number;
    comments?: CommentStore;
    /** What's been said of it, and is still open. */
    said: PlacedComment[];
    draft: PlateDraft;
    onDraft: (change: (draft: PlateDraft) => PlateDraft) => void;
    /** Opens another by its index. */
    onGo: (index: number) => void;
    onShow: (names: string[]) => void;
    onBack: () => void;
}

/** One plate square on, with a comment on it ready to be written. */
export function PlatePage(props: PlatePageProps): ReactNode {
    const { scene, packs, plate, part, pose, number, total } = props;
    const { comments, said, draft, onDraft, onGo, onShow, onBack } = props;
    const { text, tagged } = draft;
    const { id } = part;
    const isTouchscreen = useIsTouchscreen();
    const [mouse] = useMouseControls();
    const canvasRef = useRef<CanvasHandle>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);
    /** The plate where it is on the robot, with nothing else. */
    const alone = useMemo(
        (): AssemblyScene => ({
            name: scene.name,
            units: scene.units,
            poses: [pose],
            models: [plate.model],
            parts: [{ ...part, model: 0, place: undefined }],
            assemblies: [],
            folders: []
        }),
        [scene, pose, plate, part]
    );
    const shown = useMemo(
        (): Shown => ({
            pose,
            selected: NONE,
            hidden: NONE,
            isGhosted: false,
            isFixed: true,
            // Bare metal whites out when it's looked at square on
            tints: new Map([[id, { color: PLATE_COLOR, isFaint: false }]]),
            isTagging: comments !== undefined
        }),
        [id, pose, comments]
    );
    useEffect(() => {
        canvasRef.current?.fit(
            undefined,
            lookAtPlate(plate.shape.normal, turnIn(part, pose))
        );
        // A new version of the robot isn't a reason to look again
        // eslint-disable-next-line react-x/exhaustive-deps, react-hooks/exhaustive-deps
    }, [id]);

    /** On a touchscreen it would bring up the keyboard, over the plate. */
    const focus = () => {
        if (!isTouchscreen) inputRef.current?.focus();
    };
    const go = (index: number) => {
        onGo(index);
        focus();
    };
    const isFirst = number === 1;
    const isLast = number === total;
    const previous = () => go(number - 2);
    const next = () => go(number);
    const names = namesOf(scene.parts, new Set(plate.parts));
    const tag = (picked: TaggedGeometry) => {
        onDraft(({ text, tagged }) => {
            const others = tagged.filter((each) => !isSameTag(each, picked));
            const isAlready = others.length < tagged.length;
            return { text, tagged: isAlready ? others : [...tagged, picked] };
        });
        focus();
    };
    const send = async () => {
        if (!text.trim() || !comments) return;
        // Cleared at once, so that the next can be opened while it's sent
        onDraft(() => EMPTY_DRAFT);
        const isPinned = tagged.length > 0 && names[0] !== undefined;
        try {
            await comments.add({
                text: text.trim(),
                type: "auto",
                parts: names,
                pin: isPinned ? tagged[0].at : undefined,
                tagged: isPinned ? tagged : undefined,
                pose,
                view: canvasRef.current?.view()
            });
        } catch (error) {
            console.error(error);
            showErrorToast(m.assemblyViewerCommentFailed());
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
        else if (key === "Escape" || key === "Backspace") onBack();
        else if (key === "Enter" && !isOnButton) submit();
        else return;
        event.preventDefault();
    });

    return (
        <div className={styles.page}>
            <div
                className={styles.canvas}
                // Turning the plate leaves the comment ready to be typed in
                onMouseDown={(event) => event.preventDefault()}
            >
                <AssemblyCanvas
                    ref={canvasRef}
                    scene={alone}
                    packs={packs}
                    shown={shown}
                    mouse={mouse}
                    guides={NO_GUIDES}
                    pins={NO_PINS}
                    tags={tagged}
                    onTag={tag}
                    onPick={ignore}
                    onDoubleTap={ignore}
                    onMenu={ignore}
                    onMove={ignore}
                />
            </div>
            <div className={styles.side}>
                <Group justify="space-between" wrap="nowrap">
                    <Button
                        size="compact-sm"
                        variant="subtle"
                        leftSection={<ArrowLeftIcon size={IconSize.SMALL} />}
                        onClick={onBack}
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
                            {m.plateReviewPlace({ number, total })}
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
                        <ActionIcon
                            variant="default"
                            onClick={() => onShow(names)}
                        >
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
                                        onRemove={() => tag(each)}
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
                            placeholder={commentPrompt("auto")}
                            value={text}
                            onChange={(text) =>
                                onDraft(({ tagged }) => ({ text, tagged }))
                            }
                            onSubmit={submit}
                            onQuit={onBack}
                        />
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
            </div>
        </div>
    );
}
