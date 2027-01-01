import { useInterval } from "@mantine/hooks";
import { useReducer } from "react";
import type { AgentPresence } from "@backend/features/push/contract";
import { formatTimeAgo, formatTimeUntil } from "../../lib/format-time";
import { m } from "../../paraglide/messages";
import { useAgentPresenceQuery, useCommentsQuery } from "../aster/queries";
import { useIsIdentified } from "../auth/access-level";
import { useAgentsQuery } from "./queries";

const MINUTE_MS = 60_000;
/** After this, an agent that checked isn't expected back. */
const CHECKED_MS = 60 * MINUTE_MS;

type AiState =
    | "none"
    /** Where no robot is open whose comments it could hear. */
    | "connected"
    | "idle"
    | "checked"
    /** Not listening, but it said when it looks next. */
    | "scheduled"
    | "listening"
    | "working";

export interface AiStatus {
    label: string;
    /** More about it than a button has room for. */
    detail?: string;
    /** Whether there's one at all, the person's own or a teammate's. */
    isConnected: boolean;
    /** Whether one hears of the open robot's comments, or is on one. */
    isHearing: boolean;
    /** Whether one is connected but could need asking to listen. */
    isIdle: boolean;
}

/**
 * The one place that says what AI is there: for the open robot, whoever's it is, and elsewhere, the person's own.
 * Undefined until that's known.
 */
export function useAiStatus(
    designId: string | undefined
): AiStatus | undefined {
    const isIdentified = useIsIdentified();
    const agentsQuery = useAgentsQuery(isIdentified);
    // The robot's page reads them
    const commentsQuery = useCommentsQuery(designId ?? "", false);
    const presenceQuery = useAgentPresenceQuery(designId ?? "", false);
    const [, tick] = useReducer((count: number) => count + 1, 0);
    useInterval(tick, MINUTE_MS, { autoInvoke: true });
    if (
        !isIdentified ||
        !agentsQuery.data ||
        commentsQuery.isLoading ||
        presenceQuery.isLoading
    ) {
        return undefined;
    }
    const hasOwn = agentsQuery.data.agents.length > 0;
    const agents = presenceQuery.data;
    const state = stateOf(
        hasOwn,
        agents,
        commentsQuery.data?.comments.some(({ isWorking }) => isWorking)
    );
    return {
        label: labelOf(state),
        detail: detailOf(state, agents),
        isConnected: state !== "none",
        isHearing: state === "listening" || state === "working",
        isIdle: state === "idle" || state === "checked"
    };
}

function stateOf(
    hasOwn: boolean,
    agents: AgentPresence | undefined,
    isOnComment = false
): AiState {
    if (agents) {
        const { isListening, checkedAt = 0, nextCheckAt = 0 } = agents;
        const { workingUntil = 0 } = agents;
        if (workingUntil > Date.now() || isOnComment) return "working";
        if (isListening) return "listening";
        if (nextCheckAt > Date.now()) return "scheduled";
        if (Date.now() - checkedAt < CHECKED_MS) return "checked";
        if (hasOwn) return "idle";
    }
    return hasOwn ? "connected" : "none";
}

function labelOf(state: AiState): string {
    switch (state) {
        case "none":
            return m.asterAiConnect();
        case "connected":
            return m.asterAiConnected();
        case "idle":
        case "checked":
            return m.asterAiIdle();
        case "scheduled":
            return m.asterAiWaiting();
        case "listening":
            return m.asterAiListening();
        case "working":
            return m.asterAiWorking();
    }
}

function detailOf(
    state: AiState,
    { checkedAt = 0, nextCheckAt = 0 }: Partial<AgentPresence> = {}
): string | undefined {
    switch (state) {
        case "none":
        case "connected":
        case "working":
            return undefined;
        case "idle":
            return m.asterAiNotListening();
        case "checked":
            return m.asterAiChecked({ time: formatTimeAgo(checkedAt) });
        case "scheduled":
            return m.asterAiChecksNext({ time: formatTimeUntil(nextCheckAt) });
        case "listening":
            return m.asterAiListeningTo();
    }
}
