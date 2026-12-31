/** Telling an agent of its team's next comment. Its computer can't be reached, so it asks, and is answered once there is one. */
import { getDb } from "../../db/client";
import type { AppBindings } from "../../lib/context";
import { getClientRelay } from "../push/client-relay";
import { MAX_LISTENING, PUSH_LISTENING_PARAM } from "../push/contract";
import { listOpenProposals } from "./proposals";
import { getOpenComments } from "./store";

/** A push can be missed, and an agent that said it was on a comment can have stopped. */
const LOOK_AGAIN_MS = 60_000;

/** Those of a robot and its open proposals the team has asked something on since. */
export async function findAsked(
    env: AppBindings,
    designId: string,
    after: Date
): Promise<string[]> {
    const db = getDb(env.DB);
    const proposals = await listOpenProposals(db, [designId]);
    const ids = [designId, ...proposals.map(({ id }) => id)];
    const open = await getOpenComments(db, ids);
    return ids.filter((id) => (open.get(id)?.askedAt ?? after) > after);
}

/** The same, waiting until there's one. `allow` throws once whoever asks may no longer be told. */
export async function waitForAsked(
    env: AppBindings,
    designId: string,
    {
        after,
        ms,
        signal,
        allow
    }: {
        after: Date;
        ms: number;
        signal?: AbortSignal;
        allow: () => Promise<unknown>;
    }
): Promise<string[]> {
    const end = Date.now() + ms;
    // Before the first look, so that nothing falls in between
    let pushes = await listenTo(env, designId);
    try {
        for (;;) {
            await allow();
            const asked = await findAsked(env, designId, after);
            const left = end - Date.now();
            if (asked.length || left <= 0 || signal?.aborted) return asked;
            await pushes.next(Math.min(left, LOOK_AGAIN_MS), signal);
            // A deploy closes every socket
            if (pushes.isClosed()) pushes = await listenTo(env, designId);
        }
    } finally {
        pushes.close();
    }
}

async function listenTo(env: AppBindings, designId: string) {
    const proposals = await listOpenProposals(getDb(env.DB), [designId]);
    const url = new URL("https://relay/");
    for (const { id } of [{ id: designId }, ...proposals].slice(
        0,
        MAX_LISTENING
    )) {
        url.searchParams.append(PUSH_LISTENING_PARAM, id);
    }
    const { webSocket: socket } = await getClientRelay(env).fetch(url, {
        headers: { Upgrade: "websocket" }
    });
    if (!socket) throw new Error("The relay gave no WebSocket");
    let isTold = false;
    let wake: (() => void) | undefined;
    const tell = () => {
        isTold = true;
        wake?.();
    };
    let isClosed = false;
    socket.addEventListener("message", tell);
    socket.addEventListener("close", () => {
        isClosed = true;
        tell();
    });
    socket.accept();
    return {
        /** Until there's a push, or one came since the last time. */
        next: async (ms: number, signal?: AbortSignal) => {
            if (!isTold) {
                await new Promise<void>((resolve) => {
                    const timer = setTimeout(resolve, ms);
                    wake = () => {
                        clearTimeout(timer);
                        resolve();
                    };
                    signal?.addEventListener("abort", wake, { once: true });
                });
            }
            wake = undefined;
            isTold = false;
        },
        isClosed: () => isClosed,
        close: () => socket.close()
    };
}
