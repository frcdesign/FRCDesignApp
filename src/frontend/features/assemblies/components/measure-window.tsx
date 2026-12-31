import { Stack, Table, Text } from "@mantine/core";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import { useIsPhone } from "../../../lib/layout";
import { FontWeight, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { formatArea } from "../format-area";
import { formatBareLength, formatLength } from "../format-length";
import {
    type Distances,
    distancesBetween,
    lengthsOf,
    type Measured,
    sizesOf
} from "../measured";
import type { Span } from "../shape-distance";
import { ViewerWindow } from "./viewer-window";

interface MeasureWindowProps {
    /** None, one, or two. */
    things: readonly Measured[];
    units: AssemblyScene["units"];
    /** Which distance to draw. */
    onSpan: (span: Span | undefined) => void;
    onClose: () => void;
}

/** How big an edge, face or part is, or how far apart two of them are. */
export function MeasureWindow(props: MeasureWindowProps): ReactNode {
    const { things, units, onSpan, onClose } = props;
    const isPhone = useIsPhone();
    const [thing, other] = things;
    const distances = useMemo(
        () => other && distancesBetween(thing, other),
        [thing, other]
    );
    return (
        <ViewerWindow
            name="measure"
            width="24rem"
            // Above the buttons in the corner
            initialPlace={{ bottom: 72, right: 16 }}
            title={
                <Text fw={FontWeight.SEMI_BOLD}>
                    {m.assemblyViewerMeasure()}
                </Text>
            }
            onClose={onClose}
            canSwipe
        >
            {/* As tall as its table, since it only ever grows down, over the buttons */}
            <Stack gap="xs" px="sm" pb="sm" mih={isPhone ? undefined : 144}>
                {distances ? (
                    <DistanceTable
                        distances={distances}
                        units={units}
                        onSpan={onSpan}
                    />
                ) : (
                    <>
                        {thing && <ThingSizes thing={thing} units={units} />}
                        <Text fz="sm" c={StatusColor.DIMMED}>
                            {thing
                                ? m.assemblyViewerMeasureAnother()
                                : m.assemblyViewerMeasureHint()}
                        </Text>
                    </>
                )}
            </Stack>
        </ViewerWindow>
    );
}

interface ThingSizesProps {
    thing: Measured;
    units: AssemblyScene["units"];
}

function ThingSizes(props: ThingSizesProps): ReactNode {
    const { thing, units } = props;
    const sizes = useMemo(() => sizesOf(thing), [thing]);
    const { length, diameter, depth, area } = sizes;
    const [x, y, z] = sizes.box.map((each) => formatLength(each, units));
    const format = (meters: number) => formatLength(meters, units);
    const lines = [
        length !== undefined &&
            m.assemblyViewerLength({ length: format(length) }),
        diameter !== undefined &&
            m.assemblyViewerDiameter({ length: format(diameter) }),
        depth !== undefined && m.assemblyViewerDepth({ length: format(depth) }),
        area !== undefined &&
            m.assemblyViewerArea({ area: formatArea(area, units) })
    ].filter((line) => line !== false);
    return (
        <div>
            {lines.map((line) => (
                <Text key={line} fw={FontWeight.SEMI_BOLD}>
                    {line}
                </Text>
            ))}
            <Text fz="sm">{m.assemblyViewerMeasureAxes({ x, y, z })}</Text>
        </div>
    );
}

interface DistanceTableProps {
    distances: Distances;
    units: AssemblyScene["units"];
    onSpan: (span: Span | undefined) => void;
}

/** Each distance, and how far that goes along each axis. The one pointed at is drawn. */
function DistanceTable(props: DistanceTableProps): ReactNode {
    const { distances, units, onSpan } = props;
    const { centers, least, most } = distances;
    const [chosen, setChosen] = useState<Span>();
    const spans = [centers, least, most].filter((span) => span !== undefined);
    const drawn = chosen && spans.includes(chosen) ? chosen : spans[0];
    useEffect(() => {
        onSpan(drawn);
        return () => onSpan(undefined);
    }, [drawn, onSpan]);
    const rowOf = (label: string, span: Span) => {
        const { straight, x, y, z } = lengthsOf(span);
        const choose = () => setChosen(span);
        return (
            <Table.Tr
                key={label}
                onPointerEnter={choose}
                onClick={choose}
                bg={span === drawn ? "var(--mantine-color-default-hover)" : ""}
            >
                <Table.Td>{label}</Table.Td>
                <Table.Td fw={FontWeight.SEMI_BOLD}>
                    {formatLength(straight, units)}
                </Table.Td>
                <Table.Td>{formatBareLength(x, units)}</Table.Td>
                <Table.Td>{formatBareLength(y, units)}</Table.Td>
                <Table.Td>{formatBareLength(z, units)}</Table.Td>
            </Table.Tr>
        );
    };
    return (
        <Table
            fz="sm"
            horizontalSpacing={6}
            verticalSpacing={4}
            withRowBorders={false}
        >
            <Table.Thead>
                <Table.Tr>
                    <Table.Th />
                    <Table.Th>{m.assemblyViewerMeasureDistance()}</Table.Th>
                    <Table.Th>X</Table.Th>
                    <Table.Th>Y</Table.Th>
                    <Table.Th>Z</Table.Th>
                </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
                {centers && rowOf(m.assemblyViewerMeasureCenters(), centers)}
                {rowOf(m.assemblyViewerMeasureLeast(), least)}
                {rowOf(m.assemblyViewerMeasureMost(), most)}
            </Table.Tbody>
        </Table>
    );
}
