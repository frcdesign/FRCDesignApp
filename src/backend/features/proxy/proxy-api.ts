/**
 * A Preview's Onshape client: every call goes to staging's proxy with the
 * handle, which staging trades for the user's token. A Preview never sees one.
 */
import { HttpStatus } from "http-status-ts";
import { internalError } from "../../lib/api-error";
import { ONSHAPE_API_BASE_PATH, OAuthApi } from "../../lib/onshape/client";
import { STAGING_URL } from "../environments/names";

/** Where staging serves the proxy; the rest of an Onshape url follows it. */
export const PROXY_PATH = "/api/proxy/onshape";

export function proxiedUrl(
    onshapeUrl: string,
    stagingUrl = STAGING_URL
): string {
    if (!onshapeUrl.startsWith(ONSHAPE_API_BASE_PATH)) {
        throw new Error(`Not an Onshape url: ${onshapeUrl}`);
    }
    return (
        stagingUrl + PROXY_PATH + onshapeUrl.slice(ONSHAPE_API_BASE_PATH.length)
    );
}

export class ProxyApi extends OAuthApi {
    constructor(handle: string) {
        // A handle can't be refreshed: the panel's next open through staging mints another.
        super(handle, () =>
            Promise.reject(
                internalError(
                    "Staging's grant to this Preview expired",
                    HttpStatus.UNAUTHORIZED
                )
            )
        );
    }

    protected override _request(
        method: string,
        url: string,
        init: RequestInit
    ): Promise<Response> {
        return super._request(method, proxiedUrl(url), init);
    }
}
