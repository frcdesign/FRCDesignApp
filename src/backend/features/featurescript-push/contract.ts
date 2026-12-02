/** What Push FeatureScripts sends and takes. A leaf the frontend imports. */

/** POST /api/featurescripts/push-branch */
export interface PushRequest {
    /** Conflicting studios to overwrite anyway. */
    overwrite: string[];
}

/** A studio Onshape's copy of which is neither this branch's last push nor what it started from. */
export interface PushConflict {
    path: string;
    /** The other branch whose push Onshape holds; undefined when it was edited in Onshape. */
    lastPushedFrom?: string;
}

export interface PushResult {
    /** Nothing was written while there are any. */
    conflicts: PushConflict[];
    created: string[];
    updated: string[];
    unchanged: number;
}

/** GET /api/featurescripts/push-target */
export interface PushTarget {
    /** The user's FeatureScript document; undefined before staging grants one. */
    documentId?: string;
    canEdit: boolean;
    /** Back to staging, whose build menu holds the FeatureScript document's setting. */
    settingsUrl: string;
}
