import {
    ActionIcon,
    Badge,
    Button,
    Center,
    Group,
    Loader,
    LoadingOverlay,
    SegmentedControl,
    Select,
    Splitter,
    Stack,
    Tabs,
    Text,
    Title,
    Tooltip,
    useTree
} from "@mantine/core";
import {
    type SplitterPaneSize,
    useLocalStorage,
    useSessionStorage,
    useWindowEvent
} from "@mantine/hooks";
import { ChatCircleIcon, CornersOutIcon } from "@phosphor-icons/react";
import { type ReactNode, useMemo, useRef, useState } from "react";
import type { PlacedComment } from "../../../../../skill/src/assembly/comment.ts";
import type {
    Finding,
    Report
} from "../../../../../skill/src/assembly/report.ts";
import { massOf } from "../../../../../skill/src/assembly/scene-mass.ts";
import type {
    AssemblyDocument,
    AssemblyScene,
    PartCategory,
    SceneAssembly
} from "../../../../../skill/src/assembly/scene.ts";
import { STATUS_COLOR } from "../../../lib/status";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import type { Pin } from "../assembly-stage";
import { type CommentStore, namesOf, partsOf } from "../comments";
import { findingStatus } from "../finding-status";
import { formatMass } from "../format-mass";
import type { GuidesShown } from "../guides";
import {
    folderValue,
    type Instance,
    instanceTree,
    rowsWithin
} from "../instance-tree";
import { DEFAULT_MOUSE_CONTROLS } from "../mouse-controls";
import { AssemblyCanvas, type CanvasHandle } from "./assembly-canvas";
import styles from "./assembly-viewer.module.css";
import { type CommentDraft, CommentWindow } from "./comment-window";
import { CommentsList } from "./comments-list";
import { FindingsList } from "./findings-list";
import { InstanceList } from "./instance-list";
import { PartMenuItems, SpaceMenuItems } from "./menu-items";
import { MouseSettings } from "./mouse-settings";
import { PartDetails } from "./part-details";
import { ViewOptions } from "./view-options";
import { ViewerMenu } from "./viewer-menu";

interface AssemblyViewerProps {
    /** Give each assembly shown its own `key`, since what's picked is one's own. */
    scene: AssemblyScene;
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
    /** Said above the assembly, such as that its file is broken. */
    notice?: ReactNode;
}

const NONE: ReadonlySet<string> = new Set();
const DEFAULT_GUIDES: GuidesShown = { hasOrigin: true, hasLimits: false };

/** What the menu is open for: some parts, or none. */
interface MenuTarget {
    isOnPart: boolean;
    assembly?: SceneAssembly;
}

/** An assembly in 3D, with its instances and what the checks found. */
export function AssemblyViewer(props: AssemblyViewerProps): ReactNode {
    const { scene, report, isChecking = false, file, opening } = props;
    const { documents, onOpen, comments, notice } = props;
    const canvasRef = useRef<CanvasHandle>(null);
    const [chosenPose, setChosenPose] = useState(scene.poses[0]);
    const [selected, setSelected] = useState(NONE);
    const [hidden, setHidden] = useState(NONE);
    const [isGhosted, setIsGhosted] = useState(false);
    // Kept from one assembly to the next
    const [tab, setTab] = useSessionStorage<string | null>({
        key: "assembly-viewer-tab",
        defaultValue: "instances",
        getInitialValueInEffect: false
    });
    const [width, setWidth] = useLocalStorage<SplitterPaneSize>({
        key: "assembly-viewer-list-width",
        defaultValue: "24rem",
        getInitialValueInEffect: false
    });
    const [activeComment, setActiveComment] = useState<string>();
    /** What was last clicked, and where on it. */
    const [touched, setTouched] = useState<Pin>();
    const [isCommenting, setIsCommenting] = useState(false);
    const [menuTarget, setMenuTarget] = useState<MenuTarget>({
        isOnPart: false
    });
    const [chosenCategory, setChosenCategory] = useState<PartCategory>();
    const [mouse, setMouse] = useLocalStorage({
        key: "assembly-viewer-mouse",
        defaultValue: DEFAULT_MOUSE_CONTROLS
    });
    const [guides, setGuides] = useLocalStorage({
        key: "assembly-viewer-guides",
        defaultValue: DEFAULT_GUIDES,
        getInitialValueInEffect: false
    });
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
    const shown = useMemo(
        () => ({ pose, selected, hidden, isGhosted }),
        [pose, selected, hidden, isGhosted]
    );
    const { parts, units } = scene;
    const { count, grams, isPartial } = massOf(scene);
    const { findings = [], guidance = [], accepted = [] } = report ?? {};
    const picked = parts.filter((part) => selected.has(part.id));

    const select = (ids: Iterable<string>) => {
        setSelected(new Set(ids));
        setIsGhosted(false);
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
    const openMenu = (ids: string[], assembly?: SceneAssembly) => {
        setMenuTarget({ isOnPart: ids.length > 0, assembly });
        if (!ids.every((id) => selected.has(id))) select(ids);
    };
    /** The closest assembly around a part or folder. */
    const assemblyAround = (id: string) =>
        scene.assemblies
            .filter((each) => id.startsWith(`${each.id}/`))
            .sort((a, b) => b.id.length - a.id.length)
            .at(0);
    const openPartMenu = (id: string | undefined) =>
        openMenu(id ? [id] : [], id ? assemblyAround(id) : undefined);
    const openRowMenu = (row: Instance | undefined) =>
        openMenu(
            row?.parts ?? [],
            row && (row.assembly ?? assemblyAround(row.value))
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
    const showFindings = (findings: Finding[]) => {
        const [{ pose: findingPose }] = findings;
        const names = [...new Set(findings.flatMap(({ parts }) => parts))];
        const ids = partsOf(parts, names).map(({ id }) => id);
        select(ids);
        setIsGhosted(ids.length > 0);
        setHiddenParts(ids, false);
        setChosenPose(findingPose ?? scene.poses[0]);
        if (ids.length) canvasRef.current?.fit(new Set(ids));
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
            openOf(comments).flatMap((comment, i) =>
                comment.parts.length
                    ? [
                          {
                              key: comment.id,
                              part: comment.parts[0],
                              at: comment.pin,
                              content: i + 1,
                              onClick: () => {
                                  setTab("comments");
                                  setActiveComment(comment.id);
                              }
                          }
                      ]
                    : []
            ),
        [comments, setTab]
    );
    const showComment = (comment: PlacedComment | undefined) => {
        setActiveComment(comment?.id);
        if (!comment) return;
        const ids = partsOf(parts, comment.parts).map(({ id }) => id);
        select(ids);
        setHiddenParts(ids, false);
        // One on an assembly inside this has its own poses and axes
        if (comment.file !== file) return;
        if (comment.pose && scene.poses.includes(comment.pose)) {
            setChosenPose(comment.pose);
        }
        if (comment.view) canvasRef.current?.lookFrom(comment.view);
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
            view: draft.view ?? canvasRef.current?.view()
        });
        setIsCommenting(false);
        setTab("comments");
    };
    const hide = (ids: string[], isHidden: boolean) => {
        setHiddenParts(ids, isHidden);
        if (isHidden) select([]);
    };
    const isolate = () => {
        const others = parts.filter(({ id }) => !selected.has(id));
        setHidden(new Set(others.map(({ id }) => id)));
        canvasRef.current?.fit(selected);
    };

    const fit = () => canvasRef.current?.fit();
    const zoom = () => canvasRef.current?.fit(selected);
    const showAll = () => setHidden(NONE);
    const comment = comments && (() => setIsCommenting(true));
    const partMenuItems = (assembly?: SceneAssembly) => (
        <PartMenuItems
            parts={parts}
            picked={selected}
            hidden={hidden}
            assembly={assembly}
            onSelect={select}
            onHide={hide}
            onIsolate={isolate}
            onZoom={zoom}
            onOpen={onOpen}
            onComment={comment}
        />
    );
    const isPickedHidden = picked.every(({ id }) => hidden.has(id));
    const menuItems =
        menuTarget.isOnPart && selected.size > 0 ? (
            partMenuItems(menuTarget.assembly)
        ) : (
            <SpaceMenuItems
                onShowAll={hidden.size > 0 ? showAll : undefined}
                onClear={selected.size > 0 ? () => select([]) : undefined}
                onFit={fit}
                onComment={comment}
            />
        );

    const mass = formatMass(grams, units);
    return (
        <Splitter
            className={styles.viewer}
            onResizeEnd={(_, [listWidth]) => setWidth(listWidth)}
        >
            <Splitter.Pane
                defaultSize={width}
                min="10rem"
                max="50%"
                collapsible
            >
                <div className={styles.panel}>
                    <Stack gap="xs" p="sm">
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
                        {notice}
                    </Stack>
                    <Tabs
                        value={tab}
                        onChange={setTab}
                        className={styles.tabs}
                        classNames={{ tab: styles.tab }}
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
                                onOpen={onOpen}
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
                                    active={activeComment}
                                    onShow={showComment}
                                />
                            </Tabs.Panel>
                        )}
                    </Tabs>
                </div>
            </Splitter.Pane>
            <Splitter.Pane defaultSize={100}>
                <div className={styles.canvas}>
                    <LoadingOverlay
                        visible={opening !== undefined}
                        // Most open before anyone would see it
                        transitionProps={{ enterDelay: 150 }}
                    />
                    <ViewerMenu items={menuItems} className={styles.drawing}>
                        <AssemblyCanvas
                            ref={canvasRef}
                            scene={scene}
                            shown={shown}
                            mouse={mouse}
                            guides={guides}
                            onPick={pick}
                            onMenu={openPartMenu}
                            pins={pins}
                        />
                    </ViewerMenu>
                    {isCommenting && (
                        <CommentWindow
                            names={namesOf(parts, selected)}
                            onRemove={(name) =>
                                toggle(
                                    partsOf(parts, [name]).map(({ id }) => id)
                                )
                            }
                            onCapture={() => canvasRef.current?.capture()}
                            mouse={mouse}
                            onSave={saveComment}
                            onClose={() => setIsCommenting(false)}
                        />
                    )}
                    {picked.length > 0 && (
                        <PartDetails
                            scene={scene}
                            picked={picked}
                            onPickAssembly={({ id }) =>
                                select(
                                    parts
                                        .filter((part) =>
                                            part.id.startsWith(`${id}/`)
                                        )
                                        .map((part) => part.id)
                                )
                            }
                            isHidden={isPickedHidden}
                            onHide={() =>
                                hide(
                                    picked.map(({ id }) => id),
                                    !isPickedHidden
                                )
                            }
                            onComment={comment}
                            menuItems={partMenuItems(
                                assemblyAround(picked[0].id)
                            )}
                            onClose={() => select([])}
                        />
                    )}
                    <div className={styles.controls}>
                        {scene.poses.length > 1 && (
                            <SegmentedControl
                                top={0}
                                left={0}
                                value={pose}
                                onChange={setChosenPose}
                                data={scene.poses.map((value) => ({
                                    value,
                                    label:
                                        value === "start"
                                            ? m.assemblyViewerPoseStart()
                                            : value
                                }))}
                            />
                        )}
                        <Group bottom={0} right={0} gap="xs">
                            {hidden.size > 0 && (
                                <Button size="compact-sm" onClick={showAll}>
                                    {m.assemblyViewerShowAll()}
                                </Button>
                            )}
                            {comments && !isCommenting && (
                                <Tooltip label={m.assemblyViewerComment()}>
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
                            <ViewOptions
                                guides={guides}
                                onChange={setGuides}
                                canShowLimits={scene.limits !== undefined}
                            />
                            <MouseSettings mouse={mouse} onChange={setMouse} />
                            <Tooltip label={m.assemblyViewerFit()}>
                                <ActionIcon
                                    variant="default"
                                    size="lg"
                                    onClick={fit}
                                >
                                    <CornersOutIcon size={IconSize.MEDIUM} />
                                </ActionIcon>
                            </Tooltip>
                        </Group>
                    </div>
                </div>
            </Splitter.Pane>
        </Splitter>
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
