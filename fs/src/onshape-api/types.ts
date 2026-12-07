/**
 * Hand-written subsets of the Onshape API's response shapes: only the fields we read.
 *
 * For a field's real shape, read (or regenerate) fs/onshape-api/reference/openapi.json; see
 * `generate.ts` beside it. Schema names from the definition are noted on each type.
 */

/** Element (tab) types in a document (GBTElementType values we handle). */
export const ElementType = {
    PART_STUDIO: "PARTSTUDIO",
    ASSEMBLY: "ASSEMBLY",
    DRAWING: "DRAWING",
    FEATURE_STUDIO: "FEATURESTUDIO",
    BLOB: "BLOB"
} as const;
export type ElementType = (typeof ElementType)[keyof typeof ElementType];

/** An element (tab) in a document. BTDocumentElementInfo. */
export interface DocumentElement {
    id: string;
    name: string;
    /** A string, since documents can hold element types we don't handle */
    elementType: string;
    /** Changes whenever the element changes (including, possibly, indirectly) */
    microversionId: string;
    /** The MIME type of a blob element's file, like "image/svg+xml" */
    dataType?: string;
}

/** A reference to an element in the folder tree. BTDocumentElementReference-2484. */
export interface ElementReference {
    btType: "BTDocumentElementReference-2484";
    elementId: string;
}

/** A folder in the folder tree. BTElementGroup-1458. */
export interface ElementGroup {
    btType: "BTElementGroup-1458";
    /** Empty for the root folder */
    groupName?: string;
    /** Child folders and element references, in display order */
    groups: (ElementGroup | ElementReference)[];
}

export interface WorkspaceReference {
    id: string;
}

/** GET /documents/{did}. BTDocumentInfo. */
export interface DocumentInfo {
    id: string;
    name: string;
    /**
     * Whether it's public (listed in Onshape's public documents). A link-shared document isn't, but
     * anyone with its link can open it, and Onshape answers anonymous requests about it as about a
     * public one.
     */
    public: boolean;
    /** The requester's access: ANONYMOUS_ACCESS for an anonymous request about an open document */
    permission?: string;
    defaultWorkspace: WorkspaceReference;
}

/** GET /documents/d/{did}/{wvm}/{wvmid}/contents. BTDocumentContentsInfo. */
export interface DocumentContents {
    /** Every element, regardless of folder */
    elements: DocumentElement[];
    /** The root folder */
    folders: ElementGroup;
}

/** A version of a document. BTVersionInfo. */
export interface VersionInfo {
    id: string;
    name: string;
    description?: string;
    /** When it was made, ISO 8601. */
    createdAt?: string;
    /** The document's microversion it holds, which is its workspace's while nothing changed since */
    microversion?: string;
}

/** Who may change a workspace. BTWorkspaceProtectionRuleOptions. */
export const WorkspaceProtection = {
    OPEN: "OPEN",
    MERGE: "MERGE",
    FAST_FORWARD_MERGE: "FAST_FORWARD_MERGE"
} as const;

/** A workspace (a branch) of a document. BTWorkspaceInfo. */
export interface WorkspaceInfo {
    id: string;
    name: string;
    description?: string;
    /** The document's microversion it is at */
    microversion: string;
    /** Unset (null) for a workspace no rule protects */
    protectionRule?: string | null;
}

/** How a merge treats a tab changed in both workspaces. BTMergeStrategy. */
export const MergeStrategy = { MERGE: "MERGE", KEEP: "KEEP", REPLACE: "REPLACE" } as const;
export type MergeStrategy = (typeof MergeStrategy)[keyof typeof MergeStrategy];

/** The result of a merge. BTDocumentMergeInfo. */
export interface MergeInfo {
    resultDocumentMicroversionId: string;
    /** Set when the two workspaces are at different FeatureScript versions, which Onshape won't merge */
    libraryVersionMismatch?: boolean;
}

/** GET/POST /featurestudios/d/{did}/{wvm}/{wvmid}/e/{eid}. BTFeatureStudioContents-2239. */
export interface FeatureStudioContents {
    contents: string;
    /** The document (not element) microversion the contents were read from or written to */
    sourceMicroversion?: string;
}

/** POST /featurestudios/d/{did}/w/{wid}. BTDocumentElementInfo. */
export interface FeatureStudioInfo {
    id: string;
    name: string;
    microversionId: string;
}

/** A custom feature defined in a Feature Studio. BTFeatureSpec-129. */
export interface FeatureSpec {
    featureTypeName: string;
}

/** GET /featurestudios/d/{did}/{wvm}/{wvmid}/e/{eid}/featurespecs. BTFeatureSpecsResponse-664. */
export interface FeatureSpecs {
    featureSpecs: FeatureSpec[];
}

/** POST /blobelements/d/{did}/w/{wid}[/e/{eid}]. BTDocumentElementProcessingInfo. */
export interface BlobElementInfo {
    id: string;
    name: string;
    microversionId: string;
}
