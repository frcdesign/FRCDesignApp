/**
 * Release records: what `fs` tells FRCDesignApp of a release, a part set's or a FeatureScript's (see
 * docs/architecture/releases.md). A leaf module, for the app's `POST /api/releases` to parse them with too: no Node,
 * nothing else of fs.
 */

import * as z from "zod";

const text = z.string().min(1);

/** Bumped when a field's meaning changes; the app refuses a record of a version it doesn't know. */
export const RELEASE_RECORD_SCHEMA_VERSION = 1;

const baseSchema = z.object({
    schemaVersion: z.literal(RELEASE_RECORD_SCHEMA_VERSION),
    /** The git commit the release was made at. */
    commit: text,
    /** When the version `source` names was made, ISO 8601. */
    releasedAt: z.iso.datetime({ offset: true })
});

/** The document and version a part is inserted from, or a feature added from. */
const sourceSchema = z.object({ documentId: text, versionId: text });

const trackSchema = z.discriminatedUnion("track", [
    z.object({ track: z.literal("released"), version: text }),
    z.object({ track: z.literal("branch"), version: z.object({ branch: text, commit: text }) })
]);

const json = z.record(z.string(), z.unknown());

const studioSchema = z.object({
    name: text,
    feature: text,
    mateConnector: text.optional(),
    topMateConnector: text.optional(),
    bottomMateConnector: text.optional(),
    /** The headings the app shows its inputs under; `driver` is a checkbox shown as one. */
    groups: z.array(z.object({ name: text, driver: text.optional(), inputs: z.array(text) })).optional(),
    /** Its tab in the frontend document. */
    frontendElementId: text,
    /** The tabs it was in before it was cut to a new one, which people's documents still hold parts from. */
    formerElementIds: z.array(text).optional(),
    /** Its tab in `source`. */
    elementId: text,
    microversionId: text,
    /** The id of its `feature` in that tab: a fasten mate names its mate connector `<featureId>.<mateConnector>`. */
    featureId: text,
    /** As Onshape stores it (`GET /elements/.../configuration`). */
    configuration: json,
    records: z.array(json)
});

const partSetSchema = z.object({
    kind: z.literal("parts"),
    source: sourceSchema,
    /** Its name in fs.toml. */
    set: text,
    /** The release's folder in the parts cache. */
    partFiles: text,
    /** The frontend document's id. */
    frontend: text,
    studios: z.record(text, studioSchema),
    /** The manifest less its studios. */
    catalog: json,
    renderSource: json
});

/** The sizes of a thumbnail, as Onshape names them (`WxH`): a list row's, and a card's. */
export const THUMBNAIL_SIZES = { small: "70x40", large: "300x300" } as const;

/** Each of `THUMBNAIL_SIZES`, base64. */
const thumbnailsSchema = z.object({ small: text, large: text });

/** A feature's example Part Studio in the frontend workspace, which **Open example** opens. */
const exampleSchema = z.object({
    workspaceId: text,
    elementId: text,
    microversionId: text,
    /** As Onshape renders it; absent for an empty example, or where Onshape has none. */
    thumbnails: thumbnailsSchema.optional()
});

const featureScriptSchema = z.object({
    kind: z.literal("featurescript"),
    source: sourceSchema,
    featureType: text,
    name: text,
    description: z.string(),
    sourceUrl: text.optional(),
    autoAssembly: z.boolean(),
    simplification: z.boolean(),
    /** Its Feature Studio in the frontend document, which keys it. */
    frontendElementId: text,
    /** Its Feature Studio in `source`. */
    elementId: text,
    microversionId: text,
    /** Its SVG. */
    icon: text.optional(),
    example: exampleSchema.optional(),
    /** The pictures of an example in code, as `fs` draws them (see examples.ts): it has no Part Studio, so no `example`. */
    drawnExample: thumbnailsSchema.optional(),
    deprecated: z.literal(true).optional()
});

export const releaseRecordSchema = z
    .discriminatedUnion("kind", [partSetSchema, featureScriptSchema])
    .and(trackSchema)
    .and(baseSchema);

export type ReleaseSource = z.infer<typeof sourceSchema>;
export type ReleaseTrack = z.infer<typeof trackSchema>;
type ReleaseBase = z.infer<typeof baseSchema>;
export type StudioRecord = z.infer<typeof studioSchema>;
export type ExampleThumbnails = z.infer<typeof thumbnailsSchema>;
export type ExampleRecord = z.infer<typeof exampleSchema>;
export type PartSetRecord = z.infer<typeof partSetSchema> & ReleaseTrack & ReleaseBase;
export type FeatureScriptRecord = z.infer<typeof featureScriptSchema> & ReleaseTrack & ReleaseBase;
export type ReleaseRecord = z.infer<typeof releaseRecordSchema>;

export class InvalidRecordError extends Error {}

/** The record, or an `InvalidRecordError` naming every field that's wrong. */
export function parseReleaseRecord(value: unknown): ReleaseRecord {
    const version = typeof value === "object" && value !== null ? (value as { schemaVersion?: unknown }).schemaVersion : undefined;
    if (version !== RELEASE_RECORD_SCHEMA_VERSION) {
        throw new InvalidRecordError(
            `Release record schema version ${String(version)}; this app reads version ${RELEASE_RECORD_SCHEMA_VERSION}.`
        );
    }
    const parsed = releaseRecordSchema.safeParse(value);
    if (parsed.success) return parsed.data;
    throw new InvalidRecordError(`Invalid release record:\n${z.prettifyError(parsed.error)}`);
}
