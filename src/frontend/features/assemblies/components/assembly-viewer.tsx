import {
    ActionIcon,
    Box,
    Button,
    Center,
    Group,
    Loader,
    LoadingOverlay,
    Menu,
    Progress,
    Select,
    Tabs,
    Text,
    Title,
    Tooltip,
    useMantineTheme,
    useTree
} from "@mantine/core";
import {
    useLocalStorage,
    useSessionStorage,
    useWindowEvent
} from "@mantine/hooks";
import {
    ChatCircleIcon,
    CornersOutIcon,
    EyeIcon,
    RulerIcon
} from "@phosphor-icons/react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import type {
    CommentType,
    CommentView,
    PlacedComment,
    TaggedGeometry
} from "../../../../../skill/src/assembly/comment.ts";
import {
    type Finding,
    labelOf,
    type Report
} from "../../../../../skill/src/assembly/report.ts";
import type { ViewId } from "../../../../../skill/src/assembly/view-ids.ts";
import { massOf } from "../../../../../skill/src/assembly/scene-mass.ts";
import {
    firstPoseOf,
    type AssemblyDocument,
    type AssemblyScene,
    type PartCategory,
    type SceneAssembly,
    type SceneWirePath
} from "../../../../../skill/src/assembly/scene.ts";
import { useKeyboardShortensPage } from "../../../lib/keyboard";
import { useIsNarrow, useIsPhone, useIsTouchscreen } from "../../../lib/layout";
import { STATUS_COLOR } from "../../../lib/status";
import {
    FILLED_SHADE,
    IconSize,
    StatusColor
} from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import type { DrawingOn, Moved, Packs, Pin } from "../assembly-stage";
import { assembliesAround, partsInside } from "../assemblies-around";
import { type CommentStore, isGone, namesOf, partsOf } from "../comments";
import { findingStatus } from "../finding-status";
import { sizeName } from "../size-name";
import {
    draftStrokes,
    drawnLook,
    strokesOf,
    taggedStrokes,
    tagOfTie
} from "../electrical";
import { focusOn, lookAtFocus, playFocus, tintsOf, viewsOf } from "../focus";
import { poseIn } from "../sequences";
import { formatMass } from "../format-mass";
import { HoverContext, Hovering, useHover } from "../hovering";
import { liftsIn } from "../lifts";
import {
    folderValue,
    type Instance,
    instanceTree,
    pathsTo,
    rowsWithin
} from "../instance-tree";
import type { SizeEditing } from "../size-editing";
import { useMouseControls } from "../use-mouse-controls";
import { AssemblyCanvas, type CanvasHandle } from "./assembly-canvas";
import { useCommentDraft } from "../use-comment-draft";
import {
    extended,
    linesOn,
    lookToDraw,
    NEW_DRAFT,
    sideFacing,
    tagOfDraft,
    undone,
    type WireDraft
} from "../wire-drawing";
import { WireDrawBar } from "./wire-draw-bar";
import styles from "./assembly-viewer.module.css";
import { isSameTag } from "../tag-name";
import { keepComment, readKeptComment } from "../kept-comment";
import { type CommentDraft, CommentWindow } from "./comment-window";
import { CommentsList } from "./comments-list";
import { FindingsList } from "./findings-list";
import { InstanceList } from "./instance-list";
import { PartMenuItems, SpaceMenuItems, StatusMenuItem } from "./menu-items";
import type { Measured } from "../measured";
import type { Span } from "../shape-distance";
import { MeasureWindow } from "./measure-window";
import { MouseSettings } from "./mouse-settings";
import { PartDetails } from "./part-details";
import { PlateComment } from "./plate-comment";
import { PlateDrawing } from "./plate-drawing";
import { PlateList } from "./plate-list";
import { DEFAULT_PICKS, type Picks, PickSwitch } from "./pick-switch";
import { PosePicker } from "./pose-picker";
import { usePlateReview } from "../use-plate-review";
import { useSpeed } from "../use-speed";
import { PlayBar, type PlayBarHandle } from "./play-bar";
import { ViewList } from "./view-list";
import { type RailLink, ViewerRail } from "./viewer-rail";
import {
    type Place,
    type Section,
    sectionName,
    sectionOf
} from "../section-name";
import { GhostSwitch } from "./ghost-switch";
import { ViewOptions, type ViewShown } from "./view-options";
import { type LayoutHandle, ViewerLayout } from "./viewer-layout";
import { ViewerMenu } from "./viewer-menu";

interface AssemblyViewerProps {
    /** Give each assembly shown its own `key`, since what's picked is one's own. */
    scene: AssemblyScene;
    /** Its packs, if its meshes come apart from it. */
    packs?: Packs;
    /** What the checks found, once they have. */
    report?: Report;
    /** Whether they're checking it again. */
    isChecking?: boolean;
    /** The one in `scene`. */
    file: string;
    /** Parts, or assemblies in it, to point out as it opens. */
    pointedOut?: string[];
    /** Where it opens, as far as it has that. */
    place?: Place;
    /** The pose it opens in, by its name. Its first one without. */
    posed?: string;
    /** Once someone goes elsewhere in it. */
    onPlace?: (place: Place) => void;
    /** The one that's on its way instead. */
    opening?: string;
    /** The top assembly, then each inside it. */
    documents: AssemblyDocument[];
    onOpen: (file: string) => void;
    /** None where comments can't be kept. */
    comments?: CommentStore;
    /** None where there's nothing to compare it with. */
    versions?: VersionsShown;
    /** What it was before, and how many proposals wait to be decided on. None where none are kept. */
    history?: { count: number; list: ReactNode };
    /** Whether it's held to the checks, which one that's played needn't be. @default true */
    isChecked?: boolean;
    /** Where the app is, for links to its articles. @default this page's */
    appUrl?: string;
    /** How to try other sizes, for who can. */
    sizeEditing?: SizeEditing;
    /** Said above the assembly, such as that its file is broken. */
    notice?: ReactNode;
}

/** Which version is shown, and how to compare it with one before. */
export interface VersionsShown {
    version: number;
    /** With the last one before, unless another is named. */
    onCompare: (from: number) => void;
}

const NONE: ReadonlySet<string> = new Set();
const NOWHERE: Place = {};
const NOTHING: readonly Measured[] = [];
const DEFAULT_VIEW: ViewShown = {
    hasOrigin: true,
    hasLimits: false,
    hasComments: true
};

/** What the menu is open for: some parts, a comment and any parts of its, or nothing. */
interface MenuTarget {
    isOnPart: boolean;
    /** Whether it's open on the instance list, where there's nothing to reveal. */
    isInList?: boolean;
    /** Those around it, the closest first. */
    assemblies: SceneAssembly[];
    comment?: PlacedComment;
}

/** Where to look next. */
type Look =
    | { view: CommentView }
    | { parts: ReadonlySet<string>; from?: CommentView["direction"] };

/** An assembly in 3D, with its instances and what the checks found. */
export function AssemblyViewer(props: AssemblyViewerProps): ReactNode {
    const { parts } = props.scene;
    const [hovering] = useState(() => new Hovering());
    const context = useMemo(() => ({ hovering, parts }), [hovering, parts]);
    return (
        <HoverContext value={context}>
            <Viewer {...props} />
        </HoverContext>
    );
}

function Viewer(props: AssemblyViewerProps): ReactNode {
    const { scene, report, isChecking = false, file, opening } = props;
    const { packs, documents, onOpen, comments, versions, notice } = props;
    const { appUrl, isChecked = true, pointedOut, posed } = props;
    const { place = NOWHERE, onPlace, history, sizeEditing } = props;
    const { colors, primaryColor } = useMantineTheme();
    const isNarrow = useIsNarrow();
    const isPhone = useIsPhone();
    useKeyboardShortensPage(isPhone);
    const isTouchscreen = useIsTouchscreen();
    const canvasRef = useRef<CanvasHandle>(null);
    const dockRef = useRef<HTMLDivElement>(null);
    const layoutRef = useRef<LayoutHandle>(null);
    const playBarRef = useRef<PlayBarHandle>(null);
    const firstPose = firstPoseOf(scene);
    const [chosenPose, setChosenPose] = useState(posed ?? firstPose);
    const [draggedTo, setDraggedTo] = useState<Moved>();
    const about = `${window.location.pathname} ${file}`;
    // A link's parts are what's to be seen, over what was being written
    const [keptComment] = useState(() =>
        comments && !pointedOut?.length ? readKeptComment(about) : undefined
    );
    const [selected, setSelected] = useState<ReadonlySet<string>>(
        () =>
            new Set(
                partsOf(
                    scene.parts,
                    keptComment?.parts ?? pointedOut ?? []
                ).map(({ id }) => id)
            )
    );
    const views = useMemo(() => viewsOf(scene), [scene]);
    const drawnViews = views.filter((view) => view !== "plates");
    const review = usePlateReview(scene, about);
    const plateRef = useRef<CanvasHandle>(null);
    const [chosenView, setChosenView] = useState(place.view);
    // A saved file can lose what it shows
    const only = views.find((each) => each === chosenView);
    /** Which movement or network of the view is shown, or its first. */
    const [pickedInView, setPickedInView] = useState<string>();
    const [isHighlighted, setIsHighlighted] = useLocalStorage({
        key: "assembly-viewer-highlight",
        defaultValue: true,
        getInitialValueInEffect: false
    });
    const focus = useMemo(
        () =>
            focusOn(
                scene,
                only,
                (name) => colors[name][FILLED_SHADE],
                pickedInView
            ),
        [scene, only, colors, pickedInView]
    );
    const [hidden, setHidden] = useState<ReadonlySet<string>>(() =>
        focus ? hiddenBut(scene, focus.shown) : NONE
    );
    const [isPlaying, setIsPlaying] = useState(false);
    const [speed] = useSpeed();
    /** Whether what's hidden is drawn as ghosts. */
    const [hasGhosts, setHasGhosts] = useState(false);
    const [isGhosted, setIsGhosted] = useState(
        !keptComment && selected.size > 0
    );
    // Kept from one assembly to the next
    const [keptTab, keepTab] = useSessionStorage<string>({
        key: "assembly-viewer-tab",
        defaultValue: "instances",
        getInitialValueInEffect: false
    });
    // A link to a view is to its list too
    const [tab, setChosenTab] = useState<string>(
        place.list ?? (place.view ? sectionOf(place.view) : keptTab)
    );
    const [list, setList] = useState(place.list);
    const setTab = (next: string) => {
        setChosenTab(next);
        keepTab(next);
        review.close();
    };
    const [activeComment, setActiveComment] = useState<string>();
    /** What was last clicked, and where on it. */
    const [touched, setTouched] = useState(keptComment?.touched);
    const [isCommentOpen, setIsCommentOpen] = useState(
        keptComment !== undefined
    );
    const canComment = comments !== undefined;
    const isCommenting = isCommentOpen && canComment;
    const [isTagging, setIsTagging] = useState(false);
    const [hasStatusFailed, setHasStatusFailed] = useState(false);
    const [picks, setPicks] = useLocalStorage<Picks>({
        key: "assembly-viewer-picks",
        defaultValue: DEFAULT_PICKS,
        getInitialValueInEffect: false
    });
    /** Whether a click picks an edge or a face, for a comment or for good. */
    const isPickingGeometry = isTagging || picks === "geometry";
    /** Each of a part that's picked, as they're about that. */
    const [tagged, setTagged] = useState(keptComment?.tagged ?? []);
    useEffect(() => {
        // An earlier version, at the same address, has no comments to write
        if (!canComment) return;
        const kept = { parts: [...selected], tagged, touched };
        keepComment(about, isCommentOpen ? kept : undefined);
    }, [about, canComment, isCommentOpen, selected, tagged, touched]);
    /** The path for wires that's being drawn. */
    const [draft, setDraft] = useState<WireDraft>();
    const [, setCommentText] = useCommentDraft(about, "");
    const [, setCommentType] = useCommentDraft<CommentType>(
        `${about} type`,
        "auto"
    );
    const [isMeasuring, setIsMeasuring] = useState(false);
    /** People measure from edges and faces, whatever a click picks otherwise. */
    const [measurePicks, setMeasurePicks] = useState<Picks>("geometry");
    /** One or two things, for as long as neither has moved. */
    const [measured, setMeasured] = useState({
        scene,
        pose: "",
        things: NOTHING
    });
    /** Which of what's between them is drawn. */
    const [ruler, setRuler] = useState<Span>();
    const [menuTarget, setMenuTarget] = useState<MenuTarget>({
        isOnPart: false,
        assemblies: []
    });
    const [look, setLook] = useState<Look | undefined>(
        focus
            ? {
                  parts: focus.shown,
                  from: lookAtFocus(
                      scene,
                      focus,
                      scene.motion?.poses[firstPose] ?? {}
                  )
              }
            : selected.size > 0
              ? { parts: selected }
              : undefined
    );
    const [query, setQuery] = useState("");
    /** The parts to show in the instance list. */
    const [revealed, setRevealed] = useState<ReadonlySet<string>>();
    const [chosenCategory, setChosenCategory] = useState<PartCategory>();
    const [mouse, setMouse] = useMouseControls();
    const [savedView, setView] = useLocalStorage<Partial<ViewShown>>({
        key: "assembly-viewer-guides",
        defaultValue: DEFAULT_VIEW,
        getInitialValueInEffect: false
    });
    // One saved before an option was added lacks it
    const view = useMemo(
        () => ({ ...DEFAULT_VIEW, ...savedView }),
        [savedView]
    );
    // Once what it looks at is shown, and where its pose has it
    useEffect(() => {
        if (!look) return;
        // A phone's card is over the bottom of the drawing
        const card = isPhone && dockRef.current?.lastElementChild;
        const covered = card ? card.clientHeight : 0;
        if ("view" in look) canvasRef.current?.lookFrom(look.view, covered);
        else canvasRef.current?.fit(look.parts, look.from, covered);
        // Turning a phone isn't a reason to look again
        // eslint-disable-next-line react-x/exhaustive-deps, react-hooks/exhaustive-deps
    }, [look]);
    // A saved file can lose the category's last part
    const category = scene.parts.some(
        (part) => part.category === chosenCategory
    )
        ? chosenCategory
        : undefined;
    const instances = useMemo(
        () =>
            instanceTree({
                ...scene,
                parts: scene.parts.filter(
                    (part) => !category || part.category === category
                )
            }),
        [scene, category]
    );
    const tree = useTree({
        multiple: true,
        selectedState: rowsWithin(instances, selected)
    });

    // Once its list is there, with nothing filtered out
    useEffect(() => {
        if (!revealed) return;
        const paths = pathsTo(instances, revealed);
        const first = paths[0]?.at(-1);
        if (!first) return;
        const around = paths.flatMap((path) => path.slice(0, -1));
        tree.setExpandedState({
            ...tree.expandedState,
            ...Object.fromEntries(around.map((value) => [value, true]))
        });
        tree.scrollTo(first);
        // Only when it's asked for
        // eslint-disable-next-line react-x/exhaustive-deps, react-hooks/exhaustive-deps
    }, [revealed]);

    // A saved file can lose the pose being shown
    const pose = scene.poses.includes(chosenPose) ? chosenPose : firstPose;
    const sequence = focus?.sequence;
    const moved = scene.motion && (draggedTo ?? sequence?.stops[0]);
    const lifts = useMemo(() => liftsIn(scene), [scene]);
    const amountsNow = useMemo(
        () => moved ?? scene.motion?.poses[pose] ?? {},
        [moved, scene, pose]
    );
    /** What there is to play, whether or not it is. */
    const playback = useMemo(
        () => focus && playFocus(scene, focus, amountsNow),
        [focus, scene, amountsNow]
    );
    const playing = isPlaying ? playback : undefined;
    /** Whether its motors do, rather than one movement. */
    const isRunning = isPlaying && Boolean(focus?.isRunning || focus?.sequence);
    const activeTags = comments?.comments.find(
        ({ id }) => id === activeComment
    )?.tagged;
    const taggedOn = useMemo(
        () => new Set(tagged.map(({ part }) => part)),
        [tagged]
    );
    const measuring =
        isMeasuring && measured.scene === scene && measured.pose === pose
            ? measured.things
            : NOTHING;
    const measuredParts = useMemo(
        () => new Set(measuring.flatMap(({ tag, part }) => (tag ? [] : part))),
        [measuring]
    );
    const measuredTags = useMemo(
        () => measuring.flatMap(({ tag }) => tag ?? []),
        [measuring]
    );
    // A sequence hides only copies of its own game piece
    const canGhost = hidden.size > 0 && !focus?.sequence;
    const tints = useMemo(
        () =>
            focus &&
            tintsOf(focus, isHighlighted, (name) => colors[name][FILLED_SHADE]),
        [isHighlighted, focus, colors]
    );
    const isDrawing = draft !== undefined;
    const draftSide = draft?.side;
    const drawingOn = useMemo((): DrawingOn | undefined => {
        if (!isDrawing) return undefined;
        const { boards = [] } = scene.wiring ?? {};
        return {
            parts: new Set(boards.map(({ part }) => part)),
            side: draftSide,
            sideOf: (id, towardEye, normal) => {
                const board = boards.find(({ part }) => part === id);
                const on = scene.parts.find((part) => part.id === id);
                return (
                    board &&
                    on &&
                    sideFacing(
                        board,
                        scene.models[on.model].bounds,
                        towardEye,
                        normal
                    )
                );
            },
            ...drawnLook((name) => colors[name][FILLED_SHADE])
        };
    }, [isDrawing, draftSide, scene, colors]);
    const strokeTags = isCommenting || tagged.length ? tagged : activeTags;
    const strokes = useMemo(() => {
        const colorOf = (name: string) => colors[name][FILLED_SHADE];
        const replaced =
            draft?.replaces?.id ??
            strokeTags?.find(({ kind }) => kind === "path")?.name;
        return [
            ...(focus?.electrical && isHighlighted
                ? strokesOf(focus.electrical, colorOf, replaced)
                : []),
            ...taggedStrokes(scene, strokeTags ?? [], colorOf),
            ...(draft ? draftStrokes(draft, colorOf) : [])
        ];
    }, [scene, focus, isHighlighted, strokeTags, draft, colors]);
    const shown = useMemo(
        () => ({
            pose,
            moved,
            selected: isMeasuring ? measuredParts : selected,
            hidden,
            isGhosted,
            ghosts:
                canGhost && hasGhosts ? colors.gray[FILLED_SHADE] : undefined,
            isFixed: isMeasuring || isDrawing,
            drawingOn,
            isMeasuring,
            isTagging: isMeasuring
                ? measurePicks === "geometry"
                : isPickingGeometry,
            taggedOn: isMeasuring ? NONE : taggedOn,
            tints,
            centeredOn: focus?.middle,
            sequence,
            isRunning,
            playing,
            speed,
            reaches: playback?.stops
        }),
        [
            pose,
            moved,
            selected,
            hidden,
            isGhosted,
            canGhost,
            hasGhosts,
            colors,
            isMeasuring,
            isDrawing,
            drawingOn,
            measuredParts,
            measurePicks,
            isPickingGeometry,
            taggedOn,
            focus,
            sequence,
            tints,
            isRunning,
            playing,
            speed,
            playback
        ]
    );
    const { parts, units } = scene;
    const { count, grams, isPartial } = massOf(scene);
    const {
        findings = [],
        guidance = [],
        accepted = [],
        off,
        blockCad,
        guides
    } = report ?? {};
    const picked = parts.filter((part) => selected.has(part.id));

    const showPose = (value: string) => {
        leaveSequence();
        setChosenPose(value);
        setDraggedTo(undefined);
        // All of its poses play, so there's none to go on from
        if (!focus?.moving && !focus?.rigging) setIsPlaying(false);
    };
    const select = (ids: Iterable<string>) => {
        const next = new Set(ids);
        setSelected(next);
        setTagged((tags) =>
            tags.every(({ part }) => next.has(part))
                ? tags
                : tags.filter(({ part }) => next.has(part))
        );
        setIsGhosted(false);
    };
    const toggle = (ids: string[]) => {
        const others = [...selected].filter((id) => !ids.includes(id));
        const isAlready = ids.every((id) => selected.has(id));
        select(isAlready ? others : [...others, ...ids]);
    };
    const pick = (id: string | undefined, at: Pin["at"]) => {
        if (!id) {
            // A miss would lose all that a comment has so far
            if (!(isCommenting && isPickingGeometry)) select([]);
            return;
        }
        if (!selected.has(id)) setTouched({ part: id, at });
        toggle([id]);
    };
    /** Gets the menu ready for some parts, which it's then for along with any picked with them. */
    const openMenu = (
        ids: string[],
        assemblies: SceneAssembly[],
        isInList = false
    ) => {
        setMenuTarget({ isOnPart: ids.length > 0, isInList, assemblies });
        if (!ids.every((id) => selected.has(id))) select(ids);
    };
    const openPartMenu = (id: string | undefined) =>
        id
            ? openMenu([id], assembliesAround(scene.assemblies, [id]))
            : openMenu([], []);
    const openRowMenu = (row: Instance | undefined) =>
        openMenu(
            row?.parts ?? [],
            row
                ? [
                      ...(row.assembly ? [row.assembly] : []),
                      ...assembliesAround(scene.assemblies, [row.value])
                  ]
                : [],
            true
        );
    useWindowEvent("keydown", (event) => {
        if (event.key !== " " || hasOwnSpace(event.target)) return;
        event.preventDefault();
        select([]);
    });
    const setHiddenParts = (ids: string[], isHidden: boolean) => {
        setHidden((before) => {
            const others = [...before].filter((id) => !ids.includes(id));
            return new Set(isHidden ? [...others, ...ids] : others);
        });
    };
    /** Picks some parts, with the rest see-through so that nothing is in front of them. */
    const pointOut = (names: string[]): ReadonlySet<string> => {
        const ids = partsOf(parts, names).map(({ id }) => id);
        select(ids);
        setIsGhosted(ids.length > 0);
        setHiddenParts(ids, false);
        return new Set(ids);
    };
    const showParts = (names: string[]) => {
        const shown = pointOut(names);
        if (shown.size) setLook({ parts: shown });
    };
    const showFindings = (findings: Finding[], hasMore: boolean) => {
        const [{ pose: findingPose }] = findings;
        showPose(findingPose ?? scene.poses[0]);
        showParts([...new Set(findings.flatMap(({ parts }) => parts))]);
        if (!hasMore) showDrawing();
    };
    const showCategory = (value: PartCategory | undefined) => {
        const ids = parts
            .filter((part) => part.category === value)
            .map(({ id }) => id);
        setChosenCategory(value);
        select(ids);
        setIsGhosted(ids.length > 0);
        // Its parts can be inside assemblies that are closed
        if (value) {
            const closed = [
                ...scene.assemblies.map(({ id }) => id),
                ...scene.folders.map(({ id }) => folderValue(id))
            ];
            tree.setExpandedState(
                Object.fromEntries(closed.map((each) => [each, true]))
            );
        }
    };
    const pins = useMemo(
        () =>
            // They'd be over what the view is about, and chase what's moving
            (focus ? [] : openOf(comments)).flatMap((comment, i) => {
                const on = comment.parts.find((name) => !isGone(parts, name));
                if (!view.hasComments || !on) return [];
                return [
                    {
                        key: comment.id,
                        part: on,
                        at: on === comment.parts[0] ? comment.pin : undefined,
                        content: i + 1
                    }
                ];
            }),
        [comments, parts, view.hasComments, focus]
    );
    const showComment = (comment: PlacedComment | undefined) => {
        setActiveComment(comment?.id);
        if (!comment) {
            select([]);
            return;
        }
        const shown = pointOut(comment.parts);
        // One on an assembly inside this has its own poses and axes
        const isHere = comment.file === file;
        if (isHere && comment.pose && scene.poses.includes(comment.pose)) {
            leaveSequence();
            setChosenPose(comment.pose);
            setDraggedTo(comment.moved);
            if (!focus?.moving && !focus?.rigging) setIsPlaying(false);
        }
        const view = isHere ? comment.view : undefined;
        // What's drawn on a picture is only where it was from there
        if (shown.size && !comment.hasPicture) {
            setLook({ parts: shown, from: view?.direction });
        } else if (view) {
            setLook({ view });
        }
    };
    const commentOf = (id: string | undefined) =>
        comments?.comments.find((comment) => comment.id === id);
    const wheelPins = useMemo(
        () =>
            focus?.rigging?.cords.flatMap(({ wheels }) =>
                wheels.map(({ number, part, at, color }) => ({
                    key: `wheel ${number}`,
                    part,
                    at,
                    color,
                    content: number
                }))
            ),
        [focus]
    );
    const pickWheel = (part: string) => select([part]);
    const openPin = (id: string) => {
        const wheel = wheelPins?.find(({ key }) => key === id);
        if (wheel) {
            pickWheel(wheel.part);
            return;
        }
        const comment = commentOf(id);
        if (!comment) return;
        showSection("comments");
        setActiveComment(id);
        // It's already in view
        pointOut(comment.parts);
    };
    const openCommentMenu = (comment: PlacedComment | undefined) => {
        if (!comment) return;
        const ids = partsOf(parts, comment.parts).map(({ id }) => id);
        setMenuTarget({
            isOnPart: ids.length > 0,
            assemblies: ids.length
                ? assembliesAround(scene.assemblies, ids)
                : [],
            comment
        });
        select(ids);
    };
    const setStatus = async (
        comment: PlacedComment,
        status: PlacedComment["status"]
    ) => {
        setHasStatusFailed(false);
        try {
            await comments?.reply(comment, { status });
        } catch (error) {
            console.error(error);
            setHasStatusFailed(true);
            showSection("comments");
        }
    };
    const tag = (next: TaggedGeometry) => {
        const others = tagged.filter((each) => !isSameTag(each, next));
        const isAlready = others.length < tagged.length;
        setTagged(isAlready ? others : [...others, next]);
        const isLast = !others.some(({ part }) => part === next.part);
        if (isAlready && isLast && !isCommenting) toggle([next.part]);
        if (selected.has(next.part)) return;
        setTouched({ part: next.part, at: next.at });
        select([...selected, next.part]);
    };
    /** A zip tie is the only stroke that's picked. */
    const pickStroke = (key: string) => {
        const tie = scene.wiring?.ties?.find(({ id }) => key === `tie ${id}`);
        if (tie) tag(tagOfTie(tie));
        // One that's already tagged is drawn over its tie
        else {
            const drawn = tagged[Number(key.replace("tagged ", ""))];
            if (drawn) tag(drawn);
        }
    };
    const startDrawing = (replaces?: SceneWirePath) => {
        pause();
        setMeasuring(false);
        stopCommenting();
        select([]);
        setActiveComment(undefined);
        setDraft({ ...NEW_DRAFT, replaces });
        showDrawing();
        const on = lookToDraw(
            scene,
            pose,
            canvasRef.current?.view()?.direction,
            replaces
        );
        if (on) setLook({ parts: new Set([on.part]), from: on.from });
    };
    const finishDrawing = () => {
        const drawn = draft && tagOfDraft(draft, units);
        setDraft(undefined);
        if (!drawn) return;
        setTagged([drawn]);
        setTouched({ part: drawn.part, at: drawn.at });
        select([drawn.part]);
        // Whatever was being written is kept
        setCommentText(
            (text) =>
                text ||
                (drawn.name
                    ? m.electricalMovePath({
                          path: sizeName(labelOf(drawn.name))
                      })
                    : m.electricalAddPath())
        );
        setCommentType("change");
        setIsCommentOpen(true);
    };
    const stopCommenting = () => {
        setIsCommentOpen(false);
        setIsTagging(false);
        setTagged([]);
    };
    const saveComment = async (draft: CommentDraft) => {
        const names = namesOf(parts, selected);
        const isPinned = touched && names.includes(touched.part);
        await comments?.add({
            ...draft,
            // Its pin is on the first
            parts: isPinned
                ? [
                      touched.part,
                      ...names.filter((name) => name !== touched.part)
                  ]
                : names,
            pin: isPinned ? touched.at : undefined,
            tagged: tagged.length ? tagged : undefined,
            pose:
                draft.pose ??
                (sequence && moved ? poseIn(sequence, moved) : pose),
            moved: draft.pose ? draft.moved : moved,
            view: draft.view ?? canvasRef.current?.view()
        });
        stopCommenting();
        setTab("comments");
    };
    const hide = (ids: string[], isHidden: boolean) => {
        setHiddenParts(ids, isHidden);
        if (isHidden) select([]);
    };
    const isolate = (ids: string[]) => {
        const kept = new Set(ids);
        const others = parts.filter(({ id }) => !kept.has(id));
        setHidden(new Set(others.map(({ id }) => id)));
        setIsGhosted(false);
        setLook({ parts: kept });
    };

    const reveal = (ids: string[]) => {
        layoutRef.current?.openList();
        showSection("instances");
        setQuery("");
        setChosenCategory(undefined);
        setRevealed(new Set(ids));
    };

    const fit = () => canvasRef.current?.fit();
    const zoomTo = (id: string | undefined, at: Pin["at"]) => {
        if (!id) {
            fit();
            return;
        }
        // The first tap let go of one that was picked
        if (!selected.has(id)) pick(id, at);
        setLook({ parts: new Set([id]) });
    };
    const zoom = () => setLook({ parts: selected });
    const openView = (next: ViewId | undefined, nextPicked?: string) => {
        const nextFocus = focusOn(
            scene,
            next,
            (name) => colors[name][FILLED_SHADE],
            nextPicked
        );
        setChosenView(next);
        setDraft(undefined);
        setPickedInView(nextPicked);
        // One that plays goes on with another movement, but a view opens still
        setIsPlaying(isPlaying && next !== undefined && next === chosenView);
        setDraggedTo(undefined);
        select([]);
        setHidden(nextFocus ? hiddenBut(scene, nextFocus.shown) : NONE);
        // Another size is looked at from wherever the last was
        if (!nextFocus || (nextFocus.sizing && focus?.sizing)) return;
        const { moving } = nextFocus;
        // Another movement of what's already looked at is watched from the same place
        const isSame =
            moving && moving.mechanism.id === focus?.moving?.mechanism.id;
        setLook({
            parts: nextFocus.shown,
            from: isSame
                ? undefined
                : lookAtFocus(scene, nextFocus, scene.motion?.poses[pose] ?? {})
        });
    };
    const goTo = (next: Place) => {
        setList(next.list);
        if (next.view !== chosenView || next.list !== list) onPlace?.(next);
    };
    const showView = (next: ViewId | undefined) => {
        openView(next);
        // Plates are listed by their view alone
        goTo({ view: next, list: next === "plates" ? undefined : list });
    };
    /** A sequence has poses of its own, so picking another ends it. */
    const leaveSequence = () => {
        if (sequence) showView(undefined);
    };
    // A link to somewhere else in what's already open, or back
    const [asked, setAsked] = useState(place);
    if (place.view !== asked.view || place.list !== asked.list) {
        setAsked(place);
        setList(place.list);
        if (place.view !== chosenView) openView(place.view);
        if (place.list) setChosenTab(place.list);
        else if (place.view !== chosenView) {
            setChosenTab(sectionOf(place.view));
        }
    }
    /** Goes to a list, or on a phone to the drawing without one. The view that's drawn stays. */
    const leaveFor = (nextList: Section | undefined) => {
        // Plate review is over once it's left
        const nextView = chosenView === "plates" ? undefined : chosenView;
        setChosenView(nextView);
        goTo({ view: nextView, list: isNarrow ? nextList : undefined });
    };
    const showSection = (next: Section) => {
        if (next === section) return;
        setTab(next);
        // Every plate is there to be pointed out as they're gone through
        if (next === "plates") showView("plates");
        else leaveFor(next);
    };
    /** Shows a phone what was just picked from a list over it. */
    const showDrawing = () => {
        if (!isNarrow || !section) return;
        review.close();
        leaveFor(undefined);
    };
    /** Picks from the instance list, which on a phone is over what's picked. */
    const pickRow = (ids: string[]) => {
        toggle(ids);
        if (!isNarrow || ids.every((id) => selected.has(id))) return;
        setIsGhosted(true);
        setLook({ parts: new Set(ids) });
        showDrawing();
    };
    /** Points out a plate's copies where they are, with everything around them see-through. */
    const showOnRobot = (names: string[]) => {
        const ids = new Set(partsOf(parts, names).map(({ id }) => id));
        setTab("instances");
        leaveFor(undefined);
        setSelected(ids);
        setIsGhosted(true);
        setLook({ parts: ids });
    };
    /** Stops it where it is. */
    const pause = () => {
        setIsPlaying(false);
        if (playing) setDraggedTo(canvasRef.current?.moved());
    };
    const play = () => {
        setMeasuring(false);
        setIsPlaying(true);
    };
    /** Plays one part's own movement, where movements are. */
    const playPart = (part: string) => {
        setTab("views");
        openView("mechanisms", part);
        goTo({ view: "mechanisms", list: undefined });
        play();
    };
    /** Goes on from there, if it was playing. */
    const slid = (moved: Moved) => {
        if (!isPlaying) setDraggedTo(moved);
        canvasRef.current?.slideTo(undefined);
    };
    const showAll = () => (focus ? showView(undefined) : setHidden(NONE));
    const setMeasuring = (isOn: boolean) => {
        if (isOn) {
            pause();
            setDraft(undefined);
        }
        setIsMeasuring(isOn);
        setMeasured({ scene, pose, things: NOTHING });
    };
    const measure = (next: Measured | undefined) => {
        const others = measuring.filter(
            ({ part, tag }) => part !== next?.part || tag !== next.tag
        );
        // A third starts again
        const kept = measuring.length === 2 ? NOTHING : measuring;
        const things = !next
            ? NOTHING
            : others.length < measuring.length
              ? others
              : [...kept, next];
        setMeasured({ scene, pose, things });
    };
    const comment =
        comments &&
        (() => {
            pause();
            setMeasuring(false);
            setDraft(undefined);
            setIsCommentOpen(true);
            showDrawing();
        });
    const partMenuProps = {
        parts,
        picked: selected,
        hidden,
        onSelect: select,
        onHide: hide,
        onIsolate: (ids: string[]) => {
            isolate(ids);
            showDrawing();
        },
        onZoom: () => {
            zoom();
            showDrawing();
        }
    };
    const isPickedHidden = picked.every(({ id }) => hidden.has(id));
    const { comment: menuComment } = menuTarget;
    const isForParts = menuTarget.isOnPart && selected.size > 0;
    const menuItems =
        isForParts || menuComment ? (
            <>
                {menuComment && (
                    <StatusMenuItem
                        comment={menuComment}
                        onStatus={(status) =>
                            void setStatus(menuComment, status)
                        }
                    />
                )}
                {menuComment && isForParts && <Menu.Divider />}
                {isForParts && (
                    <PartMenuItems
                        {...partMenuProps}
                        assemblies={menuTarget.assemblies}
                        onReveal={menuTarget.isInList ? undefined : reveal}
                        onComment={menuComment ? undefined : comment}
                    />
                )}
            </>
        ) : (
            <SpaceMenuItems
                onShowAll={hidden.size > 0 ? showAll : undefined}
                onClear={selected.size > 0 ? () => select([]) : undefined}
                onFit={fit}
                onComment={comment}
            />
        );

    const railGroups: RailLink[][] = [
        [
            { section: "instances" },
            ...(drawnViews.length > 0 ? [{ section: "views" as const }] : []),
            ...(views.includes("plates")
                ? [{ section: "plates" as const }]
                : [])
        ],
        [
            ...(isChecked
                ? [
                      {
                          section: "problems" as const,
                          count: findings.length,
                          isBusy: isChecking,
                          // The worst is first
                          color:
                              findings.length > 0
                                  ? STATUS_COLOR[findingStatus(findings[0])]
                                  : StatusColor.INFO
                      },
                      {
                          section: "guidance" as const,
                          count: guidance.length,
                          color: StatusColor.INFO
                      }
                  ]
                : []),
            ...(comments
                ? [
                      {
                          section: "comments" as const,
                          count: openOf(comments).length,
                          color: StatusColor.INFO
                      }
                  ]
                : []),
            ...(history
                ? [
                      {
                          section: "history" as const,
                          count: history.count,
                          color: StatusColor.INFO
                      }
                  ]
                : [])
        ]
    ];
    // The one kept can be from another robot, which has more
    const kept =
        railGroups.flat().find((link) => link.section === tab)?.section ??
        "instances";
    // A phone has one only while it's over the drawing
    const isListOpen = !isNarrow || only === "plates" || list !== undefined;
    const section = isListOpen ? kept : undefined;
    const plateIndex = section === "plates" ? review.index : undefined;
    const openPlate =
        plateIndex === undefined ? undefined : review.plates[plateIndex];
    const rail = railGroups.flat().length > 1 && (
        <ViewerRail
            groups={railGroups}
            section={section}
            onChange={showSection}
            onDrawing={isNarrow ? showDrawing : undefined}
        />
    );
    const mass = formatMass(grams, units);
    const amounts = (
        <Group gap="md">
            <Text c={StatusColor.DIMMED}>
                {m.assemblyViewerPartCount({ count })}
            </Text>
            {(isChecked || !isPartial) && (
                <Text c={StatusColor.DIMMED}>
                    {isPartial ? m.assemblyViewerMassAtLeast({ mass }) : mass}
                </Text>
            )}
        </Group>
    );
    // One that was dragged is somewhere no pose says, and a sequence lists its own
    const hasPoses =
        !sequence && (scene.poses.length > 1 || moved !== undefined);
    const posePicker = (
        <PosePicker
            poses={scene.poses}
            startingPose={scene.startingPose}
            pose={moved ? undefined : pose}
            onChange={showPose}
            isSelect
        />
    );
    const heading = (
        <>
            <Group
                className={styles.heading}
                gap="xs"
                p="sm"
                data-narrow={isNarrow || undefined}
            >
                {documents.length > 1 ? (
                    <Select
                        value={opening ?? file}
                        onChange={(value) => value && onOpen(value)}
                        data={documents.map((each) => ({
                            value: each.file,
                            label: each.name
                        }))}
                        allowDeselect={false}
                        renderOption={({ option }) => (
                            <AssemblyOption
                                label={option.label}
                                ids={scene.assemblies
                                    .filter(
                                        (each) => each.file === option.value
                                    )
                                    .map(({ id }) => id)}
                            />
                        )}
                    />
                ) : (
                    <Title order={4}>{scene.name}</Title>
                )}
                {isNarrow ? (
                    hasPoses ? (
                        posePicker
                    ) : (
                        amounts
                    )
                ) : (
                    <Group wrap="nowrap">
                        {hasPoses && posePicker}
                        {amounts}
                    </Group>
                )}
            </Group>
            {notice && (
                <Box px="sm" pb="sm">
                    {notice}
                </Box>
            )}
        </>
    );
    const come = packs?.filter((pack) => pack !== undefined).length ?? 0;
    return (
        <ViewerLayout
            ref={layoutRef}
            phoneList={openPlate ? "under" : section && "over"}
            top={isNarrow && !section && heading}
            bottom={isNarrow && !openPlate && rail}
            list={
                <div className={styles.sidebar}>
                    {!isNarrow && rail}
                    <div className={styles.panel}>
                        {!isNarrow && heading}
                        {rail && section && !openPlate && (
                            <Title
                                order={5}
                                px="sm"
                                pt={isNarrow ? "sm" : undefined}
                                pb={4}
                            >
                                {sectionName(section)}
                            </Title>
                        )}
                        <Tabs value={kept} className={styles.tabs}>
                            <Tabs.Panel
                                value="instances"
                                className={styles.list}
                            >
                                {isNarrow && hasPoses && (
                                    <Box px="sm" pt="xs">
                                        {amounts}
                                    </Box>
                                )}
                                <InstanceList
                                    instances={instances}
                                    parts={parts}
                                    category={category}
                                    onCategory={showCategory}
                                    store={tree}
                                    query={query}
                                    onQuery={setQuery}
                                    selected={selected}
                                    hidden={hidden}
                                    onToggle={pickRow}
                                    onHide={hide}
                                    onMenu={openRowMenu}
                                    menuItems={menuItems}
                                    onIsolate={isolate}
                                />
                            </Tabs.Panel>
                            {section === "views" && (
                                <Tabs.Panel
                                    value="views"
                                    className={styles.list}
                                >
                                    <ViewList
                                        scene={scene}
                                        views={drawnViews}
                                        view={only}
                                        focus={focus}
                                        isHighlighted={isHighlighted}
                                        onHighlight={setIsHighlighted}
                                        onView={showView}
                                        sizeEditing={
                                            sizeEditing && {
                                                ...sizeEditing,
                                                onTry: (size, value) => {
                                                    sizeEditing.onTry(
                                                        size,
                                                        value
                                                    );
                                                    showDrawing();
                                                }
                                            }
                                        }
                                        onMovement={(view, id) => {
                                            openView(view, id);
                                            showDrawing();
                                        }}
                                        onPose={(at) => {
                                            setIsPlaying(false);
                                            setDraggedTo(at);
                                            showDrawing();
                                        }}
                                        onWheel={(part) => {
                                            pickWheel(part);
                                            showDrawing();
                                        }}
                                        selected={selected}
                                        onNetwork={(network) =>
                                            openView("electrical", network)
                                        }
                                        onPick={select}
                                        onDraw={comments && startDrawing}
                                    />
                                </Tabs.Panel>
                            )}
                            {section === "plates" && (
                                <Tabs.Panel
                                    value="plates"
                                    className={styles.list}
                                >
                                    {plateIndex === undefined ? (
                                        <PlateList
                                            scene={scene}
                                            packs={packs}
                                            review={review}
                                            pose={pose}
                                            comments={comments}
                                        />
                                    ) : (
                                        <PlateComment
                                            scene={scene}
                                            review={review}
                                            index={plateIndex}
                                            pose={pose}
                                            comments={comments}
                                            view={() =>
                                                plateRef.current?.view()
                                            }
                                            onShow={showOnRobot}
                                        />
                                    )}
                                </Tabs.Panel>
                            )}
                            {isChecked && (
                                <>
                                    <Tabs.Panel
                                        value="problems"
                                        className={styles.list}
                                    >
                                        {report ? (
                                            <FindingsList
                                                findings={findings}
                                                accepted={accepted.filter(
                                                    ({ severity }) =>
                                                        severity !==
                                                        "consideration"
                                                )}
                                                blockCad={blockCad}
                                                guides={guides}
                                                appUrl={appUrl}
                                                empty={m.assemblyViewerNoProblems()}
                                                onShow={showFindings}
                                            />
                                        ) : (
                                            <Center p="md">
                                                <Loader />
                                            </Center>
                                        )}
                                    </Tabs.Panel>
                                    <Tabs.Panel
                                        value="guidance"
                                        className={styles.list}
                                    >
                                        {report ? (
                                            <FindingsList
                                                findings={guidance}
                                                accepted={accepted.filter(
                                                    ({ severity }) =>
                                                        severity ===
                                                        "consideration"
                                                )}
                                                off={off}
                                                blockCad={blockCad}
                                                guides={guides}
                                                appUrl={appUrl}
                                                empty={m.assemblyViewerNoGuidance()}
                                                onShow={showFindings}
                                            />
                                        ) : (
                                            <Center p="md">
                                                <Loader />
                                            </Center>
                                        )}
                                    </Tabs.Panel>
                                </>
                            )}
                            {comments && (
                                <Tabs.Panel
                                    value="comments"
                                    className={styles.list}
                                >
                                    <CommentsList
                                        store={comments}
                                        parts={parts}
                                        active={activeComment}
                                        isHighlighted={partsOf(
                                            parts,
                                            commentOf(activeComment)?.parts ??
                                                []
                                        ).every(({ id }) => selected.has(id))}
                                        onShow={showComment}
                                        onShowParts={(names) => {
                                            showParts(names);
                                            showDrawing();
                                        }}
                                        onMenu={openCommentMenu}
                                        menuItems={menuItems}
                                        versions={versions}
                                        hasFailed={hasStatusFailed}
                                    />
                                </Tabs.Panel>
                            )}
                            {section === "history" && (
                                <Tabs.Panel
                                    value="history"
                                    className={styles.list}
                                >
                                    {history?.list}
                                </Tabs.Panel>
                            )}
                        </Tabs>
                    </div>
                </div>
            }
            drawing={
                <div className={styles.canvas}>
                    <LoadingOverlay
                        visible={opening !== undefined}
                        // Most open before anyone would see it
                        transitionProps={{ enterDelay: 150 }}
                    />
                    {packs && come < packs.length && (
                        <Progress
                            value={(100 * come) / packs.length}
                            size="xs"
                            radius={0}
                            className={styles.progress}
                        />
                    )}
                    <ViewerMenu items={menuItems} className={styles.drawing}>
                        <AssemblyCanvas
                            ref={canvasRef}
                            scene={scene}
                            packs={packs}
                            shown={shown}
                            mouse={mouse}
                            guides={view}
                            onPick={pick}
                            onDoubleTap={zoomTo}
                            onMenu={openPartMenu}
                            onMove={setDraggedTo}
                            onPlaced={(moved) =>
                                playBarRef.current?.follow(moved)
                            }
                            onMeasure={measure}
                            ruler={isMeasuring ? ruler : undefined}
                            onTag={tag}
                            tags={
                                isMeasuring
                                    ? measuredTags
                                    : isCommenting || tagged.length
                                      ? tagged
                                      : activeTags
                            }
                            strokes={strokes}
                            onStroke={canComment ? pickStroke : undefined}
                            onDraw={(side, points) =>
                                setDraft(
                                    (before) =>
                                        before &&
                                        extended(
                                            before,
                                            side,
                                            points,
                                            linesOn(
                                                side,
                                                (
                                                    scene.wiring?.paths ?? []
                                                ).filter(
                                                    ({ id }) =>
                                                        id !==
                                                        before.replaces?.id
                                                )
                                            )
                                        )
                                )
                            }
                            pins={wheelPins ?? pins}
                            onPin={openPin}
                            onPinMenu={(id) => openCommentMenu(commentOf(id))}
                        />
                    </ViewerMenu>
                    <div className={styles.controls}>
                        <div className={styles.dock} ref={dockRef}>
                            {draft && (
                                <WireDrawBar
                                    points={draft.points.length}
                                    onUndo={() => setDraft(undone(draft))}
                                    onCancel={() => setDraft(undefined)}
                                    onDone={finishDrawing}
                                />
                            )}
                            {/* A phone has no room for both */}
                            {!draft && !(isPhone && isCommenting) && (
                                <Group
                                    gap="xs"
                                    wrap="wrap"
                                    className={styles.bar}
                                >
                                    {(playback || focus?.isRunning) && (
                                        <PlayBar
                                            // Another's slider starts from where that is
                                            key={`${only} ${focus?.moving?.movement.id ?? sequence?.name}`}
                                            ref={playBarRef}
                                            at={amountsNow}
                                            stops={playback?.stops}
                                            real={playback?.real}
                                            isShort={isNarrow}
                                            lifts={lifts}
                                            isPlaying={isPlaying}
                                            onPlay={(isOn) =>
                                                isOn ? play() : pause()
                                            }
                                            onSlide={(moved) =>
                                                canvasRef.current?.slideTo(
                                                    moved
                                                )
                                            }
                                            onSlid={slid}
                                        />
                                    )}
                                    {!isNarrow && (
                                        <PickSwitch
                                            picks={
                                                isMeasuring
                                                    ? measurePicks
                                                    : picks
                                            }
                                            onChange={
                                                isMeasuring
                                                    ? setMeasurePicks
                                                    : setPicks
                                            }
                                        />
                                    )}
                                    {canGhost && (
                                        <GhostSwitch
                                            hasGhosts={hasGhosts}
                                            onChange={setHasGhosts}
                                        />
                                    )}
                                    {hidden.size > 0 &&
                                        (isNarrow ? (
                                            <ActionIcon
                                                size="lg"
                                                variant="filled"
                                                color={primaryColor}
                                                onClick={showAll}
                                            >
                                                <EyeIcon
                                                    size={IconSize.MEDIUM}
                                                />
                                            </ActionIcon>
                                        ) : (
                                            <Button
                                                // As tall as the icons beside it
                                                size="compact-lg"
                                                fz="sm"
                                                flex="none"
                                                leftSection={
                                                    <EyeIcon
                                                        size={IconSize.SMALL}
                                                    />
                                                }
                                                onClick={showAll}
                                            >
                                                {m.assemblyViewerShowAll()}
                                            </Button>
                                        ))}
                                    {comments && !isCommenting && (
                                        <Tooltip
                                            label={m.assemblyViewerComment()}
                                        >
                                            <ActionIcon
                                                variant="default"
                                                size="lg"
                                                onClick={comment}
                                            >
                                                <ChatCircleIcon
                                                    size={IconSize.MEDIUM}
                                                />
                                            </ActionIcon>
                                        </Tooltip>
                                    )}
                                    {!isCommenting && (
                                        <Tooltip
                                            label={m.assemblyViewerMeasure()}
                                        >
                                            <ActionIcon
                                                variant={
                                                    isMeasuring
                                                        ? "filled"
                                                        : "default"
                                                }
                                                size="lg"
                                                onClick={() =>
                                                    setMeasuring(!isMeasuring)
                                                }
                                            >
                                                <RulerIcon
                                                    size={IconSize.MEDIUM}
                                                />
                                            </ActionIcon>
                                        </Tooltip>
                                    )}
                                    <ViewOptions
                                        view={view}
                                        onChange={setView}
                                        picks={
                                            !isNarrow
                                                ? undefined
                                                : isMeasuring
                                                  ? measurePicks
                                                  : picks
                                        }
                                        playing={
                                            isNarrow
                                                ? (playback ??
                                                  (focus?.isRunning
                                                      ? {}
                                                      : undefined))
                                                : undefined
                                        }
                                        onPicks={
                                            isMeasuring
                                                ? setMeasurePicks
                                                : setPicks
                                        }
                                        canShowLimits={
                                            scene.limits !== undefined
                                        }
                                        canShowComments={comments !== undefined}
                                    />
                                    {!isTouchscreen && (
                                        <MouseSettings
                                            mouse={mouse}
                                            onChange={setMouse}
                                        />
                                    )}
                                    <Tooltip label={m.assemblyViewerFit()}>
                                        <ActionIcon
                                            variant="default"
                                            size="lg"
                                            onClick={fit}
                                        >
                                            <CornersOutIcon
                                                size={IconSize.MEDIUM}
                                            />
                                        </ActionIcon>
                                    </Tooltip>
                                </Group>
                            )}
                            {isCommenting && (
                                <CommentWindow
                                    about={about}
                                    names={namesOf(parts, selected)}
                                    onRemove={(name) =>
                                        toggle(
                                            partsOf(parts, [name]).map(
                                                ({ id }) => id
                                            )
                                        )
                                    }
                                    onCapture={() =>
                                        canvasRef.current?.capture()
                                    }
                                    mouse={mouse}
                                    canPropose={comments?.canPropose ?? false}
                                    onSave={saveComment}
                                    onClose={stopCommenting}
                                    tagged={tagged}
                                    onUntag={tag}
                                    isTagging={isPickingGeometry}
                                    onTagging={(isOn) => {
                                        setIsTagging(isOn);
                                        if (!isOn) setPicks("part");
                                    }}
                                />
                            )}
                            {isMeasuring && (
                                <MeasureWindow
                                    things={measuring}
                                    units={units}
                                    onSpan={setRuler}
                                    onClose={() => setMeasuring(false)}
                                />
                            )}
                            {picked.length > 0 &&
                                !isMeasuring &&
                                !(isPhone && isCommenting) && (
                                    <PartDetails
                                        scene={scene}
                                        picked={picked}
                                        tagged={tagged}
                                        onPickAssembly={(assembly) =>
                                            select(partsInside(parts, assembly))
                                        }
                                        isHidden={isPickedHidden}
                                        onHide={() =>
                                            hide(
                                                picked.map(({ id }) => id),
                                                !isPickedHidden
                                            )
                                        }
                                        onIsolate={() =>
                                            isolate(picked.map(({ id }) => id))
                                        }
                                        onComment={comment}
                                        onPlay={playPart}
                                        menuItems={
                                            <PartMenuItems
                                                {...partMenuProps}
                                                assemblies={assembliesAround(
                                                    scene.assemblies,
                                                    picked.map(({ id }) => id)
                                                )}
                                                onReveal={reveal}
                                                onComment={comment}
                                            />
                                        }
                                        onClose={() => select([])}
                                    />
                                )}
                        </div>
                    </div>
                    {openPlate && (
                        <PlateDrawing
                            ref={plateRef}
                            scene={scene}
                            packs={packs}
                            reviewed={openPlate}
                            pose={pose}
                            tagged={review.draft.tagged}
                            onTag={comments && review.onTag}
                        />
                    )}
                </div>
            }
        />
    );
}

interface AssemblyOptionProps {
    label: string;
    /** Its ids, wherever it's in what's drawn. */
    ids: string[];
}

/** An assembly to open, highlighted while the pointer is on it. */
function AssemblyOption(props: AssemblyOptionProps): ReactNode {
    const { label, ids } = props;
    const hover = useHover();
    return (
        <Box flex={1} {...hover(ids)}>
            {label}
        </Box>
    );
}

/** Every part but these. */
function hiddenBut(
    { parts }: AssemblyScene,
    shown: ReadonlySet<string>
): ReadonlySet<string> {
    return new Set(parts.flatMap(({ id }) => (shown.has(id) ? [] : [id])));
}

function openOf(store: CommentStore | undefined): PlacedComment[] {
    return (store?.comments ?? []).filter(({ status }) => status === "open");
}

/** Whether a space is typed there, or presses what's there. */
function hasOwnSpace(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    if (target.closest("[role=dialog], [role=menu]")) return true;
    if (target instanceof HTMLInputElement) return target.type !== "radio";
    return target instanceof HTMLTextAreaElement || target.isContentEditable;
}
