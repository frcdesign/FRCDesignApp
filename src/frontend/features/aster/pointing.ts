import type { MouseEvent, PointerEvent } from "react";
import type { ArticleLabel } from "../../../../skill/src/assembly/articles.ts";

type OnPoint = (label: ArticleLabel | undefined) => void;

/** Has a label's parts stand out on the model while a mouse is on it, or until it's tapped again. */
export function pointingAt(
    label: ArticleLabel | undefined,
    onPoint: OnPoint | undefined,
    isPointed = false
) {
    if (!label || !onPoint) return {};
    const byMouse = (on: ArticleLabel | undefined) => (event: PointerEvent) => {
        if (event.pointerType === "mouse") onPoint(on);
    };
    return {
        onPointerEnter: byMouse(label),
        onPointerLeave: byMouse(undefined),
        onClick: ({ nativeEvent }: MouseEvent) => {
            const { pointerType } = nativeEvent as globalThis.PointerEvent;
            if (pointerType !== "mouse") {
                onPoint(isPointed ? undefined : label);
            }
        }
    };
}
