import {
    Box,
    Button,
    CheckIcon,
    ColorSwatch,
    Group,
    Modal,
    SegmentedControl,
    Stack,
    TextInput
} from "@mantine/core";
import { useHotkeys, useStateHistory } from "@mantine/hooks";
import {
    ArrowClockwiseIcon,
    ArrowCounterClockwiseIcon,
    ArrowUpRightIcon,
    CircleIcon,
    type Icon,
    LineSegmentIcon,
    PencilSimpleIcon,
    SquareIcon,
    TextTIcon
} from "@phosphor-icons/react";
import {
    type PointerEvent,
    type ReactNode,
    useEffect,
    useRef,
    useState
} from "react";
import { useIsPhone } from "../../../lib/layout";
import { IconSize } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import {
    DRAWING_COLORS,
    NOT_ZOOMED,
    paintOver,
    panBy,
    type Point,
    type Screenshot,
    type Shape,
    TEXT_SIZE,
    type Tool,
    zoomAt
} from "../drawing";
import { type MouseControls, wheelZoomsInToward } from "../mouse-controls";
import styles from "./drawing-editor.module.css";

const TOOLS: Tool[] = ["pen", "line", "arrow", "box", "circle", "text"];
const ICONS: Record<Tool, Icon> = {
    pen: PencilSimpleIcon,
    line: LineSegmentIcon,
    arrow: ArrowUpRightIcon,
    box: SquareIcon,
    circle: CircleIcon,
    text: TextTIcon
};
/** Shorter than this and a press was a slip, in pixels. */
const SLIP = 4;
/** How much each pixel of the wheel zooms, and of a pinch, which sends far fewer. */
const WHEEL_ZOOM = 0.002;
const PINCH_ZOOM = 0.01;

interface DrawingEditorProps {
    screenshot: Screenshot;
    /** What's already on it. */
    shapes: Shape[];
    mouse: MouseControls;
    onDone: (shapes: Shape[]) => void;
    onCancel: () => void;
}

/** Draws on a screenshot. The wheel zooms, and any button but the left pans; two fingers do both. */
export function DrawingEditor(props: DrawingEditorProps): ReactNode {
    const { screenshot, mouse, onDone, onCancel } = props;
    const [shapes, history, { history: steps, current: step }] =
        useStateHistory(props.shapes);
    const [tool, setTool] = useState<Tool>("pen");
    const [color, setColor] = useState(DRAWING_COLORS[0]);
    const isPhone = useIsPhone();
    const buttonSize = isPhone ? "xs" : undefined;

    useHotkeys([
        ["mod+Z", () => history.back()],
        ["mod+shift+Z", () => history.forward()],
        ["mod+Y", () => history.forward()]
    ]);

    return (
        <Modal
            opened
            onClose={onCancel}
            title={m.assemblyViewerDrawTitle()}
            size="min(92vw, 90rem)"
            fullScreen={isPhone}
            centered
        >
            <Stack gap="sm">
                <Group gap="sm" wrap="wrap">
                    <SegmentedControl
                        flex="none"
                        value={tool}
                        onChange={(value) => setTool(value)}
                        data={TOOLS.map((value) => {
                            const ToolIcon = ICONS[value];
                            return {
                                value,
                                label: (
                                    <Group gap="xs" wrap="nowrap">
                                        <ToolIcon size={IconSize.SMALL} />
                                        <Box component="span" visibleFrom="md">
                                            {toolName(value)}
                                        </Box>
                                    </Group>
                                )
                            };
                        })}
                    />
                    <Group gap={isPhone ? 4 : "xs"}>
                        {DRAWING_COLORS.map((value) => (
                            <ColorSwatch
                                key={value}
                                component="button"
                                color={value}
                                size={isPhone ? 26 : undefined}
                                className={styles.swatch}
                                onClick={() => setColor(value)}
                            >
                                {value === color && (
                                    <CheckIcon size={12} color="white" />
                                )}
                            </ColorSwatch>
                        ))}
                    </Group>
                    <Group gap="xs">
                        <Button
                            variant="default"
                            size={buttonSize}
                            disabled={step === 0}
                            leftSection={
                                <ArrowCounterClockwiseIcon
                                    size={IconSize.SMALL}
                                />
                            }
                            onClick={() => history.back()}
                        >
                            {m.assemblyViewerUndo()}
                        </Button>
                        <Button
                            variant="default"
                            size={buttonSize}
                            disabled={step === steps.length - 1}
                            leftSection={
                                <ArrowClockwiseIcon size={IconSize.SMALL} />
                            }
                            onClick={() => history.forward()}
                        >
                            {m.assemblyViewerRedo()}
                        </Button>
                        <Button
                            variant="default"
                            size={buttonSize}
                            disabled={shapes.length === 0}
                            onClick={() => history.set([])}
                        >
                            {m.assemblyViewerClear()}
                        </Button>
                    </Group>
                    <Button
                        ml="auto"
                        flex="none"
                        size={buttonSize}
                        onClick={() => onDone(shapes)}
                    >
                        {m.assemblyViewerDone()}
                    </Button>
                </Group>
                <Drawing
                    screenshot={screenshot}
                    shapes={shapes}
                    tool={tool}
                    color={color}
                    mouse={mouse}
                    onDraw={(shape) => history.set([...shapes, shape])}
                />
            </Stack>
        </Modal>
    );
}

interface DrawingProps {
    screenshot: Screenshot;
    shapes: Shape[];
    tool: Tool;
    color: string;
    mouse: MouseControls;
    onDraw: (shape: Shape) => void;
}

function Drawing(props: DrawingProps): ReactNode {
    const { screenshot, shapes, tool, color, mouse, onDraw } = props;
    /** The one being drawn. */
    const [current, setCurrent] = useState<Shape>();
    /** Where text is being typed. */
    const [typingAt, setTypingAt] = useState<Point>();
    const [zoom, setZoom] = useState(NOT_ZOOMED);
    /** Where the pointer last was, while it pans. */
    const [panFrom, setPanFrom] = useState<Point>();
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const frameRef = useRef<HTMLDivElement>(null);
    /** Where each finger is, and whether they've pinched since the first came down. */
    const fingersRef = useRef(new Map<number, Point>());
    const isPinchRef = useRef(false);
    const zoomsInToward = wheelZoomsInToward(mouse);
    // Between the picture's and the screen's, so that both a detail and the whole can be read
    const size = 1 / Math.sqrt(zoom.scale);

    useEffect(() => {
        paintOver(
            canvasRef.current!,
            screenshot,
            current ? [...shapes, current] : shapes
        );
    }, [screenshot, shapes, current]);

    // React's own wheel listener can't keep the page from scrolling
    useEffect(() => {
        const frame = frameRef.current!;
        const roll = (event: WheelEvent) => {
            event.preventDefault();
            const { deltaY, ctrlKey: isPinch, clientX, clientY } = event;
            const isIn = isPinch ? deltaY < 0 : deltaY > 0 === zoomsInToward;
            const by = Math.abs(deltaY) * (isPinch ? PINCH_ZOOM : WHEEL_ZOOM);
            const box = frame.getBoundingClientRect();
            setZoom((last) =>
                zoomAt(
                    last,
                    Math.exp(isIn ? by : -by),
                    [clientX - box.left, clientY - box.top],
                    [box.width, box.height]
                )
            );
        };
        frame.addEventListener("wheel", roll, { passive: false });
        return () => frame.removeEventListener("wheel", roll);
    }, [zoomsInToward]);

    const pointOf = (event: PointerEvent): Point => {
        const box = event.currentTarget.getBoundingClientRect();
        return [
            ((event.clientX - box.left) / box.width) * screenshot.width,
            ((event.clientY - box.top) / box.height) * screenshot.height
        ];
    };
    const pinch = (event: PointerEvent) => {
        const fingers = fingersRef.current;
        const [oldMiddle, oldGap] = between([...fingers.values()]);
        fingers.set(event.pointerId, [event.clientX, event.clientY]);
        const [middle, gap] = between([...fingers.values()]);
        const box = frameRef.current!.getBoundingClientRect();
        const size: Point = [box.width, box.height];
        const by: Point = [middle[0] - oldMiddle[0], middle[1] - oldMiddle[1]];
        const at: Point = [middle[0] - box.left, middle[1] - box.top];
        setZoom((last) =>
            zoomAt(panBy(last, by, size), gap / oldGap, at, size)
        );
    };
    const start = (event: PointerEvent) => {
        if (event.pointerType === "touch") {
            const fingers = fingersRef.current;
            // Safari on an iPhone can miss saying that one was lifted
            if (event.isPrimary) fingers.clear();
            if (fingers.size === 0) isPinchRef.current = false;
            fingers.set(event.pointerId, [event.clientX, event.clientY]);
            if (fingers.size > 1) {
                isPinchRef.current = true;
                setTypingAt(undefined);
                stop();
                return;
            }
        }
        if (event.button !== 0) {
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            setPanFrom([event.clientX, event.clientY]);
            return;
        }
        const at = pointOf(event);
        if (tool === "text") {
            // Or the canvas takes the focus back from the box this opens
            event.preventDefault();
            setTypingAt(at);
            return;
        }
        event.currentTarget.setPointerCapture(event.pointerId);
        setCurrent(
            tool === "pen"
                ? { kind: tool, color, size, points: [at] }
                : { kind: tool, color, size, from: at, to: at }
        );
    };
    const move = (event: PointerEvent) => {
        if (isPinchRef.current && event.pointerType === "touch") {
            // The finger left when the other is lifted doesn't draw
            if (fingersRef.current.size === 2) pinch(event);
            return;
        }
        if (panFrom) {
            const { clientX, clientY } = event;
            const { width, height } = frameRef.current!.getBoundingClientRect();
            const by: Point = [clientX - panFrom[0], clientY - panFrom[1]];
            setZoom((last) => panBy(last, by, [width, height]));
            setPanFrom([clientX, clientY]);
            return;
        }
        if (!current || current.kind === "text") return;
        const at = pointOf(event);
        setCurrent(
            current.kind === "pen"
                ? { ...current, points: [...current.points, at] }
                : { ...current, to: at }
        );
    };
    const lift = (event: PointerEvent) =>
        fingersRef.current.delete(event.pointerId);
    const stop = () => {
        setCurrent(undefined);
        setPanFrom(undefined);
    };
    const finish = () => {
        if (current && !isSlip(current, zoom.scale)) onDraw(current);
        stop();
    };
    const type = (text: string) => {
        setTypingAt(undefined);
        if (!typingAt || !text.trim()) return;
        const shape = { kind: "text" as const, color, size, at: typingAt };
        onDraw({ ...shape, text: text.trim() });
    };

    return (
        <div ref={frameRef} className={styles.frame}>
            <div
                className={styles.zoomed}
                style={{
                    transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.scale})`
                }}
            >
                <div className={styles.picture}>
                    <canvas
                        ref={canvasRef}
                        className={styles.canvas}
                        data-tool={tool}
                        data-panning={panFrom !== undefined}
                        onPointerDown={start}
                        onPointerMove={move}
                        onPointerUp={(event) => {
                            lift(event);
                            finish();
                        }}
                        onPointerCancel={(event) => {
                            lift(event);
                            stop();
                        }}
                        onContextMenu={(event) => event.preventDefault()}
                    />
                    {typingAt && (
                        <TextInput
                            key={typingAt.join(" ")}
                            autoFocus
                            placeholder={m.assemblyViewerDrawText()}
                            className={styles.text}
                            style={{
                                left: `${(typingAt[0] / screenshot.width) * 100}%`,
                                top: `${(typingAt[1] / screenshot.height) * 100}%`,
                                scale: 1 / zoom.scale
                            }}
                            styles={{
                                input: { color, fontSize: TEXT_SIZE * 0.75 }
                            }}
                            onBlur={(event) => type(event.currentTarget.value)}
                            onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                    type(event.currentTarget.value);
                                }
                            }}
                        />
                    )}
                </div>
            </div>
            {zoom.scale > 1 && (
                <Button
                    size="compact-sm"
                    variant="default"
                    className={styles.fit}
                    onClick={() => setZoom(NOT_ZOOMED)}
                >
                    {m.assemblyViewerFit()}
                </Button>
            )}
        </div>
    );
}

/** Halfway between two fingers, and how far apart they are. */
function between([a, b]: Point[]): [Point, number] {
    return [
        [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
        Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1]))
    ];
}

function isSlip(shape: Shape, scale: number): boolean {
    switch (shape.kind) {
        case "pen":
            return shape.points.length < 2;
        case "text":
            return false;
        case "line":
        case "arrow":
        case "box":
        case "circle": {
            const { from, to } = shape;
            return Math.hypot(to[0] - from[0], to[1] - from[1]) * scale < SLIP;
        }
    }
}

function toolName(tool: Tool): string {
    switch (tool) {
        case "pen":
            return m.assemblyViewerDrawPen();
        case "line":
            return m.assemblyViewerDrawLine();
        case "arrow":
            return m.assemblyViewerDrawArrow();
        case "box":
            return m.assemblyViewerDrawBox();
        case "circle":
            return m.assemblyViewerDrawCircle();
        case "text":
            return m.assemblyViewerDrawText();
    }
}
