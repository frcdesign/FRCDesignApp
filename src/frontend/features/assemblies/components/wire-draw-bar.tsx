import { ActionIcon, Button, Group, Paper, Text, Tooltip } from "@mantine/core";
import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";

interface WireDrawBarProps {
    /** How many points there are so far. */
    points: number;
    onUndo: () => void;
    onCancel: () => void;
    onDone: () => void;
}

/** What to do with a path for wires while it's being drawn. */
export function WireDrawBar(props: WireDrawBarProps): ReactNode {
    const { points, onUndo, onCancel, onDone } = props;
    return (
        <Paper withBorder p="xs" w="100%" maw="24rem">
            <Group gap="xs" wrap="wrap" justify="flex-end">
                <Text fz="sm" flex="1 1 9rem">
                    {m.electricalDrawHelp()}
                </Text>
                <Group gap="xs">
                    <Tooltip label={m.assemblyViewerUndo()}>
                        <ActionIcon
                            variant="default"
                            disabled={points === 0}
                            onClick={onUndo}
                        >
                            <ArrowCounterClockwiseIcon size={IconSize.SMALL} />
                        </ActionIcon>
                    </Tooltip>
                    <Button
                        size="compact-sm"
                        variant="subtle"
                        color={StatusColor.NEUTRAL}
                        onClick={onCancel}
                    >
                        {m.asterCancel()}
                    </Button>
                    <Button
                        size="compact-sm"
                        disabled={points < 2}
                        onClick={onDone}
                    >
                        {m.assemblyViewerDone()}
                    </Button>
                </Group>
            </Group>
        </Paper>
    );
}
