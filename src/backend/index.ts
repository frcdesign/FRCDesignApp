/** Workflow and Durable Object classes must be exported here for wrangler.jsonc's `class_name`s to resolve. */
export { ReloadLibraryWorkflow } from "./features/load/workflows";
export { RenderThumbnailWorkflow } from "./features/thumbnails/render-workflow";
export { ClientRelay } from "./features/push/client-relay";
export { VersionManagerWorkflow } from "./features/version-manager/workflow";
export { AutoAssemblyWorkflow } from "./features/auto-assembly/workflow";
export { PreviewWorkflowRunner } from "./lib/preview-workflows/runner";
export { PartRenderer } from "./features/generated-parts/renderer-container";
import { env } from "cloudflare:workers";
import { createApp } from "./app";
import { productionAuth } from "./features/auth/request-auth";
import { deleteStaleTransfers } from "./features/cad/transfer-routes";
import {
    emulatesOnshape,
    toEnvironmentKind
} from "./features/environments/environment";
import type { AppBindings } from "./lib/context";
import { setOnshapeEmulator, setOnshapeObserver } from "./lib/onshape/client";
import { EmulatedOnshape } from "./lib/onshape/emulated/emulated-onshape";
import { withPreviewWorkflows } from "./lib/preview-workflows/runner";
import { withStagingReads } from "./lib/staging-reads";
import { recordOnshapeRequest } from "./lib/telemetry";
import { refreshFirstTeams } from "./features/teams/first-teams";
import { getDb } from "./db/client";
import { deleteOldReports } from "./features/feedback/kept-reports";
import { watch } from "./features/performance/watch";
import { keepLogs } from "./features/server-logs/keep-logs";
import { deleteOldLogs } from "./features/server-logs/store";

const HOURLY_CRON = "47 * * * *";

setOnshapeEmulator(
    emulatesOnshape(toEnvironmentKind(env.ENVIRONMENT))
        ? new EmulatedOnshape()
        : undefined
);

setOnshapeObserver((request) => recordOnshapeRequest(env, request));

keepLogs(env.DB, console);

const app = createApp(productionAuth);

export default {
    fetch: (request, env, ctx) =>
        app.fetch(request, withStagingReads(withPreviewWorkflows(env)), ctx),
    // The crons in `wrangler.jsonc`, told apart by their schedules.
    scheduled: (controller, env, ctx) => {
        if (controller.cron === HOURLY_CRON) {
            ctx.waitUntil(watch(env));
            return;
        }
        ctx.waitUntil(refreshFirstTeams(env));
        ctx.waitUntil(deleteStaleTransfers(env.BLOB));
        ctx.waitUntil(deleteOldReports(getDb(env.DB)));
        ctx.waitUntil(deleteOldLogs(getDb(env.DB)));
    }
} satisfies ExportedHandler<AppBindings>;
