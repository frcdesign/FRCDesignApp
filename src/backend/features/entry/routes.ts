/** Where Onshape lands: gates on auth, then hands the launch to the app. */
import { cacheMiddleware } from "../../lib/cache";
import { getApp, type AppContext } from "../../lib/context";
import { requireSignInMiddleware } from "../auth/guards";
import { trackAppOpen } from "../analytics/tracking";
import {
    ACCESS_PROBLEM_PARAM,
    AccessProblem,
    PERSONAL_SIGN_IN_PARAM,
    SIGN_IN_ATTEMPTED_PARAM
} from "./access-problem";
import { getDocumentCompanyId } from "../auth/company";
import { PERSONAL_COMPANY_ID } from "../auth/personal-company";
import {
    getChosenPreview,
    isStaging,
    previewOriginFor,
    setChosenPreview
} from "../environments/choice";
import { isChoiceLive } from "../environments/picker-routes";
import { checkLaunchDocument } from "./document-access";
import { recordLaunch } from "../teams/membership";

/**
 * No session, or one for another company than the caller's Onshape session. Asked once,
 * marked by `SIGN_IN_ATTEMPTED_PARAM`: Onshape may hand back a token for the company
 * the caller is signed in to whatever is asked, which would otherwise loop.
 */
async function needsSignIn(c: AppContext): Promise<boolean> {
    return (
        c.req.query(SIGN_IN_ATTEMPTED_PARAM) === undefined &&
        !(await c.var.isAuthenticated())
    );
}

/** Where the gate sends a caller Onshape will not take, and back to here. */
function getSignInUrl(c: AppContext): string {
    const url = new URL(c.req.url);
    url.searchParams.set(SIGN_IN_ATTEMPTED_PARAM, "1");
    // Cloudflare strips the port in local dev, so come back relatively.
    const query = new URLSearchParams({
        redirectUrl: url.pathname + url.search
    });
    // Sign-in names it as the company when it is an enterprise's. A personal
    // document wants the personal account, which only Onshape's chooser offers.
    const sessionCompanyId = c.req.query("sessionCompanyId");
    if (sessionCompanyId && getDocumentCompanyId(c) !== PERSONAL_COMPANY_ID) {
        query.set("sessionCompanyId", sessionCompanyId);
    }
    return `/auth/sign-in?${query.toString()}`;
}

export const entryRoutes = getApp();

/**
 * GET /init: the app resumes the caller's last tab itself, from the browser's
 * storage. A grant that can't edit the document goes to `/document-access`
 * first: a session for the right company can still be one Onshape refuses.
 */
entryRoutes.get("/init", cacheMiddleware(), async (c) => {
    // The picker's choice opens on its own origin, which signs in through staging.
    const chosen = isStaging(c) ? getChosenPreview(c) : undefined;
    if (chosen !== undefined) {
        const origin = previewOriginFor(c, chosen);
        if (origin !== undefined && (await isChoiceLive(c, chosen))) {
            return c.redirect(`${origin}/init${new URL(c.req.url).search}`);
        }
        // Its pull request closed: staging opens until another is chosen.
        setChosenPreview(c, undefined);
    }
    // A version can't be changed, so there is nothing to insert into.
    const instanceType = c.req.query("instanceType");
    if (instanceType === "v" || instanceType === "m") {
        return c.redirect("/version-error");
    }
    if (await needsSignIn(c)) {
        return c.redirect(getSignInUrl(c));
    }
    const search = new URL(c.req.url).searchParams;
    // Ours, and spent: the app is being opened, however that turned out.
    search.delete(SIGN_IN_ATTEMPTED_PARAM);
    search.delete(PERSONAL_SIGN_IN_PARAM);
    const launch = await checkLaunchDocument(c, c.req.query("documentId"));
    if (launch.document) {
        await recordLaunch(c, launch.document);
    }
    let problem = launch.problem;
    if (
        problem === AccessProblem.OTHER_ACCOUNT &&
        c.req.query(PERSONAL_SIGN_IN_PARAM) !== undefined
    ) {
        problem = AccessProblem.OTHER_ACCOUNT_AGAIN;
    }
    if (problem) {
        search.set(ACCESS_PROBLEM_PARAM, problem);
        return c.redirect(`/document-access?${search.toString()}`);
    }
    return c.redirect(`/?${search.toString()}`);
});

export const appOpenRoutes = getApp();

/** POST /api/app-open?documentId=: sent by the app on a launch from Onshape. */
appOpenRoutes.post("/app-open", requireSignInMiddleware, async (c) => {
    await trackAppOpen(c, c.req.query("documentId"));
    return c.json({});
});
