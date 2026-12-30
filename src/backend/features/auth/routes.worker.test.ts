import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AccessLevel } from "./access-level";
import { createTestApp, jsonRequest, resetDb } from "../../../__test_utils__";
import { eq } from "drizzle-orm";
import { createApp } from "../../app";
import { getDb } from "../../db/client";
import type { Account } from "../accounts/contract";
import { accounts, signInCodes } from "../accounts/schema";
import { productionAuth } from "./request-auth";

const db = getDb(env.DB);

describe("GET /access-data", () => {
    beforeEach(async () => {
        await resetDb(db);
    });

    it("returns the caller's access level", async () => {
        const app = createTestApp({ accessLevel: AccessLevel.EDITOR });

        const res = await app.request(
            "/api/access-data/library/frc-design-lib",
            jsonRequest("GET"),
            env
        );

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({
            maxAccessLevel: AccessLevel.EDITOR,
            signedIn: true,
            canSignInByEmail: true,
            seenHints: []
        });
    });

    it("reports signedIn: false when not signed in", async () => {
        const app = createTestApp({
            signedIn: false,
            accessLevel: AccessLevel.USER
        });

        const res = await app.request(
            "/api/access-data/library/frc-design-lib",
            jsonRequest("GET"),
            env
        );

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({
            maxAccessLevel: AccessLevel.USER,
            signedIn: false,
            canSignInByEmail: true,
            seenHints: []
        });
    });
});

const SESSION_COOKIE = "__Host-frc-design-app-session";

/** A signed-in session, as the OAuth callback would have left it. */
async function seedSession(sessionId: string) {
    await env.KV.put(
        `session:${sessionId}`,
        JSON.stringify({
            accessToken: "a",
            refreshToken: "r",
            expiresAt: Date.now() + 10000
        })
    );
}

describe("GET /auth/sign-out", () => {
    function signOut(redirectUrl: string, sessionId?: string) {
        return createTestApp().request(
            `/auth/sign-out?redirectUrl=${encodeURIComponent(redirectUrl)}`,
            {
                method: "GET",
                headers: sessionId
                    ? { Cookie: `${SESSION_COOKIE}=${sessionId}` }
                    : {},
                redirect: "manual"
            },
            env
        );
    }

    it("drops the session", async () => {
        await seedSession("session-1");

        const res = await signOut("/app/library/frc-design-lib", "session-1");

        expect(res.status).toBe(302);
        expect(res.headers.get("Location")).toBe("/app/library/frc-design-lib");
        expect(await env.KV.get("session:session-1")).toBeNull();
        expect(res.headers.get("Set-Cookie")).toContain(`${SESSION_COOKIE}=;`);
    });

    // Firefox partitions a frame's cookies regardless, so a second Set-Cookie
    // for the name would apply to the same cookie and undo the first.
    it("writes each cookie once per response, partitioned", async () => {
        await seedSession("session-1");

        const res = await signOut("/", "session-1");

        const written = res.headers
            .getSetCookie()
            .filter((cookie) => cookie.startsWith(`${SESSION_COOKIE}=`));
        expect(written).toHaveLength(1);
        expect(written[0]).toContain("Partitioned");
    });

    it("lands home rather than forwarding the caller offsite", async () => {
        for (const redirectUrl of ["https://example.com", "//example.com"]) {
            const res = await signOut(redirectUrl);
            expect(res.headers.get("Location")).toBe("/");
        }
    });

    it("signs out a caller who has no session to lose", async () => {
        const res = await signOut("/app");
        expect(res.status).toBe(302);
    });
});

describe("GET /auth/sign-in", () => {
    /** The route's response to a caller starting a sign-in. */
    function signIn(query: string, sessionId?: string) {
        return createTestApp().request(
            `/auth/sign-in?redirectUrl=%2Finit&${query}`,
            {
                method: "GET",
                headers: sessionId
                    ? { Cookie: `${SESSION_COOKIE}=${sessionId}` }
                    : {},
                redirect: "manual"
            },
            env
        );
    }

    /** The Onshape authorization url the route sends the caller to. */
    async function authorizationUrl(query: string): Promise<URL> {
        const res = await signIn(query);
        expect(res.status).toBe(302);
        return new URL(res.headers.get("Location")!);
    }

    // It has to match one registered on the Onshape OAuth app.
    it("names the callback on the app's own url", async () => {
        const url = await authorizationUrl("");
        expect(url.searchParams.get("redirect_uri")).toBe(
            `${env.APP_URL}/auth/callback`
        );
    });

    it("scopes the sign-in to the session's enterprise", async () => {
        const url = await authorizationUrl("sessionCompanyId=company-1");
        expect(url.searchParams.get("company_id")).toBe("company-1");
    });

    // Onshape answers a classroom's id with "Invalid company ID".
    it("names no company for a classroom, whose session company is cad", async () => {
        const url = await authorizationUrl(
            "companyId=classroom-1&sessionCompanyId=cad"
        );
        expect(url.searchParams.has("company_id")).toBe(false);
    });

    // Onshape rejects "cad", which every session outside an enterprise arrives with.
    it("names no company for a personal account", async () => {
        const url = await authorizationUrl("sessionCompanyId=cad");
        expect(url.searchParams.has("company_id")).toBe(false);
    });

    it("names no company for a standalone sign-in", async () => {
        const url = await authorizationUrl("");
        expect(url.searchParams.has("company_id")).toBe(false);
    });

    // An unfinished sign-in mustn't end the session the caller had.
    it("leaves the session the caller arrived with alone", async () => {
        await seedSession("session-1");

        const res = await signIn("", "session-1");

        const setCookie = res.headers.get("Set-Cookie") ?? "";
        expect(setCookie).not.toContain(`${SESSION_COOKIE}=`);
        expect(await env.KV.get("session:session-1")).not.toBeNull();
    });
});

const LOGIN_COOKIE = "__Host-frc-design-app-login";

describe("GET /auth/sign-in redirect target", () => {
    async function storedRedirect(query: string): Promise<string | undefined> {
        const res = await createTestApp().request(
            `/auth/sign-in?${query}`,
            { method: "GET", redirect: "manual" },
            env
        );
        if (res.status !== 302) return undefined;

        const login = new RegExp(`${LOGIN_COOKIE}=([^;]+)`).exec(
            res.headers.get("Set-Cookie") ?? ""
        )?.[1];
        expect(login).toBeDefined();
        return (
            JSON.parse(decodeURIComponent(login!)) as { redirectUrl: string }
        ).redirectUrl;
    }

    it("returns the caller to the path it was given", async () => {
        expect(
            await storedRedirect("redirectUrl=%2Finit%3FdocumentId%3Ddoc-1")
        ).toBe("/init?documentId=doc-1");
    });

    it.each([
        ["nothing", ""],
        ["an absolute url", "redirectUrl=https%3A%2F%2Fevil.com%2Fx"],
        ["a protocol-relative url", "redirectUrl=%2F%2Fevil.com"],
        [
            "Onshape's own redirect",
            "redirectOnshapeUri=https%3A%2F%2Fcad.onshape.com%2Fdocuments"
        ]
    ])("sends the caller home given %s", async (_, query) => {
        expect(await storedRedirect(query)).toBe("/");
    });
});

describe("GET /auth/callback", () => {
    function callback(query: string, login?: object) {
        return createTestApp().request(
            `/auth/callback?${query}`,
            {
                method: "GET",
                headers: login
                    ? {
                          Cookie: `${LOGIN_COOKIE}=${encodeURIComponent(JSON.stringify(login))}`
                      }
                    : {},
                redirect: "manual"
            },
            env
        );
    }

    it("sends a caller whose browser dropped the login cookie to the cookie error", async () => {
        const res = await callback("code=c&state=s");
        expect(res.headers.get("Location")).toBe("/cookie-error");
    });

    function location(res: Response): URL {
        return new URL(res.headers.get("Location") ?? "", "https://app");
    }

    it("refuses a state it did not hand out", async () => {
        const res = await callback("code=c&state=forged", {
            state: "s",
            redirectUrl: "/init?signInAttempted=1"
        });
        const to = location(res);
        expect(to.pathname).toBe("/sign-in-error");
        expect(to.searchParams.get("error")).toBe("state_mismatch");
        expect(to.searchParams.get("redirectUrl")).toBe(
            "/init?signInAttempted=1"
        );
    });

    it("passes Onshape's refusal on to a page, not a bare error", async () => {
        const res = await callback(
            "error=invalid_request&error_description=Unknown+company&state=s",
            { state: "s", redirectUrl: "/init?signInAttempted=1" }
        );
        const to = location(res);
        expect(to.pathname).toBe("/sign-in-error");
        expect(to.searchParams.get("error")).toBe("invalid_request");
        expect(to.searchParams.get("description")).toBe("Unknown company");
        expect(to.searchParams.get("redirectUrl")).toBe(
            "/init?signInAttempted=1"
        );
    });

    it("still says what Onshape refused when the login cookie is gone too", async () => {
        const res = await callback("error=invalid_scope");
        const to = location(res);
        expect(to.pathname).toBe("/sign-in-error");
        expect(to.searchParams.get("error")).toBe("invalid_scope");
        expect(to.searchParams.has("redirectUrl")).toBe(false);
    });
});

describe("signing in by email", () => {
    const EMAIL = "student@school.org";
    const send = vi.fn();
    const emailEnv = { ...env, EMAIL: { send } };
    const realApp = createApp(productionAuth);

    beforeEach(async () => {
        await db.delete(signInCodes);
        await db.delete(accounts);
        send.mockReset().mockResolvedValue({ messageId: "1" });
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    function request(
        method: string,
        path: string,
        body?: unknown,
        cookie?: string
    ) {
        const init = jsonRequest(method, body);
        return realApp.request(
            `/api${path}`,
            {
                ...init,
                headers: {
                    ...init.headers,
                    ...(cookie && { Cookie: cookie })
                }
            },
            emailEnv
        );
    }

    /** The code emailed. */
    async function sendCode(email = EMAIL): Promise<string> {
        const res = await request("POST", "/account/sign-in-code", { email });
        expect(res.status).toBe(204);
        const [{ to, subject }] = send.mock.lastCall as [
            { to: string; subject: string }
        ];
        expect(to).toBe(email.toLowerCase());
        return /^\d{6}/.exec(subject)![0];
    }

    const wrong = (code: string) => (code === "000000" ? "000001" : "000000");

    async function signIn(email = EMAIL) {
        const res = await request("POST", "/account/sign-in", {
            email,
            code: await sendCode(email)
        });
        expect(res.status).toBe(200);
        const cookie = res.headers.get("Set-Cookie")!.split(";")[0];
        return { account: await res.json<Account>(), cookie };
    }

    it("signs the address in to one account, however it's typed", async () => {
        const { account, cookie } = await signIn();
        expect(account).toMatchObject({ email: EMAIL, name: "" });
        await request("PUT", "/account", { name: "Sam" }, cookie);
        const res = await request(
            "GET",
            "/access-data/library/frc-design-lib",
            undefined,
            cookie
        );
        expect(await res.json()).toMatchObject({
            maxAccessLevel: AccessLevel.USER,
            signedIn: false,
            account: { email: EMAIL, name: "Sam" }
        });
        await db.delete(signInCodes);
        const again = await signIn("Student@School.org");
        expect(again.account).toMatchObject({ id: account.id, name: "Sam" });
    });

    it("opens Aster and teams, and nothing that needs Onshape", async () => {
        const { cookie } = await signIn();
        const status = async (method: string, path: string, body?: unknown) =>
            (await request(method, path, body, cookie)).status;
        expect(await status("GET", "/teams/context")).toBe(200);
        expect(await status("GET", "/agents")).toBe(200);
        expect(
            await status("POST", "/teams/register", { documentId: "a" })
        ).toBe(401);
        expect(await status("GET", "/saved-parts/library/frc-design-lib")).toBe(
            401
        );
    });

    it("spends a code once", async () => {
        const code = await sendCode();
        const body = { email: EMAIL, code };
        const attempt = async () =>
            (await request("POST", "/account/sign-in", body)).status;
        expect(await attempt()).toBe(200);
        expect(await attempt()).toBe(400);
    });

    it("stops taking a code after five wrong ones, or ten minutes", async () => {
        const code = await sendCode();
        const attempt = async (code: string) =>
            (await request("POST", "/account/sign-in", { email: EMAIL, code }))
                .status;
        for (let i = 0; i < 5; i++) await attempt(wrong(code));
        expect(await attempt(code)).toBe(400);

        await db.delete(signInCodes);
        const late = await sendCode();
        await db
            .update(signInCodes)
            .set({ sentAt: new Date(Date.now() - 11 * 60 * 1000) });
        expect(await attempt(late)).toBe(400);
    });

    it("limits how many codes an address is sent", async () => {
        await sendCode();
        const again = () =>
            request("POST", "/account/sign-in-code", { email: EMAIL });
        expect((await again()).status).toBe(429);
        for (let i = 0; i < 9; i++) {
            await db
                .update(signInCodes)
                .set({ sentAt: new Date(Date.now() - 60 * 60 * 1000) });
            await sendCode();
        }
        await db
            .update(signInCodes)
            .set({ sentAt: new Date(Date.now() - 60 * 60 * 1000) });
        expect((await again()).status).toBe(429);
    });

    it("signs a deleted account out everywhere", async () => {
        const { account, cookie } = await signIn();
        const { status } = await request(
            "DELETE",
            "/account",
            undefined,
            cookie
        );
        expect(status).toBe(204);
        expect(
            await db.select().from(accounts).where(eq(accounts.id, account.id))
        ).toHaveLength(0);
        // As another browser's session would be, which nothing deletes
        await env.KV.put(
            "account-session:other",
            JSON.stringify({ accountId: account.id })
        );
        const res = await request(
            "GET",
            "/teams/context",
            undefined,
            `${SESSION_COOKIE}=other`
        );
        expect(res.status).toBe(401);
    });
});
