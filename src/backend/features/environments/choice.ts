/**
 * Which build staging's `/init` opens for this browser: staging itself, or a
 * Preview. Kept in a staging cookie, set only by the picker, so a link can't
 * send someone's sign-in to a Preview they didn't choose.
 */
import { getCookie } from "hono/cookie";
import type { AppContext } from "../../lib/context";
import { clearAuthCookie, setAuthCookie } from "../auth/cookie-options";
import { EnvironmentKind, toEnvironmentKind } from "./environment";
import {
    type PreviewName,
    previewOrigin,
    toPreviewName,
    toWorkersSubdomain
} from "./names";

const CHOICE_COOKIE = "__Host-frc-design-app-preview";
const CHOICE_TTL = 30 * 24 * 3600; // 30 days

export function isStaging(c: AppContext): boolean {
    return toEnvironmentKind(c.env.ENVIRONMENT) === EnvironmentKind.STAGING;
}

export function isPreview(c: AppContext): boolean {
    return toEnvironmentKind(c.env.ENVIRONMENT) === EnvironmentKind.PREVIEW;
}

/** The account's workers.dev subdomain, from staging's vars; undefined until the runbook sets it. */
export function previewsSubdomain(c: AppContext): string | undefined {
    return toWorkersSubdomain(c.env.WORKERS_SUBDOMAIN);
}

/** Where a Preview is served; undefined while staging names no subdomain. */
export function previewOriginFor(
    c: AppContext,
    name: PreviewName
): string | undefined {
    const subdomain = previewsSubdomain(c);
    return subdomain === undefined ? undefined : previewOrigin(name, subdomain);
}

/** The Preview chosen; undefined for staging itself. */
export function getChosenPreview(c: AppContext): PreviewName | undefined {
    return toPreviewName(getCookie(c, CHOICE_COOKIE));
}

export function setChosenPreview(
    c: AppContext,
    preview: PreviewName | undefined
): void {
    if (preview === undefined) clearAuthCookie(c, CHOICE_COOKIE);
    else setAuthCookie(c, CHOICE_COOKIE, preview, CHOICE_TTL);
}
