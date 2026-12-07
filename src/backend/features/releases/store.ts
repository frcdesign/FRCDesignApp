/** The release records this environment was sent, and the part sets they place. */
import { and, eq, inArray, sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { type Db } from "../../db/client";
import { groups, releases, releaseStudios } from "../../db/schema";
import { renderSourceKey } from "../generated-parts/render-contract";
import type { GeneratedFeature } from "../generated-parts/manifest";
import type {
    FeatureScriptRecord,
    PartSetRecord,
    ReleaseRecord,
    StudioRecord
} from "../../../../fs/src/cli/release-record.ts";
import { iconKey } from "../featurescripts/store";
import type {
    ReleaseTrackName,
    StoredFeatureScript,
    StoredPartSet,
    StoredRelease
} from "./record";
import type { LibraryId } from "../library/library-id";

/** The record column as one kind; the column holds either, so a caller filters on `kind`. */
const recordOf = <T extends StoredRelease>() =>
    sql<T>`${releases.record}`.mapWith((value: string) => JSON.parse(value) as T);

const partSetRecord = recordOf<StoredPartSet>();

/**
 * Writes the render source, then replaces the set's row and studios of the
 * record's track in one batch, so a load never reads half a release.
 */
export async function storePartSet(
    db: Db,
    parts: R2Bucket,
    record: PartSetRecord
): Promise<void> {
    const { studios, renderSource, ...stored } = record;
    const key = renderSourceKey(record.partFiles);
    if (!(await parts.head(key))) {
        await parts.put(key, JSON.stringify(renderSource), {
            httpMetadata: { contentType: "application/json" }
        });
    }
    const row = {
        kind: record.kind,
        name: record.set,
        track: record.track,
        frontend: record.frontend,
        record: stored as StoredPartSet,
        storedAt: new Date()
    };
    const writes: BatchItem<"sqlite">[] = [
        db
            .insert(releases)
            .values(row)
            .onConflictDoUpdate({
                target: [releases.kind, releases.name, releases.track],
                set: row
            }),
        db
            .delete(releaseStudios)
            .where(
                and(
                    eq(releaseStudios.set, record.set),
                    eq(releaseStudios.track, record.track)
                )
            ),
        ...Object.entries(studios).map(([studioKey, studio]) =>
            db.insert(releaseStudios).values({
                set: record.set,
                track: record.track,
                studioKey,
                studio
            })
        )
    ];
    await db.batch(writes as [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]]);
}

/** When the stored release of the record's set or feature, on its track, was made; undefined if none is stored. */
export async function storedReleasedAt(
    db: Db,
    record: ReleaseRecord
): Promise<string | undefined> {
    const name =
        record.kind === "parts" ? record.set : record.frontendElementId;
    const row = await db
        .select({
            releasedAt: sql<string>`json_extract(${releases.record}, '$.releasedAt')`
        })
        .from(releases)
        .where(
            and(
                eq(releases.kind, record.kind),
                eq(releases.name, name),
                eq(releases.track, record.track)
            )
        )
        .get();
    return row?.releasedAt;
}

/** A set's stored record of a track, less its studios. */
export async function releasedPartSet(
    db: Db,
    set: string,
    track: ReleaseTrackName = "released"
): Promise<StoredPartSet | undefined> {
    const row = await db
        .select({ record: partSetRecord })
        .from(releases)
        .where(
            and(
                eq(releases.kind, "parts"),
                eq(releases.name, set),
                eq(releases.track, track)
            )
        )
        .get();
    return row?.record;
}

/** A studio of a stored set, with what its set's record says of them all. */
export interface ReleasedStudio {
    set: string;
    track: ReleaseTrackName;
    studioKey: string;
    studio: StudioRecord;
    release: StoredPartSet;
}

const studioColumns = {
    set: releaseStudios.set,
    track: releaseStudios.track,
    studioKey: releaseStudios.studioKey,
    studio: releaseStudios.studio,
    release: partSetRecord
};

/** Every studio of every released set whose frontend is the document: what its groups show. */
export async function releasedStudiosOf(
    db: Db,
    frontend: string
): Promise<ReleasedStudio[]> {
    return db
        .select(studioColumns)
        .from(releases)
        .innerJoin(
            releaseStudios,
            and(
                eq(releaseStudios.set, releases.name),
                eq(releaseStudios.track, releases.track)
            )
        )
        .where(
            and(
                eq(releases.kind, "parts"),
                eq(releases.track, "released"),
                eq(releases.frontend, frontend)
            )
        );
}

/**
 * Every studio a contributor document's group shows: each `branch` set pushed
 * to that document whose frontend is a group's in the same library.
 */
export async function branchStudiosOf(
    db: Db,
    libraryId: LibraryId,
    documentId: string
): Promise<ReleasedStudio[]> {
    const frontends = db
        .select({ documentId: groups.documentId })
        .from(groups)
        .where(
            and(eq(groups.libraryId, libraryId), eq(groups.isContributor, false))
        );
    return db
        .select(studioColumns)
        .from(releases)
        .innerJoin(
            releaseStudios,
            and(
                eq(releaseStudios.set, releases.name),
                eq(releaseStudios.track, releases.track)
            )
        )
        .where(
            and(
                eq(releases.kind, "parts"),
                eq(releases.track, "branch"),
                inArray(releases.frontend, frontends),
                eq(
                    sql`json_extract(${releases.record}, '$.source.documentId')`,
                    documentId
                )
            )
        );
}

/** One studio of a stored set. */
export async function releasedStudio(
    db: Db,
    set: string,
    studioKey: string,
    track: ReleaseTrackName = "released"
): Promise<ReleasedStudio | undefined> {
    const [row] = await db
        .select(studioColumns)
        .from(releases)
        .innerJoin(
            releaseStudios,
            and(
                eq(releaseStudios.set, releases.name),
                eq(releaseStudios.track, releases.track)
            )
        )
        .where(
            and(
                eq(releases.kind, "parts"),
                eq(releases.track, track),
                eq(releases.name, set),
                eq(releaseStudios.studioKey, studioKey)
            )
        );
    return row;
}

/** Reads one field of a studio, leaving its records in D1. */
const studioField = (path: string) =>
    sql<string | null>`json_extract(${releaseStudios.studio}, ${path})`;

/** A released studio: its set and key, and its tab in its source, feature and mate connectors. */
export interface ReleasedFeature {
    set: string;
    studioKey: string;
    feature: GeneratedFeature;
}

/** Each released studio's feature, of one set or all. */
export async function releasedFeatures(
    db: Db,
    set?: string
): Promise<ReleasedFeature[]> {
    const rows = await db
        .select({
            set: releaseStudios.set,
            studioKey: releaseStudios.studioKey,
            elementId: studioField("$.elementId"),
            type: studioField("$.feature"),
            mateConnector: studioField("$.mateConnector"),
            topMateConnector: studioField("$.topMateConnector")
        })
        .from(releaseStudios)
        .where(
            and(
                eq(releaseStudios.track, "released"),
                set === undefined ? undefined : eq(releaseStudios.set, set)
            )
        );
    return rows.map((row) => ({
        set: row.set,
        studioKey: row.studioKey,
        feature: {
            elementId: row.elementId ?? "",
            type: row.type ?? "",
            mateConnector: row.mateConnector ?? undefined,
            ...(row.topMateConnector !== null && {
                topMateConnector: row.topMateConnector
            })
        }
    }));
}

/** Every released studio's feature, each type once, for fasten detection. */
export async function releasedStudioFeatures(
    db: Db
): Promise<GeneratedFeature[]> {
    const byType = new Map(
        (await releasedFeatures(db)).map(({ feature }) => [
            feature.type,
            feature
        ])
    );
    return [...byType.values()];
}

/** The sets released for a document, and every tab their studios name there or in their source. */
export interface ReleasedTabs {
    sets: string[];
    /** Each studio's `frontendElementId` and `elementId`. */
    tabs: string[];
}

export async function releasedTabsOf(
    db: Db,
    frontend: string
): Promise<ReleasedTabs> {
    const rows = await db
        .select({
            set: releaseStudios.set,
            frontendElementId: studioField("$.frontendElementId"),
            elementId: studioField("$.elementId")
        })
        .from(releases)
        .innerJoin(
            releaseStudios,
            and(
                eq(releaseStudios.set, releases.name),
                eq(releaseStudios.track, releases.track)
            )
        )
        .where(
            and(
                eq(releases.kind, "parts"),
                eq(releases.track, "released"),
                eq(releases.frontend, frontend)
            )
        );
    return {
        sets: [...new Set(rows.map((row) => row.set))],
        tabs: [
            ...new Set(
                rows.flatMap((row) =>
                    [row.frontendElementId, row.elementId].filter(
                        (tab): tab is string => tab !== null
                    )
                )
            )
        ]
    };
}

/**
 * Every FeatureScript's record the list shows, deprecated ones too: its
 * `branch` record in place of its released one, which only a Preview holds.
 */
export async function listedFeatureScripts(
    db: Db
): Promise<StoredFeatureScript[]> {
    const rows = await db
        .select({
            name: releases.name,
            track: releases.track,
            record: recordOf<StoredFeatureScript>()
        })
        .from(releases)
        .where(eq(releases.kind, "featurescript"));
    const byName = new Map<string, StoredFeatureScript>();
    for (const row of rows) {
        if (row.track === "branch" || !byName.has(row.name)) {
            byName.set(row.name, row.record);
        }
    }
    return [...byName.values()];
}

/** Each studio key of a released set, by the tab it is in the set's frontend. */
export async function releasedFrontendTabs(
    db: Db,
    set: string
): Promise<Record<string, string>> {
    const rows = await db
        .select({
            studioKey: releaseStudios.studioKey,
            frontendElementId: studioField("$.frontendElementId")
        })
        .from(releaseStudios)
        .where(
            and(
                eq(releaseStudios.set, set),
                eq(releaseStudios.track, "released")
            )
        );
    return Object.fromEntries(
        rows.flatMap((row) =>
            row.frontendElementId === null
                ? []
                : [[row.studioKey, row.frontendElementId]]
        )
    );
}

/**
 * Every released record as it was posted, its studios, render source and
 * icon put back. A part set whose render source is gone is left out.
 */
export async function releasedRecords(
    db: Db,
    parts: R2Bucket,
    blob: R2Bucket
): Promise<ReleaseRecord[]> {
    const rows = await db
        .select({ record: recordOf<StoredRelease>() })
        .from(releases)
        .where(eq(releases.track, "released"));
    const studios = await db
        .select()
        .from(releaseStudios)
        .where(eq(releaseStudios.track, "released"));
    const records: ReleaseRecord[] = [];
    for (const { record } of rows) {
        if (record.kind === "parts") {
            const source = await parts.get(renderSourceKey(record.partFiles));
            if (source === null) {
                console.error(`No render source for ${record.set}`);
                continue;
            }
            records.push({
                ...record,
                studios: Object.fromEntries(
                    studios
                        .filter((row) => row.set === record.set)
                        .map((row) => [row.studioKey, row.studio])
                ),
                renderSource: await source.json()
            } as PartSetRecord);
            continue;
        }
        const { iconHash, ...rest } = record;
        const icon =
            iconHash === undefined
                ? undefined
                : await (await blob.get(iconKey(iconHash)))?.text();
        records.push({
            ...rest,
            ...(icon !== undefined && { icon })
        } as FeatureScriptRecord);
    }
    return records;
}

/** Each released set's parts cache folder, which holds its render source. */
export async function releasedPartFiles(db: Db): Promise<string[]> {
    const rows = await db
        .select({ record: partSetRecord })
        .from(releases)
        .where(
            and(eq(releases.kind, "parts"), eq(releases.track, "released"))
        );
    return rows.map((row) => row.record.partFiles);
}
