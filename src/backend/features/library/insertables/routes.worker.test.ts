import { eq } from "drizzle-orm";
import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { configurations, insertables, libraries } from "../../../db/schema";
import { featureScripts } from "../../featurescripts/schema";
import { dailyConfigurationMetrics } from "../../analytics/schema";
import { UseSource } from "../../analytics/usage";
import { ElementType } from "../../../lib/onshape/element-type";
import { Vendor } from "../vendors";
import type { InsertOut } from "../contract";
import { MateLocation } from "./fasten";
import type { IndexingSettings } from "../../build-checker/contract";
import {
    featureList,
    mateConnectorFeature
} from "../../../../__test_utils__/feature-fixtures";
import { BuildIssueType } from "../../build-checker/issues";
import {
    loggedEvents,
    MOCK_ONSHAPE_API,
    TEST_ASSEMBLY_ID,
    TEST_ASSEMBLY_PATH,
    TEST_LIBRARY_ID,
    TEST_PART_STUDIO_ID,
    createTestApp,
    jsonRequest,
    readInsertable,
    resetDb,
    seedAssembly,
    seedConfiguration,
    seedGroup,
    seedInsertable,
    seedPartStudio
} from "../../../../__test_utils__";
import { getDb } from "../../../db/client";
import * as PartStudioEndpoints from "../../../lib/onshape/endpoints/part-studios";
import * as AssemblyEndpoints from "../../../lib/onshape/endpoints/assemblies";
import * as DocumentEndpoints from "../../../lib/onshape/endpoints/documents";
import * as PartsEndpoints from "../../../lib/onshape/endpoints/parts";
import * as IndexHoles from "../../auto-assembly/index-holes";
import {
    OnshapeApiError,
    OnshapeRateLimitError,
    OnshapeTimeoutError
} from "../../../lib/onshape/client";
import { rateLimitedMessage } from "../../../lib/onshape/failures";
import { INSERT_RETRY, INSERT_TIMED_OUT } from "../../../lib/onshape/retry";
import { AUTO_INDEX_THRESHOLD } from "../../configurations/combinations";
import {
    ASSEMBLY,
    BODY,
    mockAssemblyReads,
    workspaceElements
} from "../../../../__test_utils__/auto-assembly-fixtures";
import {
    enumParam,
    quantityParam
} from "../../../../__test_utils__/configuration-fixtures";

const db = getDb(env.DB);

/** Both settings, as the card sends them; a test names only what it changes. */
function postIndexing(
    settings: Partial<IndexingSettings>,
    libraryId: string = TEST_LIBRARY_ID
) {
    return createTestApp().request(
        `/api/indexing/library/${libraryId}/insertable/${TEST_PART_STUDIO_ID}`,
        jsonRequest("POST", {
            indexConfigurations: false,
            excludedParameterIds: [],
            ...settings
        }),
        env
    );
}

function readConfig(insertableId: string) {
    return db
        .select()
        .from(configurations)
        .where(eq(configurations.insertableId, insertableId))
        .get();
}

// The target element to insert into — must be an editable workspace ("w").
const targetPath = {
    documentId: "doc-target",
    instanceType: "w",
    instanceId: "w-target",
    elementId: "target-element"
};

/** The target assembly's tab, at one edit, so its reads are cached. */
function mockAssemblyTab() {
    vi.spyOn(DocumentEndpoints, "getElements").mockResolvedValue([
        {
            id: targetPath.elementId,
            name: "Assembly",
            elementType: "ASSEMBLY",
            microversionId: "a1"
        }
    ] as Awaited<ReturnType<typeof DocumentEndpoints.getElements>>);
}

describe("insertable routes", () => {
    beforeEach(async () => {
        await resetDb(db);
    });

    afterEach(() => vi.restoreAllMocks());

    function toggleFasten(insertableId: string, supportsFasten: boolean) {
        return createTestApp().request(
            `/api/toggle-insert-and-fasten/library/${TEST_LIBRARY_ID}/insertable/${insertableId}`,
            jsonRequest("POST", { supportsFasten }),
            env
        );
    }

    function mockMateConnector() {
        return vi
            .spyOn(PartStudioEndpoints, "getFeatures")
            .mockResolvedValue(featureList([mateConnectorFeature("mc1")]));
    }

    const MATE_CONNECTOR = {
        mateConnectorId: "mc1",
        mateLocation: MateLocation.Feature,
        path: []
    };

    it("POST /toggle-insert-and-fasten turns fastening off without asking Onshape", async () => {
        await seedPartStudio(db, { fastenInfo: MATE_CONNECTOR });
        const features = mockMateConnector();

        expect((await toggleFasten(TEST_PART_STUDIO_ID, false)).status).toBe(
            200
        );

        expect(features).not.toHaveBeenCalled();
        expect(await readInsertable(db, TEST_PART_STUDIO_ID)).toMatchObject({
            fastenDisabled: true,
            fastenInfo: null
        });
    });

    it("POST /toggle-insert-and-fasten turns it back on at the connector it finds", async () => {
        await seedPartStudio(db, { fastenDisabled: true });
        mockMateConnector();

        expect((await toggleFasten(TEST_PART_STUDIO_ID, true)).status).toBe(
            200
        );

        expect(await readInsertable(db, TEST_PART_STUDIO_ID)).toMatchObject({
            fastenDisabled: false,
            fastenInfo: { mateConnectorId: "mc1" }
        });
    });

    it("POST /toggle-insert-and-fasten refuses with no mate connector", async () => {
        await seedPartStudio(db, { fastenDisabled: true });
        vi.spyOn(PartStudioEndpoints, "getFeatures").mockResolvedValue(
            featureList()
        );

        expect((await toggleFasten(TEST_PART_STUDIO_ID, true)).status).toBe(
            400
        );
        expect(
            (await readInsertable(db, TEST_PART_STUDIO_ID))?.fastenDisabled
        ).toBe(true);
    });

    it("POST /toggle-insert-and-fasten finds an assembly's connector too", async () => {
        await seedAssembly(db);
        vi.spyOn(AssemblyEndpoints, "getAssembly").mockResolvedValue({
            rootAssembly: {
                features: [
                    {
                        featureType: "mateConnector",
                        id: "mc1",
                        featureData: { occurrence: [] }
                    }
                ],
                instances: []
            },
            parts: [],
            subAssemblies: []
        });

        expect((await toggleFasten(TEST_ASSEMBLY_ID, true)).status).toBe(200);
        expect(
            (await readInsertable(db, TEST_ASSEMBLY_ID))?.fastenInfo
        ).toMatchObject({ mateConnectorId: "mc1" });
    });

    it("POST /toggle-insert-and-fasten clears a stale fasten issue", async () => {
        await seedPartStudio(db, {
            buildIssues: [
                { type: BuildIssueType.NO_VENDORS },
                { type: BuildIssueType.UNSTABLE_MATE_CONNECTOR }
            ]
        });
        mockMateConnector();

        await toggleFasten(TEST_PART_STUDIO_ID, false);

        expect(
            (await readInsertable(db, TEST_PART_STUDIO_ID))?.buildIssues
        ).toEqual([{ type: BuildIssueType.NO_VENDORS }]);
    });

    it("POST /add-to-part-studio places at the mate connector when it fastens", async () => {
        await seedPartStudio(db, { fastenInfo: MATE_CONNECTOR });
        const spy = vi
            .spyOn(PartStudioEndpoints, "addPartStudioFeature")
            .mockResolvedValue({ feature: { featureId: "feat-1" } });

        await createTestApp().request(
            `/api/add-to-part-studio/insertable/${TEST_PART_STUDIO_ID}`,
            jsonRequest("POST", { targetPath }),
            env
        );

        expect(JSON.stringify(spy.mock.calls[0][2])).toContain(
            "AT_MATE_CONNECTOR"
        );
    });

    it("POST /suggested-featurescript links a released FeatureScript, clears it, and refuses one not released", async () => {
        await seedPartStudio(db);
        await db.insert(featureScripts).values({
            id: "spacer",
            elementId: "e-spacer",
            sourceDocumentId: "backend",
            sourceVersionId: "v-1",
            sourceElementId: "b-spacer",
            microversionId: "mv-spacer",
            featureType: "robotSpacer",
            name: "Robot spacer",
            description: "Generate spacers."
        });
        const suggest = (featureScriptId: string | null) =>
            createTestApp().request(
                `/api/suggested-featurescript/library/${TEST_LIBRARY_ID}/insertable/${TEST_PART_STUDIO_ID}`,
                jsonRequest("POST", { featureScriptId }),
                env
            );
        const cacheVersion = async () =>
            (
                await db
                    .select({ cacheVersion: libraries.cacheVersion })
                    .from(libraries)
                    .where(eq(libraries.id, TEST_LIBRARY_ID))
                    .get()
            )?.cacheVersion;
        const before = await cacheVersion();

        expect((await suggest("spacer")).status).toBe(200);
        expect((await readInsertable(db))?.suggestedFeatureScriptId).toBe(
            "spacer"
        );
        expect(await cacheVersion()).toBeGreaterThan(before ?? 0);

        expect((await suggest("unreleased")).status).toBe(400);
        expect((await readInsertable(db))?.suggestedFeatureScriptId).toBe(
            "spacer"
        );

        expect((await suggest(null)).status).toBe(200);
        expect((await readInsertable(db))?.suggestedFeatureScriptId).toBeNull();
    });

    it("POST /indexing applies a switch and exclusions in one reindex", async () => {
        await seedPartStudio(db);
        await db.insert(configurations).values({
            insertableId: TEST_PART_STUDIO_ID,
            parameters: [
                enumParam("size", ["s", "l"]),
                enumParam("finish", ["matte", "gloss"])
            ]
        });
        const parts = vi
            .spyOn(PartsEndpoints, "getParts")
            .mockResolvedValue([{ partId: "p", partNumber: "PN" }]);

        const res = await postIndexing({
            indexConfigurations: true,
            excludedParameterIds: ["finish"]
        });
        expect(res.status).toBe(200);

        expect(await readInsertable(db, TEST_PART_STUDIO_ID)).toMatchObject({
            indexConfigurations: true,
            excludedParameterIds: ["finish"]
        });
        expect(parts).toHaveBeenCalledTimes(2);
    });

    it("refuses to toggle fasten for a generated part", async () => {
        await seedPartStudio(db, {
            partSet: "fasteners",
            studioKey: "screw"
        });

        const res = await createTestApp().request(
            `/api/toggle-insert-and-fasten/library/${TEST_LIBRARY_ID}/insertable/${TEST_PART_STUDIO_ID}`,
            jsonRequest("POST", { supportsFasten: false }),
            env
        );
        expect(res.status).toBe(400);
    });

    it("POST /add-to-part-studio inserts via the Onshape API", async () => {
        await seedPartStudio(db);
        const spy = vi
            .spyOn(PartStudioEndpoints, "addPartStudioFeature")
            .mockResolvedValue({ feature: { featureId: "feat-1" } });

        const res = await createTestApp().request(
            `/api/add-to-part-studio/insertable/${TEST_PART_STUDIO_ID}`,
            jsonRequest("POST", {
                targetPath,
                configuration: undefined,
                isFavorite: false,
                isQuickInsert: false
            }),
            env
        );
        expect(res.status).toBe(200);

        const body: { featureId: string } = await res.json();
        expect(body.featureId).toBe("feat-1");

        expect(spy).toHaveBeenCalledWith(
            MOCK_ONSHAPE_API,
            targetPath,
            expect.anything(), // DerivedFeature payload
            INSERT_RETRY.timeoutMs
        );
    });

    it("POST /add-to-part-studio records the source it was sent", async () => {
        await seedPartStudio(db);
        vi.spyOn(PartStudioEndpoints, "addPartStudioFeature").mockResolvedValue(
            { feature: { featureId: "feat-1" } }
        );

        const res = await createTestApp().request(
            `/api/add-to-part-studio/insertable/${TEST_PART_STUDIO_ID}`,
            jsonRequest("POST", {
                targetPath,
                configuration: undefined,
                isFavorite: false,
                isQuickInsert: false,
                source: UseSource.GROUP_SEARCH
            }),
            env
        );
        expect(res.status).toBe(200);

        const event = loggedEvents()[0];
        expect(event?.source).toBe(UseSource.GROUP_SEARCH);
    });

    it("POST /add-to-part-studio refuses the source only imported history has", async () => {
        await seedPartStudio(db);
        const spy = vi.spyOn(PartStudioEndpoints, "addPartStudioFeature");

        const res = await createTestApp().request(
            `/api/add-to-part-studio/insertable/${TEST_PART_STUDIO_ID}`,
            jsonRequest("POST", {
                targetPath,
                isFavorite: false,
                isQuickInsert: false,
                source: UseSource.UNKNOWN
            }),
            env
        );
        expect(res.status).toBe(400);
        expect(spy).not.toHaveBeenCalled();
    });

    it("POST /add-to-part-studio fills the selection it was not given", async () => {
        await seedPartStudio(db);
        await seedConfiguration(db);
        vi.spyOn(PartStudioEndpoints, "addPartStudioFeature").mockResolvedValue(
            { feature: { featureId: "feat-1" } }
        );

        const res = await createTestApp().request(
            `/api/add-to-part-studio/insertable/${TEST_PART_STUDIO_ID}`,
            jsonRequest("POST", {
                targetPath,
                isFavorite: false,
                isQuickInsert: false
            }),
            env
        );
        expect(res.status).toBe(200);

        // TEST_PARAMETERS declares one boolean defaulting to "true".
        const values = await db.select().from(dailyConfigurationMetrics).all();
        expect(values).toHaveLength(1);
        expect(values[0]).toMatchObject({
            parameterId: "boolean",
            value: "true"
        });
    });

    // The feature dialog shows the typed expression, not its value.
    it("POST /add-to-part-studio derives with the value an expression collapses to", async () => {
        await seedPartStudio(db);
        await seedConfiguration(db);
        await db
            .update(configurations)
            .set({ parameters: [quantityParam("length")] })
            .where(eq(configurations.insertableId, TEST_PART_STUDIO_ID));
        const spy = vi
            .spyOn(PartStudioEndpoints, "addPartStudioFeature")
            .mockResolvedValue({ feature: { featureId: "feat-1" } });

        const res = await createTestApp().request(
            `/api/add-to-part-studio/insertable/${TEST_PART_STUDIO_ID}`,
            jsonRequest("POST", {
                targetPath,
                selection: { length: "(2 + 3) in" }
            }),
            env
        );
        expect(res.status).toBe(200);

        expect(JSON.stringify(spy.mock.calls[0][2])).toContain(
            '"expression":"5 in"'
        );
    });

    it.each([
        ["a missing instance id", { documentId: "d", elementId: "e" }],
        [
            "an unknown instance type",
            {
                documentId: "d",
                instanceId: "i",
                instanceType: "x",
                elementId: "e"
            }
        ],
        ["no target at all", undefined]
    ])("POST /add-to-part-studio rejects %s", async (_label, targetPath) => {
        await seedPartStudio(db);

        const res = await createTestApp().request(
            `/api/add-to-part-studio/insertable/${TEST_PART_STUDIO_ID}`,
            jsonRequest("POST", {
                targetPath,
                configuration: undefined,
                isFavorite: false,
                isQuickInsert: false
            }),
            env
        );
        expect(res.status).toBe(400);
    });

    it("POST /add-to-assembly inserts via the Onshape API", async () => {
        await seedAssembly(db);
        const spy = vi
            .spyOn(AssemblyEndpoints, "addElementToAssembly")
            .mockResolvedValue({});

        const res = await createTestApp().request(
            `/api/add-to-assembly/insertable/${TEST_ASSEMBLY_ID}`,
            jsonRequest("POST", {
                targetPath,
                configuration: undefined,
                fasten: false,
                isFavorite: false,
                isQuickInsert: false
            }),
            env
        );
        expect(res.status).toBe(200);

        const body: InsertOut = await res.json();
        expect(body.featureId).toBeUndefined();

        expect(spy).toHaveBeenCalledWith(
            MOCK_ONSHAPE_API,
            targetPath,
            TEST_ASSEMBLY_PATH, // sourcePath
            ElementType.ASSEMBLY, // elementType
            expect.anything() // options
        );
    });

    it("POST /add-to-assembly lands the insert on the insert location", async () => {
        await seedAssembly(db);
        mockAssemblyTab();
        vi.spyOn(AssemblyEndpoints, "getAssembly").mockResolvedValue({
            rootAssembly: {
                features: [],
                instances: [],
                occurrences: [
                    {
                        path: ["marker"],
                        // prettier-ignore
                        transform: [
                            1, 0, 0, 1,
                            0, 1, 0, 2,
                            0, 0, 1, 3,
                            0, 0, 0, 1
                        ]
                    }
                ]
            },
            parts: [],
            subAssemblies: []
        });
        const spy = vi
            .spyOn(AssemblyEndpoints, "addElementToAssembly")
            .mockResolvedValue({});

        const res = await createTestApp().request(
            `/api/add-to-assembly/insertable/${TEST_ASSEMBLY_ID}`,
            jsonRequest("POST", {
                targetPath,
                fasten: false,
                insertLocationId: "marker"
            }),
            env
        );
        expect(res.status).toBe(200);

        expect(spy).toHaveBeenCalledWith(
            MOCK_ONSHAPE_API,
            targetPath,
            TEST_ASSEMBLY_PATH,
            ElementType.ASSEMBLY,
            // prettier-ignore
            expect.objectContaining({
                transform: [
                    1, 0, 0, 1,
                    0, 1, 0, 2,
                    0, 0, 1, 3,
                    0, 0, 0, 1
                ]
            })
        );
        expect(loggedEvents()[0]).toMatchObject({
            atInsertLocation: true
        });
    });

    // The marker can be deleted after the app opens.
    it("POST /add-to-assembly inserts at the origin when the location is gone", async () => {
        await seedAssembly(db);
        mockAssemblyTab();
        vi.spyOn(AssemblyEndpoints, "getAssembly").mockResolvedValue({
            rootAssembly: { features: [], instances: [], occurrences: [] },
            parts: [],
            subAssemblies: []
        });
        const spy = vi
            .spyOn(AssemblyEndpoints, "addElementToAssembly")
            .mockResolvedValue({});

        const res = await createTestApp().request(
            `/api/add-to-assembly/insertable/${TEST_ASSEMBLY_ID}`,
            jsonRequest("POST", {
                targetPath,
                fasten: false,
                insertLocationId: "marker"
            }),
            env
        );
        expect(res.status).toBe(200);

        expect(spy).toHaveBeenCalledWith(
            MOCK_ONSHAPE_API,
            targetPath,
            TEST_ASSEMBLY_PATH,
            ElementType.ASSEMBLY,
            expect.objectContaining({ transform: undefined })
        );
        expect(loggedEvents()[0]).toMatchObject({
            atInsertLocation: false
        });
    });

    // Onshape defaults what's left out, and a long enough configuration is refused.
    it.each([
        ["nothing when the selection is all defaults", { boolean: "true" }, ""],
        ["the override alone", { boolean: "false" }, "boolean=false"]
    ])(
        "POST /add-to-assembly sends %s",
        async (_label, selection, expected) => {
            await seedAssembly(db);
            await seedConfiguration(db, TEST_ASSEMBLY_ID);
            const spy = vi
                .spyOn(AssemblyEndpoints, "addElementToAssembly")
                .mockResolvedValue({});

            const res = await createTestApp().request(
                `/api/add-to-assembly/insertable/${TEST_ASSEMBLY_ID}`,
                jsonRequest("POST", { targetPath, selection, fasten: false }),
                env
            );
            expect(res.status).toBe(200);

            expect(spy).toHaveBeenCalledWith(
                MOCK_ONSHAPE_API,
                targetPath,
                TEST_ASSEMBLY_PATH,
                ElementType.ASSEMBLY,
                expect.objectContaining({ configuration: expected })
            );
        }
    );

    // Onshape refuses a part studio's empty configuration, though not an assembly's.
    it("POST /add-to-assembly names one default for a part studio left on its defaults", async () => {
        await seedPartStudio(db);
        await seedConfiguration(db);
        const spy = vi
            .spyOn(AssemblyEndpoints, "addElementToAssembly")
            .mockResolvedValue({});

        await createTestApp().request(
            `/api/add-to-assembly/insertable/${TEST_PART_STUDIO_ID}`,
            jsonRequest("POST", { targetPath, selection: {}, fasten: false }),
            env
        );

        expect(spy.mock.calls[0][4]?.configuration).toBe("boolean=true");
    });

    it("POST /add-to-assembly sends a quantity collapsed to its value", async () => {
        await seedAssembly(db);
        await seedConfiguration(db, TEST_ASSEMBLY_ID);
        await db
            .update(configurations)
            .set({ parameters: [quantityParam("length")] })
            .where(eq(configurations.insertableId, TEST_ASSEMBLY_ID));
        const spy = vi
            .spyOn(AssemblyEndpoints, "addElementToAssembly")
            .mockResolvedValue({});

        await createTestApp().request(
            `/api/add-to-assembly/insertable/${TEST_ASSEMBLY_ID}`,
            jsonRequest("POST", {
                targetPath,
                selection: { length: "(2 + 3) in" },
                fasten: false
            }),
            env
        );

        expect(spy.mock.calls[0][4]?.configuration).toBe("length=5%20in");
    });

    /** An assembly that supports insert-and-fasten, and a landed insert to fasten. */
    async function seedFastenable() {
        await seedAssembly(db);
        await db
            .update(insertables)
            .set({
                fastenInfo: {
                    mateConnectorId: "mc1",
                    mateLocation: MateLocation.Part,
                    path: ["p1"]
                }
            })
            .where(eq(insertables.id, TEST_ASSEMBLY_ID));
        vi.spyOn(AssemblyEndpoints, "addElementToAssembly").mockResolvedValue({
            insertInstanceResponses: [{ occurrences: [{ path: ["o1"] }] }]
        });
    }

    function insertIntoAssembly(fasten: boolean) {
        return createTestApp().request(
            `/api/add-to-assembly/insertable/${TEST_ASSEMBLY_ID}`,
            jsonRequest("POST", {
                targetPath,
                configuration: undefined,
                fasten,
                isFavorite: false,
                isQuickInsert: false
            }),
            env
        );
    }

    /** What the usage log recorded for the one insert these tests make. */
    function loggedInsert() {
        return loggedEvents()[0];
    }

    it("records an insert nobody asked to fasten as unfastened", async () => {
        await seedFastenable();

        expect((await insertIntoAssembly(false)).status).toBe(200);
        expect(loggedInsert()).toMatchObject({ fasten: false });
    });

    it("records the fasten only once it has been built", async () => {
        await seedFastenable();
        vi.spyOn(AssemblyEndpoints, "addAssemblyFeature").mockResolvedValue({
            feature: { featureId: "f1" }
        });

        expect((await insertIntoAssembly(true)).status).toBe(200);
        expect(loggedInsert()).toMatchObject({ fasten: true });
    });

    // The part is in the assembly either way.
    it("keeps the insert but drops the fasten when the mate fails", async () => {
        await seedFastenable();
        vi.spyOn(AssemblyEndpoints, "addAssemblyFeature").mockRejectedValue(
            new Error("mate failed")
        );

        expect((await insertIntoAssembly(true)).status).toBe(500);
        expect(loggedInsert()).toMatchObject({ fasten: false });
    });

    it("keeps the insert when the part cannot fasten at all", async () => {
        await seedAssembly(db);
        vi.spyOn(AssemblyEndpoints, "addElementToAssembly").mockResolvedValue({
            insertInstanceResponses: [{ occurrences: [{ path: ["o1"] }] }]
        });

        expect((await insertIntoAssembly(true)).status).toBe(400);
        expect(loggedInsert()).toMatchObject({ fasten: false });
    });

    function fastenToPicks(body: Record<string, unknown>) {
        return createTestApp().request(
            `/api/add-to-assembly/insertable/${TEST_ASSEMBLY_ID}`,
            jsonRequest("POST", { targetPath, fasten: true, ...body }),
            env
        );
    }

    const EDGE_PICKS = ["JH1", "JH2", "JH3"].map((entityId) => ({
        occurrencePath: ["base"],
        entityId,
        entityType: "EDGE"
    }));

    /** What `indexHoles` finds for the picks: each edge, with these radii in metres. */
    function mockIndexHoles(radii: Record<string, number>) {
        return vi.spyOn(IndexHoles, "indexHoles").mockResolvedValue({
            circularEdges: Object.entries(radii).map(([edgeId, radius]) => ({
                key: `base|${edgeId}`,
                occurrencePath: ["base"],
                edgeId,
                center: [0, 0, 0],
                normal: [0, 0, 1],
                radius
            })),
            holes: [],
            placed: [],
            unfound: [],
            replacements: [],
            pickEdges: {}
        });
    }

    /** Feature types in the order they were added. */
    function addedFeatureTypes(spy: { mock: { calls: unknown[][] } }) {
        return spy.mock.calls.map(
            (call) => (call[2] as { featureType: string }).featureType
        );
    }

    it("fastens one inserted instance to each circular edge", async () => {
        await seedFastenable();
        const indexHoles = mockIndexHoles({
            JH1: 0.0025,
            JH2: 0.0025,
            JH3: 0.004
        });
        const addFeature = vi
            .spyOn(AssemblyEndpoints, "addAssemblyFeature")
            .mockResolvedValue({ feature: { featureId: "f1" } });

        const res = await fastenToPicks({ targets: EDGE_PICKS });
        expect(res.status).toBe(200);
        const body: InsertOut = await res.json();
        expect(body).toEqual({ fastenedCount: 3 });

        expect(indexHoles.mock.calls[0][3]).toEqual(EDGE_PICKS);
        expect(AssemblyEndpoints.addElementToAssembly).toHaveBeenCalledTimes(3);
        expect(addedFeatureTypes(addFeature)).toEqual(["mate", "mate", "mate"]);

        const mate = JSON.stringify(addFeature.mock.calls[1][2]);
        expect(mate).toContain('"implicit":true');
        expect(mate).toContain('"inferenceType":"CENTER"');
        expect(mate).toContain('qTransient(\\"JH2\\")');
        expect(mate).toContain('"path":["base"]');
        expect(loggedInsert()).toMatchObject({ fasten: true });
    });

    it("passes faces and the edges to skip through to the scan", async () => {
        await seedFastenable();
        const indexHoles = mockIndexHoles({ JH1: 0.0025 });
        vi.spyOn(AssemblyEndpoints, "addAssemblyFeature").mockResolvedValue({
            feature: { featureId: "f1" }
        });
        const face = {
            occurrencePath: ["base"],
            entityId: "JF1",
            entityType: "FACE"
        };

        const res = await fastenToPicks({
            selectionMode: "faces",
            targets: [face],
            excluded: [EDGE_PICKS[1]]
        });
        expect(res.status).toBe(200);
        expect(indexHoles.mock.calls[0].slice(3, 5)).toEqual([
            [face],
            [EDGE_PICKS[1]]
        ]);
    });

    it("reads nothing the check before it read, when nothing was edited between", async () => {
        await seedFastenable();
        vi.spyOn(AssemblyEndpoints, "addAssemblyFeature").mockResolvedValue({
            feature: { featureId: "f1" }
        });
        const reads = mockAssemblyReads();
        const app = createTestApp();

        const checked = await app.request(
            "/api/auto-assembly/check",
            jsonRequest("POST", {
                assembly: ASSEMBLY,
                selectionMode: "locations",
                targets: BODY.targets
            }),
            env
        );
        expect(checked.status).toBe(200);
        const scans = reads.scan.mock.calls.length;

        const inserted = await app.request(
            `/api/add-to-assembly/insertable/${TEST_ASSEMBLY_ID}`,
            jsonRequest("POST", {
                targetPath: ASSEMBLY,
                fasten: true,
                targets: BODY.targets
            }),
            env
        );
        expect(await inserted.json()).toEqual({
            fastenedCount: 1
        } satisfies InsertOut);
        expect(reads.assembly).toHaveBeenCalledTimes(1);
        expect(reads.scan).toHaveBeenCalledTimes(scans);
    });

    it("reads the assembly once an insert has moved it only to land on the insert location", async () => {
        await seedFastenable();
        vi.spyOn(AssemblyEndpoints, "addAssemblyFeature").mockResolvedValue({
            feature: { featureId: "f1" }
        });
        const reads = mockAssemblyReads();
        const insert = (body: Record<string, unknown>) =>
            createTestApp().request(
                `/api/add-to-assembly/insertable/${TEST_ASSEMBLY_ID}`,
                jsonRequest("POST", {
                    targetPath: ASSEMBLY,
                    fasten: true,
                    targets: BODY.targets,
                    ...body
                }),
                env
            );

        expect((await insert({})).status).toBe(200);
        expect(reads.assembly).toHaveBeenCalledTimes(1);

        reads.elements.mockResolvedValue(workspaceElements({ assembly: "a2" }));
        expect((await insert({})).status).toBe(200);
        expect(reads.assembly).toHaveBeenCalledTimes(1);

        reads.elements.mockResolvedValue(workspaceElements({ assembly: "a3" }));
        expect((await insert({ insertLocationId: "marker" })).status).toBe(200);
        expect(reads.assembly).toHaveBeenCalledTimes(2);
    });

    it("refuses faces picked as circular edges", async () => {
        await seedFastenable();
        const res = await fastenToPicks({
            targets: [{ ...EDGE_PICKS[0], entityType: "FACE" }]
        });
        expect(res.status).toBe(400);
        expect(AssemblyEndpoints.addElementToAssembly).not.toHaveBeenCalled();
    });

    it("inserts nothing when no circular edge is found in the picks", async () => {
        await seedFastenable();
        mockIndexHoles({});

        const res = await fastenToPicks({ targets: EDGE_PICKS });
        expect(res.status).toBe(400);
        expect(AssemblyEndpoints.addElementToAssembly).not.toHaveBeenCalled();
    });

    it("inserts and fastens an instance on each edge", async () => {
        await seedFastenable();
        mockIndexHoles({ JH1: 0.0025, JH2: 0.004, JH3: 0.0025 });
        const addFeature = vi
            .spyOn(AssemblyEndpoints, "addAssemblyFeature")
            .mockResolvedValue({ feature: { featureId: "f1" } });

        const res = await fastenToPicks({ targets: EDGE_PICKS });
        expect(res.status).toBe(200);

        expect(AssemblyEndpoints.addElementToAssembly).toHaveBeenCalledTimes(3);
        expect(addedFeatureTypes(addFeature)).toEqual(["mate", "mate", "mate"]);
        const features = addFeature.mock.calls.map((call) =>
            JSON.stringify(call[2])
        );
        ["JH1", "JH2", "JH3"].forEach((edge, index) =>
            expect(features[index]).toContain(edge)
        );
        // Each instance is an insert, fastened to what was preselected
        const logged = loggedEvents();
        expect(logged).toHaveLength(3);
        expect(logged[0]).toMatchObject({
            fasten: true,
            fastenable: true,
            preselected: true
        });
    });

    it("tries an insert again when Onshape answers 5xx", async () => {
        await seedAssembly(db);
        vi.spyOn(console, "warn").mockImplementation(() => undefined);
        const insert = vi
            .spyOn(AssemblyEndpoints, "addElementToAssembly")
            .mockRejectedValueOnce(new OnshapeApiError("boom", 500))
            .mockResolvedValueOnce({});

        expect((await insertIntoAssembly(false)).status).toBe(200);
        expect(insert).toHaveBeenCalledTimes(2);
        expect(loggedInsert()).toBeDefined();
    });

    it("words a timed-out insert, without inserting again", async () => {
        await seedAssembly(db);
        vi.spyOn(console, "warn").mockImplementation(() => undefined);
        const insert = vi
            .spyOn(AssemblyEndpoints, "addElementToAssembly")
            .mockRejectedValue(new OnshapeTimeoutError(60_000));

        const res = await insertIntoAssembly(false);

        expect(res.status).toBe(504);
        expect(await res.json()).toMatchObject({
            kind: "handled",
            message: INSERT_TIMED_OUT
        });
        expect(insert).toHaveBeenCalledTimes(1);
        expect(insert.mock.calls[0][4]?.timeoutMs).toBe(60_000);
    });

    it("POST /indexing indexes and forces the flag on", async () => {
        await seedPartStudio(db);
        vi.spyOn(PartsEndpoints, "getParts").mockResolvedValue([
            { partId: "p", partNumber: "PN-123" }
        ]);

        const res = await postIndexing({ indexConfigurations: true });
        expect(res.status).toBe(200);

        const row = await readInsertable(db, TEST_PART_STUDIO_ID);
        expect(row?.indexConfigurations).toBe(true);

        expect(row?.partMetadata).toEqual({
            partNumber: "PN-123",
            hasMultipleParts: false,
            isOpenComposite: false
        });
        expect(await readConfig(TEST_PART_STUDIO_ID)).toBeUndefined();
    });

    it("POST /indexing stores the exclusion and reindexes without it", async () => {
        await seedPartStudio(db);
        await db.insert(configurations).values({
            insertableId: TEST_PART_STUDIO_ID,
            parameters: [
                enumParam("size", ["s", "l"]),
                enumParam("finish", ["matte", "gloss"])
            ]
        });
        const parts = vi
            .spyOn(PartsEndpoints, "getParts")
            .mockResolvedValue([{ partId: "p", partNumber: "PN" }]);

        const res = await postIndexing({ excludedParameterIds: ["finish"] });
        expect(res.status).toBe(200);

        expect(
            (await readInsertable(db, TEST_PART_STUDIO_ID))
                ?.excludedParameterIds
        ).toEqual(["finish"]);
        // The default, then size=l alone: finish rides its default.
        expect(parts).toHaveBeenCalledTimes(2);
        expect(
            (await readConfig(TEST_PART_STUDIO_ID))?.records.map(
                (record) => record.values
            )
        ).toEqual([{ size: "l" }]);
    });

    it("POST /indexing refuses a generated part, which indexes every configuration", async () => {
        await seedPartStudio(db);
        await db
            .update(insertables)
            .set({ partSet: "fasteners", studioKey: "screw" })
            .where(eq(insertables.id, TEST_PART_STUDIO_ID));
        const getParts = vi.spyOn(PartsEndpoints, "getParts");

        const res = await createTestApp().request(
            `/api/indexing/library/${TEST_LIBRARY_ID}/insertable/${TEST_PART_STUDIO_ID}`,
            jsonRequest("POST", {
                indexConfigurations: true,
                excludedParameterIds: []
            }),
            env
        );
        expect(res.status).toBe(400);
        expect(getParts).not.toHaveBeenCalled();
        expect(
            (await readInsertable(db, TEST_PART_STUDIO_ID))?.indexConfigurations
        ).toBe(false);
    });

    it("POST /indexing leaves the flag off when indexing fails", async () => {
        await seedPartStudio(db);
        vi.spyOn(PartsEndpoints, "getParts").mockRejectedValue(
            new OnshapeRateLimitError("rate limited", 450)
        );

        const res = await postIndexing({ indexConfigurations: true });
        expect(res.status).toBe(429);
        const body: { message: string } = await res.json();
        expect(body.message).toBe(rateLimitedMessage(450));

        const row = await readInsertable(db, TEST_PART_STUDIO_ID);
        expect(row?.indexConfigurations).toBe(false);
        // Nothing was written, so no records survive.
        expect(await readConfig(TEST_PART_STUDIO_ID)).toBeUndefined();
    });

    it("POST /indexing clears the data when forcing off", async () => {
        await seedGroup(db);
        await seedInsertable(db);
        await db.insert(configurations).values({
            insertableId: TEST_PART_STUDIO_ID,
            parameters: [
                enumParam(
                    "A",
                    Array.from(
                        { length: AUTO_INDEX_THRESHOLD },
                        (_, i) => `o${i}`
                    )
                )
            ]
        });
        const spy = vi
            .spyOn(PartsEndpoints, "getParts")
            .mockResolvedValue([{ partId: "p", partNumber: "PN-123" }]);
        await postIndexing({ indexConfigurations: true });
        spy.mockClear();

        const res = await postIndexing({ indexConfigurations: false });
        expect(res.status).toBe(200);
        // Past the threshold it is not auto-eligible, so nothing is re-indexed.
        expect(spy).not.toHaveBeenCalled();

        const row = await readInsertable(db, TEST_PART_STUDIO_ID);
        expect(row?.indexConfigurations).toBe(false);
        // The row stays to hold the parameters; only the records go.
        expect((await readConfig(TEST_PART_STUDIO_ID))?.records).toEqual([]);
    });

    it("POST /indexing keeps indexing a custom part", async () => {
        await seedGroup(db);
        await seedInsertable(db, {
            name: "Custom Bracket",
            vendors: [Vendor.CUSTOM]
        });
        vi.spyOn(PartsEndpoints, "getParts").mockResolvedValue([
            { partId: "p" }
        ]);

        const res = await postIndexing({ indexConfigurations: false });
        expect(res.status).toBe(200);

        const row = await readInsertable(db, TEST_PART_STUDIO_ID);
        expect(row?.partMetadata).not.toBeNull();
        // Nobody sells it, so a missing part number is not worth flagging.
        expect(row?.buildIssues).toEqual([]);
    });

    // Indexing's own issues are cleared before merging, or a resolved one sticks.
    it("POST /indexing replaces stale part-number issues", async () => {
        await seedPartStudio(db);
        await db
            .update(insertables)
            .set({
                buildIssues: [
                    { type: BuildIssueType.NO_VENDORS },
                    { type: BuildIssueType.CONFIGURATION_LIMIT_EXCEEDED }
                ]
            })
            .where(eq(insertables.id, TEST_PART_STUDIO_ID));
        vi.spyOn(PartsEndpoints, "getParts").mockResolvedValue([
            { partId: "p", partNumber: "PN-123" }
        ]);

        const res = await postIndexing({ indexConfigurations: true });
        expect(res.status).toBe(200);

        const row = await readInsertable(db, TEST_PART_STUDIO_ID);
        expect(row?.buildIssues).toEqual([{ type: BuildIssueType.NO_VENDORS }]);
    });
});
