import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EVENT_SCHEMA_VERSION, EventType } from "../analytics/usage";
import {
    loggedEvents,
    TEST_USER_ID,
    createTestApp,
    jsonRequest,
    resetDb,
    seedUser
} from "../../../__test_utils__";
import { getDb } from "../../db/client";
import * as Documents from "../../lib/onshape/endpoints/documents";
import { OnshapePermission } from "../../lib/onshape/endpoints/permissions";
import * as Users from "../../lib/onshape/endpoints/users";
import { OnshapeOwnerType } from "../../lib/onshape/types";
import { OnshapeApiError } from "../../lib/onshape/client";

const db = getDb(env.DB);

describe("GET /init", () => {
    beforeEach(async () => {
        await resetDb(db);
    });

    // The app resumes the caller's tab from the browser's own storage.
    it("hands Onshape's launch to the app", async () => {
        const res = await createTestApp().request(
            "/init?documentId=doc&workspaceId=ws",
            jsonRequest("GET"),
            env
        );

        expect(res.status).toBe(302);
        const location = new URL(res.headers.get("Location")!, "http://x");
        expect(location.pathname).toBe("/");
        expect(location.searchParams.get("documentId")).toBe("doc");
        expect(location.searchParams.get("workspaceId")).toBe("ws");
    });

    /** Where the gate sends a caller Onshape will not take. */
    async function signInRedirect(path: string): Promise<URL> {
        const res = await createTestApp({
            isAuthenticated: false,
            signedIn: false
        }).request(path, jsonRequest("GET"), env);

        expect(res.status).toBe(302);
        return new URL(res.headers.get("Location")!, "http://x");
    }

    // Sign-in names it as the company when it is an enterprise's.
    it("signs in a caller Onshape will not take, passing on the session's company", async () => {
        const location = await signInRedirect(
            "/init?companyId=company-1&sessionCompanyId=company-1"
        );

        expect(location.pathname).toBe("/auth/sign-in");
        expect(location.searchParams.get("sessionCompanyId")).toBe("company-1");
        const redirectUrl = new URL(
            location.searchParams.get("redirectUrl")!,
            "http://x"
        );
        expect(redirectUrl.pathname).toBe("/init");
        expect(redirectUrl.searchParams.get("companyId")).toBe("company-1");
    });

    // There's no personal company to ask Onshape for, so this would loop.
    it("opens the app rather than signing a caller in twice", async () => {
        const location = await signInRedirect("/init");
        const res = await createTestApp({
            isAuthenticated: false,
            signedIn: false
        }).request(
            location.searchParams.get("redirectUrl")!,
            jsonRequest("GET"),
            env
        );

        expect(res.status).toBe(302);
        const entry = new URL(res.headers.get("Location")!, "http://x");
        expect(entry.pathname).toBe("/");
        // Spent, so it never reaches the app or a later sign-in.
        expect(entry.searchParams.has("signInAttempted")).toBe(false);
    });

    it("signs in a caller whose grant is for another company than the document's", async () => {
        const res = await createTestApp({ isAuthenticated: false }).request(
            "/init?companyId=company-1",
            jsonRequest("GET"),
            env
        );

        const location = new URL(res.headers.get("Location")!, "http://x");
        expect(location.pathname).toBe("/auth/sign-in");
    });

    // Naming the enterprise would hand back the grant that can't edit it.
    it("signs in for a personal document without naming the session's enterprise", async () => {
        const location = await signInRedirect(
            "/init?companyId=cad&sessionCompanyId=company-1"
        );

        expect(location.pathname).toBe("/auth/sign-in");
        expect(location.searchParams.has("sessionCompanyId")).toBe(false);
    });

    // An enterprise session opening a personal document.
    it("signs in a caller whose session is for a company the document isn't", async () => {
        const res = await createTestApp({ isAuthenticated: false }).request(
            "/init",
            jsonRequest("GET"),
            env
        );

        const location = new URL(res.headers.get("Location")!, "http://x");
        expect(location.pathname).toBe("/auth/sign-in");
    });

    it.each(["v", "m"])(
        "sends a launch in a %s instance to the version error",
        async (instanceType) => {
            const res = await createTestApp().request(
                `/init?documentId=doc&instanceType=${instanceType}`,
                jsonRequest("GET"),
                env
            );
            expect(res.headers.get("Location")).toBe("/version-error");
        }
    );

    it("never caches the gate's verdict", async () => {
        const res = await createTestApp().request(
            "/init",
            jsonRequest("GET"),
            env
        );
        expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    });
});

describe("GET /init's document access check", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    /** The document as the grant sees it: what it may do, and who owns it. */
    function document(
        permissionSet: OnshapePermission[],
        type = OnshapeOwnerType.COMPANY,
        isEnterpriseOwnedResource = true
    ) {
        return vi.spyOn(Documents, "getDocument").mockResolvedValue({
            id: "doc",
            name: "Robot",
            public: false,
            permissionSet,
            owner: { id: "owner", type, isEnterpriseOwnedResource }
        });
    }

    function unseen(status = 404) {
        vi.spyOn(Documents, "getDocument").mockRejectedValue(
            new OnshapeApiError("Can't see it", status)
        );
    }

    /** The company the grant is for; null for a personal one. */
    function grantFor(companyId: string | null) {
        vi.spyOn(Users, "getSessionInfo").mockResolvedValue({
            id: "user",
            company: companyId ? { id: companyId } : null
        });
    }

    async function launch(
        options: Parameters<typeof createTestApp>[0] = {},
        session = "sessionCompanyId=company-1"
    ): Promise<URL> {
        const res = await createTestApp(options).request(
            `/init?documentId=doc&instanceType=w&instanceId=ws&companyId=company-1&${session}`,
            jsonRequest("GET"),
            env
        );
        expect(res.status).toBe(302);
        return new URL(res.headers.get("Location")!, "http://x");
    }

    it("opens the app for a grant that can edit the document", async () => {
        document([OnshapePermission.READ, OnshapePermission.WRITE]);

        expect((await launch()).pathname).toBe("/");
    });

    // A public document can be seen by anybody; inserting needs edit access.
    it("explains an enterprise's document the grant can only view", async () => {
        document([OnshapePermission.READ]);

        const location = await launch();

        expect(location.pathname).toBe("/document-access");
        // The page goes back through /init, or on to the app, with these.
        expect(location.searchParams.get("documentId")).toBe("doc");
        expect(location.searchParams.get("companyId")).toBe("company-1");
        expect(location.searchParams.get("problem")).toBe("view-only");
    });

    // Sign-in can't ask for a classroom, so the grant is the caller's to give.
    it("explains a classroom's document the grant can't edit", async () => {
        document([OnshapePermission.READ], OnshapeOwnerType.COMPANY, false);

        const location = await launch({}, "sessionCompanyId=cad");

        expect(location.searchParams.get("problem")).toBe("classroom");
    });

    // Only the caller can have chosen a company's grant for their own document.
    it("explains a personal document under a company's grant", async () => {
        document([OnshapePermission.READ], OnshapeOwnerType.USER);
        grantFor("company-1");

        const res = await createTestApp({ isAuthenticated: false }).request(
            "/init?documentId=doc&signInAttempted=1",
            jsonRequest("GET"),
            env
        );

        const location = new URL(res.headers.get("Location")!, "http://x");
        expect(location.pathname).toBe("/document-access");
        expect(location.searchParams.has("signInAttempted")).toBe(false);
        expect(location.searchParams.get("problem")).toBe("other-account");
    });

    // The access page's sign-in asked for the personal account and got the enterprise.
    it("says so when the personal sign-in comes back with a company's grant", async () => {
        document([OnshapePermission.READ], OnshapeOwnerType.USER);
        grantFor("company-1");

        const res = await createTestApp({ isAuthenticated: false }).request(
            "/init?documentId=doc&signInAttempted=1&personalSignIn=1",
            jsonRequest("GET"),
            env
        );

        const location = new URL(res.headers.get("Location")!, "http://x");
        expect(location.searchParams.has("personalSignIn")).toBe(false);
        expect(location.searchParams.get("problem")).toBe(
            "other-account-again"
        );
    });

    it("explains a personal document the personal grant can only view", async () => {
        document([OnshapePermission.READ], OnshapeOwnerType.USER);
        grantFor(null);

        expect((await launch()).searchParams.get("problem")).toBe("view-only");
    });

    // The document can't say who owns it, so the launch does.
    it.each([
        [404, "sessionCompanyId=cad", "classroom"],
        [403, "sessionCompanyId=company-1", "view-only"]
    ])(
        "reads Onshape's %s as a grant that can't see the document, given %s",
        async (status, session, problem) => {
            unseen(status);

            const location = await launch({}, session);

            expect(location.pathname).toBe("/document-access");
            expect(location.searchParams.get("problem")).toBe(problem);
        }
    );

    it("opens the app when Onshape can't answer", async () => {
        unseen(503);

        expect((await launch()).pathname).toBe("/");
    });

    it("opens the app when the document doesn't say what the grant may do", async () => {
        vi.spyOn(Documents, "getDocument").mockResolvedValue({
            id: "doc",
            name: "Robot",
            public: false
        });

        expect((await launch()).pathname).toBe("/");
    });

    it("leaves a caller with no session to the app's own sign-in", async () => {
        const getDocument = vi.spyOn(Documents, "getDocument");

        const location = await launch({
            signedIn: false,
            isAuthenticated: false
        });

        // Sent to sign in first, not to the access page.
        expect(location.pathname).toBe("/auth/sign-in");
        expect(getDocument).not.toHaveBeenCalled();
    });
});

describe("POST /app-open", () => {
    beforeEach(async () => {
        await resetDb(db);
        await seedUser(db);
    });

    it("records an open under no library", async () => {
        const res = await createTestApp().request(
            "/api/app-open",
            jsonRequest("POST"),
            env
        );

        expect(res.status).toBe(200);
        expect(loggedEvents()[0]).toMatchObject({
            type: EventType.APP_OPEN,
            libraryId: null,
            userId: TEST_USER_ID,
            schemaVersion: EVENT_SCHEMA_VERSION
        });
    });

    it("records nothing for a caller who isn't signed in", async () => {
        const res = await createTestApp({
            isAuthenticated: false,
            signedIn: false
        }).request("/api/app-open", jsonRequest("POST"), env);

        expect(res.status).not.toBe(200);
        expect(loggedEvents()[0]).toBeUndefined();
    });
});
