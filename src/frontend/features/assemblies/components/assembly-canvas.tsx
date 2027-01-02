import {
    ActionIcon,
    Badge,
    Center,
    Text,
    useComputedColorScheme,
    useMantineTheme
} from "@mantine/core";
import {
    type ReactNode,
    type Ref,
    use,
    useEffect,
    useImperativeHandle,
    useRef,
    useState
} from "react";
import type { Vec3 } from "../../../../../skill/src/assembly/frames.ts";
import type {
    CommentView,
    TaggedGeometry
} from "../../../../../skill/src/assembly/comment.ts";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { hasWebGL } from "../../generated-parts/part-object";
import type { MouseControls } from "../mouse-controls";
import {
    AssemblyStage,
    type Moved,
    type Packs,
    type Pin,
    type Shown,
    type StageActions
} from "../assembly-stage";
import type { Screenshot } from "../drawing";
import type { Stroke } from "../strokes";
import type { GuidesShown } from "../guides";
import { HoverContext, useHover } from "../hovering";
import { useDetail } from "../use-detail";
import styles from "./assembly-viewer.module.css";

export interface CanvasHandle {
    /** Fits everything shown, or only some parts, turned to look from a direction if there's one. */
    fit: (
        only?: ReadonlySet<string>,
        from?: CommentView["direction"],
        covered?: number
    ) => void;
    zoomBy: (times: number) => void;
    view: () => CommentView | undefined;
    /** `covered` is how many pixels at the bottom are under something. */
    lookFrom: (view: CommentView, covered?: number) => void;
    capture: () => Screenshot | undefined;
    /** How far each driver is right now, by its id. */
    moved: () => Moved | undefined;
    /** Puts it somewhere at once, until it's given nothing. */
    slideTo: (moved: Moved | undefined) => void;
}

interface AssemblyCanvasProps extends Omit<StageActions, "onHover"> {
    scene: AssemblyScene;
    /** Its packs, if its meshes come apart from it. */
    packs?: Packs;
    shown: Shown;
    mouse: MouseControls;
    guides: GuidesShown;
    /** The ends of what's being measured, in meters. */
    ruler?: readonly Vec3[];
    /** What to mark of its parts. */
    tags?: readonly TaggedGeometry[];
    /** What's drawn over its parts. */
    strokes?: readonly Stroke[];
    /** What to keep over parts, by a key. */
    pins: (Pin & { key: string; content: ReactNode; color?: string })[];
    onPin?: (key: string) => void;
    /** Before the menu opens for one. */
    onPinMenu?: (key: string) => void;
    /** Whether it's a figure in a page, which still scrolls over it. It stays as it was made. */
    isInPage?: boolean;
    ref: Ref<CanvasHandle>;
}

const NO_STROKES: readonly Stroke[] = [];

/** The assembly in 3D, with its view cube. */
export function AssemblyCanvas(props: AssemblyCanvasProps): ReactNode {
    const { scene, packs, shown, mouse, guides } = props;
    const { onPick, onDoubleTap, onMenu, onMove, onMeasure, onTag } = props;
    const { onPlaced, onDraw, onStroke, strokes } = props;
    const { ruler, tags, pins, onPin, onPinMenu, isInPage, ref } = props;
    const [detail] = useDetail();
    const { colors } = useMantineTheme();
    const isDark = useComputedColorScheme("light") === "dark";
    const boxRef = useRef<HTMLDivElement>(null);
    const actionsRef = useRef<StageActions>({
        onPick,
        onDoubleTap,
        onMenu,
        onMove,
        onMeasure,
        onTag,
        onPlaced,
        onDraw,
        onStroke
    });
    const stageRef = useRef<AssemblyStage | undefined>(undefined);
    const readoutRef = useRef<HTMLDivElement>(null);
    const pinsRef = useRef(new Map<string, HTMLElement>());
    const [isDrawable] = useState(hasWebGL);
    const hovering = use(HoverContext)?.hovering;
    const hover = useHover();
    /** What the stage last found under the pointer. */
    const underRef = useRef<ReadonlySet<string>>(new Set());

    useEffect(() => {
        actionsRef.current = {
            onPick,
            onDoubleTap,
            onMenu,
            onMove,
            onMeasure,
            onTag,
            onPlaced,
            onDraw,
            onStroke
        };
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
                edge: isDark ? colors.dark[4] : colors.gray[3],
                corner: isDark ? colors.dark[3] : colors.gray[4],
                line: isDark ? colors.dark[2] : colors.gray[7],
                text: isDark ? colors.dark[0] : colors.gray[8],
                hover: colors.blue[5],
                selected: colors.blue[5],
                handle: colors.yellow[6],
                hovered: colors.orange[5],
                x: colors.red[6],
                y: colors.green[6],
                z: colors.blue[6],
                limits: isDark ? colors.orange[4] : colors.orange[7]
            },
            {
                onPick: (id, at) => actionsRef.current.onPick(id, at),
                onDoubleTap: (id, at) => actionsRef.current.onDoubleTap(id, at),
                onMenu: (id) => actionsRef.current.onMenu(id),
                onMove: (moved) => actionsRef.current.onMove(moved),
                onMeasure: (measured) =>
                    actionsRef.current.onMeasure?.(measured),
                onTag: (tag) => actionsRef.current.onTag?.(tag),
                onHover: (id) => {
                    // React has said what was entered before this says it was left
                    hovering?.leave(underRef.current);
                    if (!id) return;
                    underRef.current = new Set([id]);
                    hovering?.enter(underRef.current);
                },
                onPlaced: (moved) => actionsRef.current.onPlaced?.(moved),
                onDraw: (side, points) =>
                    actionsRef.current.onDraw?.(side, points),
                onStroke: (key) => actionsRef.current.onStroke?.(key)
            },
            isInPage
        );
        stage.setReadout(readoutRef.current ?? undefined);
        stageRef.current = stage;
        return () => {
            stageRef.current = undefined;
            stage.dispose();
        };
    }, [colors, isDark, isDrawable, isInPage, hovering]);

    // First, so that nothing is built twice
    useEffect(
        () => stageRef.current?.setDetail(detail),
        [detail, colors, isDark]
    );
    // Again for a new stage, which has nothing on it
    useEffect(() => stageRef.current?.load(scene), [scene, colors, isDark]);
    useEffect(() => {
        if (packs) stageRef.current?.showPacks(packs);
    }, [packs, scene, colors, isDark]);
    useEffect(
        () => stageRef.current?.show(shown),
        [shown, scene, colors, isDark]
    );
    useEffect(() => {
        if (!hovering) return;
        const highlight = () => stageRef.current?.highlight(hovering.get());
        highlight();
        return hovering.subscribe(highlight);
    }, [hovering, scene, colors, isDark]);
    useEffect(() => stageRef.current?.setMouse(mouse), [mouse, colors, isDark]);
    useEffect(
        () => stageRef.current?.showGuides(guides),
        [guides, colors, isDark]
    );
    useEffect(
        () => stageRef.current?.showRuler(ruler ?? []),
        [ruler, colors, isDark]
    );
    useEffect(
        () => stageRef.current?.showTags(tags ?? []),
        [tags, scene, colors, isDark]
    );
    useEffect(
        () => stageRef.current?.showStrokes(strokes ?? NO_STROKES),
        [strokes, scene, colors, isDark]
    );
    useEffect(() => {
        stageRef.current?.setPins(
            pins.flatMap((pin) => {
                const element = pinsRef.current.get(pin.key);
                return element ? [{ pin, element }] : [];
            })
        );
    }, [pins, scene, colors, isDark]);
    useImperativeHandle(ref, () => ({
        fit: (only, from, covered) =>
            stageRef.current?.fit(true, { only, from, covered }),
        zoomBy: (times) => stageRef.current?.zoomBy(times),
        view: () => stageRef.current?.view(),
        lookFrom: (view, covered) => stageRef.current?.lookFrom(view, covered),
        capture: () =>
            stageRef.current?.capture(isDark ? colors.dark[7] : "white"),
        moved: () => stageRef.current?.moved(),
        slideTo: (moved) => stageRef.current?.slideTo(moved)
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
            {pins.map(({ key, content, color, part }) => (
                <ActionIcon
                    key={key}
                    ref={(element) => {
                        if (element) pinsRef.current.set(key, element);
                        else pinsRef.current.delete(key);
                    }}
                    size={color ? "sm" : "md"}
                    radius="xl"
                    variant="filled"
                    color={color ?? StatusColor.INFO}
                    className={styles.pin}
                    onClick={() => onPin?.(key)}
                    onContextMenu={() => onPinMenu?.(key)}
                    {...hover([part])}
                >
                    {content}
                </ActionIcon>
            ))}
            {/* The stage fills it in, so that a drag doesn't render everything again */}
            <Badge
                ref={readoutRef}
                size="lg"
                tt="none"
                className={styles.readout}
            />
        </div>
    );
}
