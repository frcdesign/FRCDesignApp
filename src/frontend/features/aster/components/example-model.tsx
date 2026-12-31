import {
    ActionIcon,
    Box,
    Center,
    ColorSwatch,
    Group,
    Loader,
    Stack,
    Text,
    Tooltip,
    useMantineTheme
} from "@mantine/core";
import { CornersOutIcon, MinusIcon, PlusIcon } from "@phosphor-icons/react";
import { useInViewport } from "@mantine/hooks";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import type { Vec3 } from "../../../../../skill/src/assembly/frames.ts";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import type { ViewId } from "../../../../../skill/src/assembly/view-ids.ts";
import {
    FILLED_SHADE,
    IconSize,
    RENDER_BACKGROUND,
    StatusColor
} from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import {
    AssemblyCanvas,
    type CanvasHandle
} from "../../assemblies/components/assembly-canvas";
import {
    PlayBar,
    type PlayBarHandle
} from "../../assemblies/components/play-bar";
import { partsOf } from "../../assemblies/comments";
import {
    focusOnExample,
    type RestShown,
    showRest
} from "../../assemblies/example-focus";
import type { GuidesShown } from "../../assemblies/guides";
import { DEFAULT_MOUSE_CONTROLS } from "../../assemblies/mouse-controls";
import {
    useExampleDocumentQuery,
    usePackQueries,
    useSceneQuery
} from "../queries";
import styles from "./example-model.module.css";

const NO_GUIDES: GuidesShown = { hasOrigin: false, hasLimits: false };
const NO_PINS: never[] = [];
const ZOOM_STEP = 1.5;
const ignore = () => undefined;

interface ExampleModelProps {
    /** A library robot's id, or an example's. */
    robot: string;
    /** The assembly in it. The whole robot without. */
    file?: string;
    parts?: string[];
    /** What's drawn with its parts, in place of the whole assembly. */
    around?: string[];
    /** What's drawn see-through. */
    faint?: string[];
    /** How the rest of the assembly is drawn. */
    rest?: RestShown;
    /** What its parts are for, drawn too unless it's hidden. */
    held?: string[];
    /** What of `held` isn't drawn. */
    heldHidden?: string[];
    view?: ViewId;
    /** The pose it's in. Its first one without. */
    pose?: string;
    /** What it plays. It holds still without. */
    moves?: string;
    /** Which side it's seen from. */
    from?: Vec3;
}

/** What an article's example is about on the robot itself, to turn and to play. */
export function ExampleModel(props: ExampleModelProps): ReactNode {
    const { ref, inViewport } = useInViewport<HTMLDivElement>();
    // A browser draws only a few models at once
    return (
        <Box ref={ref} className={styles.model} bg={RENDER_BACKGROUND}>
            {inViewport && <LoadedModel {...props} />}
        </Box>
    );
}

function LoadedModel(props: ExampleModelProps): ReactNode {
    const { robot, file } = props;
    const { data: document, isError } = useExampleDocumentQuery(robot, file);
    const sceneQuery = useSceneQuery(robot, undefined, document);
    const scene = sceneQuery.data?.scene;
    if (scene) return <Model {...props} scene={scene} />;
    return (
        <Center h="100%">
            {isError || sceneQuery.isError ? (
                <Text c={StatusColor.DIMMED}>{m.asterRobotFailed()}</Text>
            ) : (
                <Loader />
            )}
        </Center>
    );
}

interface ModelProps extends ExampleModelProps {
    scene: AssemblyScene;
}

function Model(props: ModelProps): ReactNode {
    const { robot, parts, around: near, faint, view, pose, scene } = props;
    const { held, heldHidden, rest = "hidden", from: side, moves } = props;
    const { colors } = useMantineTheme();
    const canvasRef = useRef<CanvasHandle>(null);
    const playBarRef = useRef<PlayBarHandle>(null);
    const [isPlaying, setIsPlaying] = useState(true);
    const focus = useMemo(() => {
        const colorOf = (name: string) => colors[name][FILLED_SHADE];
        const example = {
            parts,
            around: near,
            faint,
            held,
            view,
            pose,
            moves,
            from: side
        };
        const close = focusOnExample(scene, example, colorOf);
        return showRest(scene, close, rest, colorOf);
    }, [
        scene,
        parts,
        near,
        faint,
        held,
        view,
        pose,
        moves,
        side,
        rest,
        colors
    ]);
    const { around, from, legend } = focus;
    const shown = useMemo(() => {
        if (!heldHidden?.length) return focus.shown;
        const left = partsOf(scene.parts, heldHidden).map(({ id }) => id);
        return {
            ...focus.shown,
            hidden: new Set([...focus.shown.hidden, ...left])
        };
    }, [scene, focus, heldHidden]);
    const drawn = useMemo(() => {
        const { hidden } = shown;
        return new Set(
            scene.parts.flatMap(({ id }) => (hidden.has(id) ? [] : [id]))
        );
    }, [scene, shown]);
    const { packs } = usePackQueries(robot, undefined, scene, drawn);
    useEffect(() => canvasRef.current?.fit(around, from), [around, from]);
    const { playing } = shown;
    const slide = (moved: Parameters<CanvasHandle["slideTo"]>[0]) => {
        setIsPlaying(false);
        canvasRef.current?.slideTo(moved);
    };
    return (
        <Stack gap={0} h="100%">
            {legend.length > 0 && (
                <Group gap="md" p="sm" wrap="wrap">
                    {legend.map(({ name, color }) => (
                        <Group key={color + name} gap="xs">
                            <ColorSwatch color={color} size={14} />
                            <Text>{name ?? m.assemblyViewerStill()}</Text>
                        </Group>
                    ))}
                </Group>
            )}
            <Box pos="relative" flex={1}>
                <AssemblyCanvas
                    ref={canvasRef}
                    scene={scene}
                    packs={packs}
                    shown={shown}
                    mouse={DEFAULT_MOUSE_CONTROLS}
                    guides={NO_GUIDES}
                    pins={NO_PINS}
                    isInPage
                    onPick={ignore}
                    onDoubleTap={ignore}
                    onMenu={ignore}
                    onMove={ignore}
                    onPlaced={(moved) => playBarRef.current?.follow(moved)}
                />
                <ZoomButtons
                    onZoom={(times) => canvasRef.current?.zoomBy(times)}
                    onFit={() => canvasRef.current?.fit(around, from)}
                />
            </Box>
            {playing && (
                <Group p="sm" justify="center">
                    <PlayBar
                        ref={playBarRef}
                        stops={playing.stops}
                        isPlaying={isPlaying}
                        onPlay={(isOn) => {
                            setIsPlaying(isOn);
                            canvasRef.current?.slideTo(
                                isOn ? undefined : canvasRef.current.moved()
                            );
                        }}
                        onSlide={slide}
                        onSlid={slide}
                    />
                </Group>
            )}
        </Stack>
    );
}

interface ZoomButtonsProps {
    onZoom: (times: number) => void;
    onFit: () => void;
}

function ZoomButtons(props: ZoomButtonsProps): ReactNode {
    const { onZoom, onFit } = props;
    const buttons = [
        {
            label: m.plateReviewZoomIn(),
            icon: PlusIcon,
            onClick: () => onZoom(ZOOM_STEP)
        },
        {
            label: m.plateReviewZoomOut(),
            icon: MinusIcon,
            onClick: () => onZoom(1 / ZOOM_STEP)
        },
        {
            label: m.assemblyViewerFit(),
            icon: CornersOutIcon,
            onClick: onFit
        }
    ];
    return (
        <ActionIcon.Group orientation="vertical" className={styles.zooms}>
            {buttons.map(({ label, icon: Icon, onClick }) => (
                <Tooltip key={label} label={label} position="left">
                    <ActionIcon variant="default" size="lg" onClick={onClick}>
                        <Icon size={IconSize.SMALL} />
                    </ActionIcon>
                </Tooltip>
            ))}
        </ActionIcon.Group>
    );
}
