/** The fasteners a library placed, read back for Auto Assembly. */
import { and, eq, inArray } from "drizzle-orm";
import { type Db } from "../../db/client";
import { configurations, insertables } from "../../db/schema";
import { type GeneratedFeature } from "../generated-parts/manifest";
import { type LibraryId } from "../library/library-id";
import {
    currentTabs,
    releasedFeatures,
    releasedPartSet
} from "../releases/store";
import { catalogSchema } from "./catalog";
import {
    FASTENER_LIBRARY,
    FASTENERS,
    FastenerKind,
    type FastenerSet,
    type FastenerStudio,
    STACK_KINDS,
    type StackKind
} from "./studios";

/** The set's catalog and each studio's feature, from its release. */
interface StoredFastenerSet {
    catalog: unknown;
    features: Record<string, GeneratedFeature>;
}

async function storedFastenerSet(
    db: Db
): Promise<StoredFastenerSet | undefined> {
    const released = await releasedPartSet(db, FASTENERS);
    if (!released) return undefined;
    const features = await releasedFeatures(db, FASTENERS);
    return {
        catalog: released.catalog,
        features: Object.fromEntries(
            features.map(({ studioKey, feature }) => [studioKey, feature])
        )
    };
}

/**
 * Its catalog and each kind's placed studio; undefined until a release is
 * stored and the library has the screw's, washer's and nut's studios, or when
 * the stored catalog isn't one Auto Assembly reads. A rivet's is there once a
 * release with rivets is placed.
 */
export async function getFastenerSet(
    db: Db,
    libraryId: LibraryId = FASTENER_LIBRARY
): Promise<FastenerSet | undefined> {
    const stored = await storedFastenerSet(db);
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
                eq(insertables.partSet, FASTENERS),
                inArray(insertables.studioKey, Object.values(FastenerKind))
            )
        );
    const current = await currentTabs(
        db,
        rows.map((row) => row.documentId)
    );
    const studios: Partial<Record<FastenerKind, FastenerStudio>> = {};
    for (const row of rows) {
        const kind = row.studioKey;
        if (!isKind(kind)) {
            continue;
        }
        const former = [...current]
            .filter(([, elementId]) => elementId === row.elementId)
            .map(([tab]) => tab);
        studios[kind] = {
            insertableId: row.insertableId,
            parameters: row.parameters ?? [],
            location: {
                documentId: row.documentId,
                versionId: row.versionId,
                elementId: row.elementId,
                ...(former.length > 0 && { formerElementIds: former })
            },
            mateConnectorId: row.fastenInfo?.mateConnectorId,
            topMateConnectorId: topConnectorId(
                row.fastenInfo?.mateConnectorId,
                stored.features[kind]
            )
        };
    }
    if (!STACK_KINDS.every((kind) => studios[kind])) {
        return undefined;
    }
    return {
        catalog: catalog.data,
        studios: studios as Record<StackKind, FastenerStudio> &
            Partial<Record<FastenerKind.RIVET, FastenerStudio>>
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
