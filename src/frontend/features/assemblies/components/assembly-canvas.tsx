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
import {
    AssemblyStage,
    type Packs,
    type Pin,
    type Shown,
    type StageActions
} from "../assembly-stage";
import type { Screenshot } from "../drawing";
import type { GuidesShown } from "../guides";
import styles from "./assembly-viewer.module.css";

export interface CanvasHandle {
    /** Fits everything shown, or only some parts. */
    fit: (only?: ReadonlySet<string>) => void;
    view: () => CommentView | undefined;
    lookFrom: (view: CommentView) => void;
    capture: () => Screenshot | undefined;
}

interface AssemblyCanvasProps extends StageActions {
    scene: AssemblyScene;
    /** Its packs, if its meshes come apart from it. */
    packs?: Packs;
    shown: Shown;
    mouse: MouseControls;
    guides: GuidesShown;
    /** What to keep over parts, by a key. */
    pins: (Pin & { key: string; content: ReactNode; onClick: () => void })[];
    ref: Ref<CanvasHandle>;
}

/** The assembly in 3D, with its view cube. */
export function AssemblyCanvas(props: AssemblyCanvasProps): ReactNode {
    const { scene, packs, shown, mouse, guides } = props;
    const { onPick, onMenu, onMove, pins, ref } = props;
    const { colors } = useMantineTheme();
    const isDark = useComputedColorScheme("light") === "dark";
    const boxRef = useRef<HTMLDivElement>(null);
    const actionsRef = useRef<StageActions>({ onPick, onMenu, onMove });
    const stageRef = useRef<AssemblyStage | undefined>(undefined);
    const readoutRef = useRef<HTMLDivElement>(null);
    const pinsRef = useRef(new Map<string, HTMLElement>());
    const [isDrawable] = useState(hasWebGL);

    useEffect(() => {
        actionsRef.current = { onPick, onMenu, onMove };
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
                x: colors.red[6],
                y: colors.green[6],
                z: colors.blue[6],
                limits: isDark ? colors.orange[4] : colors.orange[7]
            },
            {
                onPick: (id, at) => actionsRef.current.onPick(id, at),
                onMenu: (id) => actionsRef.current.onMenu(id),
                onMove: (moved) => actionsRef.current.onMove(moved)
            }
        );
        stage.setReadout(readoutRef.current ?? undefined);
        stageRef.current = stage;
        return () => {
            stageRef.current = undefined;
            stage.dispose();
        };
    }, [colors, isDark, isDrawable]);

    // Again for a new stage, which has nothing on it
    useEffect(() => stageRef.current?.load(scene), [scene, colors, isDark]);
    useEffect(() => {
        if (packs) stageRef.current?.showPacks(packs);
    }, [packs, scene, colors, isDark]);
    useEffect(
        () => stageRef.current?.show(shown),
        [shown, scene, colors, isDark]
    );
    useEffect(() => stageRef.current?.setMouse(mouse), [mouse, colors, isDark]);
    useEffect(
        () => stageRef.current?.showGuides(guides),
        [guides, colors, isDark]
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
        fit: (only) => stageRef.current?.fit(true, only),
        view: () => stageRef.current?.view(),
        lookFrom: (view) => stageRef.current?.lookFrom(view),
        capture: () =>
            stageRef.current?.capture(isDark ? colors.dark[7] : "white")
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
