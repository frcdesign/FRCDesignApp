/**
 * How the FeatureScripts tab arranges released features: its categories in
 * order, each with its features by type, in order. A leaf module, for the
 * frontend's tests too.
 */
import { FeatureScriptCategory } from "./contract";

interface CategoryFeatures {
    category: FeatureScriptCategory;
    /** Each feature's exported constant, as its record's `featureType`. */
    featureTypes: readonly string[];
}

export const CATEGORIES: readonly CategoryFeatures[] = [
    {
        category: FeatureScriptCategory.LIGHTENING,
        featureTypes: ["robotLighten", "quickRib"]
    },
    {
        category: FeatureScriptCategory.PARTS,
        featureTypes: [
            "robotFrame",
            "robotSpacer",
            "robotShaft",
            "robotNutStrip",
            "robotTubePlug",
            "robotBearing",
            "robotBearingHat",
            "robotBushing",
            "robotGear"
        ]
    },
    {
        category: FeatureScriptCategory.PROFILES,
        featureTypes: ["robotPrintAdapter", "robotSplineProfile"]
    },
    {
        category: FeatureScriptCategory.BELTS,
        featureTypes: ["frcBeltCalculator", "robotPulley", "robotBeltTuner"]
    },
    {
        category: FeatureScriptCategory.UTILITIES,
        featureTypes: [
            "multiExtrude",
            "multiRevolve",
            "primitive",
            "assemblyMirror",
            "robotFillet",
            "robotGrid"
        ]
    }
];

/** The features with a Program parameter, for both FRC and FTC parts. */
export const BOTH_PROGRAMS: readonly string[] = [
    "robotFrame",
    "robotShaft",
    "robotNutStrip",
    "frcBeltCalculator",
    "robotPulley"
];

/** Where a feature goes in the list. */
export interface Placement {
    /** Undefined for a feature no category lists, which goes last. */
    category?: FeatureScriptCategory;
    sortOrder: number;
}

const PLACEMENTS = new Map<string, Placement>(
    CATEGORIES.flatMap(({ category, featureTypes }) =>
        featureTypes.map((featureType) => ({ featureType, category }))
    ).map(({ featureType, category }, sortOrder) => [
        featureType,
        { category, sortOrder }
    ])
);

export function placementOf(featureType: string): Placement {
    return PLACEMENTS.get(featureType) ?? { sortOrder: PLACEMENTS.size };
}
