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
import { reportRoutes } from "./features/feedback/report-routes";
import { logRoutes } from "./features/server-logs/routes";
import { cadRoutes } from "./features/cad/routes";
import { cadTransferRoutes } from "./features/cad/transfer-routes";
import { downloadRoutes } from "./features/download/routes";
import { renderRoutes } from "./features/generated-parts/render-routes";
import { releaseRoutes } from "./features/releases/routes";
import { performanceRoutes } from "./features/performance/routes";
import { serveAsset } from "./lib/assets";
import { teamRoutes } from "./features/teams/routes";
import { teamInviteRoutes } from "./features/teams/invite-routes";
import { teamFavoriteRoutes } from "./features/teams/favorites";
import { accountRoutes } from "./features/accounts/routes";
import { pluginRoutes } from "./features/agents/plugin-routes";
import {
    oauthMetadataRoutes,
    oauthRoutes
} from "./features/agents/oauth-routes";
import { agentRoutes } from "./features/agents/routes";
import { asterAgentRoutes } from "./features/aster/agent-routes";
import { asterArticleRoutes } from "./features/aster/article-routes";
import { teamSetupRoutes } from "./features/aster/team-setup-routes";
import { asterCommentRoutes } from "./features/aster/comment-routes";
import { asterImportRoutes } from "./features/aster/import-routes";
import { asterJobRoutes } from "./features/aster/job-routes";
import { asterMcpRoutes } from "./features/aster/mcp-routes";
import { asterRecordRoutes } from "./features/aster/record-routes";
import { readerVersionRoutes } from "./features/cache-versions/reader";
import { asterRoutes } from "./features/aster/routes";
import { asterUploadRoutes } from "./features/aster/upload-routes";
import { asterWorkspaceRoutes } from "./features/aster/proposal-routes";
import { asterVersionRoutes } from "./features/aster/version-routes";
import { pushVersionsAfterWrites } from "./features/cache-versions/store";
import { logger } from "hono/logger";
import { cacheMiddleware, uncachedUnlessSaid } from "./lib/cache";
import { bindAuth, getApp, type AuthResolver } from "./lib/context";
import { errorHandler } from "./lib/errors";
import { type Feature, telemetryMiddleware } from "./lib/telemetry";

type FeatureRoutes = ReturnType<typeof getApp>;

/** Each with the feature its timings and Onshape calls count toward. */
const apiRoutes: [Feature, FeatureRoutes][] = [
    ["auth", accessRoutes],
    ["auth", accountRoutes],
    ["entry", appOpenRoutes],
    ["library", libraryRoutes],
    ["library", groupRoutes],
    ["insert", insertableRoutes],
    ["insert-location", insertLocationRoutes],
    ["configurations", configurationRoutes],
    ["thumbnails", thumbnailRoutes],
    ["replacements", replacementRoutes],
    ["saved-parts", savedPartRoutes],
    ["recents", recentRoutes],
    ["build-checker", buildStatusRoutes],
    ["analytics", analyticsRoutes],
    ["webhooks", webhookRoutes],
    ["testbench", webhookProbeRoutes],
    ["testbench", testbenchRoutes],
    ["push", pushRoutes],
    ["admin-team", adminTeamRoutes],
    ["load", loadRoutes],
    ["version-manager", versionManagerRoutes],
    ["hints", hintRoutes],
    ["feedback", feedbackRoutes],
    ["feedback", reportRoutes],
    ["logs", logRoutes],
    ["auto-assembly", autoAssemblyRoutes],
    ["mass-analysis", massAnalysisRoutes],
    ["frcshaper", frcShaperRoutes],
    ["edit-parts", editPartsRoutes],
    ["download", downloadRoutes],
    ["cad", cadRoutes],
    ["cad", cadTransferRoutes],
    ["generated-parts", renderRoutes],
    ["releases", releaseRoutes],
    ["featurescripts", featureScriptRoutes],
    ["environments", environmentRoutes],
    ["auth", previewAuthRoutes],
    ["environments", previewRoutes],
    ["environments", pickerRoutes],
    ["featurescript-push", featureScriptPushRoutes],
    ["performance", performanceRoutes],
    ["teams", teamRoutes],
    ["teams", teamFavoriteRoutes],
    ["teams", teamInviteRoutes],
    ["aster", readerVersionRoutes],
    ["aster", asterRoutes],
    ["aster", asterUploadRoutes],
    ["aster", asterImportRoutes],
    ["aster", asterArticleRoutes],
    ["aster", teamSetupRoutes],
    ["aster", asterCommentRoutes],
    ["aster", asterVersionRoutes],
    ["aster", asterWorkspaceRoutes],
    ["aster", asterRecordRoutes],
    ["aster", asterAgentRoutes],
    ["aster", asterJobRoutes],
    ["aster", asterMcpRoutes],
    ["aster", agentRoutes],
    ["aster", oauthRoutes],
    ["aster", pluginRoutes]
];

export function createApp(resolveAuth: AuthResolver) {
    const app = getApp();
    const features = new Map<string, Feature>();

    /** Mounts a feature's routes, remembering whose each one is. */
    const mount = (base: string, feature: Feature, routes: FeatureRoutes) => {
        const mounted = app.routes.length;
        app.route(base, routes);
        for (const { method, path } of app.routes.slice(mounted)) {
            features.set(`${method} ${path}`, feature);
        }
    };

    // Before the middleware, so a chunk costs no auth lookup or log line.
    app.get("/assets/*", serveAsset);

    // To Workers Logs; the build's assets aren't logged.
    app.use("*", logger());

    app.use(
        "*",
        telemetryMiddleware(({ method, path }) =>
            features.get(`${method} ${path}`)
        )
    );

    app.use("*", uncachedUnlessSaid);

    app.use("*", bindAuth(resolveAuth));

    app.use("/api/*", pushVersionsAfterWrites);

    for (const [feature, routes] of apiRoutes) {
        mount("/api", feature, routes);
    }

    // Per-request redirects carrying OAuth state; never reusable.
    app.use("/auth/*", cacheMiddleware());
    mount("/auth", "auth", authRoutes);
    mount("/auth", "auth", previewSignInRoutes);

    mount("/", "aster", oauthMetadataRoutes);

    mount("/", "entry", entryRoutes);

    app.onError(errorHandler);

    return app;
}
