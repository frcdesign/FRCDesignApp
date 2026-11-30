import { describe, expect, it } from "vitest";
import {
    decideCallback,
    makeState,
    oauthRedirectUri,
    stateOrigin
} from "./broker";

const STAGING = "https://staging.frcdesign.org";
const PR = "https://frc-design-app-pr-12.frcdesign-org.workers.dev";

describe("the redirect uri", () => {
    it("is staging's callback for staging, PR and seed environments", () => {
        for (const environment of ["staging", "pr", "seed"]) {
            expect(oauthRedirectUri(environment, PR)).toBe(
                `${STAGING}/auth/callback`
            );
        }
    });

    it("is the app's own in production and dev", () => {
        expect(
            oauthRedirectUri("production", "https://app.frcdesign.org")
        ).toBe("https://app.frcdesign.org/auth/callback");
        expect(oauthRedirectUri(undefined, "https://dev.frcdesign.org")).toBe(
            "https://dev.frcdesign.org/auth/callback"
        );
    });
});

describe("the state", () => {
    it("carries the origin to send the sign-in on to", () => {
        expect(stateOrigin(makeState("abc", PR))).toBe(PR);
    });

    it("carries none when the sign-in isn't brokered", () => {
        expect(stateOrigin(makeState("abc"))).toBeUndefined();
    });
});

function callback(state: string, extra: Record<string, string> = {}) {
    return new URLSearchParams({ code: "the-code", state, ...extra });
}

describe("staging's callback", () => {
    it("finishes a sign-in staging started", () => {
        expect(
            decideCallback(callback(makeState("a", STAGING)), STAGING)
        ).toEqual({ action: "finish" });
    });

    it("finishes a sign-in whose state names no origin", () => {
        expect(decideCallback(callback("plain"), STAGING)).toEqual({
            action: "finish"
        });
    });

    it("sends a PR environment's code and state on to its own callback", () => {
        const query = callback(makeState("a", PR));
        expect(decideCallback(query, STAGING)).toEqual({
            action: "forward",
            url: `${PR}/auth/callback?${query.toString()}`
        });
    });

    it("sends Onshape's refusal on too, so the PR environment explains it", () => {
        const query = callback(makeState("a", PR), { error: "server_error" });
        expect(decideCallback(query, STAGING)).toMatchObject({
            action: "forward"
        });
    });

    it("never forwards to a host outside ours", () => {
        for (const origin of [
            "https://evil.example",
            "https://frc-design-app-pr-12.frcdesign-org.workers.dev.evil.example",
            "https://frc-design-app-pr-12.other.workers.dev",
            "http://frc-design-app-pr-12.frcdesign-org.workers.dev",
            "https://frc-design-app-staging.frcdesign-org.workers.dev"
        ]) {
            expect(
                decideCallback(callback(makeState("a", origin)), STAGING)
            ).toEqual({ action: "refuse", origin });
        }
    });
});
