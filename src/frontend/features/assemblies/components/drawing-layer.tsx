import { type PointerEvent, type ReactNode, useState } from "react";
import type { Stroke } from "../comments";
import styles from "./assembly-viewer.module.css";

/** Read against metal and plastic, light or dark. */
export const DRAWING_COLOR = "#e03131";
export const DRAWING_WIDTH = 4;

interface DrawingLayerProps {
    strokes: Stroke[];
    onDraw: (stroke: Stroke) => void;
}

/** What's drawn over the model, which keeps it still underneath. */
export function DrawingLayer(props: DrawingLayerProps): ReactNode {
    const { strokes, onDraw } = props;
    const [current, setCurrent] = useState<Stroke>([]);

    const pointOf = (event: PointerEvent): [number, number] => {
        const box = event.currentTarget.getBoundingClientRect();
        return [event.clientX - box.left, event.clientY - box.top];
    };
    const finish = () => {
        if (current.length > 1) onDraw(current);
        setCurrent([]);
    };

    return (
        <svg
            className={styles.sketch}
            onPointerDown={(event) => {
                if (event.button !== 0) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                setCurrent([pointOf(event)]);
            }}
            onPointerMove={(event) => {
                if (current.length) setCurrent([...current, pointOf(event)]);
            }}
            onPointerUp={finish}
            onPointerCancel={() => setCurrent([])}
        >
            {strokes.map((stroke) => (
                <Line key={stroke.join(" ")} stroke={stroke} />
            ))}
            <Line stroke={current} />
        </svg>
    );
}

interface LineProps {
    stroke: Stroke;
}

function Line(props: LineProps): ReactNode {
    const { stroke } = props;
    return (
        <polyline
            points={stroke.map((point) => point.join(",")).join(" ")}
            fill="none"
            stroke={DRAWING_COLOR}
            strokeWidth={DRAWING_WIDTH}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    );
}
