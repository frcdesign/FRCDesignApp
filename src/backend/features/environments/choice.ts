/**
 * Which build staging's `/init` opens for this browser: staging itself, or a
 * PR environment. Kept in a staging cookie, set by the selector.
 */
import { getCookie } from "hono/cookie";
import type { AppContext } from "../../lib/context";
import { clearAuthCookie, setAuthCookie } from "../auth/cookie-options";
import { EnvironmentKind, toEnvironmentKind } from "./environment";
import { findEnvironment } from "./registry";

const CHOICE_COOKIE = "__Host-frc-design-app-environment";
const CHOICE_TTL = 30 * 24 * 3600; // 30 days

export function isStaging(c: AppContext): boolean {
    return toEnvironmentKind(c.env.ENVIRONMENT) === EnvironmentKind.STAGING;
}

/** The pull request chosen; undefined for staging itself. */
export function getChosenEnvironment(c: AppContext): number | undefined {
    const value = Number(getCookie(c, CHOICE_COOKIE));
    return Number.isInteger(value) && value > 0 ? value : undefined;
}

export function setChosenEnvironment(
    c: AppContext,
    prNumber: number | null
): void {
    if (prNumber === null) clearAuthCookie(c, CHOICE_COOKIE);
    else setAuthCookie(c, CHOICE_COOKIE, String(prNumber), CHOICE_TTL);
}

/**
 * Where staging's `/init` sends the panel: the chosen environment's own
 * `/init`, with the same query. Undefined to open staging itself, which a
 * choice whose environment is gone falls back to.
 */
export async function chosenInitUrl(
    c: AppContext
): Promise<string | undefined> {
    if (!isStaging(c)) return undefined;
    const chosen = getChosenEnvironment(c);
    if (chosen === undefined) return undefined;
    const environment = await findEnvironment(c.env.KV, chosen);
    if (environment === undefined) {
        setChosenEnvironment(c, null);
        return undefined;
    }
    return `${environment.url}/init${new URL(c.req.url).search}`;
}
