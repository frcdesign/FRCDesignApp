import { HttpStatus } from "http-status-ts";
import { handledError, internalError } from "../../lib/api-error";
import { cacheMiddleware } from "../../lib/cache";
import { getApp, type AppContext } from "../../lib/context";
import { validate } from "../../lib/validate";
import { requireSignInMiddleware } from "../auth/guards";
import {
    getChosenPreview,
    isStaging,
    previewOriginFor,
    previewsSubdomain,
    setChosenPreview
} from "./choice";
import { SEED_PREVIEW, toPreviewName } from "./names";
import {
    EnvironmentChoice,
    type EnvironmentList,
    SettingsUpdate
} from "./picker-contract";
import { answersAsPreview, listLivePreviews } from "./previews";
import { createDocument } from "../../lib/onshape/endpoints/documents";
import { getSessionInfo } from "../../lib/onshape/endpoints/users";
import {
    contributorDocumentName,
    getPreviewSettings,
    saveFeatureScriptDocument
} from "./settings";

/** Staging's picker, mounted at /api. */
export const pickerRoutes = getApp();

function requireStaging(c: AppContext): void {
    if (!isStaging(c)) throw internalError("Not found", HttpStatus.NOT_FOUND);
}

async function isOwner(c: AppContext): Promise<boolean> {
    return (
        !!c.env.OWNER_USER_ID &&
        (await c.var.getUserId()) === c.env.OWNER_USER_ID
    );
}

/** A seed Preview that isn't deployed would leave the panel nowhere to open. */
async function isSeedLive(c: AppContext): Promise<boolean> {
    const origin = previewOriginFor(c, SEED_PREVIEW);
    return origin !== undefined && (await answersAsPreview(origin));
}

async function canOpenSeed(c: AppContext): Promise<boolean> {
    return (await isOwner(c)) && (await isSeedLive(c));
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
            chosen: getChosenPreview(c),
            canOpenSeed: await canOpenSeed(c),
            settings: await getPreviewSettings(
                c.env.DB,
                await c.var.getUserId()
            )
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
        const allowed =
            name === SEED_PREVIEW
                ? await canOpenSeed(c)
                : (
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

/** PUT /api/environments/settings */
pickerRoutes.put(
    "/environments/settings",
    requireSignInMiddleware,
    validate("json", SettingsUpdate),
    async (c) => {
        requireStaging(c);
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
        const userId = await c.var.getUserId();
        await saveFeatureScriptDocument(c.env.DB, userId, documentId);
        return c.json(await getPreviewSettings(c.env.DB, userId));
    }
);

/** POST /api/environments/document: Create document, which becomes the FeatureScript document. */
pickerRoutes.post(
    "/environments/document",
    requireSignInMiddleware,
    async (c) => {
        requireStaging(c);
        const api = await c.var.getOnshapeApi();
        const { name } = await getSessionInfo(api);
        const document = await createDocument(
            api,
            contributorDocumentName(name)
        );
        const userId = await c.var.getUserId();
        await saveFeatureScriptDocument(c.env.DB, userId, document.id);
        return c.json(await getPreviewSettings(c.env.DB, userId));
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
    if (preview === SEED_PREVIEW) return isSeedLive(c);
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
