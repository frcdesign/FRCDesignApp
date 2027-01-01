import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AccessLevel } from "../features/auth/access-level";
import { LibraryId } from "../features/library/library-id";
import { ApiErrorKind } from "./api-error";
import { createTestApp, jsonRequest, resetDb } from "../../__test_utils__";
import { getDb } from "../db/client";
import { keepLogs } from "../features/server-logs/keep-logs";
import {
    LOG_KEPT_DAYS,
    LogLevel,
    type LogsOut
} from "../features/server-logs/contract";
import { logLines } from "../features/server-logs/schema";
import { deleteOldLogs } from "../features/server-logs/store";
import { OnshapeRateLimitError } from "./onshape/client";

const db = getDb(env.DB);

describe("api error responses", () => {
    beforeEach(async () => {
        await resetDb(db);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    // Written for the user, and the kind tells the client what to offer them.
    it("marks a signed-out caller's refusal as needing a sign-in", async () => {
        const app = createTestApp({ signedIn: false });

        const res = await app.request(
            `/api/group-order/library/${LibraryId.FRC_DESIGN_LIB}`,
            jsonRequest("POST"),
            env
        );

        expect(res.status).toBe(401);
        expect(await res.json<unknown>()).toMatchObject({
            kind: ApiErrorKind.SIGN_IN_REQUIRED,
            message: expect.stringContaining("signed in")
        });
    });

    it("marks a caller without the access as forbidden", async () => {
        const app = createTestApp({ accessLevel: AccessLevel.USER });

        const res = await app.request(
            `/api/group-order/library/${LibraryId.FRC_DESIGN_LIB}`,
            jsonRequest("POST"),
            env
        );

        expect(res.status).toBe(403);
        expect(await res.json<unknown>()).toMatchObject({
            kind: ApiErrorKind.FORBIDDEN,
            message: expect.stringContaining("admin team")
        });
    });

    it("marks a rejected request as internal", async () => {
        const app = createTestApp({ accessLevel: AccessLevel.ADMIN });

        const res = await app.request(
            `/api/group-order/library/${LibraryId.FRC_DESIGN_LIB}`,
            jsonRequest("POST", { groupOrder: "not-an-array" }),
            env
        );

        expect(res.status).toBe(400);
        expect(await res.json<unknown>()).toMatchObject({
            kind: ApiErrorKind.INTERNAL
        });
    });

    it("logs an unexpected error under the request's Ray ID, and names it in the response", async () => {
        const logged = vi
            .spyOn(console, "error")
            .mockImplementation(() => undefined);
        const error = new Error("Failed query: select 1", {
            cause: new Error("D1_ERROR: no such table: favorites")
        });
        const app = createTestApp();
        app.post("/api/test-crash", () => {
            throw error;
        });

        const res = await app.request(
            "/api/test-crash",
            { method: "POST", headers: { "cf-ray": "8f00ba11-IAD" } },
            env
        );

        expect(res.status).toBe(500);
        expect(await res.json<unknown>()).toEqual({
            kind: ApiErrorKind.INTERNAL,
            message: "Internal Server Error",
            errorId: "8f00ba11-IAD"
        });
        // The message and its cause are spelled out: Workers Logs drops them from the stack.
        expect(logged).toHaveBeenCalledWith(
            "Server error 8f00ba11-IAD: Error: Failed query: select 1 <- Error: D1_ERROR: no such table: favorites",
            error
        );
    });

    it("names an Onshape rate limit's Ray ID and its wait, so a report finds the call and the client holds off", async () => {
        const logged = vi
            .spyOn(console, "warn")
            .mockImplementation(() => undefined);
        const app = createTestApp();
        app.post("/api/test-limited", () => {
            throw new OnshapeRateLimitError("slow down", 86326, {
                method: "POST",
                path: "/assemblies/d/x/features"
            });
        });

        const res = await app.request(
            "/api/test-limited",
            { method: "POST", headers: { "cf-ray": "8f00ba11-IAD" } },
            env
        );

        expect(res.status).toBe(429);
        expect(await res.json<unknown>()).toEqual({
            kind: ApiErrorKind.HANDLED,
            message:
                "Onshape is limiting requests. Try again in about 24 hours.",
            retryAfterSeconds: 86326,
            errorId: "8f00ba11-IAD"
        });
        expect(logged).toHaveBeenCalledWith(
            expect.stringMatching(
                /^Onshape refused POST \/api\/test-limited \(8f00ba11-IAD\): .*retry after 86326s\) on POST \/assemblies\/d\/x\/features/
            )
        );
    });

    it("marks an unknown library as internal rather than explaining it", async () => {
        const app = createTestApp();

        const res = await app.request(
            "/api/library-data/library/not-a-library?v=1",
            jsonRequest("GET"),
            env
        );

        expect(res.status).toBe(400);
        expect(await res.json<unknown>()).toMatchObject({
            kind: ApiErrorKind.INTERNAL
        });
    });
});

describe("an answer that says nothing of caching", () => {
    // Cloudflare keeps one for two hours otherwise
    it("is kept out of Cloudflare's cache", async () => {
        const app = createTestApp();
        for (const path of ["/api/articles", "/api/designs", "/api/none"]) {
            const res = await app.request(path, jsonRequest("GET"), env);
            expect(res.headers.get("Cache-Control"), path).toBe(
                "private, no-store"
            );
        }
    });
});

describe("the kept log", () => {
    beforeEach(async () => {
        await db.delete(logLines);
    });

    const ask = (accessLevel: AccessLevel, query = "") =>
        createTestApp({ accessLevel }).request(`/api/logs${query}`, {}, env);
    const read = async (query = "") =>
        (await (await ask(AccessLevel.ADMIN, query)).json<LogsOut>()).lines;

    /** A console of its own, so nothing else here is kept. */
    function keptConsole() {
        const written = { warn: vi.fn(), error: vi.fn() };
        const console = { ...written };
        keepLogs(env.DB, console);
        return { console, written };
    }

    it("has warnings and errors for the app's admins, and is still logged as before", async () => {
        const { console, written } = keptConsole();
        const error = new Error("It broke");
        console.error("Server error ray-1: Error: It broke", error);
        console.warn("Launch needs sign-in", { problem: "no session" });

        expect(written.error).toHaveBeenCalledWith(
            "Server error ray-1: Error: It broke",
            error
        );
        await vi.waitFor(async () => expect(await read()).toHaveLength(2));
        const [found, ...rest] = await read("?search=RAY-1");
        expect(rest).toEqual([]);
        expect(found).toMatchObject({
            level: LogLevel.ERROR,
            message: "Server error ray-1: Error: It broke",
            detail: expect.stringMatching(/^\s+at /) as string
        });
        expect(await read("?level=warning")).toMatchObject([
            { detail: '{"problem":"no session"}' }
        ]);
        expect((await ask(AccessLevel.EDITOR)).status).toBe(403);

        const later = Date.now() + (LOG_KEPT_DAYS + 1) * 86_400_000;
        await deleteOldLogs(db, later);
        expect(await read()).toEqual([]);
    });

    it("leaves out a failed query's values, which can be anyone's", async () => {
        const { console } = keptConsole();
        const failed = new Error(
            "Failed query: insert into accounts values (?, ?)\nparams: kid@school.org,\nKid",
            { cause: new Error("D1 is down") }
        );
        console.error(`Server error: ${failed.message}`, failed);

        await vi.waitFor(async () => expect(await read()).toHaveLength(1));
        const kept = JSON.stringify(await read());
        expect(kept).toContain("insert into accounts");
        expect(kept).toContain("D1 is down");
        expect(kept).not.toContain("kid@school.org");
        expect(kept).not.toContain("Kid");
    });

    it("stops keeping a fault that logs without end", async () => {
        const { console, written } = keptConsole();
        for (let logged = 0; logged < 100; logged++) console.warn("Again");
        await vi.waitFor(async () => expect(await read()).toHaveLength(60));
        expect(written.warn).toHaveBeenCalledTimes(100);
    });
});
