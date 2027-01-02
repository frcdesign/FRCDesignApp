/** Tests for KeyApi's anonymous requests, without calling Onshape. */

import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { callReport } from "../src/cli/main.ts";
import { OnshapeRemote } from "../src/cli/remote.ts";
import { ApiError, KeyApi, callKind } from "../src/onshape-api/api.ts";
import { downloadFile, renameElement } from "../src/onshape-api/endpoints.ts";
import { ElementPath, InstancePath } from "../src/onshape-api/paths.ts";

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

it("a tab is renamed by what its metadata says with credentials", async () => {
    const answer = fetch;
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
        await answer(url, init);
        const editable = "Authorization" in (init.headers as Record<string, string>);
        return respond(200, JSON.stringify({ properties: [{ name: "Name", propertyId: "p1", editable }] }));
    });
    const path = ElementPath.fromInstance(new InstancePath("00dd11dabe44da2db458f898", "6c20cd994b174cc99668701f"), "1".repeat(24));
    await renameElement(new KeyApi("access", "secret"), path, "New name");
    expect(sent.map(([, signed]) => signed)).toEqual([true, true]);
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

it("only what was signed and answered counts as spent", async () => {
    const api = new KeyApi("access", "secret");
    const studio = "/featurestudios/d/00dd11dabe44da2db458f898/w/6c20cd994b174cc99668701f/e/222222222222222222222222";
    await api.get(DOCUMENT, { anonymous: true });
    await api.get(studio);
    await api.get(studio);
    await api.post(studio, { contents: "" });
    vi.stubGlobal("fetch", async () => respond(404, "Gone"));
    await api.get(studio).catch(() => undefined);
    expect(callReport(api.counted)).toBe("Onshape calls: 3 (2 GET featurestudios, 1 POST featurestudios)");
    expect(callReport(new Map())).toBe("Onshape calls: 0");
    expect(callKind("DELETE", `${studio.replace("featurestudios", "partstudios")}/features/featureid/FabC_0`)).toBe(
        "DELETE partstudios/features"
    );
});

it("a command reads a document's versions once, and sees those it makes", async () => {
    vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
        sent.push([init.method!, true]);
        const made = { id: `v${sent.length}`, name: init.method === "POST" ? "Gear - v1.0.1" : "Gear - v1.0.0" };
        return respond(200, JSON.stringify(init.method === "POST" ? made : [made]));
    });
    const remote = new OnshapeRemote(new KeyApi("access", "secret"));
    const backend = new InstancePath("00dd11dabe44da2db458f898", "6c20cd994b174cc99668701f");
    await remote.versions(backend);
    await remote.createVersion(backend, "Gear - v1.0.1", "");
    expect((await remote.versions(backend)).map((version) => version.name)).toEqual(["Gear - v1.0.0", "Gear - v1.0.1"]);
    expect(sent.map(([method]) => method)).toEqual(["GET", "POST"]);
});
