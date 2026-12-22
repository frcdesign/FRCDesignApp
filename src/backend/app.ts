import { analyticsRoutes } from "./features/analytics/routes";
import { accessRoutes, authRoutes } from "./features/auth/routes";
import { buildStatusRoutes } from "./features/build-checker/routes";
import { configurationRoutes } from "./features/configurations/routes";
import { appOpenRoutes, entryRoutes } from "./features/entry/routes";
import { replacementRoutes } from "./features/replacements/routes";
import { savedPartRoutes } from "./features/saved-parts/routes";
import { featureScriptRoutes } from "./features/featurescripts/routes";
import { environmentRoutes } from "./features/environments/routes";
import { previewRoutes } from "./features/environments/preview-routes";
import { pickerRoutes } from "./features/environments/picker-routes";
import { featureScriptPushRoutes } from "./features/featurescript-push/routes";
import {
    previewAuthRoutes,
    previewSignInRoutes
} from "./features/preview-auth/routes";
import { recentRoutes } from "./features/recents/routes";
import { groupRoutes } from "./features/library/groups/routes";
import { insertLocationRoutes } from "./features/insert-location/routes";
import { insertableRoutes } from "./features/library/insertables/routes";
import { libraryRoutes } from "./features/library/routes";
import { thumbnailRoutes } from "./features/thumbnails/routes";
import { versionManagerRoutes } from "./features/version-manager/routes";
import { autoAssemblyRoutes } from "./features/auto-assembly/routes";
import { massAnalysisRoutes } from "./features/mass-analysis/routes";
import { frcShaperRoutes } from "./features/frcshaper/routes";
import { editPartsRoutes } from "./features/edit-parts/routes";
import { webhookRoutes } from "./features/webhooks/routes";
import { webhookProbeRoutes } from "./features/testbench/webhook-probe";
import { testbenchRoutes } from "./features/testbench/routes";
import { pushRoutes } from "./features/push/routes";
import { adminTeamRoutes } from "./features/admin-team/routes";
import { loadRoutes } from "./features/load/routes";
import { hintRoutes } from "./features/hints/routes";
import { feedbackRoutes } from "./features/feedback/routes";
import { downloadRoutes } from "./features/download/routes";
import { renderRoutes } from "./features/generated-parts/render-routes";
import { releaseRoutes } from "./features/releases/routes";
import { serveAsset } from "./lib/assets";
import { logger } from "hono/logger";
import { cacheMiddleware } from "./lib/cache";
import { bindAuth, getApp, type AuthResolver } from "./lib/context";
import { errorHandler } from "./lib/errors";

const apiRoutes = [
    accessRoutes,
    appOpenRoutes,
    libraryRoutes,
    groupRoutes,
    insertableRoutes,
    insertLocationRoutes,
    configurationRoutes,
    thumbnailRoutes,
    replacementRoutes,
    savedPartRoutes,
    recentRoutes,
    buildStatusRoutes,
    analyticsRoutes,
    webhookRoutes,
    webhookProbeRoutes,
    testbenchRoutes,
    pushRoutes,
    adminTeamRoutes,
    loadRoutes,
    versionManagerRoutes,
    hintRoutes,
    feedbackRoutes,
    autoAssemblyRoutes,
    massAnalysisRoutes,
    frcShaperRoutes,
    editPartsRoutes,
    downloadRoutes,
    renderRoutes,
    releaseRoutes,
    featureScriptRoutes,
    environmentRoutes,
    previewAuthRoutes,
    previewRoutes,
    pickerRoutes,
    featureScriptPushRoutes
];

export function createApp(resolveAuth: AuthResolver) {
    const app = getApp();

    // Before the middleware, so a chunk costs no auth lookup or log line.
    app.get("/assets/*", serveAsset);

    // To Workers Logs; the build's assets aren't logged.
    app.use("*", logger());

    app.use("*", bindAuth(resolveAuth));

    for (const routes of apiRoutes) {
        app.route("/api", routes);
    }

    // Per-request redirects carrying OAuth state; never reusable.
    app.use("/auth/*", cacheMiddleware());
    app.route("/auth", authRoutes);
    app.route("/auth", previewSignInRoutes);

    app.route("/", entryRoutes);

    app.onError(errorHandler);

    return app;
}
