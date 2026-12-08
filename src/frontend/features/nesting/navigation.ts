import { useMatch } from "@tanstack/react-router";
import { Hint } from "@backend/features/hints/contract";
import { useTargetElement } from "../../lib/onshape-params";
import { useHasSeenHint } from "../hints/queries";

/** Whether Nesting's page is the one showing. */
export function useIsNesting(): boolean {
    return useMatch({ from: "/app/nesting", shouldThrow: false }) !== undefined;
}

/** Whether to point the page out: until somebody first opens it. */
export function useIsNestingNew(): boolean {
    const hasOpened = useHasSeenHint(Hint.OPENED_NESTING);
    const target = useTargetElement();
    return target !== undefined && !hasOpened;
}
