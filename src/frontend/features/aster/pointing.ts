import type { PointerEvent } from "react";
import type { ArticleLabel } from "../../../../skill/src/assembly/articles.ts";

type OnLabel = (label: ArticleLabel | undefined) => void;

/** What a label does when it's pointed at. */
export interface Pointer {
    /** Has its parts stand out while a mouse is on it. */
    onPoint: OnLabel;
    /** Has them stand out until it's pressed again. */
    onPin: OnLabel;
    pinned?: ArticleLabel;
}

export function pointingAt(
    label: ArticleLabel | undefined,
    pointer: Pointer | undefined
) {
    if (!label || !pointer) return {};
    const { onPoint, onPin, pinned } = pointer;
    const byMouse = (on: ArticleLabel | undefined) => (event: PointerEvent) => {
        if (event.pointerType === "mouse") onPoint(on);
    };
    return {
        onPointerEnter: byMouse(label),
        onPointerLeave: byMouse(undefined),
        onClick: () => {
            onPoint(undefined);
            onPin(pinned === label ? undefined : label);
        }
    };
}
