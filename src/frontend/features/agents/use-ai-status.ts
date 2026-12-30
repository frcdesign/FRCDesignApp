import { m } from "../../paraglide/messages";
import { useIsSignedIn } from "../auth/access-level";
import { useAgentsQuery } from "./queries";

interface AiStatus {
    isConnected: boolean;
    label: string;
}

/** Whether an agent acts for whoever is signed in; undefined until that's known. */
export function useAiStatus(): AiStatus | undefined {
    const isSignedIn = useIsSignedIn();
    const { data } = useAgentsQuery(isSignedIn);
    if (!isSignedIn || !data) return undefined;
    const isConnected = data.agents.length > 0;
    return {
        isConnected,
        label: isConnected ? m.asterAiConnected() : m.asterAiConnect()
    };
}
