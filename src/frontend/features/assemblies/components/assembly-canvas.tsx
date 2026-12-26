import {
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
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { hasWebGL } from "../../generated-parts/part-object";
import type { MouseControls } from "../mouse-controls";
import { AssemblyStage, type Shown } from "../assembly-stage";
import styles from "./assembly-viewer.module.css";

export interface CanvasHandle {
    /** Fits everything shown, or only some parts. */
    fit: (only?: ReadonlySet<string>) => void;
}

interface AssemblyCanvasProps {
    scene: AssemblyScene;
    shown: Shown;
    mouse: MouseControls;
    onPick: (id: string | undefined, isAdding: boolean) => void;
    ref: Ref<CanvasHandle>;
}

/** The assembly in 3D, with its view cube. */
export function AssemblyCanvas(props: AssemblyCanvasProps): ReactNode {
    const { scene, shown, mouse, onPick, ref } = props;
    const { colors } = useMantineTheme();
    const isDark = useComputedColorScheme("light") === "dark";
    const boxRef = useRef<HTMLDivElement>(null);
    const pickRef = useRef(onPick);
    const stageRef = useRef<AssemblyStage | undefined>(undefined);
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
            (id, isAdding) => pickRef.current(id, isAdding)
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
    useImperativeHandle(ref, () => ({
        fit: (only) => stageRef.current?.fit(true, only)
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
        </div>
    );
}
