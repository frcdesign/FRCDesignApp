import { Badge, ScrollArea, Stack, Text, UnstyledButton } from "@mantine/core";
import type { ReactNode } from "react";
import { labelOf } from "../../../../../skill/src/assembly/report.ts";
import { FontWeight, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { useHover } from "../hovering";
import type { Cord } from "../rigging";
import styles from "./focus-window.module.css";
import { ViewerWindow } from "./viewer-window";

interface RiggingWindowProps {
    cords: Cord[];
    onPick: (part: string) => void;
    onClose: () => void;
}

/** What each cord goes around, in order, and what carries it. */
export function RiggingWindow(props: RiggingWindowProps): ReactNode {
    const { cords, onPick, onClose } = props;
    const hover = useHover();
    return (
        <ViewerWindow
            name="rigging"
            width="17rem"
            // Under the cube
            initialPlace={{ top: 200, right: 16 }}
            title={
                <Text fw={FontWeight.SEMI_BOLD}>
                    {m.assemblyViewerRigging()}
                </Text>
            }
            onClose={onClose}
        >
            <ScrollArea.Autosize className={styles.list}>
                <Stack gap="sm" px="sm" pb="sm">
                    <Text fz="sm" c={StatusColor.DIMMED}>
                        {m.assemblyViewerRiggingHelp()}
                    </Text>
                    {cords.map(({ id, color, wheels }) => (
                        <Stack key={id} gap={2}>
                            <Text
                                fz="sm"
                                fw={FontWeight.SEMI_BOLD}
                                c={color}
                                {...hover([id])}
                            >
                                {labelOf(id)}
                            </Text>
                            {wheels.map((wheel) => (
                                <UnstyledButton
                                    key={wheel.number}
                                    className={styles.row}
                                    onClick={() => onPick(wheel.part)}
                                    {...hover([wheel.part])}
                                >
                                    <Badge
                                        circle
                                        variant="filled"
                                        color={wheel.color}
                                    >
                                        {wheel.number}
                                    </Badge>
                                    <Text fz="sm" truncate>
                                        {wheel.carrier ??
                                            m.assemblyViewerStill()}
                                    </Text>
                                </UnstyledButton>
                            ))}
                        </Stack>
                    ))}
                </Stack>
            </ScrollArea.Autosize>
        </ViewerWindow>
    );
}
