import { useMatch } from "@tanstack/react-router";
import { Hint } from "@backend/features/hints/contract";
import { useHasSeenHint } from "../hints/queries";

/** Whether the Get FRCShaper page is the one showing. */
export function useIsFrcShaper(): boolean {
    return (
        useMatch({ from: "/app/frcshaper", shouldThrow: false }) !== undefined
    );
}

/** Whether to point the page out: until somebody first opens it, standalone too, since it works there. */
export function useIsFrcShaperNew(): boolean {
    return !useHasSeenHint(Hint.OPENED_FRCSHAPER);
}
