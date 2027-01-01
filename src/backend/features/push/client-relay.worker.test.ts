import { runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { describe, expect, it, vi } from "vitest";
import { createTestApp } from "../../../__test_utils__";
import { LibraryId } from "../library/library-id";
import {
    PUSH_PING,
    PUSH_PONG,
    PUSH_ROUTE,
    type PushMessage,
    PushType
} from "./contract";
import { getClientRelay } from "./client-relay";

/** A client connected for what it shows, collecting what it is sent. */
async function connect(shown: Record<string, string>) {
    const res = await createTestApp().request(
        `/api${PUSH_ROUTE}?${new URLSearchParams(shown)}`,
        { headers: { Upgrade: "websocket" } },
        env
    );
    expect(res.status).toBe(101);
    const socket = res.webSocket;
    if (!socket) {
        throw new Error("No WebSocket in the upgrade response");
    }
    socket.accept();
    const received: PushMessage[] = [];
    socket.addEventListener("message", (event) => {
        if (event.data === PUSH_PONG) return;
        received.push(JSON.parse(event.data as string) as PushMessage);
    });
    return { socket, received };
}

/** Lets a message cross from the Durable Object to its sockets. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

describe("the push hub", () => {
    it("wants a WebSocket upgrade", async () => {
        const res = await createTestApp().request(`/api${PUSH_ROUTE}`, {}, env);
        expect(res.status).toBe(426);
    });

    it("answers a client that asks whether it's still there", async () => {
        const { socket } = await connect({});
        const answer = new Promise((resolve) =>
            socket.addEventListener("message", ({ data }) => resolve(data))
        );
        socket.send(PUSH_PING);
        expect(await answer).toBe(PUSH_PONG);
        socket.close();
    });

    it("sends a library's messages to its viewers alone", async () => {
        const frc = await connect({ library: LibraryId.FRC_DESIGN_LIB });
        const ftc = await connect({ library: LibraryId.CONFIG_LIB });
        const message: PushMessage = {
            type: PushType.LIBRARY,
            libraryId: LibraryId.FRC_DESIGN_LIB,
            version: 2
        };

        await getClientRelay(env).broadcast(message);
        await settle();

        expect(frc.received).toEqual([message]);
        expect(ftc.received).toEqual([]);
        frc.socket.close();
        ftc.socket.close();
    });

    it("sends a robot's changes to whoever has it open", async () => {
        const one = await connect({ design: "one" });
        const two = await connect({ design: "two" });
        const message: PushMessage = { type: PushType.DESIGN, designId: "one" };

        await getClientRelay(env).broadcast(message);
        await settle();

        expect(one.received).toEqual([message]);
        expect(two.received).toEqual([]);
        one.socket.close();
        two.socket.close();
    });

    it("tells a robot's viewers when an agent starts and stops listening", async () => {
        const relay = getClientRelay(env);
        await runInDurableObject(relay, (instance) => {
            instance.lingerMs = 1000;
        });
        const viewer = await connect({ design: "heard" });
        const listen = async () => {
            const { webSocket } = await relay.fetch(
                "https://relay/?listening=heard",
                { headers: { Upgrade: "websocket" } }
            );
            webSocket!.accept();
            return webSocket!;
        };
        const push = { type: PushType.DESIGN_AGENTS, designId: "heard" };
        const presence = () => relay.presenceOf("heard");
        expect(await presence()).toEqual({ isListening: false });

        const first = await listen();
        await settle();
        expect(viewer.received).toEqual([push]);
        first.close();
        await settle();
        // Between two waits, it's still listening
        expect((await presence()).isListening).toBe(true);
        const second = await listen();
        await new Promise((resolve) => setTimeout(resolve, 1100));
        expect(viewer.received).toEqual([push]);

        second.close();
        await vi.waitFor(
            () => expect(viewer.received).toEqual([push, push]),
            3000
        );
        expect(await presence()).toEqual({
            isListening: false,
            checkedAt: expect.any(Number) as number
        });
        viewer.socket.close();
    });

    it("keeps when an agent looks next until it says otherwise", async () => {
        const relay = getClientRelay(env);
        const next = async () => (await relay.presenceOf("polled")).nextCheckAt;
        await relay.noteChecked("polled", 30);
        const said = await next();
        expect(said).toBeGreaterThan(Date.now() + 29 * 60_000);
        await relay.noteChecked("polled");
        expect(await next()).toBe(said);
        await relay.noteChecked("polled", 0);
        expect(await next()).toBeUndefined();
    });

    it("says that an agent is changing a robot until it's done", async () => {
        const relay = getClientRelay(env);
        const until = async (id: string) =>
            (await relay.presenceOf(id)).workingUntil;
        await relay.noteChanging(["idea", "robot"], true);
        expect(await until("idea")).toBeGreaterThan(Date.now());
        expect(await until("robot")).toBeGreaterThan(Date.now());
        await relay.noteChanging(["idea"], false);
        expect(await until("idea")).toBe(0);
    });

    it("sends a message for no library to everyone", async () => {
        const frc = await connect({ library: LibraryId.FRC_DESIGN_LIB });
        const ftc = await connect({ library: LibraryId.CONFIG_LIB });

        const message: PushMessage = {
            type: PushType.THUMBNAIL,
            elementId: "e1",
            microversionId: "mv1",
            configurationKey: ""
        };
        await getClientRelay(env).broadcast(message);
        await settle();

        expect(frc.received).toEqual([message]);
        expect(ftc.received).toEqual([message]);
        frc.socket.close();
        ftc.socket.close();
    });
});
