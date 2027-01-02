import {
    ActionIcon,
    Badge,
    Box,
    Button,
    Center,
    Checkbox,
    CloseButton,
    Group,
    Loader,
    type MantineTheme,
    Paper,
    SegmentedControl,
    Stack,
    Text,
    Tooltip,
    useMantineTheme
} from "@mantine/core";
import {
    CornersOutIcon,
    EyeIcon,
    EyeSlashIcon,
    MinusIcon,
    PlusIcon,
    SelectionForegroundIcon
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
    RENDER_BACKGROUND,
    StatusColor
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
import {
    PartMenuItems,
    SpaceMenuItems
} from "../../assemblies/components/menu-items";
import { ViewerMenu } from "../../assemblies/components/viewer-menu";
import { assembliesAround } from "../../assemblies/assemblies-around";
import { partsOf } from "../../assemblies/comments";
import {
    focusOnExample,
    labelColor,
    pointOut,
    type RestShown,
    showHeld,
    showRest
} from "../../assemblies/example-focus";
import type { GuidesShown } from "../../assemblies/guides";
import { liftsIn } from "../../assemblies/lifts";
import { useMouseControls } from "../../assemblies/use-mouse-controls";
import { useSpeed } from "../../assemblies/use-speed";
import {
    useExampleDocumentQuery,
    usePackQueries,
    useSceneQuery
} from "../queries";
import { type Pointer, pointingAt } from "../pointing";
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
    /** As in `ArticleExample`. */
    isAlone?: boolean;
    /** How near to its parts a ghost is. */
    ghostsWithin?: number | "all";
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
    pointer?: Pointer;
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
    const { robot, parts, view, held, children } = props;
    const { ref, inViewport } = useInViewport<HTMLDivElement>();
    const isLesson = LESSON_IDS.includes(robot);
    const [look, setLook] = useState<Look>({
        rest: isLesson ? "real" : "ghost",
        isHighlighted: true
    });
    const [hasRest, setHasRest] = useState(true);
    const isPartOfIt = !!parts?.length || (!!view && !isLesson);
    // A lesson has nothing else to draw than what its parts are for
    const canShowRest = isLesson ? !!held && !children : hasRest;
    return (
        <Box bg={RENDER_BACKGROUND}>
            {/* A browser draws only a few models at once */}
            <Box ref={ref} className={styles.model}>
                {inViewport && (
                    <LoadedModel {...props} look={look} onRest={setHasRest} />
                )}
            </Box>
            {(isPartOfIt || children) && (
                <Group p="sm" wrap="wrap">
                    {isPartOfIt && canShowRest && (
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
    /** Told whether there's more to the robot than the example's parts. */
    onRest?: (hasRest: boolean) => void;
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
    const { isAlone, ghostsWithin } = props;
    const { held, heldHidden, view, pose, from: side, moves, look } = props;
    const { pointed, pointer, isBare, onRest } = props;
    const { rest, isHighlighted } = look;
    const isLesson = LESSON_IDS.includes(robot);
    const { colors } = useMantineTheme();
    const canvasRef = useRef<CanvasHandle>(null);
    const playBarRef = useRef<PlayBarHandle>(null);
    // A whole robot can reach far past where it rests, which it's framed for until it's played
    const isFramedForAll = Boolean(parts?.length || view);
    // Everything holds still until then, since models that move as they're scrolled to are hard to follow
    const [hasPlayed, setHasPlayed] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const [speed] = useSpeed();
    const [mouse] = useMouseControls();
    const [picked, setPicked] = useState<ReadonlySet<string>>(NONE);
    const [isMenuOnPart, setIsMenuOnPart] = useState(false);
    /** What was hidden by hand. */
    const [putAway, setPutAway] = useState<ReadonlySet<string>>(NONE);
    const pick = (id: string | undefined) => {
        if (!id) return setPicked(NONE);
        const others = [...picked].filter((each) => each !== id);
        setPicked(new Set(picked.has(id) ? others : [...others, id]));
    };
    const hide = (ids: string[], isHidden: boolean) => {
        const others = [...putAway].filter((id) => !ids.includes(id));
        setPutAway(new Set(isHidden ? [...others, ...ids] : others));
        if (isHidden) setPicked(NONE);
    };
    const isolate = (ids: string[]) => {
        const kept = new Set(ids);
        const others = scene.parts.filter(({ id }) => !kept.has(id));
        setPutAway(new Set(others.map(({ id }) => id)));
        canvasRef.current?.fit(kept);
    };
    const close = useMemo(() => {
        const example = {
            isOnRobot: !isLesson,
            parts,
            labels,
            around: near,
            faint,
            isAlone,
            ghostsWithin,
            held,
            view,
            pose,
            moves,
            from: side
        };
        return focusOnExample(scene, example, colorFrom(colors));
    }, [
        isLesson,
        scene,
        parts,
        labels,
        near,
        faint,
        isAlone,
        ghostsWithin,
        held,
        view,
        pose,
        moves,
        side,
        colors
    ]);
    // A field isn't there in every pose
    const hasRest = scene.parts.some(
        ({ id, placed }) =>
            close.shown.hidden.has(id) && placed[close.shown.pose]
    );
    useEffect(() => onRest?.(hasRest), [onRest, hasRest]);
    const focus = useMemo(() => {
        const colorOf = colorFrom(colors);
        const shown = showRest(
            scene,
            close,
            isLesson ? "hidden" : rest,
            isHighlighted,
            colorOf
        );
        return isLesson && held
            ? showHeld(scene, shown, held, rest, colorOf)
            : shown;
    }, [scene, close, isLesson, held, rest, isHighlighted, colors]);
    const { around, from, legend } = focus;
    const settled = useMemo(() => {
        const left = partsOf(scene.parts, heldHidden ?? []);
        return {
            ...focus.shown,
            playing: hasPlayed ? focus.shown.playing : undefined,
            speed,
            reaches: isFramedForAll ? focus.shown.playing?.stops : undefined,
            selected: picked,
            hidden: new Set([
                ...focus.shown.hidden,
                ...left.map(({ id }) => id),
                ...putAway
            ])
        };
    }, [
        scene,
        focus,
        isFramedForAll,
        hasPlayed,
        speed,
        heldHidden,
        picked,
        putAway
    ]);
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
    const lifts = useMemo(() => liftsIn(scene), [scene]);
    const slide = (moved: Parameters<CanvasHandle["slideTo"]>[0]) => {
        setHasPlayed(true);
        setIsPlaying(false);
        canvasRef.current?.slideTo(moved);
    };
    const fit = () => canvasRef.current?.fit(around, from);
    const isAllShown = putAway.size === 0 && !pointer?.pinned;
    const showAll = () => {
        setPutAway(NONE);
        pointer?.onPin(undefined);
    };
    const openMenu = (id: string | undefined) => {
        setIsMenuOnPart(id !== undefined);
        if (id && !picked.has(id)) setPicked(new Set([id]));
    };
    const canvas = (
        <AssemblyCanvas
            ref={canvasRef}
            scene={scene}
            packs={packs}
            shown={shown}
            mouse={mouse}
            guides={NO_GUIDES}
            pins={NO_PINS}
            isInPage
            onPick={isBare ? ignore : pick}
            onDoubleTap={
                isBare
                    ? ignore
                    : (id) =>
                          id ? canvasRef.current?.fit(new Set([id])) : fit()
            }
            onMenu={isBare ? ignore : openMenu}
            onMove={ignore}
            onPlaced={(moved) => playBarRef.current?.follow(moved)}
        />
    );
    const menuItems =
        isMenuOnPart && picked.size > 0 ? (
            <PartMenuItems
                parts={scene.parts}
                picked={picked}
                hidden={putAway}
                assemblies={assembliesAround(scene.assemblies, [...picked])}
                onSelect={(ids) => setPicked(new Set(ids))}
                onHide={hide}
                onIsolate={isolate}
                onZoom={() => canvasRef.current?.fit(picked)}
            />
        ) : (
            <SpaceMenuItems
                onShowAll={isAllShown ? undefined : showAll}
                onClear={picked.size > 0 ? () => setPicked(NONE) : undefined}
                onFit={fit}
            />
        );
    return (
        <Stack gap={0} h="100%">
            <Box pos="relative" flex={1}>
                {isBare ? (
                    canvas
                ) : (
                    <>
                        <ViewerMenu
                            items={menuItems}
                            className={styles.drawing}
                        >
                            {canvas}
                        </ViewerMenu>
                        <ZoomButtons
                            onZoom={(times) => canvasRef.current?.zoomBy(times)}
                            onFit={fit}
                        />
                        <Group gap="xs" className={styles.picked}>
                            {picked.size > 0 && (
                                <PickedParts
                                    ids={[...picked]}
                                    onHide={() => hide([...picked], true)}
                                    onIsolate={() => isolate([...picked])}
                                    onClose={() => setPicked(NONE)}
                                />
                            )}
                            {!isAllShown && (
                                <Button
                                    size="compact-lg"
                                    fz="sm"
                                    leftSection={
                                        <EyeIcon size={IconSize.SMALL} />
                                    }
                                    onClick={showAll}
                                >
                                    {m.assemblyViewerShowAll()}
                                </Button>
                            )}
                        </Group>
                    </>
                )}
            </Box>
            {playing && (
                <Group p="sm" justify="center">
                    <PlayBar
                        ref={playBarRef}
                        stops={playing.stops}
                        real={playing.real}
                        lifts={lifts}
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
                            {...pointingAt(tags[i], pointer)}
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

interface PickedPartsProps {
    /** At least one. */
    ids: string[];
    onHide: () => void;
    onIsolate: () => void;
    onClose: () => void;
}

/** What's picked, over the model so that nothing makes way for it. */
function PickedParts(props: PickedPartsProps): ReactNode {
    const { ids, onHide, onIsolate, onClose } = props;
    const buttons = [
        { label: m.assemblyViewerHide(), icon: EyeSlashIcon, onClick: onHide },
        {
            label: m.assemblyViewerIsolate(),
            icon: SelectionForegroundIcon,
            onClick: onIsolate
        }
    ];
    return (
        <Paper withBorder shadow="lg" radius="md" px="sm" py={4} maw="100%">
            <Group gap={2} wrap="nowrap">
                <Text mr="xs" truncate>
                    {ids.length > 1
                        ? m.assemblyViewerPartCount({ count: ids.length })
                        : labelOf(ids[0])}
                </Text>
                {buttons.map(({ label, icon: Icon, onClick }) => (
                    <Tooltip key={label} label={label}>
                        <ActionIcon
                            variant="subtle"
                            color={StatusColor.NEUTRAL}
                            onClick={onClick}
                        >
                            <Icon size={IconSize.SMALL} />
                        </ActionIcon>
                    </Tooltip>
                ))}
                <CloseButton onClick={onClose} />
            </Group>
        </Paper>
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
