import { cacheMiddleware } from "../../lib/cache";
import { getApp } from "../../lib/context";
import { type EnvironmentInfo } from "./contract";
import {
    emulatesOnshape,
    EnvironmentKind,
    toEnvironmentKind
} from "./environment";
import { prNumberOf, pullRequestUrl, toPreviewName } from "./names";

/** Which deployment this is; mounted at /api. */
export const environmentRoutes = getApp();

/** GET /api/environment */
environmentRoutes.get("/environment", cacheMiddleware(), (c) => {
    const kind = toEnvironmentKind(c.env.ENVIRONMENT);
    const info: EnvironmentInfo = {
        kind,
        emulatesOnshape: emulatesOnshape(kind)
    };
    const preview = toPreviewName(c.env.PREVIEW_NAME);
    if (kind === EnvironmentKind.PREVIEW && preview !== undefined) {
        const prNumber = prNumberOf(preview);
        info.pr = { number: prNumber, url: pullRequestUrl(prNumber) };
    }
    return c.json(info);
});
