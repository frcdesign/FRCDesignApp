import { afterEach, describe, expect, it, vi } from "vitest";
import {
    endpointOf,
    OAuthApi,
    OnshapeApi,
    OnshapeApiError,
    OnshapeRateLimitError,
    type OnshapeRequest,
    OnshapeTimeoutError,
    setOnshapeObserver
} from "./client";

/** Minimal concrete client whose `_request` returns a canned response. */
class TestApi extends OnshapeApi {
    /** What the last call handed the transport, for asserting on the signal. */
    lastInit?: RequestInit;
    lastUrl?: string;

    constructor(private readonly response: Response) {
        super();
    }
    protected _request(
        _method: string,
        url: string,
        init: RequestInit
    ): Promise<Response> {
        this.lastInit = init;
        this.lastUrl = url;
        return Promise.resolve(this.response.clone());
    }
}

describe("OnshapeApi.send", () => {
    it("answers a failure instead of throwing, at the version asked for", async () => {
        const api = new TestApi(new Response("boom", { status: 429 }));
        const response = await api.send("GET", "/toolbar/tools", {
            version: 14
        });
        expect(response.status).toBe(429);
        expect(api.lastUrl).toBe(
            "https://cad.onshape.com/api/v14/toolbar/tools?"
        );
    });
});

describe("OnshapeApi error handling", () => {
    it("throws OnshapeRateLimitError with the Retry-After seconds on 429", async () => {
        const api = new TestApi(
            new Response("rate limited", {
                status: 429,
                headers: { "Retry-After": "450" }
            })
        );
        await expect(api.get("/x")).rejects.toMatchObject({
            name: "OnshapeRateLimitError",
            retryAfterSeconds: 450,
            status: 429
        });
    });

    it("names the call and its limit headers in a 429's message", async () => {
        const api = new TestApi(
            new Response("slow down", {
                status: 429,
                headers: {
                    "Retry-After": "86326",
                    "x-rate-limit-remaining": "0"
                }
            })
        );
        const path = "/assemblies/d/0123456789abcdef01234567/features";
        await expect(api.post(path)).rejects.toThrow(
            `Onshape API error 429 (retry after 86326s) on POST ${path}, Retry-After 86326, x-rate-limit-remaining 0: slow down`
        );
    });

    it("says when a 429 sent no limit headers", async () => {
        const api = new TestApi(new Response("", { status: 429 }));
        await expect(api.get("/x")).rejects.toThrow(
            "on GET /x, no Retry-After, no x-rate-limit-remaining"
        );
    });

    it("falls back to a default when Retry-After is missing", async () => {
        const api = new TestApi(new Response("rate limited", { status: 429 }));
        await expect(api.get("/x")).rejects.toMatchObject({
            retryAfterSeconds: 60
        });
    });

    it("aborts a call that never answers", async () => {
        const api = new TestApi(new Response("{}"));
        await api.get("/x");
        expect(api.lastInit?.signal).toBeInstanceOf(AbortSignal);
        expect(api.lastInit?.signal?.aborted).toBe(false);
    });

    it("names a call that timed out, and how long it waited", async () => {
        const api = new (class extends OnshapeApi {
            protected _request(): Promise<Response> {
                return Promise.reject(
                    new DOMException("timed out", "TimeoutError")
                );
            }
        })();
        const request = api.get("/x", { timeoutMs: 20_000 });
        await expect(request).rejects.toBeInstanceOf(OnshapeTimeoutError);
        await expect(request).rejects.toThrow("no answer after 20 s");
    });

    it("lets a caller's own signal win", async () => {
        const api = new TestApi(new Response("{}"));
        const controller = new AbortController();
        await api.get("/x", { signal: controller.signal });
        expect(api.lastInit?.signal).toBe(controller.signal);
    });

    it("throws a plain OnshapeApiError for non-429 failures", async () => {
        const api = new TestApi(new Response("boom", { status: 500 }));
        const request = api.get("/x");
        await expect(request).rejects.toBeInstanceOf(OnshapeApiError);
        await expect(request).rejects.not.toBeInstanceOf(OnshapeRateLimitError);
        await expect(request).rejects.toMatchObject({ status: 500 });
    });
});

describe("endpointOf", () => {
    it.each([
        ["/documents/0123456789abcdef01234567", "/documents/:id"],
        ["/documents/d/abc/w/def/elements", "/documents/d/:id/w/:id/elements"],
        ["/thumbnails/d/a/v/b/s/300x300", "/thumbnails/d/:id/v/:id/s/300x300"],
        [
            "/assemblies/d/a/w/b/e/c/features/featureid/MxY%2F1",
            "/assemblies/d/:id/w/:id/e/:id/features/featureid/:id"
        ]
    ])("names %s without its ids", (path, endpoint) => {
        expect(endpointOf(path)).toBe(endpoint);
    });
});

describe("the Onshape observer", () => {
    const observed: OnshapeRequest[] = [];

    function observe(...answers: (Response | Error)[]) {
        observed.length = 0;
        setOnshapeObserver((request) => observed.push(request));
        const fetchMock = vi.fn();
        for (const answer of answers) {
            if (answer instanceof Error)
                fetchMock.mockRejectedValueOnce(answer);
            else fetchMock.mockResolvedValueOnce(answer);
        }
        vi.stubGlobal("fetch", fetchMock);
        return new OAuthApi("old", () => Promise.resolve("new"));
    }

    afterEach(() => {
        setOnshapeObserver(undefined);
        vi.unstubAllGlobals();
    });

    it("is told of both requests of a call retried after a 401", async () => {
        const api = observe(
            new Response("", { status: 401 }),
            Response.json({ ok: true })
        );
        await api.get("/documents/d/abc123/versions");
        expect(observed).toEqual([
            {
                method: "GET",
                endpoint: "/documents/d/:id/versions",
                status: "401",
                durationMs: expect.any(Number) as number
            },
            expect.objectContaining({ status: "200" })
        ]);
    });

    it("is told of a request that never answered", async () => {
        const timeout = new DOMException("too slow", "TimeoutError");
        const api = observe(timeout, new Error("network"));
        await expect(api.get("/x")).rejects.toThrow(OnshapeTimeoutError);
        await expect(api.get("/x")).rejects.toThrow("network");
        expect(observed.map((each) => each.status)).toEqual([
            "timeout",
            "failed"
        ]);
    });
});
