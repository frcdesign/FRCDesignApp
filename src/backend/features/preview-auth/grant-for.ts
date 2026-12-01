import type { AppContext } from "../../lib/context";
import { forbiddenError } from "../../lib/api-error";
import { type PreviewName, SEED_PREVIEW } from "../environments/names";
import { getPreviewSettings } from "../environments/settings";
import type { PreviewGrant } from "./grants";

/** Who staging signs the user's chosen Preview in as, on staging. */
export async function grantFor(
    c: AppContext,
    preview: PreviewName
): Promise<PreviewGrant> {
    const userId = await c.var.getUserId();
    // The seed loads its documents as the owner.
    if (
        preview === SEED_PREVIEW &&
        (!c.env.OWNER_USER_ID || userId !== c.env.OWNER_USER_ID)
    ) {
        throw forbiddenError("Only the owner opens the seed's Preview.");
    }
    const settings = await getPreviewSettings(c.env.DB, userId);
    return {
        userId,
        preview,
        featureScriptDocumentId: settings.featureScriptDocumentId
    };
}
