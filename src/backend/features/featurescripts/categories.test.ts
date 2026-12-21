import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { THUMBNAIL_SIZES } from "../../../../fs/src/cli/release-record.ts";
import { ThumbnailSize } from "../thumbnails/contract";
import { CATEGORIES, placementOf } from "./categories";
import { FeatureScriptCategory } from "./contract";
import { SUGGESTED_FEATURESCRIPTS, suggestedFeatureType } from "./suggestions";

function releasedFeatureTypes(dir: string): string[] {
    return readdirSync(dir, { recursive: true, encoding: "utf8" })
        .filter((file) => file.endsWith(".fs"))
        .flatMap((file) =>
            [
                ...readFileSync(join(dir, file), "utf8").matchAll(
                    /export const (\w+) = defineFeature/g
                )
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

it("stores an example's thumbnails at the sizes fs renders them", () => {
    expect(THUMBNAIL_SIZES).toEqual({
        small: ThumbnailSize.SMALL,
        large: ThumbnailSize.LARGE
    });
});

describe("the parts each FeatureScript makes", () => {
    const parts = Object.values(SUGGESTED_FEATURESCRIPTS).flatMap((documents) =>
        Object.entries(documents).flatMap(([documentId, byName]) =>
            Object.values(byName).map(
                (elementId) => `${documentId}/${elementId}`
            )
        )
    );

    it("name only features the tab lists, and each part once", () => {
        const listed = CATEGORIES.flatMap((each) => each.featureTypes);
        expect(
            Object.keys(SUGGESTED_FEATURESCRIPTS).filter(
                (type) => !listed.includes(type)
            )
        ).toEqual([]);
        expect(new Set(parts).size).toBe(parts.length);
    });

    it("find a part's feature by its document and tab", () => {
        expect(
            suggestedFeatureType(
                "c4dcc85e670893bc8e75e785",
                "026c5b9ce07c8175d44cd6f1"
            )
        ).toBe("robotSpacer");
        expect(
            suggestedFeatureType("c4dcc85e670893bc8e75e785", "unknown")
        ).toBeUndefined();
    });
});
