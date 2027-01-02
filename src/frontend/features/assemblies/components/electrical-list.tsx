import {
    ActionIcon,
    Button,
    ColorSwatch,
    Group,
    SegmentedControl,
    Stack,
    Text,
    Tooltip,
    UnstyledButton
} from "@mantine/core";
import { PencilSimpleIcon, ScribbleIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { labelOf } from "../../../../../skill/src/assembly/report.ts";
import type {
    AssemblyScene,
    SceneWirePath
} from "../../../../../skill/src/assembly/scene.ts";
import {
    colorVar,
    FILLED_SHADE,
    FontWeight,
    IconSize,
    StatusColor
} from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import type { Network } from "../connections";
import { type ElectricalView, PATH_COLOR, wirePartsOf } from "../electrical";
import { deviceKindName, networkName } from "../electrical-name";
import { useHover } from "../hovering";
import { sizeName } from "../size-name";
import { ConnectionsDiagram } from "./connections-diagram";
import styles from "./focus-list.module.css";

const ALL = "all";

interface ElectricalListProps {
    scene: AssemblyScene;
    view: ElectricalView;
    selected: ReadonlySet<string>;
    /** Everything, without one. */
    onNetwork: (network: Network | undefined) => void;
    onPick: (parts: string[]) => void;
    /** Draws a new path, or one in place of another. Absent where nobody can comment. */
    onDraw?: (replaces?: SceneWirePath) => void;
}

/** A robot's electronics by what they're for, and the paths its wires run along, or how one network is wired. */
export function ElectricalList(props: ElectricalListProps): ReactNode {
    const { scene, view, selected, onNetwork, onPick, onDraw } = props;
    const { networks, connections, groups, paths, ties, unreached } = view;
    const hover = useHover();
    return (
        <>
            <SegmentedControl
                fullWidth
                size="xs"
                mx="sm"
                mt="sm"
                value={connections?.network ?? ALL}
                onChange={(value) =>
                    onNetwork(networks.find((each) => each === value))
                }
                data={[
                    { value: ALL, label: m.electricalAll() },
                    ...networks.map((value) => ({
                        value,
                        label: networkName(value)
                    }))
                ]}
            />
            {connections ? (
                <ConnectionsDiagram
                    view={connections}
                    selected={selected}
                    onPick={onPick}
                />
            ) : (
                <Stack gap="xs" p="sm">
                    <Stack gap={2}>
                        {groups.map(({ kind, color, parts }) => (
                            <UnstyledButton
                                key={kind}
                                className={styles.row}
                                data-active={
                                    parts.every((id) => selected.has(id)) ||
                                    undefined
                                }
                                onClick={() => onPick(parts)}
                                {...hover(parts)}
                            >
                                <Swatch color={color} />
                                <Text fz="sm" flex={1}>
                                    {deviceKindName(kind)}
                                </Text>
                                <Text fz="sm" c={StatusColor.DIMMED}>
                                    {parts.length}
                                </Text>
                            </UnstyledButton>
                        ))}
                        {ties.length > 0 && (
                            <Group gap="xs" p={4}>
                                <Swatch color={PATH_COLOR} />
                                <Text fz="sm">
                                    {m.electricalTies({ count: ties.length })}
                                </Text>
                            </Group>
                        )}
                    </Stack>
                    {unreached.length > 0 && (
                        <Text fz="sm" c={StatusColor.WARNING}>
                            {m.electricalUnreached({
                                wires: unreached.map(labelOf).join(", ")
                            })}
                        </Text>
                    )}
                    {onDraw && (
                        <Button
                            size="compact-sm"
                            variant="default"
                            leftSection={<ScribbleIcon size={IconSize.SMALL} />}
                            onClick={() => onDraw()}
                        >
                            {m.electricalDraw()}
                        </Button>
                    )}
                    {paths.length > 0 && (
                        <Stack gap={2}>
                            <Text fz="sm" fw={FontWeight.SEMI_BOLD}>
                                {m.electricalPaths()}
                            </Text>
                            {paths.map((path) => (
                                <PathRow
                                    key={path.id}
                                    path={path}
                                    parts={wirePartsOf(scene, path.wires)}
                                    onPick={onPick}
                                    onRedraw={
                                        path.part && onDraw
                                            ? () => onDraw(path)
                                            : undefined
                                    }
                                />
                            ))}
                        </Stack>
                    )}
                </Stack>
            )}
        </>
    );
}

interface PathRowProps {
    path: SceneWirePath;
    /** What's drawn of its wires. */
    parts: string[];
    onPick: (parts: string[]) => void;
    onRedraw?: () => void;
}

function PathRow(props: PathRowProps): ReactNode {
    const { path, parts, onPick, onRedraw } = props;
    const hover = useHover();
    return (
        <Group gap={4}>
            <UnstyledButton
                className={styles.row}
                flex={1}
                miw={0}
                onClick={() => onPick(parts)}
                {...hover(parts)}
            >
                <Text fz="sm" flex={1} truncate>
                    {sizeName(labelOf(path.id))}
                </Text>
                <Text fz="sm" c={StatusColor.DIMMED}>
                    {m.electricalWires({ count: path.wires.length })}
                </Text>
            </UnstyledButton>
            {onRedraw && (
                <Tooltip label={m.electricalRedraw()}>
                    <ActionIcon
                        variant="subtle"
                        color={StatusColor.NEUTRAL}
                        onClick={onRedraw}
                    >
                        <PencilSimpleIcon size={IconSize.SMALL} />
                    </ActionIcon>
                </Tooltip>
            )}
        </Group>
    );
}

interface SwatchProps {
    /** Mantine's name for it. */
    color: string;
}

function Swatch({ color }: SwatchProps): ReactNode {
    return <ColorSwatch size={12} color={colorVar(color, FILLED_SHADE)} />;
}
