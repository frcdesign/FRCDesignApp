import { afterEach, describe, expect, it, vi } from "vitest";
import {
    type Origin,
    recordOnshapeRequest,
    Runner,
    withOrigin
} from "./telemetry";
import type { OnshapeRequest } from "./onshape/client";

/** What Analytics Engine takes from one invocation. */
const POINT_LIMIT = 250;

const LOAD: Origin = {
    feature: "load",
    runner: Runner.WORKFLOW,
    source: "reload-library"
};

const REQUEST: OnshapeRequest = {
    method: "GET",
    endpoint: "/documents/:id",
    status: "200",
    durationMs: 100
};

function dataset() {
    const points: AnalyticsEngineDataPoint[] = [];
    return {
        points,
        env: {
            ENVIRONMENT: "production",
            PERFORMANCE: {
                writeDataPoint: (point?: AnalyticsEngineDataPoint) => {
                    if (point) points.push(point);
                }
            }
        }
    };
}

afterEach(() => vi.restoreAllMocks());

describe("recordOnshapeRequest", () => {
    it("writes what ran the request, in the columns the queries read", async () => {
        const { env, points } = dataset();
        await withOrigin(env, LOAD, () => {
            recordOnshapeRequest(env, REQUEST);
            return Promise.resolve();
        });
        expect(points).toEqual([
            {
                indexes: ["onshape:load"],
                blobs: [
                    "onshape",
                    "production",
                    "load",
                    "workflow",
                    "reload-library",
                    "GET",
                    "/documents/:id",
                    "200"
                ],
                doubles: [100, 1]
            }
        ]);
    });

    it("keeps origins running at once apart, and names one it can't tell", async () => {
        const { env, points } = dataset();
        const run = (feature: Origin["feature"]) =>
            withOrigin(env, { ...LOAD, feature }, async () => {
                await Promise.resolve();
                recordOnshapeRequest(env, REQUEST);
            });
        await Promise.all([run("load"), run("insert")]);
        recordOnshapeRequest(env, REQUEST);
        expect(points.map((point) => point.blobs?.[2])).toEqual([
            "load",
            "insert",
            "unknown"
        ]);
    });

    it("counts a callback called from outside, once bound", async () => {
        const { env, points } = dataset();
        let callback: (() => void) | undefined;
        await withOrigin(env, LOAD, (bind) => {
            callback = bind(() => recordOnshapeRequest(env, REQUEST));
            return Promise.resolve();
        });
        callback?.();
        expect(points[0].blobs?.[2]).toBe("load");
    });

    it("counts every request of a big reload in fewer points than the limit", async () => {
        const { env, points } = dataset();
        const requests = 20_000;
        await withOrigin(env, LOAD, () => {
            for (let i = 0; i < requests; i++) {
                recordOnshapeRequest(env, {
                    ...REQUEST,
                    endpoint: `/endpoint${"abcdefghij"[i % 10]}`
                });
            }
            return Promise.resolve();
        });
        expect(points.length).toBeLessThan(POINT_LIMIT);
        const counted = points.reduce(
            (total, point) => total + (point.doubles?.[1] ?? 0),
            0
        );
        expect(counted).toBe(requests);
        expect(points.every((point) => point.doubles?.[0] === 100)).toBe(true);
    });

    it("never fails what it measures", async () => {
        const warn = vi.spyOn(console, "warn").mockReturnValue();
        const env = {
            ENVIRONMENT: "production",
            PERFORMANCE: {
                writeDataPoint: () => {
                    throw new Error("too many points");
                }
            }
        };
        const result = await withOrigin(env, LOAD, () => {
            recordOnshapeRequest(env, REQUEST);
            return Promise.resolve("done");
        });
        expect(result).toBe("done");
        expect(warn).toHaveBeenCalledOnce();
    });
});
