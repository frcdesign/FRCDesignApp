import {
    ActionIcon,
    Badge,
    ScrollArea,
    Stack,
    Text,
    Tooltip,
    UnstyledButton
} from "@mantine/core";
import { PauseIcon, PlayIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { labelOf } from "../../../../../skill/src/assembly/report.ts";
import {
    FontWeight,
    IconSize,
    StatusColor
} from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { useHover } from "../hovering";
import type { Cord } from "../views";
import styles from "./rigging-window.module.css";
import { ViewerWindow } from "./viewer-window";

interface RiggingWindowProps {
    cords: Cord[];
    isPlaying: boolean;
    /** None where nothing moves the cords. */
    onPlay?: (isPlaying: boolean) => void;
    onPick: (part: string) => void;
    onClose: () => void;
}

/** What each cord goes around, in order, and what carries it. */
export function RiggingWindow(props: RiggingWindowProps): ReactNode {
    const { cords, isPlaying, onPlay, onPick, onClose } = props;
    const hover = useHover();
    const PlayingIcon = isPlaying ? PauseIcon : PlayIcon;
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
            actions={
                onPlay && (
                    <Tooltip
                        label={
                            isPlaying
                                ? m.assemblyViewerPause()
                                : m.assemblyViewerPlay()
                        }
                    >
                        <ActionIcon
                            variant="subtle"
                            color={StatusColor.NEUTRAL}
                            onClick={() => onPlay(!isPlaying)}
                        >
                            <PlayingIcon size={IconSize.SMALL} />
                        </ActionIcon>
                    </Tooltip>
                )
            }
            onClose={onClose}
        >
            <ScrollArea.Autosize className={styles.cords}>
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
                                    className={styles.wheel}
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
