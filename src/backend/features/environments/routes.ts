import { cacheMiddleware } from "../../lib/cache";
import { type AppBindings, getApp } from "../../lib/context";
import { type DemoDocument, type EnvironmentInfo } from "./contract";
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
        info.demo = demoDocumentOf(c.env);
    }
    return c.json(info);
});

const ONSHAPE_ID = /^[0-9a-f]{24}$/;

/** Offered only where staging's proxy guards it. */
function demoDocumentOf(env: AppBindings): DemoDocument | undefined {
    const demo = {
        documentId: env.DEMO_DOCUMENT_ID ?? "",
        workspaceId: env.DEMO_WORKSPACE_ID ?? "",
        partStudioId: env.DEMO_PART_STUDIO_ID ?? "",
        assemblyId: env.DEMO_ASSEMBLY_ID ?? ""
    };
    return Object.values(demo).every((id) => ONSHAPE_ID.test(id))
        ? demo
        : undefined;
}
