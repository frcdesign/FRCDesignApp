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
    return `/aster/connect?${query.toString()}`;
}

/** `POST /api/agents`. */
export interface ConnectAgentIn {
    keyHash: string;
    /** The computer it's on. */
    name: string;
    /** Whether it may download library parts from Onshape as them, which takes an admin of the main library. */
    canDownload?: boolean;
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

/** The built plugin, among the app's static files (`skill/build.ts`). People's agents update from this url, so it never changes. */
export const PLUGIN_ZIP_PATH = "/agent-plugin/frcdesign.zip";
export const PLUGIN_RELEASE_PATH = "/agent-plugin/release.json";
/** Claude Code's list of our plugins. People have added it by this url, so it never changes. */
export const PLUGIN_MARKETPLACE_PATH = "/api/agent-plugin/marketplace.json";

/** What `skill/build.ts` says of the zip beside it. */
export interface PluginRelease {
    /** Changes only when what's in it does. */
    version: string;
}

/** Under `/api`: where an agent with nothing installed connects. People's agents keep this url, so it never changes. */
export const ASTER_MCP_PATH = "/agent/mcp";

/** An app that connects by signing in, as its own client metadata document describes it. */
interface OAuthClient {
    name: string;
    redirectUri: string;
}

/**
 * The only apps that can sign in, by client id, which is the url of the document. Fixed here, so nobody can pass
 * another site off as one, and the server fetches no url it's handed.
 */
const OAUTH_CLIENTS: Record<string, OAuthClient> = {
    "https://claude.ai/oauth/mcp-oauth-client-metadata": {
        name: "Claude",
        redirectUri: "https://claude.ai/api/mcp/auth_callback"
    },
    "https://chatgpt.com/oauth/client.json": {
        name: "ChatGPT",
        redirectUri: "https://chatgpt.com/connector_platform_oauth_redirect"
    }
};

/** The app asking to sign in, or undefined where it isn't one we know, or would send the answer elsewhere. */
export function findOAuthClient(
    query: URLSearchParams
): OAuthClient | undefined {
    const id = query.get("client_id") ?? "";
    if (!Object.hasOwn(OAUTH_CLIENTS, id)) return undefined;
    const client = OAUTH_CLIENTS[id];
    return client.redirectUri === query.get("redirect_uri")
        ? client
        : undefined;
}

/** The page a person allows a sign-in on. What was asked is packed into one parameter, since the router would rewrite the rest. */
export function allowPath(query: string): string {
    const request = btoa(query).replaceAll("+", "-").replaceAll("/", "_");
    return `/aster/allow?${new URLSearchParams({ request }).toString()}`;
}

/** What {@link allowPath} packed. */
export function unpackRequest(request: string): URLSearchParams {
    try {
        return new URLSearchParams(
            atob(request.replaceAll("-", "+").replaceAll("_", "/"))
        );
    } catch {
        return new URLSearchParams();
    }
}

/** `POST /api/agents/sign-in`. */
export interface AllowAgentIn {
    request: string;
    isAllowed: boolean;
}

export interface AllowAgentOut {
    /** Back to the app, with the answer. */
    url: string;
}
