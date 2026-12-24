import type { MouseEvent as ReactMouseEvent } from "react";

/** Windows' default double-click time. */
const DOUBLE_CLICK_MS = 500;
/** How far a hand drifts between the two clicks, in pixels. */
const DRIFT = 6;

const PRESS_EVENTS = [
    "pointerdown",
    "mousedown",
    "pointerup",
    "mouseup",
    "click"
] as const;

/**
 * Runs `onSecondClick` if `first` turns out to start a double-click. For a
 * click that opens something over what was clicked, which the second click
 * would land on: that click reaches nothing else.
 */
export function catchSecondClick(
    first: ReactMouseEvent,
    onSecondClick: () => void
): void {
    const { clientX, clientY } = first;
    const stop = () => {
        window.clearTimeout(timer);
        for (const type of PRESS_EVENTS) {
            window.removeEventListener(type, take, true);
        }
    };
    const take = (event: MouseEvent) => {
        if (
            event.button !== 0 ||
            Math.abs(event.clientX - clientX) > DRIFT ||
            Math.abs(event.clientY - clientY) > DRIFT
        ) {
            stop();
            return;
        }
        event.stopPropagation();
        event.preventDefault();
        if (event.type === "click") {
            stop();
            onSecondClick();
        }
    };
    const timer = window.setTimeout(stop, DOUBLE_CLICK_MS);
    for (const type of PRESS_EVENTS) {
        window.addEventListener(type, take, true);
    }
}
