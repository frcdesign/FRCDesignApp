import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { THUMBNAIL_SIZES } from "../../../../fs/src/cli/release-record.ts";
import { ThumbnailSize } from "../thumbnails/contract";
import { BOTH_PROGRAMS, CATEGORIES, placementOf } from "./categories";
import { FeatureScriptCategory } from "./contract";

/** The features defined in `dir`, or those whose files have `text`. */
function releasedFeatureTypes(dir: string, text = ""): string[] {
    return readdirSync(dir, { recursive: true, encoding: "utf8" })
        .filter((file) => file.endsWith(".fs"))
        .map((file) => readFileSync(join(dir, file), "utf8"))
        .filter((code) => code.includes(text))
        .flatMap((code) =>
            [
                ...code.matchAll(/export const (\w+) = defineFeature/g)
            ].map((match) => match[1])
        );
}

describe("the FeatureScripts' categories", () => {
    const listed = CATEGORIES.flatMap((each) => each.featureTypes);

    it("list each released feature at most once", () => {
        const released = releasedFeatureTypes("featurescripts/released");
        expect(listed.filter((type) => !released.includes(type))).toEqual([]);
        expect(new Set(listed).size).toBe(listed.length);
    });

    it("place features in their order, an unlisted one last with no category", () => {
        expect(placementOf("robotLighten")).toEqual({
            category: FeatureScriptCategory.LIGHTENING,
            sortOrder: 0
        });
        expect(placementOf("robotGrid").sortOrder).toBe(listed.length - 1);
        expect(placementOf("somethingNew")).toEqual({
            sortOrder: listed.length
        });
    });

    it("hold every category once", () => {
        expect(CATEGORIES.map((each) => each.category).sort()).toEqual(
            Object.values(FeatureScriptCategory).sort()
        );
    });
});

it("lists the features for both programs, as those with a Program parameter", () => {
    const both = releasedFeatureTypes(
        "featurescripts/released",
        "programPredicate(definition)"
    );
    expect([...BOTH_PROGRAMS].sort()).toEqual(both.sort());
});

it("stores an example's thumbnails at the sizes fs renders them", () => {
    expect(THUMBNAIL_SIZES).toEqual({
        small: ThumbnailSize.SMALL,
        large: ThumbnailSize.LARGE
    });
});
