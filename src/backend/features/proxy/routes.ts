import { HttpStatus } from "http-status-ts";
import * as z from "zod";
import { internalError } from "../../lib/api-error";
import { getApp, type AppContext } from "../../lib/context";
import { ONSHAPE_API_BASE_PATH } from "../../lib/onshape/client";
import { validate } from "../../lib/validate";
import { getOnshapeApiFromSessionId, isSignedIn } from "../auth/request-auth";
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
    type ProxyHandle,
    resolveHandle
} from "./grants";
import { PROXY_PATH } from "./proxy-api";
import { checkProxyCall } from "./rules";

/** Staging's side of the proxy, mounted at /api. */
export const proxyRoutes = getApp();

/** Signing a Preview in through staging, mounted at /auth. */
export const proxyAuthRoutes = getApp();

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

/** POST /api/proxy/exchange: a Preview's code for a handle, server to server. */
proxyRoutes.post("/proxy/exchange", validate("json", ExchangeIn), async (c) => {
    if (!isStaging(c)) throw notFound();
    const { code, preview } = c.req.valid("json");
    const handle = await exchangeCode(c.env.KV, code, preview);
    if (handle === undefined) {
        throw internalError("Unknown code", HttpStatus.UNAUTHORIZED);
    }
    return c.json(handle);
});

/** Whether a body asks Onshape to keep what it makes, as a translation can. */
function storesInDocument(body: string | undefined): boolean {
    if (!body) return false;
    try {
        const parsed = JSON.parse(body) as { storeInDocument?: unknown };
        return parsed.storeInDocument === true;
    } catch {
        return false;
    }
}

/** ANY /api/proxy/onshape/api/...: a Preview's Onshape call, made as its user. */
proxyRoutes.all(`${PROXY_PATH.slice("/api".length)}/*`, async (c) => {
    if (!isStaging(c)) throw notFound();
    const handle = c.req.header("Authorization")?.replace(/^Bearer /, "");
    const stored = handle ? await resolveHandle(c.env.KV, handle) : undefined;
    if (stored === undefined) {
        throw internalError(
            "Unknown or expired handle",
            HttpStatus.UNAUTHORIZED
        );
    }
    const url = new URL(c.req.url);
    const path = url.pathname.slice(PROXY_PATH.length);
    const method = c.req.method;
    const body =
        method === "GET" || method === "HEAD" ? undefined : await c.req.text();
    const verdict = checkProxyCall(
        { method, path, storesInDocument: storesInDocument(body) },
        stored.grant,
        c.env.DEMO_DOCUMENT_ID
    );
    if (!verdict.allowed) {
        console.warn("Proxy refused a call", {
            preview: stored.grant.preview,
            method,
            path,
            reason: verdict.reason
        });
        return c.json({ message: verdict.reason }, HttpStatus.FORBIDDEN);
    }
    const api = await getOnshapeApiFromSessionId(c.env.KV, stored.sessionId);
    const headers = new Headers();
    for (const name of ["Accept", "Content-Type"]) {
        const value = c.req.header(name);
        if (value) headers.set(name, value);
    }
    const res = await api.relay(
        method,
        ONSHAPE_API_BASE_PATH + path + url.search,
        { body, headers }
    );
    return new Response(res.body, {
        status: res.status,
        headers: copyHeaders(res.headers)
    });
});

/** What Onshape's answer carries that the Preview's client reads. */
function copyHeaders(from: Headers): Headers {
    const headers = new Headers();
    for (const name of [
        "Content-Type",
        "Retry-After",
        "x-rate-limit-remaining"
    ]) {
        const value = from.get(name);
        if (value !== null) headers.set(name, value);
    }
    return headers;
}

/**
 * GET /auth/connect?preview=&redirectUrl=: on staging, signs the chosen
 * Preview in as this user. Only the Preview the picker chose, so a link
 * can't hand someone's grant to another.
 */
proxyAuthRoutes.get("/connect", async (c) => {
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
        grant: await grantFor(c, preview, redirectUrl),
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

/** GET /auth/staging?code=&redirectUrl=: on a Preview, trades staging's code for a handle. */
proxyAuthRoutes.get("/staging", async (c) => {
    if (!isPreview(c)) throw notFound();
    const code = c.req.query("code");
    const preview = toPreviewName(c.env.PREVIEW_NAME);
    if (!code || preview === undefined) throw notFound();
    const res = await fetch(`${STAGING_URL}/api/proxy/exchange`, {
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
    const handle: ProxyHandle = await res.json();
    await beginSession(c, {
        accessToken: handle.handle,
        refreshToken: "",
        expiresAt: handle.expiresAt,
        userId: handle.userId,
        featureScriptDocumentId: handle.featureScriptDocumentId,
        proxied: true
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
