import {
    ActionIcon,
    Center,
    Text,
    useComputedColorScheme,
    useMantineTheme
} from "@mantine/core";
import {
    type ReactNode,
    type Ref,
    useEffect,
    useImperativeHandle,
    useRef,
    useState
} from "react";
import type { CommentView } from "../../../../../skill/src/assembly/comment.ts";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { hasWebGL } from "../../generated-parts/part-object";
import type { MouseControls } from "../mouse-controls";
import { AssemblyStage, type Pin, type Shown } from "../assembly-stage";
import { type Stroke, toPixels } from "../comments";
import styles from "./assembly-viewer.module.css";
import { DRAWING_COLOR, DRAWING_WIDTH } from "./drawing-layer";

export interface CanvasHandle {
    /** Fits everything shown, or only some parts. */
    fit: (only?: ReadonlySet<string>) => void;
    view: () => CommentView | undefined;
    lookFrom: (view: CommentView) => void;
    /** The parts a line drawn over them is about. */
    partsUnder: (stroke: Stroke) => string[];
    /** A PNG of what's shown with lines drawn on it, in base 64. */
    picture: (strokes: Stroke[]) => string | undefined;
}

interface AssemblyCanvasProps {
    scene: AssemblyScene;
    shown: Shown;
    mouse: MouseControls;
    /** `at` is where on the part, in its own axes. */
    onPick: (id: string | undefined, isAdding: boolean, at: Pin["at"]) => void;
    /** What to keep over parts, by a key. */
    pins: (Pin & { key: string; content: ReactNode; onClick: () => void })[];
    ref: Ref<CanvasHandle>;
}

/** The assembly in 3D, with its view cube. */
export function AssemblyCanvas(props: AssemblyCanvasProps): ReactNode {
    const { scene, shown, mouse, onPick, pins, ref } = props;
    const { colors } = useMantineTheme();
    const isDark = useComputedColorScheme("light") === "dark";
    const boxRef = useRef<HTMLDivElement>(null);
    const pickRef = useRef(onPick);
    const stageRef = useRef<AssemblyStage | undefined>(undefined);
    const pinsRef = useRef(new Map<string, HTMLElement>());
    const [isDrawable] = useState(hasWebGL);

    useEffect(() => {
        pickRef.current = onPick;
    });

    useEffect(() => {
        if (!isDrawable) return;
        const stage = new AssemblyStage(
            boxRef.current!,
            [
                m.assemblyViewerCubeRight(),
                m.assemblyViewerCubeLeft(),
                m.assemblyViewerCubeBack(),
                m.assemblyViewerCubeFront(),
                m.assemblyViewerCubeTop(),
                m.assemblyViewerCubeBottom()
            ],
            {
                side: isDark ? colors.dark[5] : colors.gray[1],
                line: isDark ? colors.dark[2] : colors.gray[7],
                text: isDark ? colors.dark[0] : colors.gray[8],
                hover: colors.blue[5],
                selected: colors.blue[5]
            },
            (id, isAdding, at) => pickRef.current(id, isAdding, at)
        );
        stageRef.current = stage;
        return () => {
            stageRef.current = undefined;
            stage.dispose();
        };
    }, [colors, isDark, isDrawable]);

    // Again for a new stage, which has nothing on it
    useEffect(() => stageRef.current?.load(scene), [scene, colors, isDark]);
    useEffect(
        () => stageRef.current?.show(shown),
        [shown, scene, colors, isDark]
    );
    useEffect(() => stageRef.current?.setMouse(mouse), [mouse, colors, isDark]);
    useEffect(() => {
        stageRef.current?.setPins(
            pins.flatMap((pin) => {
                const element = pinsRef.current.get(pin.key);
                return element ? [{ pin, element }] : [];
            })
        );
    }, [pins, scene, colors, isDark]);
    useImperativeHandle(ref, () => ({
        fit: (only) => stageRef.current?.fit(true, only),
        view: () => stageRef.current?.view(),
        lookFrom: (view) => stageRef.current?.lookFrom(view),
        partsUnder: (stroke) => stageRef.current?.partsUnder(stroke) ?? [],
        picture: (strokes) => {
            const background = isDark ? colors.dark[7] : "white";
            const picture = stageRef.current?.picture(background);
            return picture && drawnOn(picture, boxRef.current!, strokes);
        }
    }));

    return (
        <div ref={boxRef} className={styles.drawing}>
            {!isDrawable && (
                <Center h="100%">
                    <Text c={StatusColor.DIMMED}>
                        {m.assemblyViewerNoWebGl()}
                    </Text>
                </Center>
            )}
            {pins.map(({ key, content, onClick }) => (
                <ActionIcon
                    key={key}
                    ref={(element) => {
                        if (element) pinsRef.current.set(key, element);
                        else pinsRef.current.delete(key);
                    }}
                    size="md"
                    radius="xl"
                    variant="filled"
                    color={StatusColor.INFO}
                    className={styles.pin}
                    onClick={onClick}
                >
                    {content}
                </ActionIcon>
            ))}
        </div>
    );
}

/** A picture with lines over it, drawn where they are over the box it fills. */
function drawnOn(
    picture: HTMLCanvasElement,
    box: HTMLElement,
    strokes: Stroke[]
): string {
    const context = picture.getContext("2d")!;
    const scale = picture.width / box.clientWidth;
    context.scale(scale, scale);
    context.strokeStyle = DRAWING_COLOR;
    context.lineWidth = DRAWING_WIDTH;
    context.lineCap = "round";
    context.lineJoin = "round";
    const size = { width: box.clientWidth, height: box.clientHeight };
    for (const stroke of strokes) {
        context.beginPath();
        for (const [x, y] of toPixels(stroke, size)) context.lineTo(x, y);
        context.stroke();
    }
    return picture.toDataURL("image/png").split(",")[1];
}
