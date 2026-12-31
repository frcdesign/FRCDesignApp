import { useMemo } from "react";
import type { NotHeard } from "../assemblies/comments";
import { openAiSetup } from "./open-ai-setup";
import { useAiStatus } from "./use-ai-status";

/** What a comment says while no AI is about to answer it. */
export function useNotHeard(designId: string): NotHeard | undefined {
    const status = useAiStatus(designId);
    const label = status && !status.isHearing ? status.label : undefined;
    return useMemo(
        () =>
            label ? { label, onOpen: () => openAiSetup(designId) } : undefined,
        [label, designId]
    );
}
