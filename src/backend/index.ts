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
import { productionAuth } from "./features/auth/request-auth";
import {
    emulatesOnshape,
    toEnvironmentKind
} from "./features/environments/environment";
import type { AppBindings } from "./lib/context";
import { setOnshapeEmulator } from "./lib/onshape/client";
import { EmulatedOnshape } from "./lib/onshape/emulated/emulated-onshape";
import { withPreviewWorkflows } from "./lib/preview-workflows/runner";

setOnshapeEmulator(
    emulatesOnshape(toEnvironmentKind(env.ENVIRONMENT))
        ? new EmulatedOnshape()
        : undefined
);

const app = createApp(productionAuth);

export default {
    fetch: (request, env, ctx) =>
        app.fetch(request, withPreviewWorkflows(env), ctx)
} satisfies ExportedHandler<AppBindings>;
