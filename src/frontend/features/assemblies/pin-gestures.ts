/** Further than this, a press on a pin is a drag, in pixels. */
const SLOP = 6;

/**
 * Has a drag, a pinch or a scroll that starts on something over the canvas work as it does on the canvas, while a click
 * on it stays its own. Gives what stops it.
 */
export function passGestures(
    box: HTMLElement,
    canvas: HTMLElement
): () => void {
    /** Presses that could still be clicks, by their pointers. */
    const held = new Map<number, PointerEvent>();
    const handOver = (event: PointerEvent) => {
        held.delete(event.pointerId);
        canvas.dispatchEvent(copyOf(event));
    };
    const press = (event: PointerEvent) => {
        if (event.pointerType !== "touch" || event.isPrimary) held.clear();
        if (event.target !== canvas) held.set(event.pointerId, event);
        // Another finger makes it a pinch
        if (event.pointerType === "touch" && !event.isPrimary) {
            [...held.values()].forEach(handOver);
        }
    };
    const move = (event: PointerEvent) => {
        const start = held.get(event.pointerId);
        if (!start) return;
        const x = event.clientX - start.clientX;
        const y = event.clientY - start.clientY;
        if (Math.hypot(x, y) > SLOP) handOver(start);
    };
    const lift = ({ pointerId }: PointerEvent) => held.delete(pointerId);
    const scroll = (event: WheelEvent) => {
        if (event.target === canvas) return;
        const isLeft = canvas.dispatchEvent(new WheelEvent("wheel", event));
        // Or a pinch on a trackpad would zoom the page too
        if (!isLeft) event.preventDefault();
    };
    const listening = new AbortController();
    const { signal } = listening;
    box.addEventListener("pointerdown", press, { signal });
    box.addEventListener("pointermove", move, { signal });
    box.addEventListener("pointerup", lift, { signal });
    box.addEventListener("pointercancel", lift, { signal });
    box.addEventListener("wheel", scroll, { signal, passive: false });
    return () => listening.abort();
}

/** The same press for the canvas alone. It joins any other finger, so it's never the first one down. */
export function copyOf(event: PointerEvent): PointerEvent {
    const { pointerId, pointerType, clientX, clientY } = event;
    const { button, buttons, ctrlKey, metaKey, shiftKey, altKey } = event;
    return new PointerEvent("pointerdown", {
        pointerId,
        pointerType,
        clientX,
        clientY,
        button,
        buttons,
        ctrlKey,
        metaKey,
        shiftKey,
        altKey,
        cancelable: true,
        isPrimary: pointerType !== "touch"
    });
}
