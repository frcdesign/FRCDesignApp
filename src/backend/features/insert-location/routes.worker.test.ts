import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
    MOCK_ONSHAPE_API,
    createTestApp,
    jsonRequest
} from "../../../__test_utils__";
import * as AssemblyEndpoints from "../../lib/onshape/endpoints/assemblies";
import * as DocumentEndpoints from "../../lib/onshape/endpoints/documents";
import {
    INSERT_LOCATION_SKETCH_ID,
    INSERT_LOCATION_SOURCE,
    type InsertLocationOut
} from "./contract";
import { type OnshapeAssemblyInstance } from "../../lib/onshape/types";
import { MARKER_START } from "./placement";

const targetPath = {
    documentId: "doc-target",
    instanceType: "w",
    instanceId: "w-target",
    elementId: "target-element"
};

const targetQuery = new URLSearchParams(targetPath).toString();

const MARKER: OnshapeAssemblyInstance = {
    id: "marker",
    type: "Feature",
    documentId: INSERT_LOCATION_SOURCE.documentId,
    elementId: INSERT_LOCATION_SOURCE.elementId,
    featureId: INSERT_LOCATION_SKETCH_ID
};

/** The assembly tab at `microversion`, which each edit to it moves. */
function atMicroversion(microversion: string) {
    return vi.spyOn(DocumentEndpoints, "getElements").mockResolvedValue([
        {
            id: targetPath.elementId,
            name: "Assembly",
            elementType: "ASSEMBLY",
            microversionId: microversion
        }
    ] as Awaited<ReturnType<typeof DocumentEndpoints.getElements>>);
}

function mockAssembly(instances: OnshapeAssemblyInstance[]) {
    atMicroversion("a1");
    return vi.spyOn(AssemblyEndpoints, "getAssembly").mockResolvedValue({
        rootAssembly: { features: [], instances, occurrences: [] },
        parts: [],
        subAssemblies: []
    });
}

describe("insert location routes", () => {
    afterEach(() => vi.restoreAllMocks());

    it("GET names the assembly's insert location", async () => {
        mockAssembly([MARKER]);

        const res = await createTestApp().request(
            `/api/insert-location?${targetQuery}`,
            jsonRequest("GET"),
            env
        );

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({
            instanceId: "marker"
        } satisfies InsertLocationOut);
    });

    it("GET answers from the assembly as last read, edited since or not", async () => {
        const read = mockAssembly([MARKER]);
        const get = async () =>
            (
                await createTestApp().request(
                    `/api/insert-location?${targetQuery}`,
                    jsonRequest("GET"),
                    env
                )
            ).json();

        await get();
        atMicroversion("a2");
        expect(await get()).toEqual({
            instanceId: "marker"
        } satisfies InsertLocationOut);
        expect(read).toHaveBeenCalledTimes(1);
    });

    it("GET answers no instance for an assembly without one", async () => {
        mockAssembly([{ id: "part", type: "Part" }]);

        const res = await createTestApp().request(
            `/api/insert-location?${targetQuery}`,
            jsonRequest("GET"),
            env
        );

        expect(await res.json()).toEqual({} satisfies InsertLocationOut);
    });

    it("GET requires a signed-in caller, the assembly being theirs", async () => {
        const res = await createTestApp({ signedIn: false }).request(
            `/api/insert-location?${targetQuery}`,
            jsonRequest("GET"),
            env
        );

        expect(res.status).toBe(401);
    });

    it("POST inserts the marker sketch clear of the geometry", async () => {
        mockAssembly([]);
        vi.spyOn(AssemblyEndpoints, "getAssemblyBoundingBox").mockResolvedValue(
            { lowX: -1, lowY: -1, lowZ: -1, highX: 1, highY: 0.1, highZ: 1 }
        );
        const spy = vi
            .spyOn(AssemblyEndpoints, "addFeatureToAssembly")
            .mockResolvedValue({
                insertInstanceResponses: [
                    { occurrences: [{ path: ["new-marker"] }] }
                ]
            });

        const res = await createTestApp().request(
            "/api/insert-location",
            jsonRequest("POST", { targetPath }),
            env
        );

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({
            instanceId: "new-marker"
        } satisfies InsertLocationOut);

        // Past the nearest face of the box, which is +y at 0.1.
        const transform = spy.mock.calls[0][4];
        expect(transform?.[7]).toBeCloseTo(0.11);
        expect(spy).toHaveBeenCalledWith(
            MOCK_ONSHAPE_API,
            targetPath,
            INSERT_LOCATION_SOURCE,
            INSERT_LOCATION_SKETCH_ID,
            expect.anything()
        );
    });

    it("GET finds a marker added since the last read, after it is dragged", async () => {
        const read = mockAssembly([]);
        vi.spyOn(AssemblyEndpoints, "addFeatureToAssembly").mockResolvedValue({
            insertInstanceResponses: [{ occurrences: [{ path: ["marker"] }] }]
        });
        const app = createTestApp();
        const get = async () =>
            (
                await app.request(
                    `/api/insert-location?${targetQuery}`,
                    jsonRequest("GET"),
                    env
                )
            ).json();

        expect(await get()).toEqual({} satisfies InsertLocationOut);
        await app.request(
            "/api/insert-location",
            jsonRequest("POST", { targetPath }),
            env
        );
        read.mockResolvedValue({
            rootAssembly: {
                features: [],
                instances: [MARKER],
                occurrences: []
            },
            parts: [],
            subAssemblies: []
        });
        atMicroversion("a3");

        expect(await get()).toEqual({
            instanceId: "marker"
        } satisfies InsertLocationOut);
    });

    it("POST still adds a marker when the bounding box cannot be read", async () => {
        mockAssembly([]);
        vi.spyOn(AssemblyEndpoints, "getAssemblyBoundingBox").mockRejectedValue(
            new Error("no geometry")
        );
        const spy = vi
            .spyOn(AssemblyEndpoints, "addFeatureToAssembly")
            .mockResolvedValue({
                insertInstanceResponses: [
                    { occurrences: [{ path: ["new-marker"] }] }
                ]
            });

        const res = await createTestApp().request(
            "/api/insert-location",
            jsonRequest("POST", { targetPath }),
            env
        );

        expect(res.status).toBe(200);
        const transform = spy.mock.calls[0][4];
        expect([transform?.[3], transform?.[7], transform?.[11]]).toEqual(
            MARKER_START
        );
    });

    it("POST keeps the one already there rather than adding a second", async () => {
        mockAssembly([MARKER]);
        const spy = vi.spyOn(AssemblyEndpoints, "addFeatureToAssembly");

        const res = await createTestApp().request(
            "/api/insert-location",
            jsonRequest("POST", { targetPath }),
            env
        );

        expect(await res.json()).toEqual({
            instanceId: "marker"
        } satisfies InsertLocationOut);
        expect(spy).not.toHaveBeenCalled();
    });
});
