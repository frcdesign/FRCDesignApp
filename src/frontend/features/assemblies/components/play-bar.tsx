import { ActionIcon, Paper, Slider, Tooltip } from "@mantine/core";
import { PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { type ReactNode, type Ref, useImperativeHandle, useState } from "react";
import type { Lift } from "../../../../../skill/src/assembly/motion.ts";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import type { Moved, Playing } from "../assembly-stage";
import { amountsAt, partOf } from "../playback";
import styles from "./play-bar.module.css";
import { SpeedMenu } from "./speed-menu";

export interface PlayBarHandle {
    /** Follows what's drawn, without anything around it being rendered again. */
    follow: (moved: Moved) => void;
}

interface PlayBarProps {
    /** None where it only turns, with nowhere to slide to. */
    stops?: readonly Moved[];
    /** What takes turns between two stops. */
    lifts?: readonly Lift[];
    /** Where it is as this is first shown: the first stop, without. */
    at?: Moved;
    /** How fast that really goes, where one movement is played. */
    real?: Playing["real"];
    /** Whether its speed is picked somewhere else, for want of room. */
    isShort?: boolean;
    isPlaying: boolean;
    onPlay: (isPlaying: boolean) => void;
    onSlide: (moved: Moved) => void;
    /** Once it's let go. */
    onSlid: (moved: Moved) => void;
    ref: Ref<PlayBarHandle>;
}

/** Plays what's shown, stops it, and slides through it. */
export function PlayBar(props: PlayBarProps): ReactNode {
    const {
        stops,
        lifts,
        at,
        real,
        isShort,
        isPlaying,
        onPlay,
        onSlide,
        onSlid,
        ref
    } = props;
    const [part, setPart] = useState(() =>
        stops && at ? partOf(stops, at, lifts) : 0
    );
    useImperativeHandle(
        ref,
        () => ({
            follow: (moved) => {
                if (stops) setPart(partOf(stops, moved, lifts));
            }
        }),
        [stops, lifts]
    );
    const Icon = isPlaying ? PauseIcon : PlayIcon;
    return (
        <Paper
            withBorder
            radius="md"
            className={stops ? styles.bar : styles.short}
        >
            <Tooltip
                label={
                    isPlaying ? m.assemblyViewerPause() : m.assemblyViewerPlay()
                }
            >
                <ActionIcon
                    variant="subtle"
                    color={StatusColor.NEUTRAL}
                    onClick={() => onPlay(!isPlaying)}
                >
                    <Icon size={IconSize.MEDIUM} />
                </ActionIcon>
            </Tooltip>
            {stops && (
                <Slider
                    className={styles.slider}
                    size="sm"
                    min={0}
                    max={1}
                    step={0.001}
                    label={null}
                    value={part}
                    onChange={(value) => {
                        setPart(value);
                        onSlide(amountsAt(stops, value, lifts));
                    }}
                    onChangeEnd={(value) =>
                        onSlid(amountsAt(stops, value, lifts))
                    }
                />
            )}
            {!isShort && <SpeedMenu real={real} />}
        </Paper>
    );
}
