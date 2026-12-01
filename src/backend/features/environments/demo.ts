/** Demo mode's document, from the environment's `DEMO_*` vars. */
import type { AppBindings } from "../../lib/context";
import type { DemoDocument } from "./contract";
import { EnvironmentKind, toEnvironmentKind } from "./environment";
import { SEED_PREVIEW, toPreviewName } from "./names";

const ONSHAPE_ID = /^[0-9a-f]{24}$/;

/** On staging and a pull request's Preview, once every id is set; never in production or the seed. */
export function demoDocumentOf(
    env: Pick<
        AppBindings,
        | "ENVIRONMENT"
        | "PREVIEW_NAME"
        | "DEMO_DOCUMENT_ID"
        | "DEMO_WORKSPACE_ID"
        | "DEMO_PART_STUDIO_ID"
        | "DEMO_ASSEMBLY_ID"
    >
): DemoDocument | undefined {
    switch (toEnvironmentKind(env.ENVIRONMENT)) {
        case EnvironmentKind.PRODUCTION:
        case EnvironmentKind.DEVELOPMENT:
            return undefined;
        case EnvironmentKind.PREVIEW:
            if (toPreviewName(env.PREVIEW_NAME) === SEED_PREVIEW) {
                return undefined;
            }
            break;
        case EnvironmentKind.STAGING:
            break;
    }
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
