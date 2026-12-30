import { env } from "cloudflare:workers";
import { introspectWorkflowInstance } from "cloudflare:test";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../app";
import { getDb } from "../../db/client";
import { onshapeWebhooks, WebhookSubject } from "../../db/schema";
import {
    ASSEMBLY,
    BODY,
    DEFINITION,
    plateScan,
    workspaceElements
} from "../../../__test_utils__/auto-assembly-fixtures";
import { FASTENER_SET } from "../../../__test_utils__/fastener-set";
import {
    createTestApp,
    jsonRequest,
    seedAssembly,
    seedGroup,
    seedPartStudio,
    TEST_ASSEMBLY_ID,
    TEST_LIBRARY_ID,
    TEST_PART_STUDIO_ID
} from "../../../__test_utils__";
import type { AppBindings } from "../../lib/context";
import { endpointOf, OAuthApi } from "../../lib/onshape/client";
import { AccessLevel } from "../auth/access-level";
import * as FastenerSets from "../auto-assembly/fastener-set";
import * as LoadContext from "../load/context";
import { ClientTiming, TimingOutcome } from "./contract";

const db = getDb(env.DB);
const bindings: AppBindings = env;

/** Answers by `METHOD /endpoint`; a function gets the request's url. */
type Answers = Record<string, unknown>;

/** Each endpoint asked, and how often. */
type Calls = Record<string, number>;

/** Onshape at the network, so every request a flow makes counts, retries and all. */
function stubOnshape(answers: Answers): Calls {
    const calls: Calls = {};
    vi.stubGlobal("fetch", (url: string, init?: RequestInit) => {
        const { pathname } = new URL(url);
        const endpoint = endpointOf(pathname.replace(/^\/api\/v\d+/, ""));
        const call = `${init?.method ?? "GET"} ${endpoint}`;
        calls[call] = (calls[call] ?? 0) + 1;
        if (!(call in answers)) {
            return Promise.reject(new Error(`No answer for ${call}`));
        }
        const answer = answers[call];
        return Promise.resolve(
            Response.json(
                typeof answer === "function"
                    ? (answer as (path: string) => unknown)(pathname)
                    : answer
            )
        );
    });
    return calls;
}

const onshapeApi = new OAuthApi("token", () => Promise.resolve("token"));

const app = createApp(() => ({
    getOnshapeApi: () => Promise.resolve(onshapeApi),
    getUserId: () => Promise.resolve("test-user"),
    getUserName: () => Promise.resolve(undefined),
    getAccount: () => Promise.resolve(undefined),
    getAccessLevel: () => Promise.resolve(AccessLevel.ADMIN),
    isAuthenticated: () => Promise.resolve(true)
}));

async function post(path: string, body: unknown): Promise<void> {
    const res = await app.request(path, jsonRequest("POST", body), env);
    expect(res.status, await res.clone().text()).toBe(200);
}

/** The points written, as `[kind, feature, runner, source, name, status]`. */
function recordPoints() {
    const points: AnalyticsEngineDataPoint[] = [];
    bindings.PERFORMANCE = {
        writeDataPoint: (point) => {
            if (point) points.push(point);
        }
    };
    return points;
}

afterEach(() => {
    delete bindings.PERFORMANCE;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

/**
 * How many Onshape requests each flow may make. A change that adds one spends
 * more of the account's allocation on every use: lower these freely, and raise
 * one only on purpose.
 */
describe("Onshape call budgets", () => {
    const targetPath = {
        documentId: "target",
        instanceType: "w",
        instanceId: "main",
        elementId: "tab"
    };

    it("reloads an unchanged group in 3", async () => {
        await seedGroup(db, "a");
        await db.insert(onshapeWebhooks).values({
            subject: WebhookSubject.DOCUMENT,
            subjectId: "doc-a",
            token: "token",
            webhookId: "hook-1"
        });
        vi.spyOn(LoadContext, "getOnshapeApiFromContext").mockResolvedValue(
            onshapeApi
        );
        const points = recordPoints();
        const calls = stubOnshape({
            "GET /documents/:id": {
                id: "doc-a",
                name: "doc-a",
                public: true,
                defaultWorkspace: { id: "w" }
            },
            "GET /documents/d/:id/versions": [
                {
                    id: "inst-1",
                    name: "V1",
                    createdAt: new Date().toISOString()
                }
            ],
            "GET /webhooks/:id": { id: "hook-1" }
        });

        const id = "budget-unchanged";
        await using instance = await introspectWorkflowInstance(
            env.RELOAD_LIBRARY_WORKFLOW,
            id
        );
        await instance.modify((m) => m.disableSleeps());
        await env.RELOAD_LIBRARY_WORKFLOW.create({
            id,
            params: {
                libraryId: TEST_LIBRARY_ID,
                groupIds: ["a"],
                forceReload: false
            }
        });
        await instance.waitForStatus("complete");

        expect(calls).toEqual({
            "GET /documents/:id": 1,
            "GET /documents/d/:id/versions": 1,
            "GET /webhooks/:id": 1
        });
        expect(points.map((point) => point.blobs?.slice(2, 5))).toEqual(
            Array(3).fill(["load", "workflow", "reload-library"])
        );
    });

    it("inserts into an assembly in 1", async () => {
        await seedAssembly(db);
        const calls = stubOnshape({
            "POST /assemblies/d/:id/w/:id/e/:id/transformedinstances": {}
        });
        await post(`/api/add-to-assembly/insertable/${TEST_ASSEMBLY_ID}`, {
            targetPath,
            fasten: false
        });
        expect(calls).toEqual({
            "POST /assemblies/d/:id/w/:id/e/:id/transformedinstances": 1
        });
    });

    it("derives into a Part Studio in 1", async () => {
        await seedPartStudio(db);
        const calls = stubOnshape({
            "POST /partstudios/d/:id/w/:id/e/:id/features": {
                feature: { featureId: "derived" }
            }
        });
        await post(
            `/api/add-to-part-studio/insertable/${TEST_PART_STUDIO_ID}`,
            { targetPath }
        );
        expect(calls).toEqual({
            "POST /partstudios/d/:id/w/:id/e/:id/features": 1
        });
    });

    it("checks Auto Assembly's picks in 4, and again in 1", async () => {
        vi.spyOn(FastenerSets, "getFastenerSet").mockResolvedValue(
            FASTENER_SET
        );
        const elements = "GET /documents/d/:id/w/:id/elements";
        const assembly = "GET /assemblies/d/:id/w/:id/e/:id";
        const scan = "POST /partstudios/d/:id/w/:id/e/:id/featurescript";
        const answers = {
            [elements]: workspaceElements(),
            [assembly]: DEFINITION,
            [scan]: (path: string) => ({
                result: path.includes("topStudio")
                    ? plateScan("TOP", ["TOP-top"])
                    : plateScan("BOTTOM", ["BOTTOM-top"])
            })
        };
        const check = {
            assembly: ASSEMBLY,
            selectionMode: BODY.selectionMode,
            targets: BODY.targets,
            options: BODY.options
        };

        const first = stubOnshape(answers);
        await post("/api/auto-assembly/check", check);
        expect(first).toEqual({ [elements]: 1, [assembly]: 1, [scan]: 2 });

        const again = stubOnshape(answers);
        await post("/api/auto-assembly/check", check);
        expect(again).toEqual({ [elements]: 1 });
    });

    it("analyzes an assembly's mass in 1", async () => {
        const calls = stubOnshape({
            "GET /assemblies/d/:id/w/:id/e/:id/bom": { headers: [], rows: [] }
        });
        const res = await app.request(
            "/api/mass-analysis?documentId=robot&instanceType=w&instanceId=main&elementId=top",
            {},
            env
        );
        expect(res.status).toBe(200);
        expect(calls).toEqual({ "GET /assemblies/d/:id/w/:id/e/:id/bom": 1 });
    });
});

describe("route timings", () => {
    it("name the route's pattern and feature, never an id", async () => {
        await seedAssembly(db);
        stubOnshape({
            "POST /assemblies/d/:id/w/:id/e/:id/transformedinstances": {}
        });
        const points = recordPoints();
        await post(`/api/add-to-assembly/insertable/${TEST_ASSEMBLY_ID}`, {
            targetPath: {
                documentId: "target",
                instanceType: "w",
                instanceId: "main",
                elementId: "tab"
            },
            fasten: false
        });
        expect(points.map((point) => point.indexes)).toEqual([
            ["onshape:insert"],
            ["route:insert"]
        ]);
        expect(points[1].blobs?.slice(3)).toEqual([
            "route",
            "POST /api/add-to-assembly/insertable/:insertableId",
            "POST",
            "/api/add-to-assembly/insertable/:insertableId",
            "200"
        ]);
        expect(JSON.stringify(points)).not.toContain(TEST_ASSEMBLY_ID);
    });

    it("skip a path no route answers", async () => {
        const points = recordPoints();
        await app.request("/api/library/nope/nothing", {}, env);
        expect(points).toEqual([]);
    });
});

describe("POST /api/timing", () => {
    const TIMING = {
        timing: ClientTiming.AUTO_ASSEMBLY,
        outcome: TimingOutcome.PARTIAL,
        durationMs: 1234
    };

    it("records a wait against its feature", async () => {
        const points = recordPoints();
        await post("/api/timing", TIMING);
        expect(points[0]).toMatchObject({
            indexes: ["client:auto-assembly"],
            blobs: expect.arrayContaining([
                "client",
                "auto-assembly-run",
                "partial"
            ]) as string[],
            doubles: [1234, 1]
        });
    });

    it("refuses a made-up wait, and anyone signed out", async () => {
        const points = recordPoints();
        const send = (body: object, signedIn = true) =>
            createTestApp({ signedIn }).request(
                "/api/timing",
                jsonRequest("POST", body),
                env
            );
        expect((await send({ ...TIMING, timing: "nap" })).status).toBe(400);
        expect((await send({ ...TIMING, durationMs: 1e12 })).status).toBe(400);
        expect((await send(TIMING, false)).status).toBe(401);
        expect(points.filter((point) => point.blobs?.[0] === "client")).toEqual(
            []
        );
    });
});
