import { describe, expect, it } from "vitest";
import type {
    FeatureScriptUsage,
    PartUsageOut
} from "@backend/features/analytics/contract";
import { partUsage } from "../../../__test_utils__/part-usage-fixtures";
import {
    DEFAULT_FEATURESCRIPT_SORT,
    DEFAULT_PART_SORT,
    filterAndSortParts,
    nextFeatureScriptSort,
    nextPartSort,
    type PartSortColumn,
    type SortState,
    sortFeatureScripts
} from "./table-sort";

/** Keyed by name, which the sort tests read the order back by. */
const part = (overrides: Partial<PartUsageOut> = {}) =>
    partUsage({ elementId: overrides.name, ...overrides });

const PARTS = [
    part({ name: "Bearing", useCount: 3, usesPerMonth: 3 }),
    part({
        name: "Tube",
        groupName: "Structure",
        useCount: 10,
        usesPerMonth: 1
    }),
    part({ name: "Axle", useCount: 0, usesPerMonth: 0 }),
    part({ name: "Spacer", useCount: 3, usesPerMonth: 3 })
];

const names = (parts: PartUsageOut[]) => parts.map((p) => p.name);

describe("filterAndSortParts", () => {
    it("puts the highest rate first by default, not the highest total", () => {
        // Tube has the most uses but the lowest rate.
        expect(names(filterAndSortParts(PARTS, "", DEFAULT_PART_SORT))).toEqual(
            ["Bearing", "Spacer", "Tube", "Axle"]
        );
    });

    it("breaks a rounded rate tie on the raw total", () => {
        const parts = [
            part({ name: "Low", useCount: 5, usesPerMonth: 2 }),
            part({ name: "High", useCount: 40, usesPerMonth: 2 })
        ];
        expect(names(filterAndSortParts(parts, "", DEFAULT_PART_SORT))).toEqual(
            ["High", "Low"]
        );
    });

    it("still sorts by lifetime total when asked", () => {
        const sort: SortState<PartSortColumn> = {
            column: "useCount",
            descending: true
        };
        expect(names(filterAndSortParts(PARTS, "", sort))).toEqual([
            "Tube",
            "Bearing",
            "Spacer",
            "Axle"
        ]);
    });

    it("breaks ties on name rather than arrival order", () => {
        const reversed = [...PARTS].reverse();
        expect(
            names(filterAndSortParts(reversed, "", DEFAULT_PART_SORT))
        ).toEqual(names(filterAndSortParts(PARTS, "", DEFAULT_PART_SORT)));
    });

    it("matches on the group name too", () => {
        const sort = DEFAULT_PART_SORT;
        expect(names(filterAndSortParts(PARTS, "structure", sort))).toEqual([
            "Tube"
        ]);
    });

    it("ignores case and surrounding space", () => {
        expect(
            names(filterAndSortParts(PARTS, "  BEAR ", DEFAULT_PART_SORT))
        ).toEqual(["Bearing"]);
    });

    it("leaves the list alone when the search is empty", () => {
        expect(
            filterAndSortParts(PARTS, "   ", DEFAULT_PART_SORT)
        ).toHaveLength(PARTS.length);
    });
});

describe("nextPartSort", () => {
    it("flips direction when the same column is clicked again", () => {
        expect(nextPartSort(DEFAULT_PART_SORT, "usesPerMonth")).toEqual({
            column: "usesPerMonth",
            descending: false
        });
    });

    it("starts a count column at its largest value", () => {
        const byName: SortState<PartSortColumn> = {
            column: "name",
            descending: false
        };
        expect(nextPartSort(byName, "useCount")).toEqual({
            column: "useCount",
            descending: true
        });
    });

    it("starts a name column at A", () => {
        expect(nextPartSort(DEFAULT_PART_SORT, "name")).toEqual({
            column: "name",
            descending: false
        });
    });
});

describe("sortFeatureScripts", () => {
    const FEATURES: FeatureScriptUsage[] = [
        { featureType: "tube", name: "Tube", adds: 4, users: 3 },
        { featureType: "gear", name: "Gear", adds: 9, users: 1 },
        { featureType: "old", adds: 4, users: 2 }
    ];
    const types = (features: FeatureScriptUsage[]) =>
        features.map((feature) => feature.featureType);

    it("puts the most added first by default, ties by name", () => {
        expect(
            types(sortFeatureScripts(FEATURES, DEFAULT_FEATURESCRIPT_SORT))
        ).toEqual(["gear", "old", "tube"]);
    });

    it("sorts by users", () => {
        const sort = nextFeatureScriptSort(DEFAULT_FEATURESCRIPT_SORT, "users");
        expect(sort).toEqual({ column: "users", descending: true });
        expect(types(sortFeatureScripts(FEATURES, sort))).toEqual([
            "tube",
            "old",
            "gear"
        ]);
    });

    it("sorts a removed feature by the label it shows", () => {
        const sort = nextFeatureScriptSort(DEFAULT_FEATURESCRIPT_SORT, "name");
        expect(sort).toEqual({ column: "name", descending: false });
        expect(types(sortFeatureScripts(FEATURES, sort))).toEqual([
            "gear",
            "old",
            "tube"
        ]);
    });
});
