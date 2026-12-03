/** The Workflows a Preview runs in `PreviewWorkflowRunner`, by name. */
import { AutoAssemblyWorkflow } from "../../features/auto-assembly/workflow";
import { PushBranchWorkflow } from "../../features/featurescript-push/workflow";
import { LoadFeatureScriptsWorkflow } from "../../features/featurescripts/workflow";
import { ReloadLibraryWorkflow } from "../../features/load/workflows";
import { RenderThumbnailWorkflow } from "../../features/thumbnails/render-workflow";
import { VersionManagerWorkflow } from "../../features/version-manager/workflow";

export const PREVIEW_WORKFLOWS = {
    "reload-library": ReloadLibraryWorkflow,
    "render-thumbnail": RenderThumbnailWorkflow,
    "version-manager": VersionManagerWorkflow,
    "auto-assembly": AutoAssemblyWorkflow,
    "load-featurescripts": LoadFeatureScriptsWorkflow,
    "push-branch": PushBranchWorkflow
};

export type PreviewWorkflowName = keyof typeof PREVIEW_WORKFLOWS;
