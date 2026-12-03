/** What `POST /api/releases` answers. */
export interface PostReleaseOut {
    /** How many groups a placement load was started for; none for a FeatureScript. */
    placing: number;
}
