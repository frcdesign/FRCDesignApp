/**
 * How staging signs a Preview in. A sign-in on staging mints a one-time code;
 * the Preview trades it server to server for a handle and an access token.
 * The handle buys fresh access tokens from staging, which keeps the refresh
 * token and the OAuth client secret.
 */
import { kvStore } from "../../lib/kv-store";
import type { PreviewName } from "../environments/names";

/** A handle outlives a working session; the panel's next open mints another. */
export const HANDLE_TTL_SECONDS = 8 * 3600;
/** KV's shortest; a code is spent seconds after it's minted. */
const CODE_TTL_SECONDS = 60;

/** Who a code or handle signs in, and where. */
export interface PreviewGrant {
    userId: string;
    preview: PreviewName;
    /** The user's FeatureScript document, which Push FeatureScripts writes to. */
    featureScriptDocumentId?: string;
}

/** What a code or handle stands for on staging. */
export interface StoredGrant {
    grant: PreviewGrant;
    /** The staging session whose tokens the Preview is given. */
    sessionId: string;
}

interface StoredHandle extends StoredGrant {
    /** Epoch ms. */
    expiresAt: number;
}

const codes = kvStore<StoredGrant>("preview-code", {
    ttlSeconds: CODE_TTL_SECONDS
});
const handles = kvStore<StoredHandle>("preview-handle", {
    ttlSeconds: HANDLE_TTL_SECONDS
});

/** What the Preview gets for its code, beside an access token. */
export interface PreviewHandle {
    handle: string;
    userId: string;
    featureScriptDocumentId?: string;
    /** When the handle stops buying tokens, in epoch ms. */
    handleExpiresAt: number;
}

function randomToken(): string {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
        ""
    );
}

export async function mintCode(
    kv: KVNamespace,
    stored: StoredGrant
): Promise<string> {
    const code = randomToken();
    await codes.put(kv, code, stored);
    return code;
}

/** Spends a code for its Preview alone; undefined for any other. */
export async function exchangeCode(
    kv: KVNamespace,
    code: string,
    preview: string,
    now = Date.now()
): Promise<{ handle: PreviewHandle; sessionId: string } | undefined> {
    const stored = await codes.get(kv, code);
    if (stored === undefined) return undefined;
    await codes.delete(kv, code);
    if (stored.grant.preview !== preview) return undefined;
    const handle = randomToken();
    const handleExpiresAt = now + HANDLE_TTL_SECONDS * 1000;
    await handles.put(kv, handle, { ...stored, expiresAt: handleExpiresAt });
    return {
        handle: {
            handle,
            userId: stored.grant.userId,
            featureScriptDocumentId: stored.grant.featureScriptDocumentId,
            handleExpiresAt
        },
        sessionId: stored.sessionId
    };
}

export async function resolveHandle(
    kv: KVNamespace,
    handle: string,
    now = Date.now()
): Promise<StoredGrant | undefined> {
    const stored = await handles.get(kv, handle);
    if (stored === undefined || stored.expiresAt <= now) return undefined;
    return stored;
}
