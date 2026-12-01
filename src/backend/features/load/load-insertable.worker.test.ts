import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "../../db/client";
import { configurations, insertables } from "../../db/schema";
import type { PartMetadata } from "../configurations/contract";
import { configurationRecord } from "../../../__test_utils__/configuration-fixtures";
import {
    FAKE_STEP,
    TEST_LIBRARY_ID,
    MOCK_ONSHAPE_API,
    TEST_PARAMETERS,
    TEST_PART_STUDIO_ID,
    TEST_PART_STUDIO_PATH,
    readInsertable,
    resetDb,
    seedGroup
} from "../../../__test_utils__";
import {
    featureList,
    mateConnectorFeature
} from "../../../__test_utils__/feature-fixtures";
import {
    insertableTarget,
    parsedInsertable
} from "../../../__test_utils__/insertable-fixtures";
import * as ConfigurationEndpoints from "../../lib/onshape/endpoints/configurations";
import * as PartsEndpoints from "../../lib/onshape/endpoints/parts";
import * as PartStudioEndpoints from "../../lib/onshape/endpoints/part-studios";
import * as AssemblyEndpoints from "../../lib/onshape/endpoints/assemblies";
import * as MetadataEndpoints from "../../lib/onshape/endpoints/metadata";
import { ElementType } from "../../lib/onshape/element-type";
import { MateLocation } from "../library/insertables/fasten";
import * as ThumbnailStore from "../thumbnails/store";
import { BuildIssueType } from "../build-checker/issues";
import { LOAD_CONCURRENCY, type LoadContext } from "./context";
import { createLimiter } from "../../lib/limiter";
import * as LoadContextModule from "./context";
import { loadInsertable, saveInsertable } from "./load-insertable";
import * as BlobEndpoints from "../../lib/onshape/endpoints/blob-elements";
import { NUT_MANIFEST } from "../../../__test_utils__/generated-fixtures";
import { Vendor } from "../library/vendors";
import { type OnshapeConfigurationResponse } from "../../lib/onshape/types";
import { thumbnailKey } from "../thumbnails/keys";
import { ThumbnailSize } from "../thumbnails/contract";
import { parseOnshapeConfiguration } from "./parse-configuration";
import { sameSelection, toSelection } from "../configurations/selection";

const db = getDb(env.DB);

const partMetadata = (partNumber?: string): PartMetadata =>
    configurationRecord({ partNumber });

const record = (partNumber?: string, values = {}) =>
    configurationRecord({ partNumber, values });

describe("saveInsertable", () => {
    beforeEach(async () => {
        await resetDb(db);
        await seedGroup(db);
    });

    it("writes the computed columns and defaults the user-owned flags on insert", async () => {
        await saveInsertable(
            db,
            insertableTarget(),
            parsedInsertable({ isOpenComposite: true })
        );

        expect(await readInsertable(db)).toMatchObject({
            // User-owned flags start off.
            isVisible: false,
            fastenDisabled: false,
            indexConfigurations: false,
            // Computed columns come from the parse.
            isOpenComposite: true,
            lastLoadedAt: expect.any(Date)
        });
    });

    it("overwrites the computed columns but preserves the user-owned flags on reload", async () => {
        await saveInsertable(
            db,
            insertableTarget(),
            parsedInsertable({ isOpenComposite: true })
        );
        // The user reveals the element, turns its features on, and reorders it.
        await db
            .update(insertables)
            .set({
                isVisible: true,
                fastenDisabled: true,
                indexConfigurations: true,
                sortOrder: 5
            })
            .where(eq(insertables.id, TEST_PART_STUDIO_ID));

        await saveInsertable(
            db,
            insertableTarget({
                name: "Renamed",
                microversionId: "mv-2",
                sortOrder: 0
            }),
            parsedInsertable()
        );

        expect(await readInsertable(db)).toMatchObject({
            // Preserved.
            isVisible: true,
            fastenDisabled: true,
            indexConfigurations: true,
            sortOrder: 5,
            // Overwritten.
            name: "Renamed",
            microversionId: "mv-2",
            isOpenComposite: false
        });
    });

    it("writes the computed configuration records", async () => {
        const records = [
            record("PN-1", { p: "v1" }),
            record("PN-2", { p: "v2" })
        ];
        await saveInsertable(
            db,
            insertableTarget(),
            parsedInsertable({
                configuration: { parameters: TEST_PARAMETERS, records }
            })
        );

        const config = await db
            .select()
            .from(configurations)
            .where(eq(configurations.insertableId, TEST_PART_STUDIO_ID))
            .get();
        expect(config?.records).toEqual(records);
    });

    // Unconfigurable elements get no configurations row.
    it("stores part data on the insertable without a configuration row", async () => {
        await saveInsertable(
            db,
            insertableTarget(),
            parsedInsertable({
                partMetadata: partMetadata("PN-default"),
                configuration: { parameters: [], records: [] }
            })
        );

        const insertable = await db
            .select()
            .from(insertables)
            .where(eq(insertables.id, TEST_PART_STUDIO_ID))
            .get();
        expect(insertable?.partMetadata).toEqual(partMetadata("PN-default"));
        expect(await db.select().from(configurations).all()).toHaveLength(0);
    });

    // `library/db.ts` reads the row's existence as "configurable".
    it("drops the configuration row when there are no parameters", async () => {
        await saveInsertable(
            db,
            insertableTarget(),
            parsedInsertable({
                configuration: {
                    parameters: TEST_PARAMETERS,
                    records: [record("PN-1")]
                }
            })
        );
        await saveInsertable(db, insertableTarget(), parsedInsertable());

        expect(await db.select().from(configurations).all()).toHaveLength(0);
    });
});

const ctx = (): LoadContext => ({
    env,
    libraryId: TEST_LIBRARY_ID,
    sessionId: "test-session",
    step: FAKE_STEP,
    limit: createLimiter(LOAD_CONCURRENCY),
    thumbnailLimit: createLimiter(LOAD_CONCURRENCY)
});

describe("loadInsertable", () => {
    beforeEach(async () => {
        await resetDb(db);
        await seedGroup(db);
        vi.spyOn(
            LoadContextModule,
            "getOnshapeApiFromContext"
        ).mockResolvedValue(MOCK_ONSHAPE_API);
        vi.spyOn(ConfigurationEndpoints, "getConfiguration").mockResolvedValue({
            btType: "BTConfigurationResponse-2019",
            configurationParameters: []
        });
        // Non-empty, so the load has something to ask for a render of.
        vi.spyOn(PartsEndpoints, "getParts").mockResolvedValue([
            { partId: "p1" }
        ]);
        vi.spyOn(ThumbnailStore, "uploadThumbnails").mockResolvedValue({
            small: "small.png",
            large: "large.png"
        });
        vi.spyOn(PartStudioEndpoints, "getFeatures").mockResolvedValue(
            featureList()
        );
    });

    function mockFeatures(
        ...features: ReturnType<typeof mateConnectorFeature>[]
    ) {
        vi.spyOn(PartStudioEndpoints, "getFeatures").mockResolvedValue(
            featureList(features)
        );
    }

    function load(insertableId: string) {
        return loadInsertable(
            ctx(),
            insertableTarget({
                insertableId,
                elementPath: {
                    ...TEST_PART_STUDIO_PATH,
                    elementId: insertableId
                }
            })
        );
    }

    it("fastens a part studio at the mate connector it finds", async () => {
        mockFeatures(mateConnectorFeature("mc-1"));

        await load("ins-mc");

        const row = await readInsertable(db, "ins-mc");
        expect(row).toMatchObject({
            fastenInfo: {
                mateConnectorId: "mc-1",
                mateLocation: MateLocation.Feature,
                path: []
            }
        });
        expect(row?.buildIssues.map((issue) => issue.type)).not.toContain(
            BuildIssueType.UNSTABLE_MATE_CONNECTOR
        );
    });

    it("leaves fastening off where an admin turned it off, asking nothing", async () => {
        const features = vi
            .spyOn(PartStudioEndpoints, "getFeatures")
            .mockResolvedValue(featureList([mateConnectorFeature("mc-1")]));
        await load("ins-off");
        await db
            .update(insertables)
            .set({ fastenDisabled: true })
            .where(eq(insertables.id, "ins-off"));
        features.mockClear();

        await load("ins-off");

        expect(features).not.toHaveBeenCalled();
        expect((await readInsertable(db, "ins-off"))?.fastenInfo).toBeNull();
    });

    it("fastens an assembly at the mate connector it finds", async () => {
        vi.spyOn(AssemblyEndpoints, "getAssembly").mockResolvedValue({
            rootAssembly: {
                features: [
                    {
                        featureType: "mateConnector",
                        id: "mc-asm",
                        featureData: { occurrence: [] }
                    }
                ],
                instances: []
            },
            parts: [],
            subAssemblies: []
        });
        vi.spyOn(MetadataEndpoints, "getElementMetadata").mockResolvedValue({
            properties: []
        });

        await loadInsertable(
            ctx(),
            insertableTarget({
                insertableId: "ins-asm",
                elementType: ElementType.ASSEMBLY,
                elementPath: { ...TEST_PART_STUDIO_PATH, elementId: "ins-asm" }
            })
        );

        expect(
            (await readInsertable(db, "ins-asm"))?.fastenInfo?.mateConnectorId
        ).toBe("mc-asm");
    });

    it("flags a mate connector a configuration can suppress", async () => {
        mockFeatures(
            mateConnectorFeature("mc-1", { suppressionConfigured: true })
        );

        await load("ins-unstable");

        const row = await readInsertable(db, "ins-unstable");
        expect(row?.fastenInfo).not.toBeNull();
        expect(row?.buildIssues.map((issue) => issue.type)).toContain(
            BuildIssueType.UNSTABLE_MATE_CONNECTOR
        );
    });

    afterEach(() => vi.restoreAllMocks());

    // A missing thumbnail is a build issue; the row is still worth having.
    it("records a failed thumbnail rather than failing the insertable", async () => {
        vi.spyOn(ThumbnailStore, "uploadThumbnails").mockRejectedValue(
            new Error("no thumbnail anywhere")
        );

        await loadInsertable(
            ctx(),
            insertableTarget({
                insertableId: "ins-a",
                elementPath: { ...TEST_PART_STUDIO_PATH, elementId: "e-a" }
            })
        );

        const row = await db
            .select()
            .from(insertables)
            .where(eq(insertables.id, "ins-a"))
            .get();
        expect(row?.smallThumbnailUrl).toBeNull();
        expect(row?.buildIssues.map((issue) => issue.type)).toContain(
            BuildIssueType.THUMBNAIL_FAILED
        );
    });

    it("stores the urls both sizes landed at", async () => {
        vi.spyOn(ThumbnailStore, "uploadThumbnails").mockResolvedValue({
            small: "small.png",
            large: "large.png"
        });

        await loadInsertable(
            ctx(),
            insertableTarget({
                insertableId: "ins-b",
                elementPath: { ...TEST_PART_STUDIO_PATH, elementId: "e-b" }
            })
        );

        const row = await db
            .select()
            .from(insertables)
            .where(eq(insertables.id, "ins-b"))
            .get();
        expect(row?.smallThumbnailUrl).toBe("small.png");
        expect(row?.buildIssues.map((issue) => issue.type)).not.toContain(
            BuildIssueType.THUMBNAIL_FAILED
        );
    });
});

describe("loadInsertable, for a generated studio", () => {
    // Onshape answers with its configuration as `fs release` sent it
    const nutConfiguration = () =>
        ({
            ...structuredClone(NUT_MANIFEST.studios.nut.configuration),
            btType: "BTConfigurationResponse-2019"
        }) as unknown as OnshapeConfigurationResponse;
    // The manifest released beside it says it's the nut studio
    const generatedTarget = () =>
        insertableTarget({
            generated: {
                set: "fasteners",
                key: "nut",
                manifestElementId: "manifest"
            }
        });

    beforeEach(async () => {
        await resetDb(db);
        await seedGroup(db);
        vi.spyOn(
            LoadContextModule,
            "getOnshapeApiFromContext"
        ).mockResolvedValue(MOCK_ONSHAPE_API);
        vi.spyOn(ThumbnailStore, "uploadThumbnails").mockResolvedValue({
            small: "small",
            large: "large"
        });
        vi.spyOn(PartsEndpoints, "getParts").mockResolvedValue([
            { partId: "p1" }
        ]);
        vi.spyOn(BlobEndpoints, "getBlobText").mockResolvedValue(
            JSON.stringify(NUT_MANIFEST)
        );
        // Its only feature, which makes its mate connector, as its manifest says
        vi.spyOn(PartStudioEndpoints, "getFeatures").mockResolvedValue({
            features: [
                {
                    featureType: "fastenerNut",
                    featureId: "nut-feature",
                    name: "Nut",
                    suppressed: false
                }
            ]
        });
    });

    afterEach(() => vi.restoreAllMocks());

    it("indexes every configuration from the generator, without probing one", async () => {
        vi.spyOn(ConfigurationEndpoints, "getConfiguration").mockResolvedValue(
            nutConfiguration()
        );

        await loadInsertable(ctx(), generatedTarget());

        // Its manifest read from the version it's loaded at
        expect(BlobEndpoints.getBlobText).toHaveBeenCalledWith(
            MOCK_ONSHAPE_API,
            { ...TEST_PART_STUDIO_PATH, elementId: "manifest" }
        );
        const row = await readInsertable(db);
        expect(row?.isGenerated).toBe(true);
        expect(row?.partMetadata?.name).toBe("#10-32 Nylock Nut");
        expect(row?.vendors).toContain(Vendor.MCM);
        expect(row?.fastenDisabled).toBe(false);
        expect(row?.fastenInfo).toEqual({
            mateConnectorId: "nut-feature.mateConnector",
            mateLocation: MateLocation.Feature,
            path: []
        });
        const stored = await db
            .select()
            .from(configurations)
            .where(eq(configurations.insertableId, TEST_PART_STUDIO_ID))
            .get();
        const mcmaster = stored?.records.find(
            (each) =>
                each.values.vendor === "MCMASTER" &&
                each.values.size === "NO_10_32" &&
                each.values.type === "NYLOCK"
        );
        expect(mcmaster).toMatchObject({
            name: "#10-32 Nylock Nut",
            partNumber: "90631A411",
            vendor: "McMaster-Carr"
        });
        // Only the default parts, for the thumbnail and its composite check
        expect(PartsEndpoints.getParts).toHaveBeenCalledTimes(1);
    });

    const PART_FILES = "fasteners/v1.0.0";
    const nutRecords = NUT_MANIFEST.studios.nut.records;

    /** Uploads an index of the nut's records and their thumbnails, as robot-code's release does. */
    async function seedPartFiles(
        records: { values: Record<string, string> }[] = nutRecords
    ) {
        const configurations = records.map((each, index) => ({
            partSet: "fasteners",
            studio: "nut",
            configuration: each.values,
            files: {
                "300x300": `fasteners/nut/${index}.300x300.png`,
                "70x40": `fasteners/nut/${index}.70x40.png`,
                step: `fasteners/nut/${index}.step`,
                mesh: `fasteners/nut/${index}.mesh`,
                json: `fasteners/nut/${index}.json`
            }
        }));
        await env.PARTS.put(
            `${PART_FILES}/index.json`,
            JSON.stringify({ configurations })
        );
        await Promise.all(
            configurations.flatMap((each) =>
                [
                    each.files["300x300"],
                    each.files["70x40"],
                    each.files.step,
                    each.files.mesh
                ].map((path) => env.PARTS.put(`${PART_FILES}/${path}`, path))
            )
        );
    }

    const partFilesTarget = () =>
        insertableTarget({
            generated: {
                set: "fasteners",
                key: "nut",
                manifestElementId: "manifest",
                partFiles: PART_FILES
            }
        });

    it("copies every configuration's thumbnails from its release's files, asking Onshape for none", async () => {
        vi.spyOn(ConfigurationEndpoints, "getConfiguration").mockResolvedValue(
            nutConfiguration()
        );
        await seedPartFiles();

        await loadInsertable(ctx(), partFilesTarget());

        expect(ThumbnailStore.uploadThumbnails).not.toHaveBeenCalled();
        const row = await readInsertable(db);
        const urls = ThumbnailStore.thumbnailUrls(
            TEST_PART_STUDIO_PATH.elementId,
            "mv-1"
        );
        expect(row?.smallThumbnailUrl).toBe(urls.small);
        expect(row?.largeThumbnailUrl).toBe(urls.large);
        const large = await env.BLOB.get(
            thumbnailKey(
                TEST_PART_STUDIO_PATH.elementId,
                "mv-1",
                ThumbnailSize.LARGE
            )
        );
        expect(large?.httpMetadata?.contentType).toBe("image/png");
        // The default's at the default keys, and every other at its own key
        const configs = await env.BLOB.list({ prefix: "thumbnails/config/" });
        expect(configs.objects).toHaveLength(2 * (nutRecords.length - 1));
        // And every configuration's STEP file, the default's included
        const steps = await env.BLOB.list({ prefix: "exports/" });
        expect(steps.objects).toHaveLength(nutRecords.length);
        // And its preview mesh, where the preview route serves it from
        const meshes = await env.BLOB.list({ prefix: "previews/" });
        expect(meshes.objects).toHaveLength(nutRecords.length);
    });

    it("loads without the preview meshes its index names but its release lacks", async () => {
        vi.spyOn(ConfigurationEndpoints, "getConfiguration").mockResolvedValue(
            nutConfiguration()
        );
        vi.spyOn(console, "warn").mockImplementation(() => undefined);
        await seedPartFiles();
        const meshes = await env.PARTS.list({ prefix: PART_FILES });
        await env.PARTS.delete(
            meshes.objects
                .map((object) => object.key)
                .filter((key) => key.endsWith(".mesh"))
        );

        await loadInsertable(ctx(), partFilesTarget());

        const steps = await env.BLOB.list({ prefix: "exports/" });
        expect(steps.objects).toHaveLength(nutRecords.length);
        const previews = await env.BLOB.list({ prefix: "previews/" });
        expect(previews.objects).toHaveLength(0);
    });

    it("asks Onshape for the default's thumbnails when its release's files lack them", async () => {
        const configuration = nutConfiguration();
        vi.spyOn(ConfigurationEndpoints, "getConfiguration").mockResolvedValue(
            configuration
        );
        const parameters = parseOnshapeConfiguration(configuration);
        const defaults = toSelection({}, parameters);
        await seedPartFiles(
            nutRecords.filter(
                (each) =>
                    !sameSelection(
                        toSelection(each.values, parameters),
                        defaults
                    )
            )
        );

        await loadInsertable(ctx(), partFilesTarget());

        expect(ThumbnailStore.uploadThumbnails).toHaveBeenCalledTimes(1);
        const configs = await env.BLOB.list({ prefix: "thumbnails/config/" });
        expect(configs.objects).toHaveLength(2 * (nutRecords.length - 1));
    });
});
