import { useMatch } from "@tanstack/react-router";
import { Hint } from "@backend/features/hints/contract";
import { useTargetElement } from "../../lib/onshape-params";
import { useHasSeenHint } from "../hints/queries";

/** Whether the BOM's page is the one showing. */
export function useIsBom(): boolean {
    return useMatch({ from: "/app/bom", shouldThrow: false }) !== undefined;
}

/** Whether to point the page out: until somebody first opens it. */
export function useIsBomNew(): boolean {
    const hasOpened = useHasSeenHint(Hint.OPENED_BOM);
    const target = useTargetElement();
    return target !== undefined && !hasOpened;
}
