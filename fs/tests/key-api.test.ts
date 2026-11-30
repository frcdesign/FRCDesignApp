/** Tests for KeyApi's anonymous requests, without calling Onshape. */

import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ApiError, KeyApi, TokenApi, makeKeyApi } from "../src/onshape-api/api.ts";
import { downloadFile } from "../src/onshape-api/endpoints.ts";
import { ElementPath } from "../src/onshape-api/paths.ts";

const DOCUMENT = "/documents/d/00dd11dabe44da2db458f898/w/6c20cd994b174cc99668701f/elements";
const OTHER = "/documents/d/111111111111111111111111/w/6c20cd994b174cc99668701f/elements";

/** The requests made: (url, whether they were signed). Documents in `private` refuse anonymous ones. */
let sent: [string, boolean][];

function respond(status: number, text = "[]"): Response {
    return new Response(text, { status });
}

beforeEach(() => {
    sent = [];
    const privateDocuments = ["111111111111111111111111"];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
        const headers = init.headers as Record<string, string>;
        const signed = "Authorization" in headers;
        sent.push([url.split("?")[0]!.replace("https://cad.onshape.com/api/v16", ""), signed]);
        if (!signed && privateDocuments.some((document) => url.includes(document))) {
            return respond(401, "Unauthenticated API request");
        }
        return respond(200);
    });
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

it("anonymous requests have no credentials", async () => {
    const api = new KeyApi("access", "secret");
    await api.get(DOCUMENT, { anonymous: true });
    await api.get(DOCUMENT);
    expect(sent).toEqual([
        [DOCUMENT, false],
        [DOCUMENT, true]
    ]);
});

it("private documents fall back to credentials once", async () => {
    const api = new KeyApi("access", "secret");
    expect(await api.get(OTHER, { anonymous: true })).toEqual([]);
    await api.get(OTHER, { anonymous: true });
    // Refused anonymously once, then only signed; other documents are still tried anonymously
    await api.get(DOCUMENT, { anonymous: true });
    expect(sent).toEqual([
        [OTHER, false],
        [OTHER, true],
        [OTHER, true],
        [DOCUMENT, false]
    ]);
});

it("other errors aren't retried", async () => {
    vi.stubGlobal("fetch", async () => respond(400, "Bad"));
    const error = await new KeyApi("access", "secret").get(DOCUMENT, { anonymous: true }).catch((caught) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.statusCode).toBe(400);
});

it("logging leaves out credentials", async () => {
    const logged: string[] = [];
    vi.spyOn(console, "info").mockImplementation((message: string) => void logged.push(message));
    const api = new KeyApi("the-access-key", "the-secret-key", true, { logging: true });
    await api.get(DOCUMENT);
    const text = logged.join("\n");
    expect(text).toContain("request headers");
    expect(text).not.toContain("the-access-key");
    expect(text).toContain('"Authorization":"<redacted>"');
});

it("json files download as bytes", async () => {
    // A blob element holding a .json file (like the frontend's featurescripts.json) comes back unparsed
    const stored = '{"schemaVersion": 1, "features": []}';
    vi.stubGlobal("fetch", async () => respond(200, stored));
    const path = new ElementPath("00dd11dabe44da2db458f898", "6c20cd994b174cc99668701f", "0123456789abcdef01234567");
    expect(await downloadFile(new KeyApi("access", "secret"), path)).toEqual(new TextEncoder().encode(stored));
});

it("anonymous-only requests raise refusals without credentials", async () => {
    const api = new KeyApi("access", "secret", false);
    const error = await api.get(OTHER, { anonymous: true, fallback: false }).catch((caught) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.statusCode).toBe(401);
    // Even with keys which sign everything else
    await api.get(DOCUMENT, { anonymous: true, fallback: false });
    await api.get(DOCUMENT, { anonymous: true });
    expect(sent).toEqual([
        [OTHER, false],
        [DOCUMENT, false],
        [DOCUMENT, true]
    ]);
});

it("an access token goes before the usual keys, as a bearer token, and anonymous requests carry none", async () => {
    const headersSent: Record<string, string>[] = [];
    vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
        headersSent.push(init.headers as Record<string, string>);
        return respond(200);
    });
    const api = makeKeyApi({ ONSHAPE_ACCESS_TOKEN: "token", API_ACCESS_KEY: "access", API_SECRET_KEY: "secret" });
    expect(api).toBeInstanceOf(TokenApi);
    await api.get(DOCUMENT, { anonymous: true });
    await api.get(DOCUMENT);
    expect(headersSent[0]!.Authorization).toBeUndefined();
    expect(headersSent[1]!.Authorization).toBe("Bearer token");
});

it("a document's own keys go before the access token", () => {
    const api = makeKeyApi(
        { ONSHAPE_ACCESS_TOKEN: "token", FRCDESIGN_API_ACCESS_KEY: "access", FRCDESIGN_API_SECRET_KEY: "secret" },
        { prefix: "FRCDESIGN" }
    );
    expect(api).not.toBeInstanceOf(TokenApi);
});
