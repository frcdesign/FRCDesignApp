import { HttpStatus } from "http-status-ts";
import * as z from "zod";
import bundle from "virtual:featurescripts-bundle";
import { handledError, internalError } from "../../lib/api-error";
import { getApp, type AppContext } from "../../lib/context";
import { OnshapePermission } from "../../lib/onshape/endpoints/permissions";
import { validate } from "../../lib/validate";
import { requireSignInMiddleware } from "../auth/guards";
import { getSession, getSessionId } from "../auth/session";
import { isPreview } from "../environments/choice";
import { STAGING_URL } from "../environments/names";
import { BACKEND_DOCUMENT_ID } from "../environments/settings";
import {
    type PushBuildStatus,
    PushBuildState,
    type PushResult,
    type PushTarget
} from "./contract";
import { pushFeatureScripts } from "./push";

/** Push FeatureScripts, in a Preview alone; mounted at /api. */
export const featureScriptPushRoutes = getApp();

function requirePreview(c: AppContext): void {
    if (!isPreview(c)) throw internalError("Not found", HttpStatus.NOT_FOUND);
}

/** The FeatureScript document staging granted this session. */
async function grantedDocument(c: AppContext): Promise<string | undefined> {
    const session = await getSession(c.env.KV, getSessionId(c));
    return session.featureScriptDocumentId;
}

async function canEdit(c: AppContext, documentId: string): Promise<boolean> {
    const api = await c.var.getOnshapeApi();
    const document = await api.get<{ permissionSet?: string[] }>(
        `/documents/${documentId}`
    );
    return document.permissionSet?.includes(OnshapePermission.WRITE) ?? false;
}

/** GET /api/featurescripts/push-target: checked before pushing. */
featureScriptPushRoutes.get(
    "/featurescripts/push-target",
    requireSignInMiddleware,
    async (c) => {
        requirePreview(c);
        const documentId = await grantedDocument(c);
        const target: PushTarget = {
            documentId,
            canEdit: documentId !== undefined && (await canEdit(c, documentId)),
            settingsUrl: `${STAGING_URL}/api/environments/back`
        };
        return c.json(target);
    }
);

const PushIn = z.object({ overwrite: z.array(z.string()).max(500) });

/** POST /api/featurescripts/push-branch */
featureScriptPushRoutes.post(
    "/featurescripts/push-branch",
    requireSignInMiddleware,
    validate("json", PushIn),
    async (c) => {
        requirePreview(c);
        const documentId = await grantedDocument(c);
        if (documentId === undefined || !(await canEdit(c, documentId))) {
            throw handledError(
                "Can't edit the FeatureScript document",
                HttpStatus.FORBIDDEN
            );
        }
        const { overwrite } = c.req.valid("json");
        const isBackend = documentId === BACKEND_DOCUMENT_ID;
        const result: PushResult = await pushFeatureScripts(
            await c.var.getOnshapeApi(),
            bundle,
            documentId,
            new Set(overwrite),
            isBackend ? bundle.backendElementIds : {}
        );
        const workflow = c.env.PUSH_BRANCH_WORKFLOW;
        // Only the Onshape workflow writes the backend's studios and versions
        const builds =
            !isBackend &&
            (bundle.partSets.length > 0 || bundle.features.length > 0);
        if (result.conflicts.length === 0 && builds && workflow) {
            const instance = await workflow.create({
                params: { sessionId: getSessionId(c), documentId }
            });
            result.building = {
                id: instance.id,
                partSets: bundle.partSets.map((partSet) => partSet.set),
                features: bundle.features.length
            };
        }
        return c.json(result);
    }
);

/** GET /api/featurescripts/push-branch/:id: how a push's build is going. */
featureScriptPushRoutes.get(
    "/featurescripts/push-branch/:id",
    requireSignInMiddleware,
    async (c) => {
        requirePreview(c);
        const workflow = c.env.PUSH_BRANCH_WORKFLOW;
        if (!workflow) {
            throw internalError("Not found", HttpStatus.NOT_FOUND);
        }
        let status: InstanceStatus;
        try {
            status = await (await workflow.get(c.req.param("id"))).status();
        } catch {
            throw handledError("No such push", HttpStatus.NOT_FOUND);
        }
        return c.json(buildStatus(status));
    }
);

function buildStatus(status: InstanceStatus): PushBuildStatus {
    switch (status.status) {
        case "complete":
            return { state: PushBuildState.COMPLETE };
        case "errored":
        case "terminated":
            return {
                state: PushBuildState.FAILED,
                error: status.error?.message
            };
        default:
            return { state: PushBuildState.RUNNING };
    }
}
