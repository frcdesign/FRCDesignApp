/**
 * What staging's proxy lets a Preview ask of Onshape with a user's token. A
 * token covers the whole account, so these rules are the only limit on what
 * a pull request's code can do with it.
 */
import type { PreviewName } from "../environments/names";

/** What a handle was granted for: one user, one Preview. */
export interface ProxyGrant {
    userId: string;
    preview: PreviewName;
    /** The document the panel was opened in, which it may write to. */
    documentId?: string;
    /** The user's FeatureScript document, which Push FeatureScripts writes to. */
    featureScriptDocumentId?: string;
    /** When set, the only documents it may read: the seed's grant. */
    readDocumentIds?: string[];
}

export interface ProxyCall {
    method: string;
    /** Onshape's API path, with or without its `/api/v<n>` prefix. */
    path: string;
    /** The body asks Onshape to store a result in the document, as a translation can. */
    storesInDocument?: boolean;
}

export type ProxyVerdict =
    | { allowed: true }
    | { allowed: false; reason: string };

const ID = "[0-9a-f]{24}";
const DOCUMENT_IN_PATH = new RegExp(`^/(?:[a-z]+/d|documents)/(${ID})(?:/|$)`);
const API_PREFIX = /^\/api(?:\/v\d+)?(?=\/)/;

/** Endpoints that change who can reach something, or the account itself. */
const ACCOUNT_PATHS = [
    /^\/(?:teams|companies|users|aliases|applications|accounts|oauth|webhooks|billing|releasepackages)(?:\/|$)/,
    /\/(?:share|unshare|acl|permissions|publish|unpublish|copy|moveelement|transfer)(?:\/|$)/
];

/** POSTs that compute rather than change: evaluating FeatureScript, exporting. */
const COMPUTING_POSTS = [
    new RegExp(`/e/${ID}/featurescript$`),
    new RegExp(`/e/${ID}/translations$`),
    new RegExp(`/e/${ID}/export/[a-z]+$`)
];

const DELETED_DOCUMENT = new RegExp(`^/documents/${ID}$`);
const DELETED_TAB = new RegExp(`/e/${ID}$`);
const DELETED_WORKSPACE = new RegExp(`/workspaces/${ID}$`);

function deny(reason: string): ProxyVerdict {
    return { allowed: false, reason };
}

/** The path without its query or `/api/v<n>` prefix. */
export function apiPath(path: string): string {
    return path.split("?")[0].replace(API_PREFIX, "");
}

export function documentOf(path: string): string | undefined {
    return DOCUMENT_IN_PATH.exec(apiPath(path))?.[1];
}

/** @param readOnlyDocumentId The demo document, which nothing may change. */
export function checkProxyCall(
    call: ProxyCall,
    grant: ProxyGrant,
    readOnlyDocumentId?: string
): ProxyVerdict {
    const method = call.method.toUpperCase();
    const path = apiPath(call.path);
    const documentId = documentOf(path);

    if (
        grant.readDocumentIds !== undefined &&
        documentId !== undefined &&
        !grant.readDocumentIds.includes(documentId)
    ) {
        return deny("This grant reads only the seed's documents");
    }
    if (method === "GET" || method === "HEAD") return { allowed: true };

    if (ACCOUNT_PATHS.some((pattern) => pattern.test(path))) {
        return deny(
            "Sharing, permissions, teams and the account are off limits"
        );
    }
    if (method === "DELETE") {
        if (DELETED_DOCUMENT.test(path)) return deny("Deleting a document");
        if (DELETED_TAB.test(path)) return deny("Deleting a tab");
        if (DELETED_WORKSPACE.test(path)) return deny("Deleting a workspace");
    }
    if (
        method === "POST" &&
        !call.storesInDocument &&
        COMPUTING_POSTS.some((pattern) => pattern.test(path))
    ) {
        return { allowed: true };
    }
    if (documentId === undefined) {
        return deny("Writes outside a document");
    }
    if (documentId === readOnlyDocumentId) {
        return deny("The demo document is read-only");
    }
    if (
        documentId !== grant.documentId &&
        documentId !== grant.featureScriptDocumentId
    ) {
        return deny(
            "Writes only to the document the panel was opened in, and your FeatureScript document"
        );
    }
    return { allowed: true };
}
