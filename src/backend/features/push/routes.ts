import { HttpStatus } from "http-status-ts";
import { getApp } from "../../lib/context";
import { handledError } from "../../lib/api-error";
import { PUSH_LISTENING_PARAM, PUSH_ROUTE } from "./contract";
import { getClientRelay } from "./client-relay";

export const pushRoutes = getApp();

/** GET /api/push?library=: open to anyone, since nothing pushed is private. */
pushRoutes.get(PUSH_ROUTE, (c) => {
    if (c.req.header("Upgrade") !== "websocket") {
        throw handledError(
            "Expected a WebSocket upgrade",
            HttpStatus.UPGRADE_REQUIRED
        );
    }
    const url = new URL(c.req.url);
    url.searchParams.delete(PUSH_LISTENING_PARAM);
    return getClientRelay(c.env).fetch(new Request(url, c.req.raw));
});
