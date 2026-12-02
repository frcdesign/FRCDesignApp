/** Workflow and Durable Object classes must be exported here for wrangler.jsonc's `class_name`s to resolve. */
export { ReloadLibraryWorkflow } from "./features/load/workflows";
export { RenderThumbnailWorkflow } from "./features/thumbnails/render-workflow";
export { ClientRelay } from "./features/push/client-relay";
export { VersionManagerWorkflow } from "./features/version-manager/workflow";
export { AutoAssemblyWorkflow } from "./features/auto-assembly/workflow";
export { LoadFeatureScriptsWorkflow } from "./features/featurescripts/workflow";
export { PreviewWorkflowRunner } from "./lib/preview-workflows/runner";
export { PartRenderer } from "./features/generated-parts/renderer-container";
import { env } from "cloudflare:workers";
import { createApp } from "./app";
import { demoDocumentIdOf } from "./features/environments/demo";
import { productionAuth } from "./features/auth/request-auth";
import type { AppBindings } from "./lib/context";
import { setReadOnlyDocument } from "./lib/onshape/read-only";
import { withPreviewWorkflows } from "./lib/preview-workflows/runner";
import { refreshFirstTeams } from "./features/teams/first-teams";

setReadOnlyDocument(() => demoDocumentIdOf(env));

const app = createApp(productionAuth);

export default {
    fetch: (request, env, ctx) =>
        app.fetch(request, withPreviewWorkflows(env), ctx),
    // The only cron, weekly; see `wrangler.jsonc`.
    scheduled: (_controller, env, ctx) => {
        ctx.waitUntil(refreshFirstTeams(env));
    }
} satisfies ExportedHandler<AppBindings>;
