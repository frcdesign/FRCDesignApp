import {
    ActionIcon,
    Badge,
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
    useTree
} from "@mantine/core";
import {
    useLocalStorage,
    useSessionStorage,
    useWindowEvent
} from "@mantine/hooks";
import {
    ChatCircleIcon,
    ClockCounterClockwiseIcon,
    CornersOutIcon,
    RulerIcon
} from "@phosphor-icons/react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import type {
    CommentView,
    PlacedComment
} from "../../../../../skill/src/assembly/comment.ts";
import {
    labelOf,
    type Finding,
    type Report
} from "../../../../../skill/src/assembly/report.ts";
import type { Vec3 } from "../../../../../skill/src/assembly/frames.ts";
import { madeDialog } from "../made-dialog";
import { massOf } from "../../../../../skill/src/assembly/scene-mass.ts";
import type {
    AssemblyDocument,
    AssemblyScene,
    PartCategory,
    SceneAssembly
} from "../../../../../skill/src/assembly/scene.ts";
import { useIsNarrow, useIsPhone, useIsTouchscreen } from "../../../lib/layout";
import { showErrorToast } from "../../../lib/notifications";
import { STATUS_COLOR } from "../../../lib/status";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import type { Moved, Packs, Pin } from "../assembly-stage";
import { assembliesAround, partsInside } from "../assemblies-around";
import { type CommentStore, isGone, namesOf, partsOf } from "../comments";
import { findingStatus } from "../finding-status";
import { formatMass } from "../format-mass";
import {
    folderValue,
    type Instance,
    instanceTree,
    rowsWithin
} from "../instance-tree";
import { type PartEditor, placeOf } from "../part-editor";
import { useMouseControls } from "../use-mouse-controls";
import { AssemblyCanvas, type CanvasHandle } from "./assembly-canvas";
import styles from "./assembly-viewer.module.css";
import { type CommentDraft, CommentWindow } from "./comment-window";
import { CommentsList } from "./comments-list";
import { FindingsList } from "./findings-list";
import { InstanceList } from "./instance-list";
import { PartMenuItems, SpaceMenuItems, StatusMenuItem } from "./menu-items";
import { MeasureWindow } from "./measure-window";
import { MouseSettings } from "./mouse-settings";
import { ParametersWindow } from "./parameters-window";
import { PartDetails } from "./part-details";
import { PosePicker } from "./pose-picker";
import { ViewOptions, type ViewShown } from "./view-options";
import { ViewerLayout } from "./viewer-layout";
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
    /** The one that's on its way instead. */
    opening?: string;
    /** The top assembly, then each inside it. */
    documents: AssemblyDocument[];
    onOpen: (file: string) => void;
    /** None where comments can't be kept. */
    comments?: CommentStore;
    /** None where there's nothing to compare it with. */
    versions?: VersionsShown;
    /** None for whoever can only look. */
    editor?: PartEditor;
    /** Where proven methods are listed, for guidance to link to. */
    provenUrl?: string;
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
const NOWHERE: readonly Vec3[] = [];
const DEFAULT_VIEW: ViewShown = {
    hasOrigin: true,
    hasLimits: false,
    hasComments: true
};

/** What the menu is open for: some parts, a comment and any parts of its, or nothing. */
interface MenuTarget {
    isOnPart: boolean;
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
    const { scene, report, isChecking = false, file, opening } = props;
    const { packs, documents, onOpen, comments, versions, notice } = props;
    const { editor, provenUrl } = props;
    const isNarrow = useIsNarrow();
    const isPhone = useIsPhone();
    const isTouchscreen = useIsTouchscreen();
    const canvasRef = useRef<CanvasHandle>(null);
    const dockRef = useRef<HTMLDivElement>(null);
    const [chosenPose, setChosenPose] = useState(scene.poses[0]);
    const [draggedTo, setDraggedTo] = useState<Moved>();
    const [selected, setSelected] = useState(NONE);
    const [hidden, setHidden] = useState(NONE);
    const [isGhosted, setIsGhosted] = useState(false);
    // Kept from one assembly to the next
    const [tab, setTab] = useSessionStorage<string | null>({
        key: "assembly-viewer-tab",
        defaultValue: "instances",
        getInitialValueInEffect: false
    });
    const [activeComment, setActiveComment] = useState<string>();
    /** What was last clicked, and where on it. */
    const [touched, setTouched] = useState<Pin>();
    const [isCommenting, setIsCommenting] = useState(false);
    const [isMeasuring, setIsMeasuring] = useState(false);
    const [isShowingParameters, setIsShowingParameters] = useState(false);
    /** Its ends, for as long as nothing they're on has moved. */
    const [measured, setMeasured] = useState({
        scene,
        pose: "",
        ends: NOWHERE
    });
    const [menuTarget, setMenuTarget] = useState<MenuTarget>({
        isOnPart: false,
        assemblies: []
    });
    const [look, setLook] = useState<Look>();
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

    // A saved file can lose the pose being shown
    const pose = scene.poses.includes(chosenPose) ? chosenPose : scene.poses[0];
    const moved = scene.motion && draggedTo;
    const shown = useMemo(
        () => ({
            pose,
            moved,
            selected,
            hidden,
            isGhosted,
            isFixed: isMeasuring,
            isMeasuring
        }),
        [pose, moved, selected, hidden, isGhosted, isMeasuring]
    );
    const { parts, units } = scene;
    const { count, grams, isPartial } = massOf(scene);
    const {
        findings = [],
        guidance = [],
        accepted = [],
        off,
        guides
    } = report ?? {};
    const picked = parts.filter((part) => selected.has(part.id));
    const isOneModel = new Set(picked.map(({ model }) => model)).size === 1;
    const model = isOneModel ? scene.models[picked[0].model] : undefined;
    // What's being edited is shown as it would be, and its dialog says what it is
    const savedScene = editor?.saved ?? scene;
    const savedPart =
        isOneModel && savedScene.parts.find(({ id }) => id === picked[0].id);
    const savedModel = savedPart && savedScene.models[savedPart.model];
    const made = useMemo(
        () =>
            savedPart && savedModel
                ? madeDialog(savedScene, savedModel, labelOf(savedPart.entry))
                : undefined,
        [savedScene, savedPart, savedModel]
    );
    const isOneEntry = new Set(picked.map(({ entry }) => entry)).size === 1;
    const partEditor = isOneEntry ? editor : undefined;
    const ends =
        isMeasuring && measured.scene === scene && measured.pose === pose
            ? measured.ends
            : NOWHERE;

    const showPose = (value: string) => {
        setChosenPose(value);
        setDraggedTo(undefined);
    };
    const select = (ids: Iterable<string>) => {
        const chosen = new Set(ids);
        setSelected(chosen);
        setIsGhosted(false);
        if (isShowingParameters) editor?.preview(undefined);
        if (chosen.size === 0) setIsShowingParameters(false);
    };
    const toggle = (ids: string[]) => {
        const others = [...selected].filter((id) => !ids.includes(id));
        const isAlready = ids.every((id) => selected.has(id));
        select(isAlready ? others : [...others, ...ids]);
    };
    const pick = (id: string | undefined, at: Pin["at"]) => {
        if (!id) {
            select([]);
            return;
        }
        if (!selected.has(id)) setTouched({ part: id, at });
        toggle([id]);
        tree.scrollTo(id);
    };
    /** Gets the menu ready for some parts, which it's then for along with any picked with them. */
    const openMenu = (ids: string[], assemblies: SceneAssembly[]) => {
        setMenuTarget({ isOnPart: ids.length > 0, assemblies });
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
                : []
        );
    useWindowEvent("keydown", (event) => {
        if (event.key !== " " || hasOwnSpace(event.target)) return;
        event.preventDefault();
        select([]);
    });
    const setHiddenParts = (ids: string[], isHidden: boolean) => {
        const others = [...hidden].filter((id) => !ids.includes(id));
        setHidden(new Set(isHidden ? [...others, ...ids] : others));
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
    const showFindings = (findings: Finding[]) => {
        const [{ pose: findingPose }] = findings;
        showPose(findingPose ?? scene.poses[0]);
        showParts([...new Set(findings.flatMap(({ parts }) => parts))]);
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
            openOf(comments).flatMap((comment, i) => {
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
        [comments, parts, view.hasComments]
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
            setChosenPose(comment.pose);
            setDraggedTo(comment.moved);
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
    const openPin = (id: string) => {
        const comment = commentOf(id);
        if (!comment) return;
        setTab("comments");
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
        try {
            await comments?.reply(comment, { status });
        } catch (error) {
            console.error(error);
            showErrorToast(m.assemblyViewerCommentFailed());
        }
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
            pose: draft.pose ?? pose,
            moved: draft.pose ? draft.moved : moved,
            view: draft.view ?? canvasRef.current?.view()
        });
        setIsCommenting(false);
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
    const showAll = () => setHidden(NONE);
    const setMeasuring = (isOn: boolean) => {
        setIsMeasuring(isOn);
        setMeasured({ scene, pose, ends: NOWHERE });
    };
    // A third starts again
    const measure = (at: Vec3) =>
        setMeasured({
            scene,
            pose,
            ends: ends.length === 1 ? [...ends, at] : [at]
        });
    const comment =
        comments &&
        (() => {
            setMeasuring(false);
            setIsCommenting(true);
        });
    const editedPlace = picked.length
        ? placeOf(savedScene, file, picked[0])
        : { file, entry: "" };
    const showParameters = () => {
        setMeasuring(false);
        setIsShowingParameters(true);
        partEditor?.start(editedPlace);
    };
    const closeParameters = () => {
        setIsShowingParameters(false);
        editor?.preview(undefined);
    };
    const hasParametersOpen =
        isShowingParameters &&
        !isMeasuring &&
        !(isPhone && isCommenting) &&
        made !== undefined;
    const partMenuItems = (
        assemblies: SceneAssembly[],
        onComment: (() => void) | undefined
    ) => (
        <PartMenuItems
            parts={parts}
            picked={selected}
            hidden={hidden}
            assemblies={assemblies}
            onSelect={select}
            onHide={hide}
            onIsolate={isolate}
            onZoom={zoom}
            onShowParameters={made && showParameters}
            canEdit={partEditor !== undefined}
            onComment={onComment}
        />
    );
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
                {isForParts &&
                    partMenuItems(
                        menuTarget.assemblies,
                        menuComment ? undefined : comment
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

    const mass = formatMass(grams, units);
    const come = packs?.filter((pack) => pack !== undefined).length ?? 0;
    return (
        <ViewerLayout
            list={
                <div className={styles.panel}>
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
                            />
                        ) : (
                            <Title order={4}>{scene.name}</Title>
                        )}
                        <Group gap="md">
                            <Text c={StatusColor.DIMMED}>
                                {m.assemblyViewerPartCount({ count })}
                            </Text>
                            <Text c={StatusColor.DIMMED}>
                                {isPartial
                                    ? m.assemblyViewerMassAtLeast({ mass })
                                    : mass}
                            </Text>
                        </Group>
                    </Group>
                    {notice && (
                        <Box px="sm" pb="sm">
                            {notice}
                        </Box>
                    )}
                    <Tabs
                        value={tab}
                        onChange={setTab}
                        className={styles.tabs}
                        classNames={{
                            tab: styles.tab,
                            tabSection: styles.tabSection
                        }}
                    >
                        <Tabs.List grow>
                            <Tabs.Tab value="instances">
                                {m.assemblyViewerInstances()}
                            </Tabs.Tab>
                            <Tabs.Tab
                                value="problems"
                                rightSection={
                                    isChecking ? (
                                        <Loader size="xs" />
                                    ) : (
                                        findings.length > 0 && (
                                            <Badge
                                                miw="fit-content"
                                                size={
                                                    isPhone ? "xs" : undefined
                                                }
                                                color={
                                                    STATUS_COLOR[
                                                        // The worst is first
                                                        findingStatus(
                                                            findings[0]
                                                        )
                                                    ]
                                                }
                                            >
                                                {findings.length}
                                            </Badge>
                                        )
                                    )
                                }
                            >
                                {m.assemblyViewerProblems()}
                            </Tabs.Tab>
                            <Tabs.Tab
                                value="guidance"
                                rightSection={
                                    guidance.length > 0 && (
                                        <Badge
                                            color={StatusColor.INFO}
                                            miw="fit-content"
                                            size={isPhone ? "xs" : undefined}
                                        >
                                            {guidance.length}
                                        </Badge>
                                    )
                                }
                            >
                                {m.assemblyViewerGuidance()}
                            </Tabs.Tab>
                            {comments && (
                                <Tabs.Tab
                                    value="comments"
                                    rightSection={
                                        openOf(comments).length > 0 && (
                                            <Badge
                                                color={StatusColor.INFO}
                                                miw="fit-content"
                                                size={
                                                    isPhone ? "xs" : undefined
                                                }
                                            >
                                                {openOf(comments).length}
                                            </Badge>
                                        )
                                    }
                                >
                                    {m.assemblyViewerComments()}
                                </Tabs.Tab>
                            )}
                        </Tabs.List>
                        <Tabs.Panel value="instances" className={styles.list}>
                            <InstanceList
                                instances={instances}
                                parts={parts}
                                category={category}
                                onCategory={showCategory}
                                store={tree}
                                hidden={hidden}
                                onToggle={toggle}
                                onHide={hide}
                                onMenu={openRowMenu}
                                menuItems={menuItems}
                                onIsolate={isolate}
                            />
                        </Tabs.Panel>
                        <Tabs.Panel value="problems" className={styles.list}>
                            {report ? (
                                <FindingsList
                                    findings={findings}
                                    accepted={accepted.filter(
                                        ({ severity }) =>
                                            severity !== "consideration"
                                    )}
                                    guides={guides}
                                    provenUrl={provenUrl}
                                    empty={m.assemblyViewerNoProblems()}
                                    onShow={showFindings}
                                />
                            ) : (
                                <Center p="md">
                                    <Loader />
                                </Center>
                            )}
                        </Tabs.Panel>
                        <Tabs.Panel value="guidance" className={styles.list}>
                            {report ? (
                                <FindingsList
                                    findings={guidance}
                                    accepted={accepted.filter(
                                        ({ severity }) =>
                                            severity === "consideration"
                                    )}
                                    off={off}
                                    guides={guides}
                                    provenUrl={provenUrl}
                                    empty={m.assemblyViewerNoGuidance()}
                                    onShow={showFindings}
                                />
                            ) : (
                                <Center p="md">
                                    <Loader />
                                </Center>
                            )}
                        </Tabs.Panel>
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
                                        commentOf(activeComment)?.parts ?? []
                                    ).every(({ id }) => selected.has(id))}
                                    onShow={showComment}
                                    onShowParts={showParts}
                                    onMenu={openCommentMenu}
                                    menuItems={menuItems}
                                    versions={versions}
                                />
                            </Tabs.Panel>
                        )}
                    </Tabs>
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
                            onMeasure={measure}
                            ruler={ends}
                            pins={pins}
                            onPin={openPin}
                            onPinMenu={(id) => openCommentMenu(commentOf(id))}
                        />
                    </ViewerMenu>
                    <div className={styles.controls}>
                        <PosePicker
                            poses={scene.poses}
                            pose={moved ? undefined : pose}
                            onChange={showPose}
                        />
                        <div className={styles.dock} ref={dockRef}>
                            {/* A phone has no room for both */}
                            {!(isPhone && isCommenting) && (
                                <Group gap="xs">
                                    {hidden.size > 0 && (
                                        <Button
                                            // As tall as the icons beside it
                                            size="compact-lg"
                                            fz="sm"
                                            onClick={showAll}
                                        >
                                            {m.assemblyViewerShowAll()}
                                        </Button>
                                    )}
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
                                    {versions && (
                                        <Tooltip
                                            label={m.assemblyViewerCompare()}
                                        >
                                            <ActionIcon
                                                variant="default"
                                                size="lg"
                                                onClick={() =>
                                                    versions.onCompare(
                                                        versions.version - 1
                                                    )
                                                }
                                            >
                                                <ClockCounterClockwiseIcon
                                                    size={IconSize.MEDIUM}
                                                />
                                            </ActionIcon>
                                        </Tooltip>
                                    )}
                                    <ViewOptions
                                        view={view}
                                        onChange={setView}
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
                                    onClose={() => setIsCommenting(false)}
                                />
                            )}
                            {isMeasuring && (
                                <MeasureWindow
                                    ends={ends}
                                    units={units}
                                    onClose={() => setMeasuring(false)}
                                />
                            )}
                            {hasParametersOpen && (
                                <ParametersWindow
                                    // One part's choices aren't another's
                                    key={picked[0].entry}
                                    name={model!.name}
                                    dialog={made.dialog}
                                    made={made.settings}
                                    units={units}
                                    mounts={
                                        savedPart ? savedPart.on : undefined
                                    }
                                    editing={
                                        partEditor && {
                                            ...partEditor,
                                            onChange: (set) =>
                                                partEditor.preview(
                                                    set && {
                                                        ...editedPlace,
                                                        set
                                                    }
                                                ),
                                            onSave: (set) =>
                                                partEditor.save({
                                                    ...editedPlace,
                                                    set
                                                })
                                        }
                                    }
                                    onClose={closeParameters}
                                    onSaved={() =>
                                        setIsShowingParameters(false)
                                    }
                                />
                            )}
                            {picked.length > 0 &&
                                !isMeasuring &&
                                !(isPhone && hasParametersOpen) &&
                                !(isPhone && isCommenting) && (
                                    <PartDetails
                                        scene={scene}
                                        picked={picked}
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
                                        menuItems={partMenuItems(
                                            assembliesAround(
                                                scene.assemblies,
                                                picked.map(({ id }) => id)
                                            ),
                                            comment
                                        )}
                                        onClose={() => select([])}
                                    />
                                )}
                        </div>
                    </div>
                </div>
            }
        />
    );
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
