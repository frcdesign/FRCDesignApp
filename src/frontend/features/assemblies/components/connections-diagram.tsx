import {
    ScrollArea,
    SegmentedControl,
    Stack,
    Text,
    Tooltip,
    UnstyledButton
} from "@mantine/core";
import type { CSSProperties, ReactNode } from "react";
import { labelOf } from "../../../../../skill/src/assembly/report.ts";
import type { SceneLink } from "../../../../../skill/src/assembly/scene.ts";
import {
    colorVar,
    FILLED_SHADE,
    StatusColor
} from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import {
    BOX,
    type Connection,
    type ConnectionsView,
    type Network,
    terminalName,
    terminalsOf
} from "../connections";
import { useHover } from "../hovering";
import styles from "./connections-diagram.module.css";

/** How wide what can be clicked of a line is, in pixels. */
const REACH = 12;

function networkName(network: Network): string {
    switch (network) {
        case "power":
            return m.connectionsPower();
        case "can":
            return m.connectionsCan();
        case "ethernet":
            return m.connectionsEthernet();
        case "other":
            return m.connectionsOther();
    }
}

/** Mantine's name for its lines' color. Blue is what's selected everywhere else. */
function networkColor(network: Network): string {
    switch (network) {
        case "power":
            return "red";
        case "can":
            return "green";
        case "ethernet":
            return "violet";
        case "other":
            return "orange";
    }
}

function jointName(joint: NonNullable<SceneLink["joint"]>): string {
    switch (joint) {
        case "powerpole":
            return m.connectionsPowerpole();
        case "molex-sl":
            return m.connectionsMolexSl();
        case "ethernet":
            return m.connectionsCoupler();
        case "sb120":
            return m.connectionsSb120();
    }
}

interface ConnectionsDiagramProps {
    view: ConnectionsView;
    /** The parts that are picked, in the drawing or here. */
    selected: ReadonlySet<string>;
    onNetwork: (network: Network) => void;
    onPick: (parts: string[]) => void;
}

/** What's wired to what, as boxes and lines, out from what each network starts at. */
export function ConnectionsDiagram(props: ConnectionsDiagramProps): ReactNode {
    const { view, selected, onNetwork, onPick } = props;
    const { networks, network, diagram } = view;
    const hover = useHover();
    const isPicked = (parts: string[]) =>
        parts.some((part) => selected.has(part)) || undefined;
    const isAnyPlanned = diagram.connections.some(({ isRouted }) => !isRouted);
    return (
        <Stack gap="xs" p="sm">
            {networks.length > 1 && (
                <SegmentedControl
                    fullWidth
                    size="xs"
                    value={network}
                    onChange={onNetwork}
                    data={networks.map((value) => ({
                        value,
                        label: networkName(value)
                    }))}
                />
            )}
            {isAnyPlanned && (
                <Text fz="sm" c={StatusColor.DIMMED}>
                    {m.connectionsPlannedHelp()}
                </Text>
            )}
            <ScrollArea key={network} type="auto" scrollbars="x">
                <div
                    className={styles.diagram}
                    style={
                        {
                            width: diagram.width,
                            height: diagram.height,
                            "--wire": colorVar(
                                networkColor(network),
                                FILLED_SHADE
                            )
                        } as CSSProperties
                    }
                >
                    <svg width={diagram.width} height={diagram.height}>
                        {diagram.connections.map((each) => (
                            <Tooltip.Floating
                                key={each.id}
                                label={<ConnectionDetails {...each} />}
                            >
                                <g
                                    className={styles.wire}
                                    data-active={isPicked(each.parts)}
                                    data-planned={!each.isRouted || undefined}
                                    data-negative={
                                        each.links.every(
                                            ({ conductor }) =>
                                                conductor === "negative"
                                        ) || undefined
                                    }
                                    onClick={() => onPick(each.parts)}
                                    {...hover(each.parts)}
                                >
                                    <path
                                        className={styles.reach}
                                        strokeWidth={REACH}
                                        d={each.path}
                                    />
                                    <path
                                        className={styles.line}
                                        d={each.path}
                                    />
                                </g>
                            </Tooltip.Floating>
                        ))}
                    </svg>
                    {diagram.connections.map(
                        (each) =>
                            each.label && (
                                <ConnectionLabel
                                    key={each.id}
                                    connection={each}
                                    place={each.label}
                                />
                            )
                    )}
                    {diagram.devices.map((device) => (
                        <UnstyledButton
                            key={device.id}
                            className={styles.device}
                            style={{
                                left: device.left,
                                top: device.top,
                                ...BOX
                            }}
                            data-active={isPicked(device.parts)}
                            data-open={device.isOpen}
                            onClick={() => onPick(device.parts)}
                            {...hover(device.parts)}
                        >
                            <Text fz="sm" lh={1.2} truncate>
                                {device.isOpen
                                    ? m.connectionsOpen()
                                    : device.name}
                            </Text>
                            {device.folder && (
                                <Text
                                    fz="xs"
                                    lh={1.2}
                                    c={StatusColor.DIMMED}
                                    truncate
                                >
                                    {device.folder}
                                </Text>
                            )}
                        </UnstyledButton>
                    ))}
                </div>
            </ScrollArea>
        </Stack>
    );
}

interface ConnectionLabelProps {
    connection: Connection;
    place: { left: number; top: number; width: number; isBeside: boolean };
}

/** Which terminals a wire is on, over its line, and its gauge and connector under it, or all on one line beside it. */
function ConnectionLabel(props: ConnectionLabelProps): ReactNode {
    const { connection, place } = props;
    const { isBeside, ...box } = place;
    const { links } = connection;
    const gauge = [...new Set(links.flatMap(({ gauge }) => gauge ?? []))].join(
        ", "
    );
    const { joint: kind } = links.find(({ joint }) => joint) ?? {};
    const joint = kind && jointName(kind);
    return (
        <div
            className={styles.label}
            data-beside={isBeside || undefined}
            style={box}
        >
            <Text fz="xs" truncate>
                {terminalsOf(connection)}
            </Text>
            <Text fz="xs" c={StatusColor.DIMMED} truncate>
                {gauge && joint
                    ? m.connectionsGaugeAndJoint({ gauge, joint })
                    : gauge
                      ? m.connectionsGauge({ gauge })
                      : joint}
            </Text>
        </div>
    );
}

/** Each wire of a connection, with the terminals at its ends and the connector on its way. */
function ConnectionDetails({ links }: Pick<Connection, "links">): ReactNode {
    return links.map(({ from, to, joint, parts: [wire] }, i) => (
        <div key={i}>
            <Text fz="xs">{wire ? labelOf(wire) : m.connectionsPlanned()}</Text>
            {from.terminal && to?.terminal && (
                <Text fz="xs">
                    {m.connectionsEnds({
                        from: terminalName(from.terminal),
                        to: terminalName(to.terminal)
                    })}
                </Text>
            )}
            {joint && (
                <Text fz="xs">
                    {m.connectionsThrough({ joint: jointName(joint) })}
                </Text>
            )}
        </div>
    ));
}
