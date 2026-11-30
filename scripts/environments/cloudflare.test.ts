import { describe, expect, it } from "vitest";
import {
    Cloudflare,
    prsWithWorkers,
    provision,
    teardown
} from "./cloudflare.ts";

interface Call {
    method: string;
    path: string;
    body?: unknown;
}

/** Cloudflare's API in memory: what exists, and every call made. */
function fakeCloudflare(existing: {
    databases?: { uuid: string; name: string }[];
    namespaces?: { id: string; title: string }[];
    buckets?: string[];
    scripts?: string[];
}) {
    const calls: Call[] = [];
    const databases = [...(existing.databases ?? [])];
    const namespaces = [...(existing.namespaces ?? [])];
    const buckets = new Set(existing.buckets ?? []);
    const reply = (result: unknown, status = 200) =>
        new Response(
            JSON.stringify({
                success: status < 400,
                errors: status < 400 ? [] : [{ code: status, message: "nope" }],
                result
            }),
            { status }
        );
    const handle = (url: string, init?: RequestInit): Response => {
        const path = url.replace(/^.*\/accounts\/account/, "");
        const method = init?.method ?? "GET";
        const body =
            typeof init?.body === "string"
                ? (JSON.parse(init.body) as { name?: string })
                : undefined;
        calls.push({ method, path, body });
        if (method === "GET" && path.startsWith("/d1/database"))
            return reply(databases);
        if (method === "POST" && path === "/d1/database") {
            const made = { uuid: "new-d1", name: body?.name ?? "" };
            databases.push(made);
            return reply(made);
        }
        if (method === "GET" && path.startsWith("/storage/kv/namespaces"))
            return reply(namespaces);
        if (method === "POST" && path === "/storage/kv/namespaces")
            return reply({ id: "new-kv" });
        if (method === "GET" && path.startsWith("/r2/buckets/")) {
            return buckets.has(path.split("/")[3])
                ? reply({})
                : reply(null, 404);
        }
        if (method === "POST" && path === "/r2/buckets") return reply({});
        if (method === "GET" && path === "/workers/scripts") {
            return reply((existing.scripts ?? []).map((id) => ({ id })));
        }
        if (method === "DELETE")
            return path.includes("gone") ? reply(null, 404) : reply(null);
        return reply(null, 500);
    };
    return {
        cloudflare: new Cloudflare("token", "account", ((
            url: string,
            init?: RequestInit
        ) => Promise.resolve(handle(url, init))) as typeof fetch),
        calls
    };
}

describe("provisioning", () => {
    it("makes what's missing, and says the D1 is fresh", async () => {
        const { cloudflare, calls } = fakeCloudflare({});
        expect(await provision(cloudflare, "pr-7")).toEqual({
            d1Id: "new-d1",
            kvId: "new-kv",
            fresh: true
        });
        expect(
            calls
                .filter((call) => call.method === "POST")
                .map((call) => call.body)
        ).toEqual([
            { name: "frc-design-app-pr-7-db" },
            { title: "frc-design-app-pr-7" },
            { name: "frc-design-app-pr-7-blob" },
            { name: "frc-design-app-seed" }
        ]);
    });

    it("reuses what's there, so a later push keeps the environment's data", async () => {
        const { cloudflare, calls } = fakeCloudflare({
            databases: [{ uuid: "d1", name: "frc-design-app-pr-7-db" }],
            namespaces: [{ id: "kv", title: "frc-design-app-pr-7" }],
            buckets: ["frc-design-app-pr-7-blob", "frc-design-app-seed"]
        });
        expect(await provision(cloudflare, "pr-7")).toEqual({
            d1Id: "d1",
            kvId: "kv",
            fresh: false
        });
        expect(calls.some((call) => call.method === "POST")).toBe(false);
    });
});

describe("tearing down", () => {
    it("deletes the Worker first, then its Workflows, D1, KV and bucket", async () => {
        const { cloudflare, calls } = fakeCloudflare({
            databases: [{ uuid: "d1", name: "frc-design-app-pr-7-db" }],
            namespaces: [
                { id: "kv", title: "frc-design-app-pr-7" },
                { id: "other", title: "frc-design-app-pr-70" }
            ]
        });
        await teardown(cloudflare, "pr-7", ["reload-library-workflow"]);
        expect(
            calls
                .filter((call) => call.method === "DELETE")
                .map((call) => call.path)
        ).toEqual([
            "/workers/scripts/frc-design-app-pr-7?force=true",
            "/workflows/reload-library-workflow-pr-7",
            "/d1/database/d1",
            "/storage/kv/namespaces/kv",
            "/r2/buckets/frc-design-app-pr-7-blob"
        ]);
    });
});

describe("listing", () => {
    it("finds the pull requests with a Worker, and nothing else", async () => {
        const { cloudflare } = fakeCloudflare({
            scripts: [
                "frc-design-app-pr-12",
                "frc-design-app-staging",
                "frc-design-app-pr-3",
                "other-pr-4"
            ]
        });
        expect(await prsWithWorkers(cloudflare)).toEqual([3, 12]);
    });
});
