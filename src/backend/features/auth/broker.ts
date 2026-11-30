/**
 * The OAuth broker. Onshape takes only redirect uris registered on the OAuth
 * app ahead of time, and a PR environment's origin is new with each pull
 * request. So every environment but production and dev signs in through prod's
 * OAuth app with staging's callback as its redirect uri, and names its own
 * origin in the state. Staging's callback sends the code on to that origin,
 * which finishes the sign-in as usual. See docs/architecture/environments.md.
 */
import {
    EnvironmentKind,
    toEnvironmentKind
} from "../environments/environment";
import { STAGING_URL, isBrokeredOrigin } from "../environments/names";

/** The environments that sign in through staging's callback. */
export function usesBroker(environment: string | undefined): boolean {
    switch (toEnvironmentKind(environment)) {
        case EnvironmentKind.STAGING:
        case EnvironmentKind.PR:
        case EnvironmentKind.SEED:
            return true;
        case EnvironmentKind.PRODUCTION:
        case EnvironmentKind.DEVELOPMENT:
            return false;
    }
}

/** The redirect uri a sign-in names, and its code exchange repeats. */
export function oauthRedirectUri(
    environment: string | undefined,
    appUrl: string
): string {
    const origin = usesBroker(environment) ? STAGING_URL : appUrl;
    return `${origin}/auth/callback`;
}

/** Between the random part and the origin, which neither contains. */
const SEPARATOR = ".";

/** The state Onshape hands back: the random part, then the origin to send it on to. */
export function makeState(random: string, origin?: string): string {
    if (origin === undefined) return random;
    return `${random}${SEPARATOR}${base64Url(origin)}`;
}

export function stateOrigin(state: string | undefined): string | undefined {
    const at = state?.lastIndexOf(SEPARATOR) ?? -1;
    if (state === undefined || at < 0) return undefined;
    try {
        return fromBase64Url(state.slice(at + 1));
    } catch {
        return undefined;
    }
}

export type BrokerDecision =
    /** This environment started the sign-in: finish it here. */
    | { action: "finish" }
    /** Another of ours did: send the callback's query on to it. */
    | { action: "forward"; url: string }
    /** The state names an origin that isn't ours. */
    | { action: "refuse"; origin: string };

/** What staging's callback does with a callback, from the origin in its state. */
export function decideCallback(
    query: URLSearchParams,
    appUrl: string
): BrokerDecision {
    const origin = stateOrigin(query.get("state") ?? undefined);
    if (origin === undefined || origin === appUrl) return { action: "finish" };
    if (!isBrokeredOrigin(origin, STAGING_URL)) {
        return { action: "refuse", origin };
    }
    return {
        action: "forward",
        url: `${origin}/auth/callback?${query.toString()}`
    };
}

function base64Url(text: string): string {
    return btoa(text)
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
}

function fromBase64Url(text: string): string {
    return atob(text.replace(/-/g, "+").replace(/_/g, "/"));
}
