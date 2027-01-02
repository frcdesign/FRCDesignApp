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
import { PointKind } from "../../lib/telemetry";
import { AccessLevel } from "../auth/access-level";
import * as FastenerSets from "../auto-assembly/fastener-set";
import * as LoadContext from "../load/context";
import { listAlerts } from "./alert-store";
import {
    checkCalls,
    checkCosts,
    checkFailures,
    checkRequests,
    checkSpeed
} from "./alert-rules";
import {
    AlertRule,
    ClientTiming,
    type CostsOut,
    type OnshapeCallsOut,
    TimingOutcome,
    type TimingsOut
} from "./contract";
import { summarizeCosts } from "./costs";
import type { DayCount, Measured } from "./timings";
import { watch } from "./watch";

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
    delete bindings.ANALYTICS_SQL;
    delete bindings.RELEASE_TOKEN;
    delete bindings.CLOUDFLARE_BILLING_TOKEN;
    delete bindings.DISCORD_ALERTS_WEBHOOK_URL;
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

const DAY_MS = 24 * 60 * 60 * 1000;

function dayCounts(count: number, days: number, isWorkflow = false) {
    return Array.from(
        { length: days },
        (_, index): DayCount => ({
            day: `2026-12-${String(index + 1).padStart(2, "0")}`,
            feature: "insert",
            isWorkflow,
            count
        })
    );
}

function route(name: string, p95Ms: number, times = 1000, failures = 0) {
    const measured: Measured = {
        kind: PointKind.ROUTE,
        name,
        times,
        failures,
        p50Ms: p95Ms / 2,
        p95Ms
    };
    return measured;
}

describe("alert rules", () => {
    it("flags the release workflow past its daily limit, whatever it usually spends", () => {
        const spent = (count: number) =>
            checkCalls({
                day: dayCounts(count, 1, true),
                baseline: dayCounts(2500, 5, true)
            });
        expect(spent(2500)).toEqual([
            { rule: AlertRule.WORKFLOW_CALLS, value: 2500, limit: 500 }
        ]);
        expect(spent(400)).toEqual([]);
    });

    it("flags a surge over the usual day, once there's a usual", () => {
        const requests = (count: number, usual: number, days: number) =>
            checkRequests({
                day: dayCounts(count, 1),
                baseline: dayCounts(usual, days)
            });
        expect(requests(700_000, 200_000, 14)).toMatchObject([
            { rule: AlertRule.REQUESTS, limit: 600_000 }
        ]);
        expect(requests(500_000, 200_000, 14)).toEqual([]);
        // Three times a quiet day costs nothing
        expect(requests(4_000, 1_000, 14)).toEqual([]);
        expect(requests(700_000, 10, 1)).toEqual([]);
    });

    it("flags failures by their share, not one or two at night", () => {
        expect(checkFailures([route("GET /a", 10, 200, 30)])).toMatchObject([
            { rule: AlertRule.FAILURES, value: 0.15 }
        ]);
        expect(checkFailures([route("GET /a", 10, 4, 2)])).toEqual([]);
    });

    it("flags what got twice as slow, where it's slow enough and used enough to tell", () => {
        const found = checkSpeed({
            day: [
                route("slower", 4000),
                route("fast", 300),
                route("rare", 9000, 5),
                route("new", 9000)
            ],
            baseline: [
                route("slower", 1500),
                route("fast", 100),
                route("rare", 1000)
            ]
        });
        expect(found).toEqual([
            {
                rule: AlertRule.SLOW_ROUTE,
                subject: "slower",
                value: 4000,
                limit: 3000
            }
        ]);
    });

    it("projects a cost that has just begun over the rest of the period", () => {
        const periodStart = "2026-12-10";
        const charge = (day: string, cost: number) => ({
            day,
            service: "Workers",
            cost,
            periodStart
        });
        const summary = summarizeCosts([
            charge("2026-12-09", 0),
            charge("2026-12-10", 0),
            charge("2026-12-11", 8)
        ]);
        // 8 over 3 days, for the 29 of the period that are left
        expect(summary.projected).toBeCloseTo(8 + (8 / 3) * 29);
        expect(summary.lastDay).toEqual({ day: "2026-12-11", cost: 8 });
        expect(checkCosts(summary).map((each) => each.rule)).toEqual([
            AlertRule.DAY_COST,
            AlertRule.PERIOD_COST
        ]);
        expect(checkCosts(summarizeCosts([]))).toEqual([]);
    });
});

describe("reading timings", () => {
    /** Answers each query with what `rows` makes of its text and parameters. */
    function stubAnalytics(
        rows: (query: string, params: Record<string, unknown>) => unknown[]
    ) {
        const query = vi.fn(
            (request: { query: string; params?: Record<string, unknown> }) =>
                Promise.resolve({
                    data: rows(request.query, request.params ?? {}),
                    rows: 0,
                    statistics: { elapsed_ms: 0, rows_read: 0, bytes_read: 0 }
                })
        );
        bindings.ANALYTICS_SQL = {
            query
        } as unknown as AppBindings["ANALYTICS_SQL"];
        return query;
    }

    const isLastDay = (params: Record<string, unknown>) =>
        Date.parse(params.to as string) > Date.now() - DAY_MS / 2;

    it("compares each route and wait with the window before", async () => {
        const row = (kind: string, name: string, p95: number) => ({
            kind,
            method: kind === "route" ? "GET" : "",
            name,
            times: "200",
            failures: "3",
            p50: 100,
            p95
        });
        const query = stubAnalytics((_, params) =>
            isLastDay(params)
                ? [row("route", "/api/a", 900), row("client", "launch", 2000)]
                : [row("route", "/api/a", 400)]
        );
        const res = await app.request(
            "/api/performance/timings?environment=staging&days=7",
            {},
            env
        );
        expect(res.status).toBe(200);
        const timings: TimingsOut = await res.json();
        expect(timings.routes).toEqual([
            {
                name: "GET /api/a",
                times: 200,
                p50Ms: 100,
                p95Ms: 900,
                previousP95Ms: 400
            }
        ]);
        expect(timings.waits).toMatchObject([{ name: "launch", p95Ms: 2000 }]);
        expect(timings.requests).toEqual({ current: 200, previous: 200 });
        expect(query.mock.calls[0][0].params).toMatchObject({
            environment: "staging"
        });
    });

    it("is for the app's admins alone", async () => {
        stubAnalytics(() => []);
        const areas = ["timings", "onshape-calls", "costs", "alerts"];
        const user = createTestApp({ accessLevel: AccessLevel.USER });
        for (const area of areas) {
            const res = await user.request(`/api/performance/${area}`, {}, env);
            expect(res.status, area).toBe(403);
        }
    });

    it("takes the release workflow's calls with the release token alone, and shows them apart", async () => {
        const points = recordPoints();
        bindings.RELEASE_TOKEN = "secret";
        const send = (token: string) =>
            app.request(
                "/api/onshape-calls",
                {
                    ...jsonRequest("POST", {
                        command: "push",
                        calls: { "GET featurestudios": 250 }
                    }),
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    }
                },
                env
            );
        expect((await send("wrong")).status).toBe(403);
        expect((await send("secret")).status).toBe(200);
        expect(
            points.filter((point) => point.blobs?.[0] === "onshape")
        ).toMatchObject([
            {
                blobs: [
                    "onshape",
                    expect.anything(),
                    "featurescripts",
                    "ci",
                    "fs push",
                    "GET",
                    "featurestudios",
                    ""
                ],
                doubles: [0, 250]
            }
        ]);

        const today = new Date().toISOString().slice(0, 10);
        stubAnalytics((_, params) =>
            isLastDay(params)
                ? [
                      {
                          day: `${today} 00:00:00`,
                          feature: "featurescripts",
                          runner: "ci",
                          total: "250"
                      },
                      {
                          day: `${today} 00:00:00`,
                          feature: "insert",
                          runner: "route",
                          total: "40"
                      }
                  ]
                : []
        );
        const res = await app.request(
            "/api/performance/onshape-calls?days=7",
            {},
            env
        );
        const calls: OnshapeCallsOut = await res.json();
        expect(calls.days.at(-1)).toEqual({
            day: today,
            app: 40,
            workflow: 250
        });
        expect(calls.features[0]).toEqual({
            feature: "featurescripts",
            calls: 250
        });
    });

    /** The bill and Discord, at the network. */
    function stubServices(cost: number) {
        const posted: string[] = [];
        let isDiscordUp = true;
        vi.stubGlobal("fetch", (input: URL | string, init?: RequestInit) => {
            const url = String(input);
            if (url.startsWith("https://discord.test/")) {
                if (!isDiscordUp) {
                    return Promise.resolve(new Response("", { status: 500 }));
                }
                posted.push(init?.body as string);
                return Promise.resolve(Response.json({}));
            }
            const day = new Date(Date.now() - DAY_MS).toISOString();
            return Promise.resolve(
                Response.json({
                    result: url.endsWith("/accounts")
                        ? [{ id: "account" }]
                        : ["a", "b"].map(() => ({
                              BilledCost: cost / 2,
                              BillingCurrency: "USD",
                              BillingPeriodStart: day,
                              ChargePeriodStart: day,
                              ConsumedQuantity: 1,
                              PricingUnit: "GB",
                              ServiceName: "R2"
                          }))
                })
            );
        });
        return {
            posted,
            setDiscordUp: (isUp: boolean) => (isDiscordUp = isUp)
        };
    }

    it("posts an alert once, and again only when it's much worse", async () => {
        vi.spyOn(console, "warn").mockReturnValue();
        const errors = vi.spyOn(console, "error").mockReturnValue();
        const watched: AppBindings = {
            ...bindings,
            ENVIRONMENT: "staging",
            CLOUDFLARE_BILLING_TOKEN: "token",
            DISCORD_ALERTS_WEBHOOK_URL: "https://discord.test/hook"
        };
        let calls = 600;
        let isReadable = true;
        stubAnalytics((query, params) => {
            if (!isReadable) throw new Error("Analytics is down");
            return query.includes("AS total") &&
                params.kind === "onshape" &&
                isLastDay(params)
                ? [
                      {
                          day: "2027-01-02",
                          feature: "featurescripts",
                          runner: "ci",
                          total: calls
                      }
                  ]
                : [];
        });
        watched.ANALYTICS_SQL = bindings.ANALYTICS_SQL;
        const { posted, setDiscordUp } = stubServices(6);

        // Discord being down only puts the post off
        setDiscordUp(false);
        await expect(watch(watched)).rejects.toThrow("Discord answered 500");
        expect(posted).toHaveLength(0);
        setDiscordUp(true);
        await watch(watched);
        await watch(watched);
        expect(posted).toHaveLength(1);
        expect(posted[0]).toContain("600 Onshape calls");
        expect(posted[0]).toContain("$6.00 for one day");

        // What can't be read isn't over
        isReadable = false;
        await watch(watched);
        expect(errors).toHaveBeenCalled();
        const open = (await listAlerts(db)).filter((each) => !each.endedAt);
        expect(open.map((each) => each.rule)).toContain(
            AlertRule.WORKFLOW_CALLS
        );

        isReadable = true;
        calls = 100;
        await watch(watched);
        calls = 700;
        await watch(watched);
        expect(posted).toHaveLength(1);
        calls = 1300;
        await watch(watched);
        expect(posted).toHaveLength(2);
        expect(posted[1]).not.toContain("for one day");

        const res = await app.request("/api/performance/costs", {}, env);
        const costs: CostsOut = await res.json();
        expect(costs).toMatchObject({ isSetUp: false, monthToDate: 6 });
        expect(costs.days).toHaveLength(1);
    });
});
