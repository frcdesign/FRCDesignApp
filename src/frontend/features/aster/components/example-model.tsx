import {
    ActionIcon,
    Badge,
    Box,
    Button,
    Center,
    Checkbox,
    Group,
    Loader,
    type MantineTheme,
    SegmentedControl,
    Stack,
    Text,
    Tooltip,
    useMantineTheme
} from "@mantine/core";
import {
    CornersOutIcon,
    EyeSlashIcon,
    MinusIcon,
    PlusIcon,
    SelectionIcon
} from "@phosphor-icons/react";
import { useInViewport } from "@mantine/hooks";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import type { Vec3 } from "../../../../../skill/src/assembly/frames.ts";
import {
    type ArticleLabel,
    LESSON_IDS
} from "../../../../../skill/src/assembly/articles.ts";
import { labelOf } from "../../../../../skill/src/assembly/report.ts";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import type { ViewId } from "../../../../../skill/src/assembly/view-ids.ts";
import {
    FILLED_SHADE,
    IconSize,
    RENDER_BACKGROUND
} from "../../../lib/style-constants";
import { SectionError } from "../../../components/app-notice";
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
    labelColor,
    pointOut,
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
import { pointingAt } from "../pointing";
import styles from "./example-model.module.css";

const NO_GUIDES: GuidesShown = { hasOrigin: false, hasLimits: false };
const NO_PINS: never[] = [];
const NONE: ReadonlySet<string> = new Set();
const ZOOM_STEP = 1.5;
const ignore = () => undefined;

interface ExampleModelProps {
    /** A library robot's id, or an example's. */
    robot: string;
    /** The assembly in it. The whole robot without. */
    file?: string;
    parts?: string[];
    /** The sorts of its parts, each in its own color. */
    labels?: ArticleLabel[];
    /** What's drawn with its parts, in place of the whole assembly. */
    around?: string[];
    /** What's drawn see-through. */
    faint?: string[];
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
    /** The label that's pointed at, whose parts stand out. */
    pointed?: ArticleLabel;
    onPoint?: (label: ArticleLabel | undefined) => void;
    /** Picks what's held, beside how the rest is drawn. */
    children?: ReactNode;
}

/** How an example is drawn, for whoever looks at it to change. */
interface Look {
    rest: RestShown;
    isHighlighted: boolean;
}

/** What an article's example is about on the robot itself, to turn and to play. */
export function ExampleModel(props: ExampleModelProps): ReactNode {
    const { robot, parts, view, children } = props;
    const { ref, inViewport } = useInViewport<HTMLDivElement>();
    const isLesson = LESSON_IDS.includes(robot);
    const [look, setLook] = useState<Look>({
        rest: isLesson ? "hidden" : "ghost",
        isHighlighted: true
    });
    const isPartOfIt = !!parts?.length || (!!view && !isLesson);
    return (
        <Box bg={RENDER_BACKGROUND}>
            {/* A browser draws only a few models at once */}
            <Box ref={ref} className={styles.model}>
                {inViewport && <LoadedModel {...props} look={look} />}
            </Box>
            {(isPartOfIt || children) && (
                <Group p="sm" wrap="wrap">
                    {isPartOfIt && !isLesson && (
                        <SegmentedControl
                            value={look.rest}
                            onChange={(rest) => setLook({ ...look, rest })}
                            data={[
                                {
                                    value: "ghost",
                                    label: m.asterArticleGhost()
                                },
                                {
                                    value: "hidden",
                                    label: m.asterArticleCloseUp()
                                },
                                {
                                    value: "real",
                                    label: m.asterArticleRealCad()
                                }
                            ]}
                        />
                    )}
                    {isPartOfIt && (
                        <Checkbox
                            label={m.asterArticleHighlight()}
                            checked={look.isHighlighted}
                            onChange={({ currentTarget }) =>
                                setLook({
                                    ...look,
                                    isHighlighted: currentTarget.checked
                                })
                            }
                        />
                    )}
                    {children}
                </Group>
            )}
        </Box>
    );
}

const PART_LOOK: Look = { rest: "hidden", isHighlighted: false };

interface PartModelProps {
    robot: string;
    parts: string[];
    /** Shown until the model has come, and if it can't. */
    fallback: ReactNode;
    className?: string;
}

/** A part by itself, as it's made, to turn. */
export function PartModel(props: PartModelProps): ReactNode {
    const { className, ...shown } = props;
    return (
        <Box bg={RENDER_BACKGROUND} className={className}>
            <LoadedModel {...shown} look={PART_LOOK} isBare />
        </Box>
    );
}

interface LoadedModelProps extends ExampleModelProps {
    look: Look;
    fallback?: ReactNode;
    /** Without anything to press. */
    isBare?: boolean;
}

function LoadedModel(props: LoadedModelProps): ReactNode {
    const { robot, file, fallback } = props;
    const { data: document, error } = useExampleDocumentQuery(robot, file);
    const sceneQuery = useSceneQuery(robot, undefined, document);
    const scene = sceneQuery.data?.scene;
    if (scene) return <Model {...props} scene={scene} />;
    if (fallback) return fallback;
    const failure = error ?? sceneQuery.error;
    return (
        <Center h="100%">
            {failure && !sceneQuery.isFetching ? (
                <SectionError title={m.asterRobotFailed()} error={failure} />
            ) : (
                <Loader />
            )}
        </Center>
    );
}

interface ModelProps extends LoadedModelProps {
    scene: AssemblyScene;
}

function Model(props: ModelProps): ReactNode {
    const { robot, parts, labels, around: near, faint, scene } = props;
    const { held, heldHidden, view, pose, from: side, moves, look } = props;
    const { pointed, onPoint, isBare } = props;
    const { rest, isHighlighted } = look;
    const { colors } = useMantineTheme();
    const canvasRef = useRef<CanvasHandle>(null);
    const playBarRef = useRef<PlayBarHandle>(null);
    // A whole robot can reach far past where it rests, which it's framed for until it's played
    const isFramedForAll = Boolean(parts?.length || view);
    // Everything holds still until then, since models that move as they're scrolled to are hard to follow
    const [hasPlayed, setHasPlayed] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const [picked, setPicked] = useState<string>();
    /** What was hidden by hand. */
    const [putAway, setPutAway] = useState<ReadonlySet<string>>(NONE);
    const putAwayOnly = (ids: Iterable<string>) => {
        setPutAway(new Set(ids));
        setPicked(undefined);
    };
    const close = useMemo(() => {
        const example = {
            isOnRobot: !LESSON_IDS.includes(robot),
            parts,
            labels,
            around: near,
            faint,
            held,
            view,
            pose,
            moves,
            from: side
        };
        return focusOnExample(scene, example, colorFrom(colors));
    }, [
        robot,
        scene,
        parts,
        labels,
        near,
        faint,
        held,
        view,
        pose,
        moves,
        side,
        colors
    ]);
    const focus = useMemo(
        () => showRest(scene, close, rest, isHighlighted, colorFrom(colors)),
        [scene, close, rest, isHighlighted, colors]
    );
    const { around, from, legend } = focus;
    const settled = useMemo(() => {
        const left = partsOf(scene.parts, heldHidden ?? []);
        return {
            ...focus.shown,
            playing: hasPlayed ? focus.shown.playing : undefined,
            reaches: isFramedForAll ? focus.shown.playing?.stops : undefined,
            selected: new Set(picked ? [picked] : []),
            hidden: new Set([
                ...focus.shown.hidden,
                ...left.map(({ id }) => id),
                ...putAway
            ])
        };
    }, [scene, focus, isFramedForAll, hasPlayed, heldHidden, picked, putAway]);
    const tags = useMemo(() => {
        const tints = [...(close.shown.tints ?? [])];
        return close.legend.map(
            ({ name = "", color }, i): ArticleLabel =>
                labels?.[i] ?? {
                    name,
                    parts: tints.flatMap(([id, tint]) =>
                        tint.color === color ? [id] : []
                    )
                }
        );
    }, [close, labels]);
    const shown = useMemo(() => {
        if (!pointed) return settled;
        const colorOf = colorFrom(colors);
        const color =
            close.legend[tags.indexOf(pointed)]?.color ??
            labelColor(0, colorOf);
        const on = { names: pointed.parts, color };
        return pointOut(scene, settled, on, colorOf);
    }, [scene, settled, pointed, close, tags, colors]);
    const drawn = useMemo(() => {
        const { hidden } = shown;
        return new Set(
            scene.parts.flatMap(({ id }) => (hidden.has(id) ? [] : [id]))
        );
    }, [scene, shown]);
    const { packs } = usePackQueries(robot, undefined, scene, drawn);
    useEffect(() => canvasRef.current?.fit(around, from), [around, from]);
    useEffect(() => {
        if (hasPlayed && !isFramedForAll) canvasRef.current?.fit(around);
    }, [hasPlayed, isFramedForAll, around]);
    const { playing } = focus.shown;
    const slide = (moved: Parameters<CanvasHandle["slideTo"]>[0]) => {
        setHasPlayed(true);
        setIsPlaying(false);
        canvasRef.current?.slideTo(moved);
    };
    return (
        <Stack gap={0} h="100%">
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
                    onPick={isBare ? ignore : setPicked}
                    onDoubleTap={ignore}
                    onMenu={ignore}
                    onMove={ignore}
                    onPlaced={(moved) => playBarRef.current?.follow(moved)}
                />
                {!isBare && (
                    <ZoomButtons
                        onZoom={(times) => canvasRef.current?.zoomBy(times)}
                        onFit={() => canvasRef.current?.fit(around, from)}
                    />
                )}
            </Box>
            {(picked || putAway.size > 0) && (
                <Group gap="xs" p="sm" pb={0} wrap="wrap">
                    {picked && (
                        <PickedPart
                            id={picked}
                            onHide={() => putAwayOnly([...putAway, picked])}
                            onIsolate={() =>
                                putAwayOnly(
                                    scene.parts.flatMap(({ id }) =>
                                        id === picked ? [] : [id]
                                    )
                                )
                            }
                        />
                    )}
                    {putAway.size > 0 && (
                        <Button
                            size="compact-sm"
                            variant="default"
                            onClick={() => putAwayOnly([])}
                        >
                            {m.assemblyViewerShowAll()}
                        </Button>
                    )}
                </Group>
            )}
            {playing && (
                <Group p="sm" justify="center">
                    <PlayBar
                        ref={playBarRef}
                        stops={playing.stops}
                        isPlaying={isPlaying}
                        onPlay={(isOn) => {
                            setHasPlayed(true);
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
            {legend.length > 0 && (
                <Group gap="xs" p="sm" wrap="wrap">
                    {legend.map(({ name, color }, i) => (
                        <Badge
                            key={color + name}
                            {...pointingAt(
                                tags[i],
                                onPoint,
                                pointed === tags[i]
                            )}
                            color={color}
                            size="lg"
                            tt="none"
                            variant="filled"
                            autoContrast
                        >
                            {name ?? m.assemblyViewerStill()}
                        </Badge>
                    ))}
                </Group>
            )}
        </Stack>
    );
}

interface PickedPartProps {
    id: string;
    onHide: () => void;
    onIsolate: () => void;
}

/** The part that was tapped, to take it out of the way or see it by itself. */
function PickedPart(props: PickedPartProps): ReactNode {
    const { id, onHide, onIsolate } = props;
    return (
        <>
            <Text>{labelOf(id)}</Text>
            <Button
                size="compact-sm"
                variant="default"
                leftSection={<EyeSlashIcon />}
                onClick={onHide}
            >
                {m.assemblyViewerHide()}
            </Button>
            <Button
                size="compact-sm"
                variant="default"
                leftSection={<SelectionIcon />}
                onClick={onIsolate}
            >
                {m.assemblyViewerIsolate()}
            </Button>
        </>
    );
}

function colorFrom(colors: MantineTheme["colors"]): (name: string) => string {
    return (name) => colors[name][FILLED_SHADE];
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
