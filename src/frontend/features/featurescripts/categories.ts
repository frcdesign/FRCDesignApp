import {
    FeatureScriptCategory,
    type FeatureScriptOut
} from "@backend/features/featurescripts/contract";
import { m } from "../../paraglide/messages";

export interface FeatureScriptSection {
    /** Undefined for the features no category lists. */
    category?: FeatureScriptCategory;
    features: FeatureScriptOut[];
}

export function categoryName(category: FeatureScriptCategory): string {
    switch (category) {
        case FeatureScriptCategory.LIGHTENING:
            return m.featureScriptsCategoryLightening();
        case FeatureScriptCategory.PARTS:
            return m.featureScriptsCategoryParts();
        case FeatureScriptCategory.PROFILES:
            return m.featureScriptsCategoryProfiles();
        case FeatureScriptCategory.BELTS:
            return m.featureScriptsCategoryBelts();
        case FeatureScriptCategory.UTILITIES:
            return m.featureScriptsCategoryUtilities();
    }
}

/** In the order the features come, which follows the backend's `categories.ts`; the uncategorized last. */
export function groupByCategory(
    features: FeatureScriptOut[]
): FeatureScriptSection[] {
    const byCategory = new Map<
        FeatureScriptCategory | undefined,
        FeatureScriptOut[]
    >();
    for (const feature of features) {
        byCategory.set(feature.category, [
            ...(byCategory.get(feature.category) ?? []),
            feature
        ]);
    }
    const uncategorized = byCategory.get(undefined);
    byCategory.delete(undefined);
    const sections: FeatureScriptSection[] = [...byCategory].map(
        ([category, grouped]) => ({ category, features: grouped })
    );
    return uncategorized
        ? [...sections, { features: uncategorized }]
        : sections;
}
