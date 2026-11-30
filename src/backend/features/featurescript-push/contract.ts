/** What Push FeatureScripts sends and takes. A leaf the frontend imports. */

/** POST /api/featurescripts/push-branch */
export interface PushRequest {
    /** Studios to overwrite though Onshape's copy matches none of the branch's versions. */
    overwrite: string[];
}

export interface PushResult {
    /** Nothing was written: these differ from every recent version on the branch. */
    conflicts: string[];
    created: string[];
    updated: string[];
    unchanged: number;
}

/** GET /api/featurescripts/push-target */
export interface PushTarget {
    /** The user's FeatureScript document; undefined before staging grants one. */
    documentId?: string;
    canEdit: boolean;
    /** Staging's picker, where the FeatureScript document is chosen. */
    settingsUrl: string;
}
