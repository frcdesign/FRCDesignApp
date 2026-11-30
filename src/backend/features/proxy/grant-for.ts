import type { AppContext } from "../../lib/context";
import type { PreviewName } from "../environments/names";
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
    return {
        userId: await c.var.getUserId(),
        preview,
        documentId: launchDocumentId(redirectUrl)
    };
}
