import { HttpStatus } from "http-status-ts";
import { getApp } from "../../lib/context";
import { handledError } from "../../lib/api-error";
import { requireKnownSignIn } from "../auth/guards";
import { isIdentified } from "../auth/request-auth";
import {
    PUSH_LISTENING_PARAM,
    PUSH_READER_PARAM,
    PUSH_ROUTE,
    PUSH_USER_PARAM
} from "./contract";
import { getClientRelay } from "./client-relay";

export const pushRoutes = getApp();

/** GET /api/push?library=: open to anyone, since nothing pushed is private. */
pushRoutes.get(PUSH_ROUTE, async (c) => {
    if (c.req.header("Upgrade") !== "websocket") {
        throw handledError(
            "Expected a WebSocket upgrade",
            HttpStatus.UPGRADE_REQUIRED
        );
    }
    const url = new URL(c.req.url);
    url.searchParams.delete(PUSH_LISTENING_PARAM);
    url.searchParams.delete(PUSH_USER_PARAM);
    if (url.searchParams.has(PUSH_READER_PARAM)) {
        // One that isn't known yet connects again
        await requireKnownSignIn(c);
        if (await isIdentified(c)) {
            url.searchParams.set(PUSH_USER_PARAM, await c.var.getUserId());
        }
    }
    return getClientRelay(c.env).fetch(new Request(url, c.req.raw));
});
