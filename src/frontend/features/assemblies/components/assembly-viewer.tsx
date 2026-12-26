import {
    ActionIcon,
    Badge,
    Button,
    Card,
    Group,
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
import { useLocalStorage } from "@mantine/hooks";
import { CornersOutIcon } from "@phosphor-icons/react";
import { type ReactNode, useMemo, useRef, useState } from "react";
import type { Finding } from "../../../../../skill/src/assembly/report.ts";
import type {
    AssemblyDocument,
    AssemblyScene,
    PartCategory
} from "../../../../../skill/src/assembly/scene.ts";
import { STATUS_COLOR } from "../../../lib/status";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { findingStatus } from "../finding-status";
import { formatMass } from "../format-mass";
import { instanceTree, rowsWithin } from "../instance-tree";
import { DEFAULT_MOUSE_CONTROLS } from "../mouse-controls";
import { AssemblyCanvas, type CanvasHandle } from "./assembly-canvas";
import styles from "./assembly-viewer.module.css";
import { FindingsList } from "./findings-list";
import { InstanceList } from "./instance-list";
import { MouseSettings } from "./mouse-settings";
import { PartDetails } from "./part-details";

interface AssemblyViewerProps {
    /** Give each assembly shown its own `key`, since what's picked is one's own. */
    scene: AssemblyScene;
    /** The one in `scene`. */
    file: string;
    /** The top assembly, then each inside it. */
    documents: AssemblyDocument[];
    onOpen: (file: string) => void;
    /** Said above the assembly, such as that its file is broken. */
    notice?: ReactNode;
}

const NONE: ReadonlySet<string> = new Set();

/** An assembly in 3D, with its instances and what the checks found. */
export function AssemblyViewer(props: AssemblyViewerProps): ReactNode {
    const { scene, file, documents, onOpen, notice } = props;
    const canvasRef = useRef<CanvasHandle>(null);
    const [chosenPose, setChosenPose] = useState(scene.poses[0]);
    const [selected, setSelected] = useState(NONE);
    const [hidden, setHidden] = useState(NONE);
    const [isGhosted, setIsGhosted] = useState(false);
    const [chosenCategory, setCategory] = useState<PartCategory>();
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
    const { report, parts, units } = scene;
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
    const pick = (id: string | undefined, isAdding: boolean) => {
        if (id) {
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
        const ids = parts
            .filter(({ id, entry }) =>
                names.some(
                    (name) =>
                        name === id ||
                        name === entry ||
                        entry.startsWith(`${name}/`)
                )
            )
            .map(({ id }) => id);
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
        setCategory(value);
        select(ids);
        setIsGhosted(ids.length > 0);
        // Its parts can be inside assemblies that are closed
        if (value) {
            tree.setExpandedState(
                Object.fromEntries(scene.assemblies.map(({ id }) => [id, true]))
            );
        }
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

    const mass = formatMass(report.massGrams, units);
    return (
        <Splitter className={styles.viewer}>
            <Splitter.Pane
                defaultSize="20rem"
                min="10rem"
                max="50%"
                collapsible
            >
                <div className={styles.panel}>
                    <Stack gap="xs" p="sm">
                        {documents.length > 1 ? (
                            <Select
                                value={file}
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
                                    count: report.parts
                                })}
                            </Text>
                            <Text c={StatusColor.DIMMED}>
                                {report.massUnknown.length
                                    ? m.assemblyViewerMassAtLeast({ mass })
                                    : mass}
                            </Text>
                        </Group>
                        {notice}
                    </Stack>
                    <Tabs defaultValue="instances" className={styles.tabs}>
                        <Tabs.List grow>
                            <Tabs.Tab value="instances">
                                {m.assemblyViewerInstances()}
                            </Tabs.Tab>
                            <Tabs.Tab
                                value="problems"
                                rightSection={
                                    report.findings.length > 0 && (
                                        <Badge
                                            color={
                                                STATUS_COLOR[
                                                    // The worst is first
                                                    findingStatus(
                                                        report.findings[0]
                                                    )
                                                ]
                                            }
                                        >
                                            {report.findings.length}
                                        </Badge>
                                    )
                                }
                            >
                                {m.assemblyViewerProblems()}
                            </Tabs.Tab>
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
                            <FindingsList
                                report={report}
                                onShow={showFindings}
                            />
                        </Tabs.Panel>
                    </Tabs>
                </div>
            </Splitter.Pane>
            <Splitter.Pane defaultSize={100}>
                <div className={styles.canvas}>
                    <AssemblyCanvas
                        ref={canvasRef}
                        scene={scene}
                        shown={shown}
                        mouse={mouse}
                        onPick={pick}
                    />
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
                        {picked.length > 0 && (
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
