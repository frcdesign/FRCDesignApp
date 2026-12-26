import {
    ActionIcon,
    Badge,
    Button,
    Card,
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
    useSessionStorage
} from "@mantine/hooks";
import { ChatCircleIcon, CornersOutIcon } from "@phosphor-icons/react";
import { type ReactNode, useMemo, useRef, useState } from "react";
import type { PlacedComment } from "../../../../../skill/src/assembly/comment.ts";
import type {
    Finding,
    Report
} from "../../../../../skill/src/assembly/report.ts";
import type {
    AssemblyDocument,
    AssemblyScene,
    PartCategory
} from "../../../../../skill/src/assembly/scene.ts";
import { STATUS_COLOR } from "../../../lib/status";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import type { Pin } from "../assembly-stage";
import { type CommentStore, namesOf, partsOf, type Stroke } from "../comments";
import { findingStatus } from "../finding-status";
import { formatMass, massOf } from "../format-mass";
import { instanceTree, rowsWithin } from "../instance-tree";
import { DEFAULT_MOUSE_CONTROLS } from "../mouse-controls";
import { AssemblyCanvas, type CanvasHandle } from "./assembly-canvas";
import styles from "./assembly-viewer.module.css";
import { CommentEditor } from "./comment-editor";
import { CommentsList } from "./comments-list";
import { DrawingLayer } from "./drawing-layer";
import { FindingsList } from "./findings-list";
import { InstanceList } from "./instance-list";
import { MouseSettings } from "./mouse-settings";
import { PartDetails } from "./part-details";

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
    /** The comment being written, by the lines drawn for it. */
    const [draft, setDraft] = useState<Stroke[]>();
    const [isDrawing, setIsDrawing] = useState(false);
    const [chosenCategory, setChosenCategory] = useState<PartCategory>();
    const [mouse, setMouse] = useLocalStorage({
        key: "assembly-viewer-mouse",
        defaultValue: DEFAULT_MOUSE_CONTROLS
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
    const { grams, isPartial } = massOf(scene);
    const findings = report?.findings ?? [];
    const picked = parts.filter((part) => selected.has(part.id));

    const select = (ids: string[], isAdding = false) => {
        const isAlready = ids.every((id) => selected.has(id));
        const others = [...selected].filter((id) => !ids.includes(id));
        setSelected(
            new Set([
                ...(isAdding ? others : []),
                ...(isAdding && isAlready ? [] : ids)
            ])
        );
        setIsGhosted(false);
    };
    const pick = (id: string | undefined, isAdding: boolean, at: Pin["at"]) => {
        if (id) {
            setTouched({ part: id, at });
            select([id], isAdding);
            tree.scrollTo(id);
        } else if (!isAdding) select([]);
    };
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
            tree.setExpandedState(
                Object.fromEntries(scene.assemblies.map(({ id }) => [id, true]))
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
    const draw = (stroke: Stroke) => {
        setDraft([...(draft ?? []), stroke]);
        const circled = canvasRef.current?.partsUnder(stroke) ?? [];
        if (circled.length && !selected.has(touched?.part ?? "")) {
            setTouched({ part: circled[0] });
        }
        select([...new Set([...selected, ...circled])]);
    };
    const closeDraft = () => {
        setDraft(undefined);
        setIsDrawing(false);
    };
    const saveComment = async (text: string) => {
        const names = namesOf(parts, selected);
        const isPinned = touched && names.includes(touched.part);
        await comments?.add({
            text,
            // Its pin is on the first
            parts: isPinned
                ? [
                      touched.part,
                      ...names.filter((name) => name !== touched.part)
                  ]
                : names,
            pin: isPinned ? touched.at : undefined,
            pose,
            view: canvasRef.current?.view(),
            picture: draft?.length
                ? canvasRef.current?.picture(draft)
                : undefined
        });
        closeDraft();
        setTab("comments");
    };
    const hide = () => {
        setHiddenParts([...selected], true);
        select([]);
    };
    const isolate = () => {
        const others = parts.filter(({ id }) => !selected.has(id));
        setHidden(new Set(others.map(({ id }) => id)));
        canvasRef.current?.fit(selected);
    };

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
                                {m.assemblyViewerPartCount({
                                    count: parts.length
                                })}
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
                                onSelect={select}
                                onHide={setHiddenParts}
                                onOpen={onOpen}
                            />
                        </Tabs.Panel>
                        <Tabs.Panel value="problems" className={styles.list}>
                            {report ? (
                                <FindingsList
                                    report={report}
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
                    <AssemblyCanvas
                        ref={canvasRef}
                        scene={scene}
                        shown={shown}
                        mouse={mouse}
                        onPick={pick}
                        pins={pins}
                    />
                    {(isDrawing || (draft?.length ?? 0) > 0) && (
                        <DrawingLayer strokes={draft ?? []} onDraw={draw} />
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
                        {draft && (
                            <Card
                                bottom={0}
                                left={0}
                                w="min(24rem, calc(100% - 7rem))"
                                padding="sm"
                                shadow="md"
                            >
                                <CommentEditor
                                    names={namesOf(parts, selected)}
                                    onRemove={(name) =>
                                        select(
                                            partsOf(parts, [name]).map(
                                                ({ id }) => id
                                            ),
                                            true
                                        )
                                    }
                                    isDrawing={isDrawing}
                                    onDrawing={setIsDrawing}
                                    onUndo={
                                        draft.length
                                            ? () => setDraft(draft.slice(0, -1))
                                            : undefined
                                    }
                                    onSave={saveComment}
                                    onCancel={closeDraft}
                                />
                            </Card>
                        )}
                        {picked.length > 0 && !draft && (
                            <Card
                                bottom={0}
                                left={0}
                                maw="min(24rem, calc(100% - 7rem))"
                                padding="sm"
                                shadow="md"
                            >
                                <PartDetails scene={scene} picked={picked} />
                                <Group gap="xs" mt="xs">
                                    <Button size="compact-sm" onClick={isolate}>
                                        {m.assemblyViewerIsolate()}
                                    </Button>
                                    <Button size="compact-sm" onClick={hide}>
                                        {m.assemblyViewerHide()}
                                    </Button>
                                    {comments && (
                                        <Button
                                            size="compact-sm"
                                            onClick={() => setDraft([])}
                                        >
                                            {m.assemblyViewerComment()}
                                        </Button>
                                    )}
                                </Group>
                            </Card>
                        )}
                        <Group bottom={0} right={0} gap="xs">
                            {hidden.size > 0 && (
                                <Button
                                    size="compact-sm"
                                    onClick={() => setHidden(NONE)}
                                >
                                    {m.assemblyViewerShowAll()}
                                </Button>
                            )}
                            {comments && !draft && (
                                <Tooltip label={m.assemblyViewerComment()}>
                                    <ActionIcon
                                        variant="default"
                                        size="lg"
                                        onClick={() => setDraft([])}
                                    >
                                        <ChatCircleIcon
                                            size={IconSize.MEDIUM}
                                        />
                                    </ActionIcon>
                                </Tooltip>
                            )}
                            <MouseSettings mouse={mouse} onChange={setMouse} />
                            <Tooltip label={m.assemblyViewerFit()}>
                                <ActionIcon
                                    variant="default"
                                    size="lg"
                                    onClick={() => canvasRef.current?.fit()}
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
