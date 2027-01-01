import {
    Button,
    Card,
    Center,
    CloseButton,
    ColorSwatch,
    Divider,
    Group,
    LoadingOverlay,
    NavLink,
    ScrollArea,
    SegmentedControl,
    Select,
    Stack,
    Text,
    Title,
    useMantineTheme
} from "@mantine/core";
import {
    ArrowCounterClockwiseIcon,
    ArrowRightIcon,
    CaretLeftIcon,
    CaretRightIcon,
    CornersOutIcon
} from "@phosphor-icons/react";
import { type ReactNode, useMemo, useRef, useState } from "react";
import type {
    DesignOut,
    DesignVersion
} from "@backend/features/aster/contract";
import {
    type ChangeKind,
    groupMove,
    KINDS
} from "../../../../../skill/src/assembly/diff.ts";
import { labelOf } from "../../../../../skill/src/assembly/report.ts";
import { massOf } from "../../../../../skill/src/assembly/scene-mass.ts";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import { PageError, PageLoading } from "../../../components/app-notice";
import { Callout } from "../../../components/callout";
import { Status } from "../../../lib/status";
import {
    FILLED_SHADE,
    FontWeight,
    IconSize,
    StatusColor
} from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import styles from "../../assemblies/components/assembly-viewer.module.css";
import {
    AssemblyCanvas,
    type CanvasHandle
} from "../../assemblies/components/assembly-canvas";
import { CommentFailed } from "../../assemblies/components/comment-failed";
import { Thread } from "../../assemblies/components/comments-list";
import { PosePicker } from "../../assemblies/components/pose-picker";
import { ViewerLayout } from "../../assemblies/components/viewer-layout";
import { formatLength } from "../../assemblies/format-length";
import { formatMass } from "../../assemblies/format-mass";
import { HoverContext, Hovering, useHover } from "../../assemblies/hovering";
import { useMouseControls } from "../../assemblies/use-mouse-controls";
import {
    CHANGE_COLOR,
    type Compared,
    type ComparedGroup,
    compareScenes
} from "../compare-scene";
import {
    useComparedQuery,
    usePackQueries,
    useRestoreVersionMutation,
    useSceneQuery,
    useSendCommentMutation,
    useVersionsQuery
} from "../queries";
import { useSeenAiChanges } from "../use-ai-changes";
import { useHostedComments } from "../use-hosted-comments";
import { versionLabel } from "../version-label";

interface CompareVersionsProps {
    design: DesignOut;
    link: string | undefined;
    /** The older one's number, or the nearest before it if that's deleted. */
    from: number;
    /** The newer one's; the newest without. */
    to?: number;
    onClose: () => void;
    /** Shows some of the robot's parts as it is now. */
    onShowParts: (names: string[]) => void;
}

/** What changed between two of a robot's versions. */
export function CompareVersions(props: CompareVersionsProps): ReactNode {
    const { design, onClose } = props;
    const { data, isError, error } = useVersionsQuery(design.id);
    useSeenAiChanges(design.id);
    if (isError) {
        return (
            <PageError
                title={m.asterVersionsFailed()}
                error={error}
                action={<Button onClick={onClose}>{m.asterBack()}</Button>}
            />
        );
    }
    if (!data) return <PageLoading title={m.asterVersionsLoading()} />;
    return <Comparison {...props} versions={data.versions} />;
}

interface ComparisonProps extends CompareVersionsProps {
    /** At least one, the newest first. */
    versions: DesignVersion[];
}

function Comparison(props: ComparisonProps): ReactNode {
    const { design, link, versions, from, to, onClose, onShowParts } = props;
    const { id: designId } = design;
    const [newer, setNewer] = useState(
        () =>
            (versions.find(({ number }) => number === to) ?? versions[0]).number
    );
    const [older, setOlder] = useState(
        () =>
            (versions.find(({ number }) => number <= from) ?? versions.at(-1)!)
                .number
    );
    const comparedQuery = useComparedQuery(designId, older, newer);
    const options = versions.map((version) => ({
        value: String(version.number),
        label: m.asterVersionDated({
            name: versionLabel(version),
            date: new Date(version.at).toLocaleString(undefined, {
                dateStyle: "medium",
                timeStyle: "short"
            })
        })
    }));
    const note = comparedQuery.data?.to.note;
    const at = versions.findIndex(({ number }) => number === newer);
    const isOneStep = versions.at(at + 1)?.number === older;
    /** Goes to what one version changed. */
    const step = (to: number) => {
        setNewer(versions[to].number);
        setOlder(versions[to + 1].number);
    };
    return (
        <Changes
            designId={designId}
            link={link}
            title={m.asterCompare()}
            comparedQuery={comparedQuery}
            onClose={onClose}
        >
            <Select
                label={m.asterCompareFrom()}
                value={String(older)}
                onChange={(value) => value !== null && setOlder(Number(value))}
                data={options}
                allowDeselect={false}
            />
            <Select
                label={m.asterCompareTo()}
                value={String(newer)}
                onChange={(value) => value !== null && setNewer(Number(value))}
                data={options}
                allowDeselect={false}
            />
            {isOneStep && versions.length > 2 && (
                <Group gap="xs" grow>
                    <Button
                        size="compact-sm"
                        variant="default"
                        leftSection={<CaretLeftIcon />}
                        disabled={at + 2 >= versions.length}
                        onClick={() => step(at + 1)}
                    >
                        {m.asterCompareOlder()}
                    </Button>
                    <Button
                        size="compact-sm"
                        variant="default"
                        rightSection={<CaretRightIcon />}
                        disabled={at === 0}
                        onClick={() => step(at - 1)}
                    >
                        {m.asterCompareNewer()}
                    </Button>
                </Group>
            )}
            {note && <Note text={note} />}
            {isOneStep && (
                <AnsweredComments
                    design={design}
                    link={link}
                    version={versions[at]}
                    before={older}
                    isNewest={at === 0}
                    onUndone={onClose}
                    onShowParts={onShowParts}
                />
            )}
        </Changes>
    );
}

interface AnsweredCommentsProps extends Pick<
    CompareVersionsProps,
    "design" | "link" | "onShowParts"
> {
    version: DesignVersion;
    /** The number of the version before it. */
    before: number;
    isNewest: boolean;
    onUndone: () => void;
}

/** What a version was made for, to say whether it's right, and a way to take it back. */
function AnsweredComments(props: AnsweredCommentsProps): ReactNode {
    const { design, link, version, before, isNewest } = props;
    const { onUndone, onShowParts } = props;
    const sceneQuery = useSceneQuery(design.id, link, design.documents[0]);
    const store = useHostedComments(design, sceneQuery.data);
    const restoreMutation = useRestoreVersionMutation(design.id);
    const sendMutation = useSendCommentMutation(design.id);
    const [hasFailed, setHasFailed] = useState(false);
    const isPending = restoreMutation.isPending || sendMutation.isPending;
    const comments =
        store?.comments.filter(({ id }) => version.comments?.includes(id)) ??
        [];
    const undo = async () => {
        try {
            await restoreMutation.mutateAsync(before);
        } catch {
            // Its mutation says so
            return;
        }
        try {
            for (const { id, status } of comments) {
                if (status === "open") continue;
                await sendMutation.mutateAsync({
                    to: id,
                    body: { status: "open" }
                });
            }
        } catch (error) {
            console.error(error);
            setHasFailed(true);
            return;
        }
        onUndone();
    };
    const isAnswer = version.by === "ai" || comments.length > 0;
    return (
        <>
            {store &&
                comments.map((comment) => (
                    <Card key={comment.id} withBorder p={0}>
                        <Text p="sm" pb={0} style={{ whiteSpace: "pre-wrap" }}>
                            {comment.messages[0].text}
                        </Text>
                        <Thread
                            // The changes it links to are the ones shown
                            store={{ ...store, changesFor: undefined }}
                            parts={sceneQuery.data?.scene.parts ?? []}
                            comment={comment}
                            onShowParts={onShowParts}
                        />
                    </Card>
                ))}
            {hasFailed && <CommentFailed />}
            {isAnswer && isNewest && design.manage && (
                <Button
                    variant="default"
                    leftSection={<ArrowCounterClockwiseIcon />}
                    loading={isPending}
                    onClick={() => void undo()}
                >
                    {m.asterUndoChange()}
                </Button>
            )}
        </>
    );
}

interface ProposalChangesProps extends Pick<
    ChangesProps,
    "designId" | "onClose"
> {
    /** What it's for. */
    note: string;
}

/** All that a proposal changes in the robot it was made from. */
export function ProposalChanges(props: ProposalChangesProps): ReactNode {
    const { designId, note, onClose } = props;
    const comparedQuery = useComparedQuery(designId);
    return (
        <Changes
            designId={designId}
            link={undefined}
            title={m.asterWorkspaceChangesTitle()}
            comparedQuery={comparedQuery}
            onClose={onClose}
        >
            <Note text={note} />
        </Changes>
    );
}

function Note(props: { text: string }): ReactNode {
    return (
        <Text size="sm" style={{ whiteSpace: "pre-wrap" }}>
            {props.text}
        </Text>
    );
}

type Side = "before" | "both" | "after";

interface ChangesProps extends Pick<CompareVersionsProps, "link" | "onClose"> {
    designId: string;
    title: string;
    comparedQuery: ReturnType<typeof useComparedQuery>;
    /** What's said above the changes. */
    children: ReactNode;
}

/** Two versions drawn as one, and a list of what's different. */
function Changes(props: ChangesProps): ReactNode {
    const { designId, link, title, comparedQuery, onClose, children } = props;
    const { colors } = useMantineTheme();
    const { from: was, to: now } = comparedQuery.data ?? {};
    const [side, setSide] = useState<Side>("both");
    const [active, setActive] = useState<string>();
    const [chosenPose, setChosenPose] = useState<string>();
    const [mouse] = useMouseControls();
    const canvasRef = useRef<CanvasHandle>(null);
    const [hovering] = useState(() => new Hovering());
    const beforeQuery = useSceneQuery(designId, link, was?.document);
    const afterQuery = useSceneQuery(designId, link, now?.document);
    const before = beforeQuery.data?.scene;
    const after = afterQuery.data?.scene;
    const compared = useMemo(
        () =>
            before &&
            after &&
            compareScenes(
                before,
                after,
                (kind) => colors[CHANGE_COLOR[kind]][FILLED_SHADE]
            ),
        [before, after, colors]
    );
    const { packs, isError } = usePackQueries(designId, link, compared?.scene);
    const poses = compared?.scene.poses ?? [];
    const pose =
        chosenPose && poses.includes(chosenPose) ? chosenPose : poses[0];
    const shown = useMemo(
        () => compared && shownOf(compared, side, pose, active),
        [compared, side, pose, active]
    );

    const hoverContext = useMemo(
        () => ({ hovering, parts: compared?.scene.parts ?? [] }),
        [hovering, compared]
    );

    if (!compared || !shown || !before || !after) {
        const error =
            comparedQuery.error ?? beforeQuery.error ?? afterQuery.error;
        return error ? (
            <PageError
                title={m.asterVersionsFailed()}
                error={error}
                action={<Button onClick={onClose}>{m.asterBack()}</Button>}
            />
        ) : (
            <PageLoading title={m.asterVersionsLoading()} />
        );
    }
    const { groups, scene } = compared;
    const show = (group: ComparedGroup) => {
        const key = keyOf(group);
        if (key === active) {
            setActive(undefined);
            return;
        }
        setActive(key);
        const move = groupMove(group);
        if (move) setChosenPose(move.pose);
        canvasRef.current?.fit(new Set(group.parts));
    };
    const pick = (id: string | undefined) => {
        const group = groups.find(({ parts }) => id && parts.includes(id));
        setActive(group && keyOf(group));
    };
    const isOpening =
        comparedQuery.isPlaceholderData ||
        beforeQuery.isPlaceholderData ||
        afterQuery.isPlaceholderData;
    return (
        <HoverContext value={hoverContext}>
            <ViewerLayout
                phoneList="under"
                list={
                    <ScrollArea h="100%">
                        <Stack gap="xs" p="sm">
                            <Group justify="space-between">
                                <Title order={4}>{title}</Title>
                                <CloseButton onClick={onClose} />
                            </Group>
                            {children}
                            <MassChange before={before} after={after} />
                            <SegmentedControl
                                fullWidth
                                value={side}
                                onChange={setSide}
                                data={[
                                    {
                                        value: "before",
                                        label: m.asterCompareBefore()
                                    },
                                    {
                                        value: "both",
                                        label: m.asterCompareBoth()
                                    },
                                    {
                                        value: "after",
                                        label: m.asterCompareAfter()
                                    }
                                ]}
                            />
                            {isError && (
                                <Callout
                                    status={Status.ERROR}
                                    text={m.asterPartsFailed()}
                                />
                            )}
                        </Stack>
                        <ChangeList
                            groups={groups}
                            units={scene.units}
                            active={active}
                            onShow={show}
                        />
                    </ScrollArea>
                }
                drawing={
                    <div className={styles.canvas}>
                        <LoadingOverlay
                            visible={isOpening}
                            transitionProps={{ enterDelay: 150 }}
                        />
                        <div className={styles.drawing}>
                            <AssemblyCanvas
                                ref={canvasRef}
                                scene={scene}
                                packs={packs}
                                shown={shown}
                                mouse={mouse}
                                guides={NO_GUIDES}
                                pins={NO_PINS}
                                onPick={pick}
                                onDoubleTap={(id) =>
                                    canvasRef.current?.fit(
                                        id ? new Set([id]) : undefined
                                    )
                                }
                                onMenu={() => undefined}
                                onMove={() => undefined}
                            />
                        </div>
                        <div className={styles.controls}>
                            <PosePicker
                                poses={poses}
                                pose={pose}
                                onChange={setChosenPose}
                            />
                            <div className={styles.dock}>
                                <Button
                                    size="compact-sm"
                                    variant="default"
                                    leftSection={
                                        <CornersOutIcon size={IconSize.SMALL} />
                                    }
                                    onClick={() => canvasRef.current?.fit()}
                                >
                                    {m.assemblyViewerFit()}
                                </Button>
                            </div>
                        </div>
                    </div>
                }
            />
        </HoverContext>
    );
}

const NO_GUIDES = { hasOrigin: false, hasLimits: false };
const NO_PINS: never[] = [];
const NONE: ReadonlySet<string> = new Set();

/** The changed parts in their colors, or only one change's, and the rest faint. */
function shownOf(
    { groups, tints, onlyBefore, onlyAfter }: Compared,
    side: Side,
    pose: string,
    active: string | undefined
) {
    const group = groups.find((each) => keyOf(each) === active);
    const hidden =
        side === "before" ? onlyAfter : side === "after" ? onlyBefore : NONE;
    return {
        pose,
        selected: NONE,
        hidden,
        isGhosted: true,
        isFixed: true,
        tints: group
            ? new Map([...tints].filter(([id]) => group.parts.includes(id)))
            : tints
    };
}

function keyOf({ kind, id }: ComparedGroup): string {
    return `${kind} ${id}`;
}

interface MassChangeProps {
    before: AssemblyScene;
    after: AssemblyScene;
}

function MassChange(props: MassChangeProps): ReactNode {
    const { before, after } = props;
    const { units } = after;
    const [was, now] = [before, after].map((scene) => massOf(scene).grams);
    return (
        <Group gap="xs" c={StatusColor.DIMMED}>
            <Text>{formatMass(was, units)}</Text>
            <ArrowRightIcon />
            <Text>{formatMass(now, units)}</Text>
        </Group>
    );
}

interface ChangeListProps {
    groups: ComparedGroup[];
    units: AssemblyScene["units"];
    active: string | undefined;
    onShow: (group: ComparedGroup) => void;
}

function ChangeList(props: ChangeListProps): ReactNode {
    const { groups, units, active, onShow } = props;
    const { colors } = useMantineTheme();
    const hover = useHover();
    if (groups.length === 0) {
        return (
            <Center p="md">
                <Text c={StatusColor.DIMMED}>{m.asterNoChanges()}</Text>
            </Center>
        );
    }
    return KINDS.map((kind) => {
        const those = groups.filter((group) => group.kind === kind);
        if (those.length === 0) return null;
        return (
            <div key={kind}>
                <Divider
                    label={
                        <Group gap="xs">
                            <ColorSwatch
                                color={colors[CHANGE_COLOR[kind]][FILLED_SHADE]}
                                size={12}
                            />
                            <Text size="sm" fw={FontWeight.SEMI_BOLD}>
                                {kindName(kind)}
                            </Text>
                        </Group>
                    }
                    labelPosition="left"
                    mx="sm"
                    my="xs"
                />
                {those.map((group) => (
                    <NavLink
                        key={group.id}
                        active={keyOf(group) === active}
                        label={
                            <>
                                {labelOf(group.id)}
                                {group.changes.length > 1 &&
                                    !group.isAssembly && (
                                        <Text
                                            span
                                            inherit
                                            c={StatusColor.DIMMED}
                                        >
                                            {` ×${group.changes.length}`}
                                        </Text>
                                    )}
                            </>
                        }
                        description={detailOf(group, units)}
                        onClick={() => onShow(group)}
                        {...hover(group.parts)}
                    />
                ))}
            </div>
        );
    });
}

function kindName(kind: ChangeKind): string {
    switch (kind) {
        case "added":
            return m.asterChangeAdded();
        case "removed":
            return m.asterChangeRemoved();
        case "changed":
            return m.asterChangeChanged();
        case "moved":
            return m.asterChangeMoved();
    }
}

function detailOf(
    group: ComparedGroup,
    units: AssemblyScene["units"]
): string | undefined {
    const { kind, isAssembly, was, now, changes } = group;
    const move = groupMove(group);
    const moved =
        move &&
        (move.meters > 0
            ? m.asterMovedBy({ distance: formatLength(move.meters, units) })
            : m.asterTurned());
    if (kind === "moved") return moved;
    if (isAssembly) return m.assemblyViewerPartCount({ count: changes.length });
    if (!was || !now) return (now ?? was)?.name;
    const what =
        was.name === now.name
            ? now.name
            : m.asterChangedTo({ was: was.name, now: now.name });
    return [what, moved].filter(Boolean).join(" · ");
}
