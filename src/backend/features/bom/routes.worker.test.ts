import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
    createTestApp,
    MockOnshapeApi,
    seedGroup,
    seedPartStudio
} from "../../../__test_utils__";
import { loggedEvents } from "../../../__test_utils__/event-log";
import { getDb } from "../../db/client";
import { configurations } from "../../db/schema";
import {
    OnshapeApiError,
    OnshapeRateLimitError
} from "../../lib/onshape/client";
import type { OnshapeBom } from "../../lib/onshape/types";
import { EventType } from "../analytics/usage";
import { ParameterType } from "../configurations/contract";
import { QuantityType, Unit } from "../configurations/enums";
import {
    type BomCutsOut,
    type BomItem,
    type BomReportOut,
    type BomStudio,
    CutKind,
    MAX_STUDIOS_PER_REQUEST
} from "./contract";

const onshapeApi = new MockOnshapeApi();
const app = createTestApp({ onshapeApi });
const db = getDb(env.DB);

/** `seedGroup`'s document. */
const LIBRARY_DOCUMENT = "doc-test-group";

afterEach(() => {
    vi.restoreAllMocks();
});

describe("GET /api/bom", () => {
    it("reads the BOM as Onshape lists it, with what the library says of its parts", async () => {
        await seedGroup(db);
        await seedPartStudio(db, { id: "shaft", elementId: "shaft-studio" });
        await seedPartStudio(db, { id: "nut", elementId: "nut-studio" });
        await db.insert(configurations).values({
            insertableId: "shaft",
            parameters: [
                {
                    type: ParameterType.QUANTITY,
                    id: "length",
                    name: "Shaft length",
                    default: "0.1 m",
                    quantityType: QuantityType.LENGTH,
                    defaultValue: 0.1,
                    min: 0,
                    max: 1,
                    unit: Unit.INCH
                }
            ]
        });
        const row = (elementId: string) => ({
            itemSource: {
                documentId: LIBRARY_DOCUMENT,
                wvmType: "v",
                wvmId: "v1",
                elementId,
                partId: "JHD"
            },
            headerIdToValue: { name: elementId }
        });
        const get = vi.spyOn(onshapeApi, "get").mockResolvedValue({
            headers: [{ id: "name", name: "Name" }],
            rows: [row("shaft-studio"), row("nut-studio")]
        } satisfies OnshapeBom);

        const res = await app.request(
            "/api/bom?documentId=robot&instanceType=w&instanceId=main&elementId=top",
            {},
            env
        );

        expect(res.status).toBe(200);
        expect(get.mock.calls[0]).toMatchObject([
            "/assemblies/d/robot/w/main/e/top/bom",
            { query: { includeExcluded: "false" } }
        ]);
        const report = await res.json<BomReportOut>();
        const [shaft, nut] = report.children as BomItem[];
        expect(shaft).toMatchObject({ isMade: false, cut: { partId: "JHD" } });
        expect(nut).not.toHaveProperty("cut");
        expect(loggedEvents().map((event) => event.type)).toEqual([
            EventType.BOM_REPORT
        ]);
    });
});

/** Onshape's spelling of a FeatureScript value, for what the scan answers. */
function toValue(value: unknown): object {
    if (Array.isArray(value)) {
        return { btType: "BTFSValueArray-1499", value: value.map(toValue) };
    }
    if (typeof value === "object" && value !== null) {
        return {
            btType: "BTFSValueMap-2062",
            value: Object.entries(value).map(([key, each]) => ({
                key: toValue(key),
                value: toValue(each)
            }))
        };
    }
    return value === undefined
        ? { btType: "BTFSValueUndefined-2003" }
        : { btType: "BTFSValue", value };
}

const PLATE_SCAN = {
    notices: [],
    result: toValue({
        parts: [
            {
                partId: "JHD",
                size: [0.1, 0.2, 0.005],
                volume: 0.0001,
                areas: [0.001, 0.0005, 0.02],
                walls: [undefined, undefined, undefined],
                round: [false, false, false]
            }
        ]
    })
};

function studio(elementId: string, overrides: Partial<BomStudio> = {}) {
    return {
        documentId: "robot",
        instanceType: "w" as const,
        instanceId: "main",
        elementId,
        elementMicroversionId: `${elementId}-edit`,
        ...overrides
    };
}

const measure = (studios: Record<string, BomStudio>) =>
    app.request(
        "/api/bom/cuts",
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ studios })
        },
        env
    );

describe("POST /api/bom/cuts", () => {
    it("measures a Part Studio once for each edit of it", async () => {
        const post = vi.spyOn(onshapeApi, "post").mockResolvedValue(PLATE_SCAN);

        const first = await measure({ a: studio("once") });
        const again = await measure({ a: studio("once") });
        await measure({
            a: studio("once", { elementMicroversionId: "next-edit" })
        });

        const { parts } = await first.json<BomCutsOut>();
        expect(parts.a).toEqual([
            {
                kind: CutKind.SHEET,
                partId: "JHD",
                thickness: 0.005,
                length: 0.2,
                width: 0.1
            }
        ]);
        expect((await again.json<BomCutsOut>()).parts).toEqual(parts);
        expect(post).toHaveBeenCalledTimes(2);
        expect(post.mock.calls[0]).toMatchObject([
            "/partstudios/d/robot/w/main/e/once/featurescript",
            { query: { elementMicroversionId: "once-edit" } }
        ]);
    });

    it("never caches a workspace whose edit isn't known", async () => {
        const post = vi.spyOn(onshapeApi, "post").mockResolvedValue(PLATE_SCAN);
        const unpinned = studio("live", { elementMicroversionId: undefined });

        await measure({ a: unpinned });
        await measure({ a: unpinned });

        expect(post).toHaveBeenCalledTimes(2);
    });

    it("leaves out a Part Studio it can't read, and keeps the rest", async () => {
        vi.spyOn(console, "error").mockImplementation(vi.fn());
        vi.spyOn(onshapeApi, "post").mockImplementation((path) =>
            path.includes("secret")
                ? Promise.reject(new OnshapeApiError("Forbidden", 403))
                : Promise.resolve(PLATE_SCAN)
        );

        const res = await measure({ a: studio("secret"), b: studio("open") });

        expect(res.status).toBe(200);
        const { parts } = await res.json<BomCutsOut>();
        expect(Object.keys(parts)).toEqual(["b"]);
    });

    it("passes on Onshape's rate limit, for the page to hold on", async () => {
        vi.spyOn(onshapeApi, "post").mockRejectedValue(
            new OnshapeRateLimitError("slow down", 90)
        );

        const res = await measure({ a: studio("limited") });

        expect(await res.json()).toMatchObject({ retryAfterSeconds: 90 });
    });

    it("fails when Onshape has signed the caller out", async () => {
        vi.spyOn(onshapeApi, "post").mockRejectedValue(
            new OnshapeApiError("Unauthorized", 401)
        );

        const res = await measure({ a: studio("signed-out") });

        expect(res.ok).toBe(false);
    });

    it("refuses more than one request may measure", async () => {
        const post = vi.spyOn(onshapeApi, "post");
        const studios = Object.fromEntries(
            Array.from({ length: MAX_STUDIOS_PER_REQUEST + 1 }, (_, i) => [
                `s${i}`,
                studio(`s${i}`)
            ])
        );

        const res = await measure(studios);

        expect(res.status).toBe(400);
        expect(post).not.toHaveBeenCalled();
    });
});
