/** Signing Claude and ChatGPT in to Aster; see `oauth.ts`. */
import { HttpStatus } from "http-status-ts";
import z from "zod";
import { getDb } from "../../db/client";
import { handledError } from "../../lib/api-error";
import { cacheMiddleware } from "../../lib/cache";
import { type AppContext, getApp } from "../../lib/context";
import { validate } from "../../lib/validate";
import { requireViewerMiddleware } from "../aster/guards";
import {
    type AllowAgentIn,
    type AllowAgentOut,
    allowPath,
    findOAuthClient,
    unpackRequest
} from "./contract";
import { mcpUrl, RESOURCE_METADATA_PATH } from "./guards";
import { createCode, findRequestError, type OAuthError, trade } from "./oauth";
import { requireRoomForAgent } from "./store";

const AUTHORIZE_PATH = "/agent/oauth/authorize";
const TOKEN_PATH = "/agent/oauth/token";

/** At the root, where apps look for them. */
export const oauthMetadataRoutes = getApp();

oauthMetadataRoutes.get(RESOURCE_METADATA_PATH, (c) =>
    c.json({
        resource: mcpUrl(c),
        authorization_servers: [c.env.APP_URL],
        bearer_methods_supported: ["header"],
        resource_name: "Aster"
    })
);

oauthMetadataRoutes.get("/.well-known/oauth-authorization-server", (c) =>
    c.json({
        issuer: c.env.APP_URL,
        authorization_endpoint: `${c.env.APP_URL}/api${AUTHORIZE_PATH}`,
        token_endpoint: `${c.env.APP_URL}/api${TOKEN_PATH}`,
        response_types_supported: ["code"],
        grant_types_supported: ["authorization_code", "refresh_token"],
        code_challenge_methods_supported: ["S256"],
        token_endpoint_auth_methods_supported: ["none"],
        client_id_metadata_document_supported: true,
        authorization_response_iss_parameter_supported: true
    })
);

/** So that a miss isn't the app's page. */
oauthMetadataRoutes.get("/.well-known/*", (c) => c.notFound());

export const oauthRoutes = getApp();

/** Where the app is sent back to, with an answer: only ever a url from `findOAuthClient`. */
function answerUrl(
    c: AppContext,
    query: URLSearchParams,
    answer: { code: string } | { error: OAuthError }
): string {
    const url = new URL(query.get("redirect_uri")!);
    for (const [name, value] of Object.entries(answer)) {
        url.searchParams.set(name, value);
    }
    const state = query.get("state");
    if (state !== null) url.searchParams.set("state", state);
    url.searchParams.set("iss", c.env.APP_URL);
    return url.href;
}

oauthRoutes.get(AUTHORIZE_PATH, cacheMiddleware(), (c) => {
    const { search, searchParams } = new URL(c.req.url);
    const error = findRequestError(searchParams, mcpUrl(c));
    if (error && findOAuthClient(searchParams)) {
        return c.redirect(answerUrl(c, searchParams, { error }));
    }
    // The page says so where the app isn't one we know
    return c.redirect(c.env.APP_URL + allowPath(search.slice(1)));
});

const allowType: z.ZodType<AllowAgentIn> = z.object({
    request: z.string(),
    isAllowed: z.boolean()
});

oauthRoutes.post(
    "/agents/sign-in",
    requireViewerMiddleware,
    validate("json", allowType),
    async (c) => {
        const { request, isAllowed } = c.req.valid("json");
        const query = unpackRequest(request);
        if (!findOAuthClient(query)) {
            throw handledError(
                "This app can't connect to Aster.",
                HttpStatus.BAD_REQUEST
            );
        }
        const answer = async () => {
            const error = findRequestError(query, mcpUrl(c));
            if (error) return { error };
            if (!isAllowed) return { error: "access_denied" as const };
            const db = getDb(c.env.DB);
            const userId = await c.var.getUserId();
            await requireRoomForAgent(db, userId);
            return { code: await createCode(db, userId, query) };
        };
        return c.json({
            url: answerUrl(c, query, await answer())
        } satisfies AllowAgentOut);
    }
);

oauthRoutes.post(TOKEN_PATH, cacheMiddleware(), async (c) => {
    const body = await c.req.arrayBuffer();
    const form = new URLSearchParams(new TextDecoder().decode(body));
    const answer = await trade(getDb(c.env.DB), form, mcpUrl(c));
    return typeof answer === "string"
        ? c.json({ error: answer }, HttpStatus.BAD_REQUEST)
        : c.json(answer);
});
