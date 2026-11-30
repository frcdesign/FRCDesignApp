/** Workflow and Durable Object classes must be exported here for wrangler.jsonc's `class_name`s to resolve. */
export { ReloadLibraryWorkflow } from "./features/load/workflows";
export { RenderThumbnailWorkflow } from "./features/thumbnails/render-workflow";
export { ClientRelay } from "./features/push/client-relay";
export { VersionManagerWorkflow } from "./features/version-manager/workflow";
export { AutoAssemblyWorkflow } from "./features/auto-assembly/workflow";
export { LoadFeatureScriptsWorkflow } from "./features/featurescripts/workflow";
import { env } from "cloudflare:workers";
import { createApp } from "./app";
import { demoDocumentOf } from "./features/environments/demo";
import { setReadOnlyDocument } from "./lib/onshape/read-only";
import { productionAuth } from "./features/auth/request-auth";
import type { AppBindings } from "./lib/context";

// Every Onshape call, from a route or a Workflow, refuses to change the demo document.
setReadOnlyDocument(() => demoDocumentOf(env)?.documentId);

const app = createApp(productionAuth);

export default {
    fetch: app.fetch
} satisfies ExportedHandler<AppBindings>;
