import { getApp } from "../../lib/context";
import { requireSignInMiddleware } from "../auth/guards";
import { trackFrcShaperClick } from "../analytics/tracking";

export const frcShaperRoutes = getApp();

/** POST /api/frcshaper/click — a store button on the Get FRCShaper page was clicked. */
frcShaperRoutes.post("/frcshaper/click", requireSignInMiddleware, async (c) => {
    await trackFrcShaperClick(c);
    return c.body(null, 204);
});
