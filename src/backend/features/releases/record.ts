/** The stored shape of a release record; a leaf module, for the schema. */
import type {
    PartSetRecord,
    ReleaseRecord
} from "../../../../fs/src/cli/release-record.ts";

export type ReleaseKind = ReleaseRecord["kind"];
export type ReleaseTrackName = ReleaseRecord["track"];

/** A part set's record less what's stored apart: its studios in `release_studios`, its render source in the parts cache. */
export type StoredRelease = Omit<PartSetRecord, "studios" | "renderSource">;
