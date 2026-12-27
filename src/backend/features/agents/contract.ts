/** What the frontend and the plugin share with an AI agent's sign-in: a leaf, so it lands in either bundle alone. */

/** An agent's key goes unused this long before it stops working. */
export const AGENT_KEY_DAYS = 90;
export const MAX_AGENTS = 20;
export const MAX_AGENT_NAME_LENGTH = 60;

/** The SHA-256 of an agent's key, which is all that leaves its computer before it's connected. */
export const AGENT_KEY_HASH = /^[0-9a-f]{64}$/;

/** What the agent and the page both show, so that a person can tell it's theirs. */
export function agentCode(keyHash: string): string {
    const code = keyHash.slice(0, 8).toUpperCase();
    return `${code.slice(0, 4)}-${code.slice(4)}`;
}

/** The page a person connects an agent on, under the app's own url. */
export function connectPath(keyHash: string, name: string): string {
    const query = new URLSearchParams({ key: keyHash, name });
    return `/studio/connect?${query.toString()}`;
}

/** `POST /api/agents`. */
export interface ConnectAgentIn {
    keyHash: string;
    /** The computer it's on. */
    name: string;
}

export interface ConnectedAgent {
    id: string;
    name: string;
    /** When it was last used, to the day, in Unix ms. */
    lastUsedAt: number;
}

/** `GET /api/agents`. */
export interface AgentsOut {
    agents: ConnectedAgent[];
}
