/**
 * Routes for GitHub Actions alone. CI sends `CI_SECRET` as a bearer token; it
 * lives in the GitHub Environment the PR workflows use, which fork pull
 * requests never get.
 */
import type { MiddlewareHandler } from "hono";
import { HttpStatus } from "http-status-ts";
import { internalError } from "../../lib/api-error";
import type { AppContextEnv } from "../../lib/context";

export const requireCiMiddleware: MiddlewareHandler<AppContextEnv> = async (
    c,
    next
) => {
    const secret = c.env.CI_SECRET;
    // Unset, as in production and dev, the routes don't exist.
    if (!secret) {
        throw internalError("Not found", HttpStatus.NOT_FOUND);
    }
    const given = c.req.header("Authorization")?.replace(/^Bearer /, "");
    if (given === undefined || !(await equalSecrets(given, secret))) {
        throw internalError("Bad CI secret", HttpStatus.UNAUTHORIZED);
    }
    await next();
};

/** Compares digests, so the time taken says nothing about the secret. */
async function equalSecrets(a: string, b: string): Promise<boolean> {
    const digest = async (text: string) =>
        new Uint8Array(
            await crypto.subtle.digest(
                "SHA-256",
                new TextEncoder().encode(text)
            )
        );
    const [left, right] = await Promise.all([digest(a), digest(b)]);
    let difference = 0;
    for (let i = 0; i < left.length; i++) difference |= left[i] ^ right[i];
    return difference === 0;
}
