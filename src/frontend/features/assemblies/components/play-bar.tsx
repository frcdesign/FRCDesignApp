import { ActionIcon, Paper, Slider, Tooltip } from "@mantine/core";
import { PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { type ReactNode, type Ref, useImperativeHandle, useState } from "react";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import type { Moved } from "../assembly-stage";
import { amountsAt, partOf } from "../playback";
import styles from "./play-bar.module.css";

export interface PlayBarHandle {
    /** Follows what's drawn, without anything around it being rendered again. */
    follow: (moved: Moved) => void;
}

interface PlayBarProps {
    stops: readonly Moved[];
    isPlaying: boolean;
    onPlay: (isPlaying: boolean) => void;
    onSlide: (moved: Moved) => void;
    /** Once it's let go. */
    onSlid: (moved: Moved) => void;
    ref: Ref<PlayBarHandle>;
}

/** Plays what's shown, stops it, and slides through it. */
export function PlayBar(props: PlayBarProps): ReactNode {
    const { stops, isPlaying, onPlay, onSlide, onSlid, ref } = props;
    const [part, setPart] = useState(0);
    useImperativeHandle(
        ref,
        () => ({ follow: (moved) => setPart(partOf(stops, moved)) }),
        [stops]
    );
    const Icon = isPlaying ? PauseIcon : PlayIcon;
    const slide = (value: number) => {
        setPart(value);
        onSlide(amountsAt(stops, value));
    };
    return (
        <Paper withBorder radius="md" className={styles.bar}>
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
            <Slider
                className={styles.slider}
                size="sm"
                min={0}
                max={1}
                step={0.001}
                label={null}
                value={part}
                onChange={slide}
                onChangeEnd={(value) => onSlid(amountsAt(stops, value))}
            />
        </Paper>
    );
}
