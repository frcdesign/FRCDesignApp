import {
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
import { IconSize } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import {
    DRAWING_COLORS,
    paintOver,
    type Point,
    type Screenshot,
    type Shape,
    TEXT_SIZE,
    type Tool
} from "../drawing";
import styles from "./drawing-editor.module.css";

const TOOLS: Tool[] = ["pen", "arrow", "box", "circle", "text"];
const ICONS: Record<Tool, Icon> = {
    pen: PencilSimpleIcon,
    arrow: ArrowUpRightIcon,
    box: SquareIcon,
    circle: CircleIcon,
    text: TextTIcon
};
/** Shorter than this and a press was a slip, in pixels. */
const SLIP = 4;

interface DrawingEditorProps {
    screenshot: Screenshot;
    /** What's already on it. */
    shapes: Shape[];
    onDone: (shapes: Shape[]) => void;
    onCancel: () => void;
}

/** Draws on a screenshot. */
export function DrawingEditor(props: DrawingEditorProps): ReactNode {
    const { screenshot, onDone, onCancel } = props;
    const [shapes, history, { history: steps, current: step }] =
        useStateHistory(props.shapes);
    const [tool, setTool] = useState<Tool>("pen");
    const [color, setColor] = useState(DRAWING_COLORS[0]);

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
            centered
        >
            <Stack gap="sm">
                <Group gap="md">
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
                                        {toolName(value)}
                                    </Group>
                                )
                            };
                        })}
                    />
                    <Group gap="xs">
                        {DRAWING_COLORS.map((value) => (
                            <ColorSwatch
                                key={value}
                                component="button"
                                color={value}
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
                            disabled={shapes.length === 0}
                            onClick={() => history.set([])}
                        >
                            {m.assemblyViewerClear()}
                        </Button>
                    </Group>
                    <Button
                        ml="auto"
                        flex="none"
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
    onDraw: (shape: Shape) => void;
}

function Drawing(props: DrawingProps): ReactNode {
    const { screenshot, shapes, tool, color, onDraw } = props;
    /** The one being drawn. */
    const [current, setCurrent] = useState<Shape>();
    /** Where text is being typed. */
    const [typingAt, setTypingAt] = useState<Point>();
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        paintOver(
            canvasRef.current!,
            screenshot,
            current ? [...shapes, current] : shapes
        );
    }, [screenshot, shapes, current]);

    const pointOf = (event: PointerEvent): Point => {
        const box = event.currentTarget.getBoundingClientRect();
        return [
            ((event.clientX - box.left) / box.width) * screenshot.width,
            ((event.clientY - box.top) / box.height) * screenshot.height
        ];
    };
    const start = (event: PointerEvent) => {
        if (event.button !== 0) return;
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
                ? { kind: tool, color, points: [at] }
                : { kind: tool, color, from: at, to: at }
        );
    };
    const move = (event: PointerEvent) => {
        if (!current || current.kind === "text") return;
        const at = pointOf(event);
        setCurrent(
            current.kind === "pen"
                ? { ...current, points: [...current.points, at] }
                : { ...current, to: at }
        );
    };
    const finish = () => {
        if (current && !isSlip(current)) onDraw(current);
        setCurrent(undefined);
    };
    const type = (text: string) => {
        setTypingAt(undefined);
        if (!typingAt || !text.trim()) return;
        const shape = { kind: "text" as const, color, at: typingAt };
        onDraw({ ...shape, text: text.trim() });
    };

    return (
        <div className={styles.picture}>
            <canvas
                ref={canvasRef}
                className={styles.canvas}
                data-tool={tool}
                onPointerDown={start}
                onPointerMove={move}
                onPointerUp={finish}
                onPointerCancel={() => setCurrent(undefined)}
            />
            {typingAt && (
                <TextInput
                    key={typingAt.join(" ")}
                    autoFocus
                    placeholder={m.assemblyViewerDrawText()}
                    className={styles.text}
                    style={{
                        left: `${(typingAt[0] / screenshot.width) * 100}%`,
                        top: `${(typingAt[1] / screenshot.height) * 100}%`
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
    );
}

function isSlip(shape: Shape): boolean {
    switch (shape.kind) {
        case "pen":
            return shape.points.length < 2;
        case "text":
            return false;
        case "arrow":
        case "box":
        case "circle": {
            const { from, to } = shape;
            return Math.hypot(to[0] - from[0], to[1] - from[1]) < SLIP;
        }
    }
}

function toolName(tool: Tool): string {
    switch (tool) {
        case "pen":
            return m.assemblyViewerDrawPen();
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
