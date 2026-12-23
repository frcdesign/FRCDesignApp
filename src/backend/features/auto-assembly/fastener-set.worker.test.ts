import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "../../db/client";
import { configurations } from "../../db/schema";
import {
    resetDb,
    seedGroup,
    seedInsertable,
    TEST_LIBRARY_ID
} from "../../../__test_utils__";
import { FASTENER_SET } from "../../../__test_utils__/fastener-set";
import { FASTENERS_MANIFEST } from "../../../__test_utils__/fasteners-manifest";
import { getFastenerSet } from "./fastener-set";
import { FastenerKind, hasRivets, STACK_KINDS, studioOf } from "./studios";
import { MateLocation } from "../library/insertables/fasten";
import { releasedStudioFeatures, storePartSet } from "../releases/store";
import {
    partSetRecord,
    releasedStudio
} from "../../../__test_utils__/release-fixtures";

const db = getDb(env.DB);

/** The rivet studio, as a release with rivets has it. */
const RIVET_STUDIO: ReleasedStudioFields = {
    feature: "fastenerRivet",
    mateConnector: "mateConnector"
};

interface ReleasedStudioFields {
    feature: string;
    mateConnector: string;
    topMateConnector?: string;
}

/** The fasteners' release, each studio's tab as the group's insertables name it; with rivets unless told not. */
async function storeCatalog(withRivets = true) {
    const catalog = {
        ...Object.fromEntries(
            Object.entries(FASTENERS_MANIFEST).filter(
                ([key]) => key !== "studios" && key !== "source"
            )
        ),
        ...(withRivets && {
            rivetSizes: FASTENER_SET.catalog.rivetSizes,
            rivetHeads: FASTENER_SET.catalog.rivetHeads,
            rivets: FASTENER_SET.catalog.rivets
        })
    };
    const released: Record<string, ReleasedStudioFields> = {
        ...FASTENERS_MANIFEST.studios,
        ...(withRivets && { rivet: RIVET_STUDIO })
    };
    await storePartSet(
        db,
        env.PARTS,
        partSetRecord({
            catalog,
            studios: Object.fromEntries(
                Object.entries(released).map(([key, studio]) => [
                    key,
                    releasedStudio({
                        elementId: `${key}Studio`,
                        feature: studio.feature,
                        mateConnector: studio.mateConnector,
                        ...(studio.topMateConnector !== undefined && {
                            topMateConnector: studio.topMateConnector
                        }),
                        records: []
                    })
                ])
            )
        })
    );
}

/** Each kind's tab, placed as its studio, with its parameters. */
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
            parameters: studioOf(FASTENER_SET, kind).parameters
        });
    }
}

beforeEach(async () => {
    await resetDb(db);
    await seedGroup(db);
});

describe("getFastenerSet", () => {
    it("reads the released catalog and each kind's placed studio", async () => {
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

    it("is undefined until a release is stored and every studio placed", async () => {
        expect(await getFastenerSet(db, TEST_LIBRARY_ID)).toBeUndefined();
        await storeStudios();
        expect(await getFastenerSet(db, TEST_LIBRARY_ID)).toBeUndefined();
        await resetDb(db);
        await seedGroup(db);
        await storeCatalog();
        await storeStudios([FastenerKind.SCREW, FastenerKind.WASHER]);
        expect(await getFastenerSet(db, TEST_LIBRARY_ID)).toBeUndefined();
    });

    it("loads a release without rivets, with no rivet studio", async () => {
        await storeCatalog(false);
        await storeStudios(STACK_KINDS);
        const set = await getFastenerSet(db, TEST_LIBRARY_ID);
        expect(set?.studios[FastenerKind.RIVET]).toBeUndefined();
        expect(set && hasRivets(set)).toBe(false);
    });

    it("names every stored set's features, with the id each gives its mate connector", async () => {
        expect(await releasedStudioFeatures(db)).toEqual([]);
        await storeCatalog();
        expect(
            (await releasedStudioFeatures(db)).sort((a, b) =>
                a.type.localeCompare(b.type)
            )
        ).toEqual([
            {
                elementId: "nutStudio",
                type: "fastenerNut",
                mateConnector: "mateConnector"
            },
            {
                elementId: "rivetStudio",
                type: "fastenerRivet",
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
