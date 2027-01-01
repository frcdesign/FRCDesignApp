import { HttpStatus } from "http-status-ts";
import { handledError, internalError } from "../../lib/api-error";
import { cacheMiddleware } from "../../lib/cache";
import { getApp, type AppContext } from "../../lib/context";
import { validate } from "../../lib/validate";
import {
    requireOnshapeSessionMiddleware,
    requireSignInMiddleware
} from "../auth/guards";
import { getSession, getSessionId, saveSession } from "../auth/session";
import { saveSettingsOnStaging } from "../preview-auth/staging-token";
import {
    getChosenPreview,
    isPreview,
    isStaging,
    previewsSubdomain,
    setChosenPreview
} from "./choice";
import { toPreviewName } from "./names";
import {
    EnvironmentChoice,
    type EnvironmentList,
    type PreviewSettings,
    SettingsUpdate
} from "./picker-contract";
import { listLivePreviews } from "./previews";
import { createDocument } from "../../lib/onshape/endpoints/documents";
import { getSessionInfo } from "../../lib/onshape/endpoints/users";
import {
    contributorDocumentName,
    getPreviewSettings,
    saveFeatureScriptDocument
} from "./settings";

/** Staging's picker, and the FeatureScript document setting on staging and Previews; mounted at /api. */
export const pickerRoutes = getApp();

function notFound(): Error {
    return internalError("Not found", HttpStatus.NOT_FOUND);
}

function requireStaging(c: AppContext): void {
    if (!isStaging(c)) throw notFound();
}

function requireStagingOrPreview(c: AppContext): void {
    if (!isStaging(c) && !isPreview(c)) throw notFound();
}

/** Staging's row is the user's; a Preview reads the copy its session was granted. */
async function readSettings(c: AppContext): Promise<PreviewSettings> {
    if (isPreview(c)) {
        const session = await getSession(c.env.KV, getSessionId(c));
        return { featureScriptDocumentId: session.featureScriptDocumentId };
    }
    return getPreviewSettings(c.env.DB, await c.var.getUserId());
}

/** A Preview saves through staging, with its handle, and keeps its session's copy in step. */
async function writeFeatureScriptDocument(
    c: AppContext,
    documentId: string | undefined
): Promise<PreviewSettings> {
    if (isPreview(c)) {
        const sessionId = getSessionId(c);
        const { stagingHandle } = await getSession(c.env.KV, sessionId);
        if (!stagingHandle) throw notFound();
        await saveSettingsOnStaging(stagingHandle, documentId);
        await saveSession(c.env.KV, sessionId, {
            ...(await getSession(c.env.KV, sessionId)),
            featureScriptDocumentId: documentId
        });
        return { featureScriptDocumentId: documentId };
    }
    const userId = await c.var.getUserId();
    await saveFeatureScriptDocument(c.env.DB, userId, documentId);
    return getPreviewSettings(c.env.DB, userId);
}

/** GET /api/environments */
pickerRoutes.get(
    "/environments",
    cacheMiddleware(),
    requireSignInMiddleware,
    async (c) => {
        requireStaging(c);
        const list: EnvironmentList = {
            previews: await listLivePreviews(
                c.env.KV,
                previewsSubdomain(c),
                c.env.GITHUB_TOKEN
            ),
            chosen: getChosenPreview(c)
        };
        return c.json(list);
    }
);

/** POST /api/environments/choice: which build this browser's panel opens. */
pickerRoutes.post(
    "/environments/choice",
    requireSignInMiddleware,
    validate("json", EnvironmentChoice),
    async (c) => {
        requireStaging(c);
        const { preview } = c.req.valid("json");
        if (preview === null) {
            setChosenPreview(c, undefined);
            return c.json({});
        }
        const name = toPreviewName(preview);
        const allowed = (
            await listLivePreviews(
                c.env.KV,
                previewsSubdomain(c),
                c.env.GITHUB_TOKEN
            )
        ).some((each) => each.name === name);
        if (name === undefined || !allowed) {
            throw handledError(
                "That pull request has no Preview.",
                HttpStatus.NOT_FOUND
            );
        }
        setChosenPreview(c, name);
        return c.json({});
    }
);

const DOCUMENT_ID = /(?:^|\/documents\/)([0-9a-f]{24})(?:$|[/?#])/;

/** GET /api/environments/settings */
pickerRoutes.get(
    "/environments/settings",
    requireOnshapeSessionMiddleware,
    async (c) => {
        requireStagingOrPreview(c);
        return c.json(await readSettings(c));
    }
);

/** PUT /api/environments/settings */
pickerRoutes.put(
    "/environments/settings",
    requireOnshapeSessionMiddleware,
    validate("json", SettingsUpdate),
    async (c) => {
        requireStagingOrPreview(c);
        const { featureScriptDocument } = c.req.valid("json");
        let documentId: string | undefined;
        if (featureScriptDocument !== null) {
            documentId = DOCUMENT_ID.exec(featureScriptDocument.trim())?.[1];
            if (documentId === undefined) {
                throw handledError(
                    "Not an Onshape document",
                    HttpStatus.BAD_REQUEST
                );
            }
        }
        return c.json(await writeFeatureScriptDocument(c, documentId));
    }
);

/** POST /api/environments/document: Create document, in the user's account; it becomes the FeatureScript document. */
pickerRoutes.post(
    "/environments/document",
    requireOnshapeSessionMiddleware,
    async (c) => {
        requireStagingOrPreview(c);
        const api = await c.var.getOnshapeApi();
        const { name } = await getSessionInfo(api);
        const document = await createDocument(
            api,
            contributorDocumentName(name)
        );
        return c.json(await writeFeatureScriptDocument(c, document.id));
    }
);

/** GET /api/environments/back?<launch>: Back to staging, from a Preview's banner. */
pickerRoutes.get("/environments/back", (c) => {
    requireStaging(c);
    setChosenPreview(c, undefined);
    return c.redirect(`/init${new URL(c.req.url).search}`);
});

/** Whether a chosen Preview is still open; a closed one's choice is dropped. */
export async function isChoiceLive(
    c: AppContext,
    preview: string
): Promise<boolean> {
    try {
        const live = await listLivePreviews(
            c.env.KV,
            previewsSubdomain(c),
            c.env.GITHUB_TOKEN
        );
        return live.some((each) => each.name === preview);
    } catch {
        // GitHub unreachable says nothing about the pull request.
        return true;
    }
}
