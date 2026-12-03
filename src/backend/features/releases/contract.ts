import type { ReleaseRecord } from "../../../../fs/src/cli/release-record.ts";

/** What `POST /api/releases` answers. */
export interface PostReleaseOut {
    /** How many groups a placement load was started for; none for a FeatureScript. */
    placing: number;
}

/** What `GET /api/releases` answers: every released record, as it was posted. */
export interface ReleasesOut {
    records: ReleaseRecord[];
}
