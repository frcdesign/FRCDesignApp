import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RenderReply, RenderRequest } from "./worker-protocol";

const kernel = vi.hoisted(() => ({
    loaded: false,
    release: (): void => undefined
}));

// brepkit's 14 MB can arrive well after the render source: here, only once released.
vi.mock("./load-kernel", () => ({
    loadKernel: () =>
        new Promise<void>((resolve) => {
            kernel.release = () => {
                kernel.loaded = true;
                resolve();
            };
        })
}));

const render = vi.hoisted(() => ({ refused: false }));

// As the real evaluator does, a geometry evaluator refuses to start without the kernel.
vi.mock("../../../../fs/src/cli/render-part.ts", () => {
    class RenderError extends Error {}
    class FeatureError extends RenderError {
        pageMesh = { status: { type: "ERROR", message: "Too big." } };
    }
    return {
        RenderError,
        FeatureError,
        sourceEvaluator: () => {
            if (!kernel.loaded) {
                throw new Error("Modeling geometry needs brepkit");
            }
            return {};
        },
        renderPart: () => {
            if (render.refused) {
                throw new FeatureError("screw: Too big.");
            }
            return { files: { json: new Uint8Array([123, 125]) } };
        }
    };
});

const REQUEST: RenderRequest = {
    id: 1,
    sourceUrl: "/api/generated-parts/source?release=fasteners%2Fv1",
    studio: "screw",
    choices: { size: "NO_8_32", head: "BUTTON" }
};

let replies: RenderReply[];
let worker: { onmessage?: (event: { data: RenderRequest }) => void };

beforeEach(async () => {
    kernel.loaded = false;
    render.refused = false;
    replies = [];
    worker = {};
    vi.stubGlobal(
        "self",
        Object.assign(worker, {
            postMessage: (reply: RenderReply) => replies.push(reply)
        })
    );
    vi.stubGlobal(
        "fetch",
        vi.fn(() => Promise.resolve(Response.json({ studios: {} })))
    );
    vi.resetModules();
    await import("./render-worker");
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("render worker", () => {
    it("renders a first request once brepkit loads, though the source arrives first", async () => {
        worker.onmessage?.({ data: REQUEST });
        await vi.waitFor(() => expect(fetch).toHaveBeenCalled());
        await new Promise((resolve) => setTimeout(resolve, 0));
        kernel.release();

        await vi.waitFor(() => expect(replies).toHaveLength(1));
        expect(replies[0]).toEqual({
            id: 1,
            files: { json: new Uint8Array([123, 125]) }
        });
    });

    it("answers a feature's own error with what it shows", async () => {
        render.refused = true;
        worker.onmessage?.({ data: REQUEST });
        await vi.waitFor(() => expect(fetch).toHaveBeenCalled());
        kernel.release();

        await vi.waitFor(() => expect(replies).toHaveLength(1));
        expect(replies[0]).toMatchObject({
            unbuildable: true,
            refusal: { status: { type: "ERROR", message: "Too big." } }
        });
    });
});
