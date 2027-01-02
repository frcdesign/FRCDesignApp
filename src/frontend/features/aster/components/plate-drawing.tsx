import { Box, Group, Text } from "@mantine/core";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { FontWeight, RENDER_BACKGROUND } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import {
    PlayBar,
    type PlayBarHandle
} from "../../assemblies/components/play-bar";
import { useSpeed } from "../../assemblies/use-speed";
import { PLATE_DRAWING } from "../plate-drawing.gen";
import { drawnBy, type PlateStep, stepAt, timesOf } from "../plate-steps";
import styles from "./plate-drawing.module.css";

const TIMES = timesOf(PLATE_DRAWING);
const STOPS = [{ time: 0 }, { time: TIMES.seconds }];
const MARGIN = 0.4;
const DOT = 0.07;

const VIEW = (() => {
    const xs = PLATE_DRAWING.outline.map(([x]) => x);
    const ys = PLATE_DRAWING.outline.map(([, y]) => -y);
    const [left, top] = [Math.min(...xs) - MARGIN, Math.min(...ys) - MARGIN];
    const width = Math.max(...xs) + MARGIN - left;
    return [left, top, width, Math.max(...ys) + MARGIN - top].join(" ");
})();

/** A plate drawn a step at a time, finished until it's played. */
export function PlateDrawing(): ReactNode {
    const [time, setTime] = useState(TIMES.seconds);
    const [isPlaying, setIsPlaying] = useState(false);
    const [speed] = useSpeed();
    const times = speed === "real" ? 1 : speed;
    const playBarRef = useRef<PlayBarHandle>(null);
    const timeRef = useRef(time);
    const show = (next: number) => {
        timeRef.current = next;
        setTime(next);
    };
    useEffect(() => {
        if (!isPlaying) return;
        let last: number | undefined;
        let frame = requestAnimationFrame(function draw(now) {
            const passed =
                last === undefined ? 0 : (times * (now - last)) / 1000;
            last = now;
            const next = Math.min(TIMES.seconds, timeRef.current + passed);
            timeRef.current = next;
            setTime(next);
            playBarRef.current?.follow({ time: next });
            if (next < TIMES.seconds) frame = requestAnimationFrame(draw);
            else setIsPlaying(false);
        });
        return () => cancelAnimationFrame(frame);
    }, [isPlaying, times]);
    return (
        <Box bg={RENDER_BACKGROUND}>
            <Text p="sm" pb={0} fw={FontWeight.SEMI_BOLD}>
                {stepName(stepAt(time, TIMES))}
            </Text>
            <Drawing time={time} />
            <Group p="sm" pt={0} justify="center">
                <PlayBar
                    ref={playBarRef}
                    stops={STOPS}
                    at={{ time }}
                    isPlaying={isPlaying}
                    onPlay={(isOn) => {
                        if (isOn && time >= TIMES.seconds) show(0);
                        setIsPlaying(isOn);
                    }}
                    onSlide={({ time }) => {
                        setIsPlaying(false);
                        show(time);
                    }}
                    onSlid={({ time }) => show(time)}
                />
            </Group>
        </Box>
    );
}

interface DrawingProps {
    time: number;
}

function Drawing(props: DrawingProps): ReactNode {
    const { time } = props;
    const { circles, lines, outline, ribs, pockets } = PLATE_DRAWING;
    const { steps, filled } = TIMES;
    const fill = drawnBy(time, filled);
    // The sketch goes as the pockets take its place
    const sketch = 1 - drawnBy(time, steps.pockets);
    return (
        <svg viewBox={VIEW} className={styles.drawing}>
            <g transform="scale(1 -1)">
                <path
                    d={pathOf(outline)}
                    className={styles.plate}
                    opacity={fill}
                />
                {pockets.map((pocket, i) => (
                    <path
                        key={i}
                        d={pathOf(pocket)}
                        className={styles.cut}
                        opacity={drawnBy(time, steps.pockets, i)}
                    />
                ))}
                {circles.map(({ at: [x, y], hole }, i) => {
                    const drawn = drawnBy(time, steps.holes, i);
                    return (
                        <g key={i}>
                            <circle
                                cx={x}
                                cy={y}
                                r={hole}
                                className={styles.cut}
                                opacity={fill}
                            />
                            <circle
                                cx={x}
                                cy={y}
                                r={hole * drawn}
                                className={styles.hole}
                                opacity={drawn && sketch}
                            />
                        </g>
                    );
                })}
                {circles.map(({ at: [x, y], hole, radius }, i) => {
                    const drawn = drawnBy(time, steps.circles, i);
                    return (
                        <circle
                            key={i}
                            cx={x}
                            cy={y}
                            r={hole + (radius - hole) * drawn}
                            className={styles.around}
                            opacity={drawn && 1 - fill}
                        />
                    );
                })}
                {lines.map(([from, to], i) => {
                    const drawn = drawnBy(time, steps.outline, i);
                    const end = along(from, to, drawn);
                    return (
                        <g key={i} opacity={drawn && 1 - fill}>
                            <Line
                                from={from}
                                to={end}
                                className={styles.around}
                            />
                            {[from, end].map(([x, y], k) => (
                                <circle
                                    key={k}
                                    cx={x}
                                    cy={y}
                                    r={DOT}
                                    className={styles.touch}
                                />
                            ))}
                        </g>
                    );
                })}
                {ribs.map(([from, to], i) => {
                    const drawn = drawnBy(time, steps.ribs, i);
                    return (
                        <g key={i} opacity={drawn && sketch}>
                            <Line
                                from={from}
                                to={along(from, to, drawn)}
                                className={styles.rib}
                            />
                        </g>
                    );
                })}
            </g>
        </svg>
    );
}

type Point = [number, number];

interface LineProps {
    from: Point;
    to: Point;
    className: string;
}

function Line(props: LineProps): ReactNode {
    const { from, to, className } = props;
    return (
        <line
            x1={from[0]}
            y1={from[1]}
            x2={to[0]}
            y2={to[1]}
            className={className}
        />
    );
}

function along([ax, ay]: Point, [bx, by]: Point, part: number): Point {
    return [ax + (bx - ax) * part, ay + (by - ay) * part];
}

function pathOf(loop: readonly Point[]): string {
    return `M${loop.map((at) => at.join(" ")).join("L")}Z`;
}

function stepName(step: PlateStep): string {
    switch (step) {
        case "holes":
            return m.asterPlateHoles();
        case "circles":
            return m.asterPlateCircles();
        case "outline":
            return m.asterPlateOutline();
        case "ribs":
            return m.asterPlateRibs();
        case "pockets":
            return m.asterPlatePockets();
    }
}
