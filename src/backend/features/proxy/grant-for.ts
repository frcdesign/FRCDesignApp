import type { AppContext } from "../../lib/context";
import { forbiddenError } from "../../lib/api-error";
import { type PreviewName, SEED_PREVIEW } from "../environments/names";
import { seedDocumentIds } from "../environments/seed-documents";
import { getPreviewSettings } from "../environments/settings";
import type { ProxyGrant } from "./rules";

const ID = /^[0-9a-f]{24}$/;

/** The document a launch was opened in, from the path the app returns to. */
export function launchDocumentId(redirectUrl: string): string | undefined {
    const query = redirectUrl.includes("?")
        ? redirectUrl.slice(redirectUrl.indexOf("?") + 1)
        : "";
    const documentId = new URLSearchParams(query).get("documentId") ?? "";
    return ID.test(documentId) ? documentId : undefined;
}

/** What staging grants the user's chosen Preview, on staging. */
export async function grantFor(
    c: AppContext,
    preview: PreviewName,
    redirectUrl: string
): Promise<ProxyGrant> {
    const userId = await c.var.getUserId();
    if (preview === SEED_PREVIEW) {
        // The seed loads as the owner, reading seed.toml's documents and nothing else.
        if (!c.env.OWNER_USER_ID || userId !== c.env.OWNER_USER_ID) {
            throw forbiddenError("Only the owner opens the seed's Preview.");
        }
        return { userId, preview, readDocumentIds: seedDocumentIds() };
    }
    const settings = await getPreviewSettings(c.env.DB, userId);
    return {
        userId,
        preview,
        documentId: launchDocumentId(redirectUrl),
        featureScriptDocumentId: settings.featureScriptDocumentId
    };
}
