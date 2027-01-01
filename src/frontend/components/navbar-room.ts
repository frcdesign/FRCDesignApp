import { type RefObject, useLayoutEffect, useRef, useState } from "react";
import { EnvironmentKind } from "@backend/features/environments/environment";
import { useNeedsSignIn } from "../features/auth/access-level";
import { useEnvironmentInfo } from "../features/environments/queries";
import { useIsVersionManager } from "../features/version-manager/navigation";
import { useHasRoom } from "../lib/layout";
import { useTargetWorkspace } from "../lib/onshape-params";

/** Where the name stops fitting beside the rest of the row, measured. */
const WORDMARK_MIN_WIDTH = 620;
/** One of the row's icon buttons. */
export const CONTROL_WIDTH = 36;

/** What each of these takes out of the row while it is showing. */
const SIGN_IN_WIDTH = 100;
const ENVIRONMENT_MENU_WIDTH = 130;
const REFRESH_WIDTH = 50;

function useExtrasWidth(): number {
    const needsSignIn = useNeedsSignIn();
    const environment = useEnvironmentInfo();
    const isVersionManager = useIsVersionManager();
    const workspace = useTargetWorkspace();
    const hasEnvironmentMenu =
        environment?.kind === EnvironmentKind.STAGING ||
        environment?.kind === EnvironmentKind.PREVIEW;
    return (
        (needsSignIn ? SIGN_IN_WIDTH : 0) +
        (hasEnvironmentMenu ? ENVIRONMENT_MENU_WIDTH : 0) +
        (isVersionManager && workspace ? REFRESH_WIDTH : 0)
    );
}

/** Whether the app's name fits; under it the tile stands in, and the name is never shown part-way. */
export function useHasRoomForWordmark(): boolean {
    return useHasRoom(WORDMARK_MIN_WIDTH + useExtrasWidth());
}

interface FittingCount {
    /** For the box the buttons share, whose width mustn't depend on how many show. */
    ref: RefObject<HTMLDivElement | null>;
    count: number;
}

/** How many of `total` buttons fit side by side. */
export function useFittingCount(total: number): FittingCount {
    const ref = useRef<HTMLDivElement>(null);
    const [fitting, setFitting] = useState(Infinity);

    // Before the first paint, which would otherwise show them all and swap
    useLayoutEffect(() => {
        const box = ref.current;
        if (!box) return;
        const measure = () => {
            const { width } = box.getBoundingClientRect();
            // jsdom lays nothing out
            if (width === 0) return;
            // Half a pixel over, since a zoomed window rounds widths down
            setFitting(Math.floor((width + 0.5) / CONTROL_WIDTH));
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(box);
        return () => observer.disconnect();
    }, []);

    return { ref, count: Math.min(fitting, total) };
}
