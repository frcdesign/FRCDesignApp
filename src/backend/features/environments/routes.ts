import { cacheMiddleware } from "../../lib/cache";
import { getApp } from "../../lib/context";
import { type EnvironmentInfo } from "./contract";
import { EnvironmentKind, toEnvironmentKind } from "./environment";
import { prNumberOf, pullRequestUrl, toPreviewName } from "./names";

/** Which deployment this is; mounted at /api. */
export const environmentRoutes = getApp();

/** GET /api/environment */
environmentRoutes.get("/environment", cacheMiddleware(), (c) => {
    const kind = toEnvironmentKind(c.env.ENVIRONMENT);
    const info: EnvironmentInfo = { kind };
    const preview = toPreviewName(c.env.PREVIEW_NAME);
    const prNumber = preview && prNumberOf(preview);
    if (kind === EnvironmentKind.PREVIEW && prNumber !== undefined) {
        info.pr = { number: prNumber, url: pullRequestUrl(prNumber) };
    }
    return c.json(info);
});
