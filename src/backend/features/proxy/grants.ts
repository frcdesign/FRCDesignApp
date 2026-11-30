/**
 * Handles staging gives a Preview in place of a token. A sign-in on staging
 * mints a one-time code, the Preview trades it server to server for a handle,
 * and the handle names a staging session and what `rules.ts` lets it do.
 */
import { kvStore } from "../../lib/kv-store";
import type { ProxyGrant } from "./rules";

/** A handle outlives a working session; the panel's next open mints another. */
export const HANDLE_TTL_SECONDS = 8 * 3600;
/** KV's shortest; a code is spent seconds after it's minted. */
const CODE_TTL_SECONDS = 60;

/** What a handle or code stands for on staging. */
export interface StoredGrant {
    grant: ProxyGrant;
    /** The staging session whose tokens calls are made with. */
    sessionId: string;
}

interface StoredHandle extends StoredGrant {
    /** Epoch ms. */
    expiresAt: number;
}

const codes = kvStore<StoredGrant>("proxy-code", {
    ttlSeconds: CODE_TTL_SECONDS
});
const handles = kvStore<StoredHandle>("proxy-handle", {
    ttlSeconds: HANDLE_TTL_SECONDS
});

/** What the Preview gets for its code. */
export interface ProxyHandle {
    handle: string;
    userId: string;
    /** Where Push FeatureScripts writes, as the grant names it. */
    featureScriptDocumentId?: string;
    /** Epoch ms. */
    expiresAt: number;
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
): Promise<ProxyHandle | undefined> {
    const stored = await codes.get(kv, code);
    if (stored === undefined) return undefined;
    await codes.delete(kv, code);
    if (stored.grant.preview !== preview) return undefined;
    const handle = randomToken();
    const expiresAt = now + HANDLE_TTL_SECONDS * 1000;
    await handles.put(kv, handle, { ...stored, expiresAt });
    return {
        handle,
        userId: stored.grant.userId,
        featureScriptDocumentId: stored.grant.featureScriptDocumentId,
        expiresAt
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
