/** The Onshape OAuth handshake: where we send the user, and what comes back. */
import { generateState, OAuth2Client, OAuth2Tokens } from "arctic";
import { env } from "cloudflare:workers";
import { type AppContext } from "../../lib/context";
import { type AuthTokens, beginSession } from "./session";
import { startLogin, takeLogin } from "./login";
import { cookieNames } from "./cookie-options";
import {
    EnvironmentKind,
    toEnvironmentKind
} from "../environments/environment";
import { CallbackProblem, signInErrorUrl } from "./sign-in-error";
import {
    decideCallback,
    makeState,
    oauthRedirectUri,
    usesBroker
} from "./broker";

const AUTH_ENDPOINT = "https://oauth.onshape.com/oauth/authorize";
export const TOKEN_ENDPOINT = "https://oauth.onshape.com/oauth/token";

/**
 * The redirect uri must match one registered on the Onshape OAuth app: the
 * app's own in production and dev, staging's everywhere else (`broker.ts`).
 */
export function getOauthClient(): OAuth2Client {
    return new OAuth2Client(
        env.OAUTH_CLIENT_ID,
        env.OAUTH_CLIENT_SECRET,
        oauthRedirectUri(env.ENVIRONMENT, env.APP_URL)
    );
}

export function makeAuthTokens(tokens: OAuth2Tokens): AuthTokens {
    return {
        accessToken: tokens.accessToken(),
        refreshToken: tokens.refreshToken(),
        expiresAt: tokens.accessTokenExpiresAt().getTime()
    };
}

/** Stores the redirect url and state; returns the url to send the user to. */
export function doSignIn(
    c: AppContext,
    redirectUrl: string,
    companyId?: string
): string {
    const oauthClient = getOauthClient();

    // Brokered, the state names this origin, for staging's callback to send it back to.
    const state = makeState(
        generateState(),
        usesBroker(c.env.ENVIRONMENT) ? c.env.APP_URL : undefined
    );

    startLogin(c, { state, redirectUrl });

    const authorizationUrl = oauthClient.createAuthorizationURL(
        AUTH_ENDPOINT,
        state,
        []
    );
    // Without one, Onshape asks the caller which account.
    if (companyId) {
        authorizationUrl.searchParams.set("company_id", companyId);
    }
    return authorizationUrl.toString();
}

export async function doCallback(c: AppContext): Promise<Response> {
    if (toEnvironmentKind(c.env.ENVIRONMENT) === EnvironmentKind.STAGING) {
        const decision = decideCallback(
            new URL(c.req.url).searchParams,
            c.env.APP_URL
        );
        switch (decision.action) {
            case "forward":
                return c.redirect(decision.url);
            case "refuse":
                console.warn("Refused to forward a sign-in", {
                    origin: decision.origin
                });
                return c.redirect(
                    signInErrorUrl({ error: CallbackProblem.UNKNOWN_ORIGIN })
                );
            case "finish":
                break;
        }
    }

    const search = c.req.query() as Record<string, string | undefined>;

    // The user clicked "Deny access" on the sign in page
    if (search.error === "access_denied") {
        return c.redirect("/grant-denied");
    }

    const login = takeLogin(c);

    // Any other refusal is Onshape's to explain, so pass its words on.
    if (search.error) {
        console.warn("Onshape refused a sign-in", {
            error: search.error,
            description: search.error_description,
            cookies: cookieNames(c),
            userAgent: c.req.header("User-Agent")
        });
        return c.redirect(
            signInErrorUrl({
                error: search.error,
                description: search.error_description,
                redirectUrl: login?.redirectUrl
            })
        );
    }

    // The redirect cookie was missing.
    if (!login) {
        console.warn("Sign-in returned without its login cookie", {
            cookies: cookieNames(c),
            userAgent: c.req.header("User-Agent")
        });
        if (isSafari(c.req.raw)) {
            return c.redirect("/safari-error");
        }
        return c.redirect("/cookie-error");
    }

    if (!search.code || login.state !== search.state) {
        const problem = search.code
            ? CallbackProblem.STATE_MISMATCH
            : CallbackProblem.MISSING_CODE;
        console.warn("Sign-in returned an invalid response", { problem });
        return c.redirect(
            signInErrorUrl({ error: problem, redirectUrl: login.redirectUrl })
        );
    }

    const oauthClient = getOauthClient();
    await oauthClient
        .validateAuthorizationCode(TOKEN_ENDPOINT, search.code, null)
        .then((tokens) => makeAuthTokens(tokens))
        .then((tokens) => beginSession(c, tokens));

    return c.redirect(login.redirectUrl);
}

function isSafari(request: Request): boolean {
    const userAgent = request.headers.get("User-Agent") ?? "";
    return (
        userAgent.includes("Safari/") &&
        userAgent.includes("AppleWebKit/") &&
        !userAgent.includes("Chrome/") &&
        !userAgent.includes("CriOS/") &&
        !userAgent.includes("FxiOS/") &&
        !userAgent.includes("Edg/") &&
        !userAgent.includes("OPR/")
    );
}
