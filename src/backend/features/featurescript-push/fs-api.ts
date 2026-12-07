/** The app's Onshape client as `fs`'s `Api`, so `fs`'s build code runs in the Worker. */
import {
    Api,
    ApiError,
    type Body,
    type HttpMethod,
    type RequestOptions
} from "../../../../fs/src/onshape-api/api.ts";
import {
    type OnshapeApi,
    OnshapeApiError,
    OnshapeRateLimitError
} from "../../lib/onshape/client";
import type { URLSearchParamsInit } from "../../lib/query-params";

function queryOf(query: RequestOptions["query"]): URLSearchParamsInit {
    if (query === undefined || typeof query === "string") return query ?? "";
    return Object.fromEntries(
        Object.entries(query).map(([key, value]) => [key, String(value)])
    );
}

/**
 * Onshape's refusals become `fs`'s `ApiError`, which `fs` reports as the
 * build's failure. A rate limit stays the app's, so a Workflow step waits it out.
 */
export class FsApi extends Api {
    constructor(private readonly api: OnshapeApi) {
        super();
    }

    async request(
        method: HttpMethod,
        path: string,
        body: Body,
        options: RequestOptions
    ): Promise<unknown> {
        const query = queryOf(options.query);
        try {
            switch (method) {
                case "GET":
                    return await this.api.get(path, { query });
                case "POST":
                    return await this.api.post(path, {
                        query,
                        body: body === "" ? undefined : body
                    });
                case "DELETE":
                    await this.api.deleteNone(path, { query });
                    return undefined;
            }
        } catch (error) {
            if (
                error instanceof OnshapeApiError &&
                !(error instanceof OnshapeRateLimitError)
            ) {
                throw new ApiError(error.message, error.status);
            }
            throw error;
        }
    }
}
