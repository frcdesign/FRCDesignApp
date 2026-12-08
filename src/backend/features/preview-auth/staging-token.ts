/** A Preview's side of staging's token handoff; see `routes.ts`. */
import { HttpStatus } from "http-status-ts";
import { internalError } from "../../lib/api-error";
import { STAGING_URL } from "../environments/names";

/** Where staging trades a handle for a fresh access token. */
export const TOKEN_PATH = "/api/preview-auth/token";

/** Where staging saves the handle's user's FeatureScript document. */
export const SETTINGS_PATH = "/api/preview-auth/settings";

export interface StagingToken {
    accessToken: string;
    /** Epoch ms. */
    expiresAt: number;
}

/** A fresh access token for the handle's user; a 401 once staging's grant has lapsed, so the app signs in again. */
export async function tokenFromStaging(
    handle: string,
    stagingUrl = STAGING_URL
): Promise<StagingToken> {
    const res = await fetch(stagingUrl + TOKEN_PATH, {
        method: "POST",
        headers: { Authorization: `Bearer ${handle}` }
    });
    if (!res.ok) {
        throw internalError(
            "Staging's grant to this Preview expired",
            HttpStatus.UNAUTHORIZED
        );
    }
    return res.json();
}

/** Saves the handle's user's FeatureScript document on staging, which grants it to every Preview; undefined clears it. */
export async function saveSettingsOnStaging(
    handle: string,
    featureScriptDocumentId: string | undefined,
    stagingUrl = STAGING_URL
): Promise<void> {
    const res = await fetch(stagingUrl + SETTINGS_PATH, {
        method: "PUT",
        headers: {
            Authorization: `Bearer ${handle}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            featureScriptDocumentId: featureScriptDocumentId ?? null
        })
    });
    if (!res.ok) {
        throw internalError(
            "Staging refused the setting",
            res.status === HttpStatus.UNAUTHORIZED
                ? HttpStatus.UNAUTHORIZED
                : HttpStatus.BAD_GATEWAY
        );
    }
}
