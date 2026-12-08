import { afterEach, describe, expect, it, vi } from "vitest";
import { env } from "cloudflare:workers";
import { loggedEvents } from "../../../__test_utils__/event-log";
import { createTestApp, MockOnshapeApi } from "../../../__test_utils__";
import { EventType } from "../analytics/usage";
import type { OnshapeFeatureListResponse } from "../../lib/onshape/types";
import { type NestingOut, type WriteLayoutOut } from "./contract";

const onshapeApi = new MockOnshapeApi();
const app = createTestApp({ onshapeApi });

const QUERY = "documentId=doc&instanceType=w&instanceId=work&elementId=studio";
const STUDIO = {
    documentId: "doc",
    instanceType: "w",
    instanceId: "work",
    elementId: "studio"
};

const feature = (
    featureType: string,
    featureId: string,
    suppressed = false
) => ({
    featureType,
    featureId,
    name: featureId,
    suppressed,
    parameters: [
        { btType: "BTMParameterString-149", parameterId: "layout", value: "" }
    ]
});

const listing = (
    ...features: ReturnType<typeof feature>[]
): OnshapeFeatureListResponse => ({
    features,
    sourceMicroversion: "mv1",
    serializationVersion: "1.2.3"
});

const EXPORTS = {
    result: {
        btType: "BTFSValueArray-1499",
        value: [
            {
                btType: "BTFSValueMap-2062",
                value: [
                    ["feature", "FsheetA"],
                    ["export", "{}"]
                ].map(([key, value]) => ({
                    key: { btType: "BTFSValueString-1422", value: key },
                    value: { btType: "BTFSValueString-1422", value }
                }))
            }
        ]
    }
};

const post = (path: string, body: unknown) =>
    app.request(
        path,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        },
        env
    );

afterEach(() => {
    vi.restoreAllMocks();
});

describe("GET /api/nesting", () => {
    it("answers each Sheet layout with its export, from one FeatureScript call", async () => {
        vi.spyOn(onshapeApi, "get").mockResolvedValue(
            listing(
                feature("extrude", "Fextrude"),
                feature("sheetLayout", "FsheetA"),
                feature("sheetLayout", "FsheetB", true)
            )
        );
        const evaluate = vi
            .spyOn(onshapeApi, "post")
            .mockResolvedValue(EXPORTS);

        const res = await app.request(`/api/nesting?${QUERY}`, {}, env);

        expect(res.status).toBe(200);
        expect(evaluate).toHaveBeenCalledOnce();
        expect(await res.json<NestingOut>()).toEqual({
            sheetLayouts: [
                {
                    featureId: "FsheetA",
                    name: "FsheetA",
                    suppressed: false,
                    exportText: "{}"
                },
                { featureId: "FsheetB", name: "FsheetB", suppressed: true }
            ],
            hasNest: false,
            canInsert: false
        });
    });

    it("spends no FeatureScript call without a Sheet layout, and notes a Nest", async () => {
        vi.spyOn(onshapeApi, "get").mockResolvedValue(
            listing(feature("nest", "Fnest"))
        );
        const evaluate = vi.spyOn(onshapeApi, "post");

        const res = await app.request(`/api/nesting?${QUERY}`, {}, env);

        expect(evaluate).not.toHaveBeenCalled();
        expect(await res.json<NestingOut>()).toMatchObject({
            sheetLayouts: [],
            hasNest: true
        });
    });
});

describe("POST /api/nesting/layout", () => {
    it("writes the layout and records it", async () => {
        vi.spyOn(onshapeApi, "get").mockResolvedValue(
            listing(feature("sheetLayout", "FsheetA"))
        );
        const update = vi.spyOn(onshapeApi, "post").mockResolvedValue({
            feature: { featureId: "FsheetA" },
            featureState: { featureStatus: "INFO" }
        });

        const res = await post("/api/nesting/layout", {
            partStudio: STUDIO,
            featureId: "FsheetA",
            layout: '{"placements":[]}'
        });

        expect(res.status).toBe(200);
        expect(await res.json<WriteLayoutOut>()).toEqual({
            featureStatus: "INFO"
        });
        expect(update.mock.calls[0][0]).toBe(
            "/partstudios/d/doc/w/work/e/studio/features/featureid/FsheetA"
        );
        expect(loggedEvents().map((event) => event.type)).toEqual([
            EventType.SHEET_LAYOUT_WRITE
        ]);
    });

    it("records nothing when Sheet layout fails with it", async () => {
        vi.spyOn(onshapeApi, "get").mockResolvedValue(
            listing(feature("sheetLayout", "FsheetA"))
        );
        vi.spyOn(onshapeApi, "post").mockResolvedValue({
            feature: { featureId: "FsheetA" },
            featureState: { featureStatus: "ERROR" }
        });

        const res = await post("/api/nesting/layout", {
            partStudio: STUDIO,
            featureId: "FsheetA",
            layout: "{}"
        });

        expect(await res.json<WriteLayoutOut>()).toEqual({
            featureStatus: "ERROR"
        });
        expect(loggedEvents()).toEqual([]);
    });
});

describe("POST /api/nesting/insert", () => {
    it("adds nothing until the app knows Sheet layout's release", async () => {
        const insert = vi.spyOn(onshapeApi, "post");

        const res = await post("/api/nesting/insert", { partStudio: STUDIO });

        expect(res.status).toBe(503);
        expect(insert).not.toHaveBeenCalled();
    });
});
