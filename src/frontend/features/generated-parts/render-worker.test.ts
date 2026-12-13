import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RenderReply, RenderRequest } from "./worker-protocol";

const kernel = vi.hoisted(() => ({
    loaded: false,
    release: (): void => undefined
}));

// OpenCascade's 50 MB arrives well after the render source: here, only once released.
vi.mock("opencascade.js/dist/opencascade.full.js", () => ({
    default: () =>
        new Promise((resolve) => {
            kernel.release = () => resolve({});
        })
}));

vi.mock("../../../../fs/src/eval/geometry.ts", () => ({
    hasGeometryKernel: () => kernel.loaded,
    setGeometryKernel: () => {
        kernel.loaded = true;
    }
}));

// As the real evaluator does, a geometry evaluator refuses to start without the kernel.
vi.mock("../../../../fs/src/cli/render-part.ts", () => ({
    RenderError: class extends Error {},
    sourceEvaluator: () => {
        if (!kernel.loaded) {
            throw new Error("Modeling geometry needs OpenCascade");
        }
        return {};
    },
    renderPart: () => ({ files: { json: new Uint8Array([123, 125]) } })
}));

const REQUEST: RenderRequest = {
    id: 1,
    sourceUrl: "/api/generated-parts/source?release=fasteners%2Fv1",
    wasmUrl: "/api/generated-parts/opencascade/1.wasm",
    studio: "screw",
    choices: { size: "NO_8_32", head: "BUTTON" }
};

let replies: RenderReply[];
let worker: { onmessage?: (event: { data: RenderRequest }) => void };

beforeEach(async () => {
    kernel.loaded = false;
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
    it("renders a first request once OpenCascade loads, though the source arrives first", async () => {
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
});
