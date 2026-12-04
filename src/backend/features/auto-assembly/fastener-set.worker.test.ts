import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "../../db/client";
import { configurations } from "../../db/schema";
import {
    resetDb,
    seedGroup,
    seedInsertable,
    TEST_GROUP_ID,
    TEST_LIBRARY_ID
} from "../../../__test_utils__";
import { FASTENER_SET } from "../../../__test_utils__/fastener-set";
import { FASTENERS_MANIFEST } from "../../../__test_utils__/fasteners-manifest";
import { releasedCatalog } from "../generated-parts/manifest";
import { generatedFeatures, saveGeneratedSet } from "../generated-parts/store";
import { getFastenerSet } from "./fastener-set";
import { FastenerKind } from "./studios";
import { MateLocation } from "../library/insertables/fasten";
import { storePartSet } from "../releases/store";
import {
    partSetRecord,
    releasedStudio
} from "../../../__test_utils__/release-fixtures";

const db = getDb(env.DB);

async function storeCatalog() {
    await saveGeneratedSet(db, {
        libraryId: TEST_LIBRARY_ID,
        set: "fasteners",
        groupId: TEST_GROUP_ID,
        // Each studio's tab, as the group's insertables name them
        ...releasedCatalog({
            ...FASTENERS_MANIFEST,
            studios: Object.fromEntries(
                Object.entries(FASTENERS_MANIFEST.studios).map(
                    ([key, studio]) => [
                        key,
                        { ...studio, elementId: `${key}Studio`, records: [] }
                    ]
                )
            )
        })
    });
}

/** Each kind's tab, loaded as its generated studio, with its parameters. */
async function storeStudios(kinds = Object.values(FastenerKind)) {
    for (const kind of kinds) {
        const id = await seedInsertable(db, {
            id: `${kind}-row`,
            elementId: `${kind}Studio`,
            documentId: "lib",
            versionId: "libv",
            partSet: "fasteners",
            studioKey: kind,
            fastenInfo: {
                // As a load names what the studio's feature made
                mateConnectorId: `${kind}-feature.mateConnector`,
                mateLocation: MateLocation.Feature,
                path: []
            }
        });
        await db.insert(configurations).values({
            insertableId: id,
            parameters: FASTENER_SET.studios[kind].parameters
        });
    }
}

beforeEach(async () => {
    await resetDb(db);
    await seedGroup(db);
});

describe("getFastenerSet", () => {
    it("reads the catalog a load stored and each kind's loaded studio", async () => {
        await storeCatalog();
        await storeStudios();
        const studios = Object.fromEntries(
            Object.values(FastenerKind).map((kind) => {
                const studio = FASTENER_SET.studios[kind];
                return [
                    kind,
                    {
                        ...studio,
                        mateConnectorId: `${kind}-feature.mateConnector`,
                        // The washer's top connector, under the same feature
                        topMateConnectorId:
                            kind === FastenerKind.WASHER
                                ? "washer-feature.topMateConnector"
                                : undefined
                    }
                ];
            })
        );
        expect(await getFastenerSet(db, TEST_LIBRARY_ID)).toEqual({
            ...FASTENER_SET,
            studios
        });
    });

    it("reads a released set's catalog, in place of the one a load stored", async () => {
        await storeCatalog();
        await storeStudios();
        await storePartSet(
            db,
            env.PARTS,
            partSetRecord({
                catalog: { ...FASTENER_SET.catalog },
                studios: Object.fromEntries(
                    Object.values(FastenerKind).map((kind) => [
                        kind,
                        releasedStudio({
                            feature: `${kind}Feature`,
                            topMateConnector:
                                kind === FastenerKind.WASHER
                                    ? "releasedTop"
                                    : undefined
                        })
                    ])
                )
            })
        );

        const set = await getFastenerSet(db, TEST_LIBRARY_ID);

        expect(set?.catalog).toEqual(FASTENER_SET.catalog);
        expect(set?.studios[FastenerKind.WASHER].topMateConnectorId).toBe(
            "washer-feature.releasedTop"
        );
    });

    it("is undefined until a load has stored the catalog and every studio", async () => {
        expect(await getFastenerSet(db, TEST_LIBRARY_ID)).toBeUndefined();
        await storeStudios();
        expect(await getFastenerSet(db, TEST_LIBRARY_ID)).toBeUndefined();
        await resetDb(db);
        await seedGroup(db);
        await storeCatalog();
        await storeStudios([FastenerKind.SCREW, FastenerKind.WASHER]);
        expect(await getFastenerSet(db, TEST_LIBRARY_ID)).toBeUndefined();
    });

    it("names every stored set's features, with the id each gives its mate connector", async () => {
        expect(await generatedFeatures(db)).toEqual([]);
        await storeCatalog();
        expect(
            (await generatedFeatures(db)).sort((a, b) =>
                a.type.localeCompare(b.type)
            )
        ).toEqual([
            {
                elementId: "nutStudio",
                type: "fastenerNut",
                mateConnector: "mateConnector"
            },
            {
                elementId: "screwStudio",
                type: "fastenerScrew",
                mateConnector: "mateConnector"
            },
            {
                elementId: "washerStudio",
                type: "fastenerWasher",
                mateConnector: "mateConnector",
                topMateConnector: "topMateConnector"
            }
        ]);
    });
});
