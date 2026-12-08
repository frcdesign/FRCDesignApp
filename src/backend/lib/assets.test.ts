import { describe, expect, it } from "vitest";
import { Hono } from "hono";
import type { AppContextEnv } from "./context";
import { serveAsset } from "./assets";

function serve(found: Response): Promise<Response> {
    const app = new Hono<AppContextEnv>();
    app.get("/assets/*", serveAsset);
    const env = { ASSETS: { fetch: () => Promise.resolve(found) } };
    return Promise.resolve(app.request("/assets/route-abc.js", {}, env));
}

describe("serveAsset", () => {
    it("caches a chunk it finds for good", async () => {
        const response = await serve(
            new Response("export {}", {
                headers: { "Content-Type": "text/javascript" }
            })
        );
        expect(response.status).toBe(200);
        expect(response.headers.get("Cache-Control")).toContain("immutable");
        expect(await response.text()).toBe("export {}");
    });

    it("turns the SPA fallback into a 404 nothing caches", async () => {
        const response = await serve(
            new Response("<!doctype html>", {
                headers: { "Content-Type": "text/html; charset=utf-8" }
            })
        );
        expect(response.status).toBe(404);
        expect(response.headers.get("Cache-Control")).toBe("no-store");
    });

    it("passes a revalidation through uncached", async () => {
        const response = await serve(new Response(null, { status: 304 }));
        expect(response.status).toBe(304);
        expect(response.headers.get("Cache-Control")).toBeNull();
    });
});
