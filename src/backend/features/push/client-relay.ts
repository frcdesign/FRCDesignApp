/**
 * Holds every client's WebSocket and relays pushes. One instance for the app,
 * since pushes are few and small. Sockets hibernate, so idle clients cost
 * nothing, and are tagged with what they show.
 */
import { DurableObject } from "cloudflare:workers";
import type { AppBindings } from "../../lib/context";
import { LibraryId } from "../library/library-id";
import {
    PUSH_DESIGN_PARAM,
    PUSH_LISTENING_PARAM,
    PUSH_LIBRARY_PARAM,
    PUSH_WORKSPACE_PARAM,
    type PushMessage,
    PushType
} from "./contract";

/** A tag can be 256 characters long. */
const DESIGN_ID = /^[\w-]{1,100}$/;

export class ClientRelay extends DurableObject<AppBindings> {
    fetch(request: Request): Response {
        const params = new URL(request.url).searchParams;
        const libraryId = params.get(PUSH_LIBRARY_PARAM);
        const workspaceKey = params.get(PUSH_WORKSPACE_PARAM);
        const designId = params.get(PUSH_DESIGN_PARAM);
        const [client, server] = Object.values(new WebSocketPair());
        this.ctx.acceptWebSocket(server, [
            ...(isLibraryId(libraryId) ? [libraryId] : []),
            // The Onshape workspace this client was launched in, so a push or
            // pull started there reaches the people in it and nobody else.
            ...(workspaceKey ? [workspaceKey] : []),
            ...(designId && DESIGN_ID.test(designId) ? [designId] : []),
            ...params.getAll(PUSH_LISTENING_PARAM).map(listeningTag)
        ]);
        return new Response(null, { status: 101, webSocket: client });
    }

    /** To the clients tagged with what the message is about, or to all. */
    broadcast(message: PushMessage): void {
        const data = JSON.stringify(message);
        const sockets = this.ctx.getWebSockets(toTag(message));
        if (message.type === PushType.DESIGN) {
            sockets.push(
                ...this.ctx.getWebSockets(listeningTag(message.designId))
            );
        }
        for (const socket of sockets) {
            try {
                socket.send(data);
            } catch {
                // Closing already; its client reconnects and resyncs.
            }
        }
    }

    /** Whether an agent waits for this robot's comments. */
    isHeard(designId: string): boolean {
        return this.ctx.getWebSockets(listeningTag(designId)).length > 0;
    }
}

/** Apart from who has the robot open, so that they can be told whether one is listening. */
function listeningTag(designId: string): string {
    return `listening:${designId}`;
}

/** Which sockets a message is for; undefined is every one of them. */
function toTag(message: PushMessage): string | undefined {
    switch (message.type) {
        case PushType.THUMBNAIL:
        case PushType.FEATURESCRIPTS:
            return undefined;
        case PushType.VERSION_JOB:
        case PushType.ASSEMBLY_JOB:
            return message.workspaceKey;
        case PushType.DESIGN:
        case PushType.DESIGN_JOB:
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
