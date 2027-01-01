/**
 * Holds every client's WebSocket and relays pushes. One instance for the app,
 * since pushes are few and small. Sockets hibernate, so idle clients cost
 * nothing, and are tagged with what they show.
 */
import { DurableObject } from "cloudflare:workers";
import type { AppBindings } from "../../lib/context";
import { LibraryId } from "../library/library-id";
import {
    type AgentPresence,
    PUSH_DESIGN_PARAM,
    PUSH_LISTENING_PARAM,
    PUSH_LIBRARY_PARAM,
    PUSH_PING,
    PUSH_PONG,
    PUSH_READER_PARAM,
    PUSH_USER_PARAM,
    PUSH_WORKSPACE_PARAM,
    type PushMessage,
    PushType
} from "./contract";

/** A tag can be 256 characters long. */
const DESIGN_ID = /^[\w-]{1,100}$/;

/** An agent that waits under a minute at a time is still listening between two waits. */
const LINGER_MS = 20_000;

/** An agent thinks this long between one check of its change and the next, at the most. */
const CHANGING_MS = 10 * 60_000;

export class ClientRelay extends DurableObject<AppBindings> {
    lingerMs = LINGER_MS;
    /** The robots whose last listener has only just gone. */
    private readonly lingering = new Map<
        string,
        ReturnType<typeof setTimeout>
    >();

    constructor(ctx: DurableObjectState, env: AppBindings) {
        super(ctx, env);
        // Answered without waking this up
        ctx.setWebSocketAutoResponse(
            new WebSocketRequestResponsePair(PUSH_PING, PUSH_PONG)
        );
    }

    fetch(request: Request): Response {
        const params = new URL(request.url).searchParams;
        const libraryId = params.get(PUSH_LIBRARY_PARAM);
        const workspaceKey = params.get(PUSH_WORKSPACE_PARAM);
        const designId = params.get(PUSH_DESIGN_PARAM);
        const userId = params.get(PUSH_USER_PARAM);
        const listeningTo = params.getAll(PUSH_LISTENING_PARAM);
        const newlyHeard = listeningTo.filter((id) => !this.isListening(id));
        const [client, server] = Object.values(new WebSocketPair());
        this.ctx.acceptWebSocket(server, [
            ...(isLibraryId(libraryId) ? [libraryId] : []),
            // The Onshape workspace this client was launched in, so a push or
            // pull started there reaches the people in it and nobody else.
            ...(workspaceKey ? [workspaceKey] : []),
            ...(designId && DESIGN_ID.test(designId) ? [designId] : []),
            ...(params.has(PUSH_READER_PARAM) ? [READERS_TAG] : []),
            ...(userId ? [userTag(userId)] : []),
            ...listeningTo.map(listeningTag)
        ]);
        newlyHeard.forEach((id) => this.tellAgents(id));
        return new Response(null, { status: 101, webSocket: client });
    }

    /** To the clients tagged with what the message is about, or to all. */
    broadcast(message: PushMessage): void {
        const sockets = this.ctx.getWebSockets(toTag(message));
        if (message.type === PushType.DESIGN) {
            sockets.push(
                ...this.ctx.getWebSockets(listeningTag(message.designId))
            );
        }
        send(sockets, message);
    }

    /** To the clients with any of these tags, each once. */
    tell(tags: string[], message: PushMessage): void {
        const sockets = tags.flatMap((tag) => this.ctx.getWebSockets(tag));
        send(new Set(sockets), message);
    }

    webSocketClose(socket: WebSocket): Promise<void> {
        return this.stopListening(socket);
    }

    webSocketError(socket: WebSocket): Promise<void> {
        return this.stopListening(socket);
    }

    /** What agents do about a robot. One listening to the robot a proposal is for hears the proposal's comments too. */
    async presenceOf(
        designId: string,
        proposalFor?: string
    ): Promise<AgentPresence> {
        const designIds = proposalFor ? [designId, proposalFor] : [designId];
        const checked = await this.latest(designIds.map(checkedKey));
        const next = await this.latest(designIds.map(nextKey));
        return {
            isListening: designIds.some((id) => this.isListening(id)),
            checkedAt: checked,
            nextCheckAt: next && next > Date.now() ? next : undefined,
            workingUntil: await this.latest([workingKey(designId)])
        };
    }

    /** Without `nextMinutes`, what an agent said before still holds, as it can look sooner. None at all is 0. */
    async noteChecked(designId: string, nextMinutes?: number): Promise<void> {
        const now = Date.now();
        await this.ctx.storage.put(checkedKey(designId), now);
        if (nextMinutes !== undefined) {
            const next = now + nextMinutes * 60_000;
            await this.ctx.storage.put(nextKey(designId), next);
        }
        this.tellAgents(designId);
    }

    /** That an agent is changing the design, or no longer is. */
    async noteChanging(
        designIds: string[],
        isChanging: boolean
    ): Promise<void> {
        for (const id of designIds) {
            const until = isChanging ? Date.now() + CHANGING_MS : 0;
            await this.ctx.storage.put(workingKey(id), until);
            this.tellAgents(id);
        }
    }

    private async latest(keys: string[]): Promise<number | undefined> {
        const found = await this.ctx.storage.get<number>(keys);
        return found.size ? Math.max(...found.values()) : undefined;
    }

    private isListening(designId: string, except?: WebSocket): boolean {
        return (
            this.lingering.has(designId) ||
            this.ctx
                .getWebSockets(listeningTag(designId))
                .some((socket) => socket !== except)
        );
    }

    private async stopListening(socket: WebSocket): Promise<void> {
        const stopped = this.ctx.getTags(socket).flatMap(listenedTo);
        for (const id of stopped) {
            clearTimeout(this.lingering.get(id));
            this.lingering.delete(id);
            if (this.isListening(id, socket)) continue;
            this.lingering.set(
                id,
                setTimeout(() => {
                    this.lingering.delete(id);
                    if (!this.isListening(id)) this.tellAgents(id);
                }, this.lingerMs)
            );
            await this.ctx.storage.put(checkedKey(id), Date.now());
        }
    }

    private tellAgents(designId: string): void {
        this.broadcast({ type: PushType.DESIGN_AGENTS, designId });
    }
}

function send(sockets: Iterable<WebSocket>, message: PushMessage): void {
    const data = JSON.stringify(message);
    for (const socket of sockets) {
        try {
            socket.send(data);
        } catch {
            // Closing already; its client reconnects and resyncs.
        }
    }
}

/** Every page of Aster's, whoever reads it. */
export const READERS_TAG = "readers";

/** The pages of Aster's someone is signed in to. */
export function userTag(userId: string): string {
    return `user:${userId}`;
}

const LISTENING = "listening:";

/** Apart from who has the robot open, so that they can be told whether one is listening. */
function listeningTag(designId: string): string {
    return LISTENING + designId;
}

/** The robot a {@link listeningTag} is of, or none for another tag. */
function listenedTo(tag: string): string[] {
    return tag.startsWith(LISTENING) ? [tag.slice(LISTENING.length)] : [];
}

function checkedKey(designId: string): string {
    return `checked:${designId}`;
}

function workingKey(designId: string): string {
    return `working:${designId}`;
}

function nextKey(designId: string): string {
    return `next-check:${designId}`;
}

/** Which sockets a message is for; undefined is every one of them. */
function toTag(message: PushMessage): string | undefined {
    switch (message.type) {
        case PushType.THUMBNAIL:
        case PushType.FEATURESCRIPTS:
            return undefined;
        case PushType.CACHE_VERSION:
            return READERS_TAG;
        case PushType.VERSION_JOB:
        case PushType.ASSEMBLY_JOB:
            return message.workspaceKey;
        case PushType.DESIGN:
        case PushType.DESIGN_JOB:
        case PushType.DESIGN_AGENTS:
            return message.designId;
        default:
            return message.libraryId;
    }
}

function isLibraryId(value: string | null): value is LibraryId {
    return Object.values<string | null>(LibraryId).includes(value);
}

/** The one instance every client connects to. */
export function getClientRelay(env: AppBindings) {
    return env.CLIENT_RELAY.getByName("all");
}
