import type { AppContext } from "../../lib/context";
import { type PreviewName } from "../environments/names";
import { getPreviewSettings } from "../environments/settings";
import type { PreviewGrant } from "./grants";

/** Who staging signs the user's chosen Preview in as, on staging. */
export async function grantFor(
    c: AppContext,
    preview: PreviewName
): Promise<PreviewGrant> {
    const userId = await c.var.getUserId();
    const settings = await getPreviewSettings(c.env.DB, userId);
    return {
        userId,
        preview,
        featureScriptDocumentId: settings.featureScriptDocumentId
    };
}
