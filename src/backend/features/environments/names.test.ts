import { describe, expect, it } from "vitest";
import {
    prNumberOf,
    prPreviewName,
    previewOfOrigin,
    previewOrigin,
    toPreviewName
} from "./names";

describe("preview names", () => {
    it("round-trips a pull request's Preview through its origin", () => {
        const name = prPreviewName(12);
        expect(previewOfOrigin(previewOrigin(name))).toBe("pr-12");
        expect(prNumberOf(name)).toBe(12);
    });

    it("knows the seed's Preview, which has no pull request", () => {
        expect(previewOfOrigin(previewOrigin("seed"))).toBe("seed");
        expect(prNumberOf("seed")).toBeUndefined();
    });

    it("refuses anything else", () => {
        expect(toPreviewName("pr-0")).toBeUndefined();
        expect(toPreviewName("main")).toBeUndefined();
        expect(
            previewOfOrigin("https://staging.frcdesign.org")
        ).toBeUndefined();
        expect(
            previewOfOrigin(previewOrigin("pr-3") + ".evil.example")
        ).toBeUndefined();
        expect(() => prPreviewName(-1)).toThrow();
    });
});

describe("preview origins", () => {
    it("takes the dots in an origin literally", () => {
        expect(
            previewOfOrigin(
                "https://pr-3-frc-design-app-previewXfrcdesign-previewsXworkers.dev"
            )
        ).toBeUndefined();
    });
});
