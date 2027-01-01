import { env } from "cloudflare:workers";
import { env as processEnv } from "process";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AccessLevel } from "./access-level";
import { productionAuth } from "./request-auth";
import { createApp } from "../../app";
import { jsonRequest, resetDb, seedLibrary } from "../../../__test_utils__";
import { getDb } from "../../db/client";
import { libraries } from "../../db/schema";
import { eq } from "drizzle-orm";
import { LibraryId } from "../library/library-id";
import { getSession, saveSession } from "./session";
import * as Users from "../../lib/onshape/endpoints/users";
import * as Documents from "../../lib/onshape/endpoints/documents";
import { OnshapePermission } from "../../lib/onshape/endpoints/permissions";
import { EMULATION_HEADER } from "../../lib/onshape/emulated/ids";
import { bindAuth, getApp } from "../../lib/context";

const app = createApp(productionAuth);

/** What the real caller resolves for a request carrying no Onshape session. */
async function getMaxAccessLevel(override?: AccessLevel): Promise<AccessLevel> {
    const res = await app.request(
        "/api/access-data/library/frc-design-lib",
        jsonRequest("GET"),
        {
            ...env,
            VITE_ACCESS_LEVEL_OVERRIDE: override
        }
    );
    const body: { maxAccessLevel: AccessLevel } = await res.json();
    return body.maxAccessLevel;
}

describe("the dev access-level override", () => {
    const nodeEnv = processEnv.NODE_ENV;
    afterEach(() => {
        processEnv.NODE_ENV = nodeEnv;
    });

    it("grants the level it names", async () => {
        expect(await getMaxAccessLevel(AccessLevel.ADMIN)).toBe(
            AccessLevel.ADMIN
        );
    });

    it("is ignored in production", async () => {
        processEnv.NODE_ENV = "production";
        expect(await getMaxAccessLevel(AccessLevel.ADMIN)).toBe(
            AccessLevel.USER
        );
    });

    it("leaves an unset override to the caller's own session", async () => {
        expect(await getMaxAccessLevel()).toBe(AccessLevel.USER);
    });

    // A webhook's load in dev has no other admin session to borrow.
    it("keeps the session of an editor or admin it grants", async () => {
        const kept = async (override: AccessLevel) => {
            await env.KV.delete("background-session:access-level-override");
            const sessionId = crypto.randomUUID();
            await saveSession(env.KV, sessionId, {
                accessToken: "token",
                refreshToken: "refresh",
                expiresAt: Date.now() + 60_000,
                userId: "developer"
            });
            await app.request(
                "/api/access-data/library/frc-design-lib",
                {
                    method: "GET",
                    headers: {
                        Cookie: `__Host-frc-design-app-session=${sessionId}`
                    }
                },
                { ...env, VITE_ACCESS_LEVEL_OVERRIDE: override }
            );
            return env.KV.get("background-session:access-level-override");
        };

        expect(await kept(AccessLevel.EDITOR)).toBeTruthy();
        expect(await kept(AccessLevel.USER)).toBeNull();
    });
});

describe("access from a library's admin team", () => {
    const OWNER = "owner-user-id";

    beforeEach(async () => {
        const db = getDb(env.DB);
        await resetDb(db);
        await seedLibrary(db, LibraryId.FRC_DESIGN_LIB);
        await seedLibrary(db, LibraryId.CONFIG_LIB);
        await db
            .update(libraries)
            .set({
                adminTeam: [
                    { userId: "member", isTeamAdmin: false },
                    { userId: "team-admin", isTeamAdmin: true }
                ]
            })
            .where(eq(libraries.id, LibraryId.FRC_DESIGN_LIB));
    });

    /** A signed-in session whose user is already resolved, so Onshape is not asked. */
    async function accessLevelOf(
        userId: string,
        libraryId: LibraryId = LibraryId.FRC_DESIGN_LIB
    ): Promise<AccessLevel> {
        const sessionId = crypto.randomUUID();
        await saveSession(env.KV, sessionId, {
            accessToken: "token",
            refreshToken: "refresh",
            expiresAt: Date.now() + 60_000,
            userId
        });
        const res = await app.request(
            `/api/access-data/library/${libraryId}`,
            {
                method: "GET",
                headers: {
                    Cookie: `__Host-frc-design-app-session=${sessionId}`
                }
            },
            { ...env, OWNER_USER_ID: OWNER }
        );
        const body: { maxAccessLevel: AccessLevel } = await res.json();
        return body.maxAccessLevel;
    }

    it("is the user OWNER_USER_ID names", async () => {
        expect(await accessLevelOf(OWNER)).toBe(AccessLevel.OWNER);
    });

    // So a load nobody is signed in behind can run as them.
    it("keeps the admin team's sessions, and nobody else's", async () => {
        await accessLevelOf("team-admin");
        await accessLevelOf("member");
        await accessLevelOf("stranger");
        expect(await env.KV.get("background-session:team-admin")).toBeTruthy();
        expect(await env.KV.get("background-session:member")).toBeTruthy();
        expect(await env.KV.get("background-session:stranger")).toBeNull();
    });

    it("makes a member an editor, and a team admin an admin", async () => {
        expect(await accessLevelOf("member")).toBe(AccessLevel.EDITOR);
        expect(await accessLevelOf("team-admin")).toBe(AccessLevel.ADMIN);
        expect(await accessLevelOf("stranger")).toBe(AccessLevel.USER);
    });

    // Access is per library now: one library's team edits that library alone.
    it("grants nothing in a library whose team the user is not on", async () => {
        expect(await accessLevelOf("team-admin", LibraryId.CONFIG_LIB)).toBe(
            AccessLevel.USER
        );
    });

    it("gives the owner every library", async () => {
        expect(await accessLevelOf(OWNER, LibraryId.CONFIG_LIB)).toBe(
            AccessLevel.OWNER
        );
    });
});

const EMPTY_MANIFEST = {
    documents: [],
    picture: "a".repeat(64),
    parts: 0,
    massGrams: 0,
    isMassPartial: false,
    units: "in"
};

describe("a session whose token has run out", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    const askAccess = async (sessionId: string = crypto.randomUUID()) => {
        await saveSession(env.KV, sessionId, {
            accessToken: "token",
            refreshToken: "refresh",
            expiresAt: 0,
            userId: "someone"
        });
        return (
            kv: KVNamespace = env.KV,
            path = "/access-data/library/frc-design-lib"
        ) =>
            app.request(
                `/api${path}`,
                {
                    headers: {
                        Cookie: `__Host-frc-design-app-session=${sessionId}`
                    }
                },
                { ...env, KV: kv, ASSETS: { fetch: readExamples } }
            );
    };
    const readExamples = () =>
        Promise.resolve(
            Response.json([
                { id: "elevator", name: "Elevator", manifest: EMPTY_MANIFEST }
            ])
        );
    const answer = (status: number, body: unknown) =>
        vi
            .spyOn(globalThis, "fetch")
            .mockResolvedValue(Response.json(body, { status }));

    // Each library's access is asked for at once, and KV takes one of their writes
    it("stays signed in when its new one can't be saved", async () => {
        vi.spyOn(console, "warn").mockImplementation(() => undefined);
        answer(200, {
            access_token: "new",
            refresh_token: "refresh",
            expires_in: 3600
        });
        const ask = await askAccess();
        const full = {
            get: env.KV.get.bind(env.KV),
            put: (key: string, value: string) =>
                key.startsWith("session:")
                    ? Promise.reject(new Error("KV PUT failed: 429"))
                    : env.KV.put(key, value)
        } as unknown as KVNamespace;
        const res = await ask(full);
        expect(await res.json()).toMatchObject({ signedIn: true });
    });

    it("is signed out only when Onshape refuses it", async () => {
        const ask = await askAccess();
        answer(503, {});
        expect((await ask()).ok).toBe(false);
        answer(400, { error: "invalid_grant" });
        expect(await (await ask()).json()).toMatchObject({ signedIn: false });
    });

    // Onshape may take a refresh token once, and the other request's tokens are good
    it("stays signed in when a request beside it refreshed first", async () => {
        vi.spyOn(console, "warn").mockImplementation(() => undefined);
        const sessionId = crypto.randomUUID();
        const ask = await askAccess(sessionId);
        vi.spyOn(globalThis, "fetch").mockImplementation(async () => {
            await saveSession(env.KV, sessionId, {
                accessToken: "theirs",
                refreshToken: "next",
                expiresAt: Date.now() + 60_000,
                userId: "someone"
            });
            return Response.json({ error: "invalid_grant" }, { status: 400 });
        });
        expect(await (await ask()).json()).toMatchObject({ signedIn: true });
        expect((await getSession(env.KV, sessionId)).refreshToken).toBe("next");
    });

    it("keeps the tokens saved while it learned who is calling", async () => {
        const sessionId = crypto.randomUUID();
        const old = { accessToken: "token", refreshToken: "refresh" };
        const next = { accessToken: "new", refreshToken: "next" };
        const expiresAt = Date.now() + 60_000;
        await saveSession(env.KV, sessionId, { ...old, expiresAt });
        vi.spyOn(Users, "getUserId").mockImplementation(async () => {
            await saveSession(env.KV, sessionId, { ...next, expiresAt });
            return "someone";
        });
        const probe = getApp();
        probe.use(bindAuth(productionAuth));
        probe.get("/", async (c) => c.text(await c.var.getUserId()));
        const headers = {
            Cookie: `__Host-frc-design-app-session=${sessionId}`
        };
        const res = await probe.request("/", { headers }, env);
        expect(await res.text()).toBe("someone");
        expect(await getSession(env.KV, sessionId)).toMatchObject({
            ...next,
            userId: "someone"
        });
    });

    it("isn't signed out by a session that can't be read", async () => {
        vi.spyOn(console, "error").mockImplementation(() => undefined);
        const ask = await askAccess();
        const down = {
            get: () => Promise.reject(new Error("KV GET failed: 500"))
        } as unknown as KVNamespace;
        expect((await ask(down)).status).toBe(503);
    });

    it("is signed out by a session saved in another shape", async () => {
        const sessionId = crypto.randomUUID();
        const ask = await askAccess(sessionId);
        await env.KV.put(`session:${sessionId}`, "{");
        expect(await (await ask()).json()).toMatchObject({ signedIn: false });
    });

    it("isn't told that it can't comment on a robot until Onshape refuses it", async () => {
        const ask = await askAccess();
        const open = () => ask(undefined, "/designs/elevator");
        const read = () => ask(undefined, "/designs/elevator/comments");
        answer(503, {});
        expect((await open()).status).toBe(503);
        expect((await read()).status).toBe(503);
        answer(400, { error: "invalid_grant" });
        expect(await (await open()).json()).toMatchObject({
            canComment: false
        });
        answer(400, { error: "invalid_grant" });
        expect((await read()).status).toBe(401);
    });
});

describe("the launch's sign-in check", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    /** Where `/init` sends a launch whose session is personal account `sessionUserId`'s. */
    async function launchAs(sessionUserId: string, query: string) {
        vi.spyOn(Users, "getSessionInfo").mockResolvedValue({
            id: sessionUserId,
            company: null
        });
        vi.spyOn(Documents, "getDocument").mockResolvedValue({
            id: "doc",
            name: "Robot",
            public: false,
            permissionSet: [OnshapePermission.READ, OnshapePermission.WRITE]
        });
        const sessionId = crypto.randomUUID();
        await saveSession(env.KV, sessionId, {
            accessToken: "token",
            refreshToken: "refresh",
            expiresAt: Date.now() + 60_000
        });
        const res = await app.request(
            `/init?documentId=doc&${query}`,
            {
                method: "GET",
                headers: {
                    Cookie: `__Host-frc-design-app-session=${sessionId}`
                }
            },
            env
        );
        return new URL(res.headers.get("Location")!, "http://x").pathname;
    }

    it("opens the app for the user Onshape launched", async () => {
        expect(await launchAs("user-a", "userId=user-a")).toBe("/");
    });

    // A browser once signed in as another personal account, like a team's shared one.
    it("signs in again when the session is another personal account's", async () => {
        expect(await launchAs("user-a", "userId=user-b")).toBe("/auth/sign-in");
    });

    // Sign-in can't ask Onshape for a classroom, so asking again would only repeat.
    it("takes a personal session for a classroom's document", async () => {
        expect(
            await launchAs(
                "user-a",
                "companyId=classroom-1&sessionCompanyId=cad"
            )
        ).toBe("/");
    });

    it("signs in again when the session isn't the launch's enterprise's", async () => {
        expect(
            await launchAs(
                "user-a",
                "companyId=company-1&sessionCompanyId=company-1"
            )
        ).toBe("/auth/sign-in");
    });

    // Signing in as the enterprise again would take the personal grant away.
    it("takes a personal session for a personal document in an enterprise's session", async () => {
        expect(
            await launchAs("user-a", "companyId=cad&sessionCompanyId=company-1")
        ).toBe("/");
    });

    it("takes the session's word for it when the launch names nobody", async () => {
        expect(await launchAs("user-a", "")).toBe("/");
    });
});

describe("an emulated launch signed out of Onshape", () => {
    async function signedIn(
        headers: Record<string, string>,
        environment?: "staging" | "production"
    ): Promise<boolean> {
        const res = await app.request(
            "/api/access-data/library/frc-design-lib",
            { method: "GET", headers },
            { ...env, ENVIRONMENT: environment }
        );
        const body: { signedIn: boolean } = await res.json();
        return body.signedIn;
    }

    it("is signed in as a fake user outside production", async () => {
        expect(await signedIn({ [EMULATION_HEADER]: "1" }, "staging")).toBe(
            true
        );
    });

    it("is signed out without the header, and in production", async () => {
        expect(await signedIn({}, "staging")).toBe(false);
        expect(await signedIn({ [EMULATION_HEADER]: "1" }, "production")).toBe(
            false
        );
    });
});

describe("the caller's name", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    const probe = getApp();
    probe.use(bindAuth(productionAuth));
    probe.get("/", async (c) => c.text((await c.var.getUserName()) ?? "none"));

    const nameFor = async (sessionId: string) => {
        const headers = {
            Cookie: `__Host-frc-design-app-session=${sessionId}`
        };
        return (await probe.request("/", { headers }, env)).text();
    };
    const signIn = async () => {
        const sessionId = crypto.randomUUID();
        await saveSession(env.KV, sessionId, {
            accessToken: "token",
            refreshToken: "refresh",
            expiresAt: Date.now() + 60_000
        });
        return sessionId;
    };

    it.each([["Sam Lee"], [undefined]])(
        "is asked for once a session (%s)",
        async (name) => {
            const asked = vi
                .spyOn(Users, "getSessionInfo")
                .mockResolvedValue({ id: "sam", name });
            const sessionId = await signIn();
            expect(await nameFor(sessionId)).toBe(name ?? "none");
            expect(await nameFor(sessionId)).toBe(name ?? "none");
            expect(asked).toHaveBeenCalledTimes(1);
        }
    );

    it("is none, rather than an error, when Onshape doesn't answer", async () => {
        vi.spyOn(console, "warn").mockImplementation(() => undefined);
        vi.spyOn(Users, "getSessionInfo").mockRejectedValue(new Error("Down"));
        expect(await nameFor(await signIn())).toBe("none");
    });
});
