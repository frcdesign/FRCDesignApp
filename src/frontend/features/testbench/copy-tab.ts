/**
 * The two endpoints Onshape's spec offers for copying a tab into another
 * document. Their fields are from the spec; what they do with them is
 * undocumented (see docs/ONSHAPE.md, Copying tabs between documents).
 */
import type { OnshapeCallBody } from "@backend/features/testbench/contract";
import type { WorkspacePath } from "@backend/features/version-manager/contract";
import { ONSHAPE_API_VERSION } from "@backend/lib/onshape/client";
import { toInstanceApiPath, type ElementPath } from "@backend/lib/onshape/path";

/** Where the copy goes: a workspace, after `anchorElementId` when given. */
export interface CopyTarget {
    workspace: WorkspacePath;
    anchorElementId?: string;
}

export interface MoveElementFlags {
    isCopy: boolean;
    isDeepCopy: boolean;
}

/** Undefined for a microversion source, which the body has no field for. */
export function moveElementCall(
    source: ElementPath,
    target: CopyTarget,
    flags: MoveElementFlags
): OnshapeCallBody | undefined {
    const sourceInstance = moveElementSource(source);
    if (!sourceInstance) {
        return undefined;
    }
    const { workspace, anchorElementId } = target;
    return {
        method: "POST",
        version: ONSHAPE_API_VERSION,
        path: `/documents${toInstanceApiPath(workspace)}/moveelement`,
        body: {
            elements: [source.elementId],
            sourceDocumentId: source.documentId,
            ...sourceInstance,
            targetDocumentId: workspace.documentId,
            targetWorkspaceId: workspace.instanceId,
            anchorElementId,
            isCopy: flags.isCopy,
            isDeepCopy: flags.isDeepCopy
        }
    };
}

function moveElementSource(
    source: ElementPath
): Record<string, string> | undefined {
    switch (source.instanceType) {
        case "w":
            return { sourceWorkspaceId: source.instanceId };
        case "v":
            return { sourceVersionId: source.instanceId };
        case "m":
            return undefined;
    }
}

/** Undefined unless the source is in a workspace: the body names no version. */
export function copyElementCall(
    source: ElementPath,
    target: CopyTarget
): OnshapeCallBody | undefined {
    if (source.instanceType !== "w") {
        return undefined;
    }
    const { workspace, anchorElementId } = target;
    return {
        method: "POST",
        version: ONSHAPE_API_VERSION,
        path: `/elements/copyelement/${workspace.documentId}/workspace/${workspace.instanceId}`,
        body: {
            documentIdSource: source.documentId,
            workspaceIdSource: source.instanceId,
            elementIdSource: source.elementId,
            anchorElementId
        }
    };
}
