/** The fasteners a library loaded, read back for Auto Assembly. */
import { and, eq, inArray } from "drizzle-orm";
import { type Db } from "../../db/client";
import { configurations, insertables } from "../../db/schema";
import { getGeneratedSet } from "../generated-parts/store";
import { type GeneratedFeature } from "../generated-parts/manifest";
import { type LibraryId } from "../library/library-id";
import { releasedFeatures, releasedPartSet } from "../releases/store";
import { catalogSchema } from "./catalog";
import {
    FASTENER_LIBRARY,
    FASTENERS,
    FastenerKind,
    type FastenerSet,
    type FastenerStudio
} from "./studios";

/** The set's catalog and each studio's feature, from its release, else from the manifest its group last loaded. */
interface StoredFastenerSet {
    catalog: unknown;
    features: Record<string, GeneratedFeature>;
    /** The group a manifest was loaded from; undefined for a release, placed in every group of its frontend. */
    groupId?: string;
}

async function storedFastenerSet(
    db: Db,
    libraryId: LibraryId
): Promise<StoredFastenerSet | undefined> {
    const released = await releasedPartSet(db, FASTENERS);
    if (released) {
        const features = await releasedFeatures(db, FASTENERS);
        return {
            catalog: released.catalog,
            features: Object.fromEntries(
                features.map(({ studioKey, feature }) => [studioKey, feature])
            )
        };
    }
    return getGeneratedSet(db, libraryId, FASTENERS);
}

/**
 * Its catalog and each kind's loaded studio; undefined until a release or a
 * load has stored a catalog and the library has every kind's studio, or when
 * the stored catalog isn't one Auto Assembly reads.
 */
export async function getFastenerSet(
    db: Db,
    libraryId: LibraryId = FASTENER_LIBRARY
): Promise<FastenerSet | undefined> {
    const stored = await storedFastenerSet(db, libraryId);
    const catalog = catalogSchema.safeParse(stored?.catalog);
    if (!stored || !catalog.success) {
        return undefined;
    }
    const rows = await db
        .select({
            insertableId: insertables.id,
            studioKey: insertables.studioKey,
            documentId: insertables.documentId,
            versionId: insertables.versionId,
            elementId: insertables.elementId,
            fastenInfo: insertables.fastenInfo,
            parameters: configurations.parameters
        })
        .from(insertables)
        .leftJoin(
            configurations,
            eq(configurations.insertableId, insertables.id)
        )
        .where(
            and(
                eq(insertables.libraryId, libraryId),
                stored.groupId === undefined
                    ? undefined
                    : eq(insertables.groupId, stored.groupId),
                eq(insertables.partSet, FASTENERS),
                inArray(insertables.studioKey, Object.values(FastenerKind))
            )
        );
    const studios: Partial<Record<FastenerKind, FastenerStudio>> = {};
    for (const row of rows) {
        const kind = row.studioKey;
        if (!isKind(kind)) {
            continue;
        }
        studios[kind] = {
            insertableId: row.insertableId,
            parameters: row.parameters ?? [],
            location: {
                documentId: row.documentId,
                versionId: row.versionId,
                elementId: row.elementId
            },
            mateConnectorId: row.fastenInfo?.mateConnectorId,
            topMateConnectorId: topConnectorId(
                row.fastenInfo?.mateConnectorId,
                stored.features[kind]
            )
        };
    }
    if (!Object.values(FastenerKind).every((kind) => studios[kind])) {
        return undefined;
    }
    return {
        catalog: catalog.data,
        studios: studios as Record<FastenerKind, FastenerStudio>
    };
}

/** The feature's top connector, named as a fasten mate names its other: `<featureId>.<id>`. */
function topConnectorId(
    mateConnectorId: string | undefined,
    feature: GeneratedFeature | undefined
): string | undefined {
    const bottom = feature?.mateConnector && `.${feature.mateConnector}`;
    if (!mateConnectorId || !bottom || !feature.topMateConnector) {
        return undefined;
    }
    if (!mateConnectorId.endsWith(bottom)) {
        return undefined;
    }
    return `${mateConnectorId.slice(0, -bottom.length)}.${feature.topMateConnector}`;
}

function isKind(key: string | null): key is FastenerKind {
    return Object.values(FastenerKind).includes(key as FastenerKind);
}
