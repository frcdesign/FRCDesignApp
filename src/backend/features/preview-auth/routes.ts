import { HttpStatus } from "http-status-ts";
import * as z from "zod";
import { internalError } from "../../lib/api-error";
import { getApp, type AppContext } from "../../lib/context";
import { validate } from "../../lib/validate";
import { freshAccessToken, isSignedIn } from "../auth/request-auth";
import { beginSession, getSessionId } from "../auth/session";
import {
    getChosenPreview,
    isPreview,
    isStaging,
    previewOriginFor
} from "../environments/choice";
import { STAGING_URL, toPreviewName } from "../environments/names";
import { grantFor } from "./grant-for";
import {
    exchangeCode,
    mintCode,
    type PreviewHandle,
    resolveHandle,
    type StoredGrant
} from "./grants";
import { SETTINGS_PATH, type StagingToken, TOKEN_PATH } from "./staging-token";
import { saveFeatureScriptDocument } from "../environments/settings";

/** Staging's side of a Preview's sign-in, mounted at /api. */
export const previewAuthRoutes = getApp();

/** Signing a Preview in through staging, mounted at /auth. */
export const previewSignInRoutes = getApp();

/** Long enough for a request or a Workflow step to finish on it. */
const MIN_TOKEN_LIFETIME_MS = 5 * 60 * 1000;

function notFound(): Error {
    return internalError("Not found", HttpStatus.NOT_FOUND);
}

/** A path within the app, so the parameter cannot forward a caller offsite. */
export function toLocalPath(redirectUrl: string | undefined): string {
    if (!redirectUrl?.startsWith("/") || redirectUrl.startsWith("//")) {
        return "/";
    }
    return redirectUrl;
}

const ExchangeIn = z.object({ code: z.string(), preview: z.string() });

/** What a Preview gets for its code. */
export type ExchangeOut = PreviewHandle & StagingToken;

/** POST /api/preview-auth/exchange: a Preview's code for a handle and an access token, server to server. */
previewAuthRoutes.post(
    "/preview-auth/exchange",
    validate("json", ExchangeIn),
    async (c) => {
        if (!isStaging(c)) throw notFound();
        const { code, preview } = c.req.valid("json");
        const exchanged = await exchangeCode(c.env.KV, code, preview);
        if (exchanged === undefined) {
            throw internalError("Unknown code", HttpStatus.UNAUTHORIZED);
        }
        const token = await freshAccessToken(
            c.env.KV,
            exchanged.sessionId,
            MIN_TOKEN_LIFETIME_MS
        );
        return c.json({ ...exchanged.handle, ...token } satisfies ExchangeOut);
    }
);

/** The grant a Preview's handle stands for, from its Authorization header. */
async function requireHandle(c: AppContext): Promise<StoredGrant> {
    const handle = c.req.header("Authorization")?.replace(/^Bearer /, "");
    const stored = handle ? await resolveHandle(c.env.KV, handle) : undefined;
    if (stored === undefined) {
        throw internalError(
            "Unknown or expired handle",
            HttpStatus.UNAUTHORIZED
        );
    }
    return stored;
}

/** POST /api/preview-auth/token: a fresh access token for a Preview's handle. */
previewAuthRoutes.post(TOKEN_PATH.slice("/api".length), async (c) => {
    if (!isStaging(c)) throw notFound();
    const stored = await requireHandle(c);
    const token = await freshAccessToken(
        c.env.KV,
        stored.sessionId,
        MIN_TOKEN_LIFETIME_MS
    );
    return c.json(token satisfies StagingToken);
});

const SettingsIn = z.object({
    featureScriptDocumentId: z
        .string()
        .regex(/^[0-9a-f]{24}$/)
        .nullable()
});

/** PUT /api/preview-auth/settings: a Preview saving its user's FeatureScript document, server to server. */
previewAuthRoutes.put(
    SETTINGS_PATH.slice("/api".length),
    validate("json", SettingsIn),
    async (c) => {
        if (!isStaging(c)) throw notFound();
        const stored = await requireHandle(c);
        const { featureScriptDocumentId } = c.req.valid("json");
        await saveFeatureScriptDocument(
            c.env.DB,
            stored.grant.userId,
            featureScriptDocumentId ?? undefined
        );
        return c.json({});
    }
);

/**
 * GET /auth/connect?preview=&redirectUrl=: on staging, signs the chosen
 * Preview in as this user. Only the Preview the picker chose, so a link
 * can't hand someone's grant to another.
 */
previewSignInRoutes.get("/connect", async (c) => {
    if (!isStaging(c)) throw notFound();
    const preview = toPreviewName(c.req.query("preview"));
    const redirectUrl = toLocalPath(c.req.query("redirectUrl"));
    const origin = preview && previewOriginFor(c, preview);
    if (
        preview === undefined ||
        preview !== getChosenPreview(c) ||
        origin === undefined
    ) {
        return c.redirect(`/init${launchQuery(redirectUrl)}`);
    }
    if (!(await isSignedIn(c))) {
        const back = new URL(c.req.url);
        return c.redirect(
            `/auth/sign-in?${new URLSearchParams({ redirectUrl: back.pathname + back.search }).toString()}`
        );
    }
    const code = await mintCode(c.env.KV, {
        grant: await grantFor(c, preview),
        sessionId: getSessionId(c)
    });
    const query = new URLSearchParams({ code, redirectUrl });
    return c.redirect(`${origin}/auth/staging?${query.toString()}`);
});

/** The launch's query, from a path the app returns to. */
function launchQuery(redirectUrl: string): string {
    const at = redirectUrl.indexOf("?");
    return at < 0 ? "" : redirectUrl.slice(at);
}

/** GET /auth/staging?code=&redirectUrl=: on a Preview, trades staging's code for a handle and a token. */
previewSignInRoutes.get("/staging", async (c) => {
    if (!isPreview(c)) throw notFound();
    const code = c.req.query("code");
    const preview = toPreviewName(c.env.PREVIEW_NAME);
    if (!code || preview === undefined) throw notFound();
    const res = await fetch(`${STAGING_URL}/api/preview-auth/exchange`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, preview })
    });
    if (!res.ok) {
        throw internalError(
            "Staging refused the sign-in",
            HttpStatus.UNAUTHORIZED
        );
    }
    const exchanged: ExchangeOut = await res.json();
    await beginSession(c, {
        accessToken: exchanged.accessToken,
        refreshToken: "",
        expiresAt: exchanged.expiresAt,
        userId: exchanged.userId,
        featureScriptDocumentId: exchanged.featureScriptDocumentId,
        stagingHandle: exchanged.handle
    });
    return c.redirect(toLocalPath(c.req.query("redirectUrl")));
});

/** On a Preview, sign-in is staging's: it asks staging to connect this Preview. */
export function previewSignInUrl(c: AppContext, redirectUrl: string): string {
    const query = new URLSearchParams({
        preview: c.env.PREVIEW_NAME ?? "",
        redirectUrl
    });
    return `${STAGING_URL}/auth/connect?${query.toString()}`;
}
