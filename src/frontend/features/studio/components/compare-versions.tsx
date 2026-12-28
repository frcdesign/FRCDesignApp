import {
    Button,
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
import { ArrowRightIcon, CornersOutIcon } from "@phosphor-icons/react";
import { type ReactNode, useMemo, useRef, useState } from "react";
import type { StudioVersion } from "@backend/features/studio/contract";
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
import { PosePicker } from "../../assemblies/components/pose-picker";
import { ViewerLayout } from "../../assemblies/components/viewer-layout";
import { formatLength } from "../../assemblies/format-length";
import { formatMass } from "../../assemblies/format-mass";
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
    useSceneQuery,
    useVersionsQuery
} from "../queries";
import { versionLabel } from "../version-label";

interface CompareVersionsProps {
    studioId: string;
    link: string | undefined;
    /** The older one's number, or the nearest before it if that's deleted. */
    from: number;
    onClose: () => void;
}

/** What changed between two of a robot's versions. */
export function CompareVersions(props: CompareVersionsProps): ReactNode {
    const { studioId, link, from, onClose } = props;
    const { data, isError, error } = useVersionsQuery(studioId);
    if (isError) {
        return (
            <PageError
                title={m.studioVersionsFailed()}
                error={error}
                action={<Button onClick={onClose}>{m.studioBack()}</Button>}
            />
        );
    }
    if (!data) return <PageLoading title={m.studioVersionsLoading()} />;
    return (
        <Comparison
            studioId={studioId}
            link={link}
            versions={data.versions}
            from={from}
            onClose={onClose}
        />
    );
}

interface ComparisonProps extends Omit<CompareVersionsProps, "from"> {
    /** At least one, the newest first. */
    versions: StudioVersion[];
    from: number;
}

function Comparison(props: ComparisonProps): ReactNode {
    const { studioId, link, versions, from, onClose } = props;
    const [newer, setNewer] = useState(versions[0].number);
    const [older, setOlder] = useState(
        () =>
            (versions.find(({ number }) => number <= from) ?? versions.at(-1)!)
                .number
    );
    const comparedQuery = useComparedQuery(studioId, older, newer);
    const options = versions.map((version) => ({
        value: String(version.number),
        label: m.studioVersionDated({
            name: versionLabel(version),
            date: new Date(version.at).toLocaleString(undefined, {
                dateStyle: "medium",
                timeStyle: "short"
            })
        })
    }));
    const note = comparedQuery.data?.to.note;
    return (
        <Changes
            studioId={studioId}
            link={link}
            title={m.studioCompare()}
            comparedQuery={comparedQuery}
            onClose={onClose}
        >
            <Select
                label={m.studioCompareFrom()}
                value={String(older)}
                onChange={(value) => value !== null && setOlder(Number(value))}
                data={options}
                allowDeselect={false}
            />
            <Select
                label={m.studioCompareTo()}
                value={String(newer)}
                onChange={(value) => value !== null && setNewer(Number(value))}
                data={options}
                allowDeselect={false}
            />
            {note && <Note text={note} />}
        </Changes>
    );
}

interface ProposalChangesProps extends Pick<
    CompareVersionsProps,
    "studioId" | "onClose"
> {
    /** What it's for. */
    note: string;
}

/** All that a proposal changes in the robot it was made from. */
export function ProposalChanges(props: ProposalChangesProps): ReactNode {
    const { studioId, note, onClose } = props;
    const comparedQuery = useComparedQuery(studioId);
    return (
        <Changes
            studioId={studioId}
            link={undefined}
            title={m.studioProposalChangesTitle()}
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

interface ChangesProps extends Omit<CompareVersionsProps, "from"> {
    title: string;
    comparedQuery: ReturnType<typeof useComparedQuery>;
    /** What's said above the changes. */
    children: ReactNode;
}

/** Two versions drawn as one, and a list of what's different. */
function Changes(props: ChangesProps): ReactNode {
    const { studioId, link, title, comparedQuery, onClose, children } = props;
    const { colors } = useMantineTheme();
    const { from: was, to: now } = comparedQuery.data ?? {};
    const [side, setSide] = useState<Side>("both");
    const [active, setActive] = useState<string>();
    const [chosenPose, setChosenPose] = useState<string>();
    const [mouse] = useMouseControls();
    const canvasRef = useRef<CanvasHandle>(null);
    const beforeQuery = useSceneQuery(studioId, link, was?.document);
    const afterQuery = useSceneQuery(studioId, link, now?.document);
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
    const { packs, isError } = usePackQueries(studioId, link, compared?.scene);
    const poses = compared?.scene.poses ?? [];
    const pose =
        chosenPose && poses.includes(chosenPose) ? chosenPose : poses[0];
    const shown = useMemo(
        () => compared && shownOf(compared, side, pose, active),
        [compared, side, pose, active]
    );

    if (!compared || !shown || !before || !after) {
        const error =
            comparedQuery.error ?? beforeQuery.error ?? afterQuery.error;
        return error ? (
            <PageError
                title={m.studioVersionsFailed()}
                error={error}
                action={<Button onClick={onClose}>{m.studioBack()}</Button>}
            />
        ) : (
            <PageLoading title={m.studioVersionsLoading()} />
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
        <ViewerLayout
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
                                    label: m.studioCompareBefore()
                                },
                                { value: "both", label: m.studioCompareBoth() },
                                {
                                    value: "after",
                                    label: m.studioCompareAfter()
                                }
                            ]}
                        />
                        {isError && (
                            <Callout
                                status={Status.ERROR}
                                text={m.studioPartsFailed()}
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
    if (groups.length === 0) {
        return (
            <Center p="md">
                <Text c={StatusColor.DIMMED}>{m.studioNoChanges()}</Text>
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
                    />
                ))}
            </div>
        );
    });
}

function kindName(kind: ChangeKind): string {
    switch (kind) {
        case "added":
            return m.studioChangeAdded();
        case "removed":
            return m.studioChangeRemoved();
        case "changed":
            return m.studioChangeChanged();
        case "moved":
            return m.studioChangeMoved();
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
            ? m.studioMovedBy({ distance: formatLength(move.meters, units) })
            : m.studioTurned());
    if (kind === "moved") return moved;
    if (isAssembly) return m.assemblyViewerPartCount({ count: changes.length });
    if (!was || !now) return (now ?? was)?.name;
    const what =
        was.name === now.name
            ? now.name
            : m.studioChangedTo({ was: was.name, now: now.name });
    return [what, moved].filter(Boolean).join(" · ");
}
