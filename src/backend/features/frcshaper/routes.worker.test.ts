import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { loggedEvents } from "../../../__test_utils__/event-log";
import { createTestApp, jsonRequest } from "../../../__test_utils__";
import { EventType } from "../analytics/usage";

describe("POST /api/frcshaper/click", () => {
    it("records a signed-in click", async () => {
        const app = createTestApp({ signedIn: true });

        const res = await app.request(
            "/api/frcshaper/click",
            jsonRequest("POST"),
            env
        );

        expect(res.status).toBe(204);
        expect(loggedEvents().map((event) => event.type)).toEqual([
            EventType.FRCSHAPER_CLICK
        ]);
    });

    it("records nothing for someone signed out", async () => {
        const app = createTestApp({ signedIn: false });

        const res = await app.request(
            "/api/frcshaper/click",
            jsonRequest("POST"),
            env
        );

        expect(res.status).toBe(401);
        expect(loggedEvents()).toEqual([]);
    });
});
