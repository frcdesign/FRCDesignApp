import { HttpStatus } from "http-status-ts";
import { internalError } from "../../lib/api-error";
import { getApp } from "../../lib/context";
import { cacheMiddleware } from "../../lib/cache";
import { getLibraryParam, libraryRoute } from "../../lib/route-params";
import { canEmailCodes } from "../accounts/email";
import { type AccessData } from "./access-level";
import { isSignedIn } from "./request-auth";
import { getSeenHints } from "../hints/store";
import { doCallback, doSignIn } from "./onshape-oauth";
import { endSession } from "./session";
import { getSignInCompanyId } from "./company";
import { isPreview } from "../environments/choice";
import { previewSignInUrl, toLocalPath } from "../preview-auth/routes";

/** The OAuth redirects, mounted at /auth. */
export const authRoutes = getApp();

/** What the app needs to know about the caller, mounted at /api. */
export const accessRoutes = getApp();

/** GET /api/access-data/library/:libraryId */
accessRoutes.get(
    "/access-data" + libraryRoute(),
    cacheMiddleware(),
    async (c) => {
        const signedIn = await isSignedIn(c);
        // The app keeps the answer it has, where signed out would close what's open
        if (c.get("isSignInUnknown")) {
            throw internalError(
                "Failed to refresh the session",
                HttpStatus.SERVICE_UNAVAILABLE
            );
        }
        const account = await c.var.getAccount();
        return c.json({
            maxAccessLevel: await c.var.getAccessLevel(getLibraryParam(c)),
            signedIn,
            account: account && { email: account.email, name: account.name },
            canSignInByEmail: canEmailCodes(c),
            // Carried here so the app learns them without a request of their own.
            seenHints: signedIn
                ? await getSeenHints(c.env.KV, await c.var.getUserId())
                : []
        } satisfies AccessData);
    }
);

/** GET /auth/sign-in?redirectUrl=&sessionCompanyId= */
authRoutes.get("/sign-in", (c) => {
    const redirectUrl = toLocalPath(c.req.query("redirectUrl"));
    // A Preview holds no OAuth client: staging signs its user in.
    if (isPreview(c)) return c.redirect(previewSignInUrl(c, redirectUrl));
    // Absent but for an enterprise, so the user can pick their account on Onshape.
    return c.redirect(doSignIn(c, redirectUrl, getSignInCompanyId(c)));
});

/** Standalone only: inside Onshape, the session is Onshape's to end. */
authRoutes.get("/sign-out", async (c) => {
    await endSession(c);
    return c.redirect(toLocalPath(c.req.query("redirectUrl")));
});

authRoutes.get("/callback", async (c) => {
    if (isPreview(c)) return c.redirect("/");
    return doCallback(c);
});
