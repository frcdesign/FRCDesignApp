import { sendHighlightMessage, showFocused } from "./messages";
import { useTargetElement } from "./onshape-params";

interface Highlight {
    /** Lights instances up in Onshape, each a path of instance ids. */
    show: (occurrences: string[][]) => void;
    clear: () => void;
}

/** For a list whose rows light their parts up in Onshape while hovered. */
export function useHighlight(): Highlight {
    const target = useTargetElement();

    const show = (occurrences: string[][]): void => {
        if (target) {
            sendHighlightMessage(
                target,
                occurrences.map((occurrencePath) => ({ occurrencePath }))
            );
        }
    };

    const clear = (): void => {
        if (target) {
            showFocused(target);
        }
    };

    return { show, clear };
}
