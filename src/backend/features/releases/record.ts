/** The stored shape of a release record; a leaf module, for the schema. */
import type {
    ExampleRecord,
    FeatureScriptRecord,
    PartSetRecord,
    ReleaseRecord
} from "../../../../fs/src/cli/release-record.ts";

export type ReleaseKind = ReleaseRecord["kind"];
export type ReleaseTrackName = ReleaseRecord["track"];

/** A part set's record less what's stored apart: its studios in `release_studios`, its render source in the parts cache. */
export type StoredPartSet = Omit<PartSetRecord, "studios" | "renderSource">;

/** A FeatureScript's example less its thumbnails, which are stored apart as every thumbnail is. */
export type StoredExample = Omit<ExampleRecord, "thumbnails">;

/** A FeatureScript's record with its icon stored apart, in R2 under its hash, and its example's thumbnails. */
export type StoredFeatureScript = Omit<
    FeatureScriptRecord,
    "icon" | "example" | "drawnExample"
> & {
    iconHash?: string;
    example?: StoredExample;
};

export type StoredRelease = StoredPartSet | StoredFeatureScript;
