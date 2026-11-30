import { describe, expect, it } from "vitest";
import {
    prNumberOf,
    prPreviewName,
    previewOfOrigin,
    previewOrigin,
    toPreviewName,
    toWorkersSubdomain
} from "./names";

const SUBDOMAIN = "frcdesign";

describe("preview names", () => {
    it("round-trips a pull request's Preview through its origin", () => {
        const name = prPreviewName(12);
        expect(previewOfOrigin(previewOrigin(name, SUBDOMAIN), SUBDOMAIN)).toBe(
            "pr-12"
        );
        expect(prNumberOf(name)).toBe(12);
    });

    it("knows the seed's Preview, which has no pull request", () => {
        expect(
            previewOfOrigin(previewOrigin("seed", SUBDOMAIN), SUBDOMAIN)
        ).toBe("seed");
        expect(prNumberOf("seed")).toBeUndefined();
    });

    it("refuses anything else", () => {
        expect(toPreviewName("pr-0")).toBeUndefined();
        expect(toPreviewName("main")).toBeUndefined();
        expect(
            previewOfOrigin("https://staging.frcdesign.org", SUBDOMAIN)
        ).toBeUndefined();
        expect(
            previewOfOrigin(
                previewOrigin("pr-3", SUBDOMAIN) + ".evil.example",
                SUBDOMAIN
            )
        ).toBeUndefined();
        expect(() => prPreviewName(-1)).toThrow();
    });
});

describe("preview origins", () => {
    it("takes the dots in an origin literally", () => {
        expect(
            previewOfOrigin(
                "https://pr-3-frc-design-app-previewXfrcdesignXworkers.dev",
                SUBDOMAIN
            )
        ).toBeUndefined();
    });

    it("is only under the account's own subdomain", () => {
        expect(
            previewOfOrigin(previewOrigin("pr-3", "other"), SUBDOMAIN)
        ).toBeUndefined();
    });

    it("takes a subdomain that is one DNS label", () => {
        expect(toWorkersSubdomain("frcdesign")).toBe("frcdesign");
        expect(toWorkersSubdomain("a.b")).toBeUndefined();
        expect(toWorkersSubdomain("")).toBeUndefined();
        expect(toWorkersSubdomain(undefined)).toBeUndefined();
        expect(previewOfOrigin("https://x", ".*")).toBeUndefined();
    });
});
